/* 答题动作战斗：保留现有词库、账号、积分与家长控制，只新增一层关卡表现。
 * 8 关分成普通 / 硬壳 / 迷雾 / 反选 / Boss 五类规则，奖励仍走原 SCORE。
 *
 * Fun hypothesis：孩子觉得好玩的核心是「我真的认得这个词，才打得动怪」，
 * 答对必须是能力的证据，不是运气的产物。
 * Design pillars：答对=真会 / 星星值钱 / 前段输得起后段真会输 / 家长分值对战斗一样生效。
 *
 * 调参集中块：改难度只改这里。带 [P] 的是 PLACEHOLDER，依据写在注释里，
 * 都还没经过孩子实测，验证路径见 README 与验收脚本的失败信号 A-D。 */
var BATTLE_TUNING = {
  /* 60 星/天：对齐最便宜奖励 60 星 = 一天，也对齐 store.js 定价注释「一天约 50 星」[P] */
  dailyStarCap: 60,
  /* 未通关按 60% 结算、中途退出 0%：给 source 装 sink，退出不再零风险赚钱 [P] */
  failPayout: 0.6,
  quitPayout: 0,
  /* 同一关当天第 2/3 次起的收益倍率：防重开刷词，不禁止练习 [P] */
  replayMult: [1, 0.5, 0.25],
  /* 连击上限 2 倍（原 3 倍是滚雪球，与学习强度无关） */
  comboCap: 2,
  comboStep: 1.5,
  comboAt: 3,
  comboMaxAt: 5,
  /* 拼写是回忆 recall、选择是再认 recognition，认知负荷约 2 倍；反选居中 */
  typeSpell: 2,
  typeInvert: 1.5,
  typeChoice: 1,
  /* 词表按单元顺序录入，相邻词属同一语义场；邻近干扰项才能压住排除法蒙对 [假设] */
  nearWindow: 12,
  nearRatioEarly: 0.6,
  nearRatioLate: 0.8,
  /* 已掌握的词（3 次，沿用 game.js「，已掌握！」的既有口径）收益打折，防止刷熟词 [P] */
  masteredAt: 3,
  masteredDiscount: 0.5,
  /* 题量翻倍后，容错阀从「几颗心」挪到「miss = questions - need」：
   * 心只决定中途阵亡，能不能打完由 miss 决定。3 心与 miss 3 对齐，不会出现「有心却没题打」。 [P] */
  missBudget: 3,
  /* 全关统一 3 心：原「后 5 关 2 心」在 18 词 Boss 上把失败率推到 5-8%（p=0.7 时），是劝退不是挑战。
   * 后期难度改由破甲、四选项、反选、拼写比例承担，不靠抠心数。 [假设 p=0.7-0.85] */
  earlyStages: 3,
  heroMaxEarly: 3,
  heroMaxLate: 3
};

var BATTLE = {
  active: false,
  stage: 1,
  wave: "main",
  queue: [],
  revenge: [],
  revengeMisses: {},
  qIndex: 0,
  current: null,
  options: [],
  heroHp: 3,
  heroMax: 3,
  /* shield = 本关还剩几次免伤；petShield = 进关时皮肤给的初始值，用于说明文案 */
  shield: 0,
  petShield: 0,
  enemyHp: 4,
  enemyMax: 4,
  hitCost: 1,
  charge: 0,
  combo: 0,
  correct: 0,
  wrong: 0,
  earned: 0,
  /* 本关暂存的星星与练习量，结算/退出时一次性入账；刷新页面不落盘 */
  pending: 0,
  pendingCount: 0,
  pendingNew: 0,
  pendingBest: 0,
  pendingWords: 0,
  runMult: 1,
  committed: false,
  /* 本次会话已出过题的词，跨关排重；只在内存，刷新即清 */
  sessionUsed: {},
  locked: false,
  resultShown: false,
  enemyName: "苔藓史莱姆",
  enemySprite: "🟢",
  stageConf: null,
  invert: false,
  optionCount: 3,
  qType: "choice",
  spellHinted: false,
  /* 本题是否用过提示。spellHinted 只表示「扣星的那种提示」，用券时它是 false，
     所以记忆记账必须另有一个字段，否则 30 星就能买到一次升盒。 */
  hintUsed: false
};

/* hitCost = 答对几次造成 1 点伤害；spell = 拼写题出现规则；deco = 场景装饰。 */
/* need = 完美通关需要答对的次数，也就是这一关真正会练到的单词数；questions = need + miss（容错额度）。
 * 之前用「questions - 2」当血量，导致完美通关少打两题：第 3 关只练 4 个词，比第 2 关还少，递进是断的。
 * 现在题量显式递进 5→18，血量严格由 need 推出，破甲关 = ceil(need / hitCost)。 */
var BATTLE_STAGES = [
  { name: "森林入口", enemy: "苔藓史莱姆", sprite: "🟢", need: 5, reviewRatio: 0.70, questions: 8, hitCost: 1, options: 3, invert: false, spell: "none", theme: "forest", deco: ["🌿", "🍃", "✨"], skill: "普通", tip: "答对一次，攻击一次" },
  { name: "露珠草坡", enemy: "露珠蜗牛", sprite: "🐌", need: 6, reviewRatio: 0.66, questions: 9, hitCost: 2, options: 3, invert: false, spell: "last", theme: "dew", deco: ["💧", "🌱", "✨"], skill: "硬壳", tip: "答对 2 次才能打掉 1 格血；最后是拼写题" },
  { name: "迷雾花田", enemy: "迷雾蘑菇", sprite: "🍄", need: 8, reviewRatio: 0.61, questions: 11, hitCost: 1, options: 4, invert: false, spell: "mix", theme: "mist", deco: ["🌫️", "🌸", "✨"], skill: "迷雾", tip: "四个选项里找答案，隔题要拼写" },
  { name: "旧书城堡", enemy: "墨水瓶幽灵", sprite: "👻", need: 10, reviewRatio: 0.57, questions: 13, hitCost: 1, options: 3, invert: true, spell: "mix", theme: "book", deco: ["📖", "🕯️", "✒️"], skill: "反选", tip: "看中文选英文，隔题要拼写" },
  { name: "风车草原", enemy: "旋风稻草人", sprite: "🌾", need: 12, reviewRatio: 0.52, questions: 15, hitCost: 2, options: 4, invert: false, spell: "half", theme: "wind", deco: ["🌬️", "🌾", "🍃"], skill: "旋风护甲", tip: "两次答对破一次甲，一半题目要拼写" },
  { name: "糖果沼泽", enemy: "果冻双胞胎", sprite: "🍬", need: 14, reviewRatio: 0.48, questions: 17, hitCost: 1, options: 4, invert: true, spell: "half", theme: "candy", deco: ["🍬", "✨", "🍭"], skill: "糖衣迷阵", tip: "看中文选英文，一半题目要拼写" },
  { name: "月光峡谷", enemy: "夜行猫头鹰", sprite: "🦉", need: 16, reviewRatio: 0.44, questions: 19, hitCost: 2, options: 3, invert: true, spell: "heavy", theme: "moon", deco: ["🌙", "⭐", "🦉"], skill: "夜影", tip: "反选 + 破甲，多数题目要拼写" },
  { name: "星光塔顶", enemy: "单词巨龙", sprite: "🐲", need: 18, reviewRatio: 0.40, questions: 21, hitCost: 2, options: 4, invert: false, spell: "boss", theme: "boss", deco: ["⭐", "🔥", "🐉"], skill: "龙鳞 Boss", tip: "终极关：四选项、后半段拼写" }
];

function battleEl(id) {
  return document.getElementById(id);
}
function battlePool() {
  var out = [];
  for (var i = 0; i < WORDS.length; i += 1) {
    var w = WORDS[i];
    if (w && w.en && w.zh) out.push(w);
  }
  return out;
}
/* 一次会话内跨关不重复用词：一天连打 8 关要约 104 个词次，而一本教材只有 127-169 个词，
 * 不排重就会在一天里反复撞同一批词——「每关单词太少」的体感有一半来自这里。
 * 只记在内存里，刷新即清；剩余新鲜词不够时退回全池，保证题量不会因为排重缩水。 */

/* 把候选词按「本场是否已经出过」分成两段：没用过的排前面，各自内部打乱。
 * 排序而不是过滤 —— 过滤会让池子不够时题量缩水，排序永远不会。 */
function battlePreferUnused(list) {
  var used = BATTLE.sessionUsed || {};
  var rest = [], free = [], i;
  for (i = 0; i < list.length; i += 1) {
    if (used[list[i].en.toLowerCase()]) rest.push(list[i]); else free.push(list[i]);
  }
  return shuffle(free).concat(shuffle(rest));
}

/* 抽词：按关卡的 reviewRatio 把「练过的词」和「没练过的词」配比着出。
 *
 * 为什么不能继续均匀随机：均匀随机的毛病不是难，是**方差**。第 8 关 21 题、破甲 2、
 * 多数拼写，如果正好抽到 21 个从没见过的词，需要 42 次答对才打得完，这一场注定崩；
 * 换一天又可能全是熟词，闭眼过。同一关的体验能差三倍，孩子建立不了「我变强了」的预期。
 *
 * 分层之后，难度由关卡参数（need/questions/spell）决定，而不是由抽词运气决定。
 * 已练过的词里，「今天到期」的排最前 —— 战斗顺手把复习做掉，不用孩子自己去找入口。
 * 关卡参数一个没动，只改「抽哪些词」。 */
function battlePickWords(count) {
  var pool = battlePool();
  if (pool.length < 3) return [];
  var idx = Math.max(0, Math.min(BATTLE_STAGES.length - 1, (BATTLE.stage || 1) - 1));
  var conf = BATTLE_STAGES[idx];
  var ratio = conf && typeof conf.reviewRatio === "number" ? conf.reviewRatio : 1;
  var today = typeof memToday === "function" ? memToday() : "";
  var dueSeen = [], otherSeen = [], never = [], i;

  for (i = 0; i < pool.length; i += 1) {
    var w = pool[i];
    var rec = state.caught[w.en.toLowerCase()];
    if (!rec || !rec.times) {
      never.push(w);
    } else if (typeof memIsDue === "function" && memIsDue(rec, today)) {
      dueSeen.push(w);
    } else {
      otherSeen.push(w);
    }
  }

  var seenTotal = dueSeen.length + otherSeen.length;
  var wantSeen = Math.round(count * ratio);
  /* 两侧互相借：新手没有已练词就全出新的，词全练过就全出旧的，
     绝不因为配比让这一场少一题 —— 少一题会让「打不完」的判定变得无法解释。 */
  if (wantSeen > seenTotal) wantSeen = seenTotal;
  if (count - wantSeen > never.length) wantSeen = Math.max(0, count - never.length);

  var seenOrder = battlePreferUnused(dueSeen).concat(battlePreferUnused(otherSeen));
  var neverOrder = battlePreferUnused(never);
  var picked = seenOrder.slice(0, wantSeen).concat(neverOrder.slice(0, count - wantSeen));

  // 池子实在太小（比如 6下 只有 70 词、还连着打第 8 关）才退回全池
  if (picked.length < count) picked = shuffle(pool).slice(0, Math.min(count, pool.length));

  var seen = {};
  var out = [];
  for (i = 0; i < picked.length; i += 1) {
    var key = picked[i].en.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(picked[i]);
  }
  /* 最后整体打乱：否则题目顺序会是「先一批熟词、再一批生词」，
     孩子一眼就能看出规律，也会在熟词阶段放松、生词阶段崩掉。 */
  return shuffle(out);
}
function battleSetModeActive(on) {
  var buttons = document.querySelectorAll("#modeBar button");
  for (var i = 0; i < buttons.length; i += 1) {
    var mode = buttons[i].getAttribute("data-mode");
    buttons[i].classList.toggle("active", on ? mode === "battle" : mode === state.mode);
  }
}
function battleShowLayer() {
  battleEl("battleLayer").hidden = false;
  battleEl("battleResult").hidden = true;
  document.body.classList.add("battle-open");
  battleSetModeActive(true);
  battleSyncOrientation();
}
/* 竖屏约束：手机 / 平板横屏时战斗排版会被压扁，用遮罩挡住并提示转屏。
   iOS Safari 不支持 screen.orientation.lock，所以遮罩是主手段，锁屏只是加分项。

   只对触屏设备生效：桌面网页哪怕窗口拉得很扁，也不该弹这块「请把设备竖过来」——
   那里根本没有「转过来」这个动作。判定用媒体查询而不是 UA：
   - pointer: coarse  主指针是手指（鼠标桌面为 fine）
   - hover: none      没有悬停能力
   两条同时成立正好就是手机与平板；带触摸屏的笔记本主指针仍是鼠标，coarse 为 false，
   不会被误判。iPadOS 13+ 的 UA 伪装成 Macintosh，只查 UA 里的 iPad 字样会漏。 */
function battleIsTouchDevice() {
  if (typeof window.matchMedia === "function") {
    var coarse = window.matchMedia("(pointer: coarse)");
    var noHover = window.matchMedia("(hover: none)");
    if (coarse && noHover) return !!(coarse.matches && noHover.matches);
  }
  /* 老浏览器没有 matchMedia 时退回 UA 判断 */
  return /Android|iPhone|iPad|iPod|Windows Phone|Tablet|HarmonyOS/i.test(navigator.userAgent || "");
}
/* 手机还是平板：用屏幕短边区分。平板短边都 ≥700（iPad mini 竖屏 744），手机最大约 440。 */
function battleDeviceKind() {
  var w = (window.screen && window.screen.width) || 0;
  var h = (window.screen && window.screen.height) || 0;
  return Math.min(w, h) >= 700 ? "tablet" : "phone";
}
function battleNeedsPortrait() {
  if (!battleIsTouchDevice()) return false;
  return window.innerWidth >= 600 && window.innerWidth > window.innerHeight;
}
function battleSyncOrientation() {
  var cover = battleEl("battleRotate");
  if (!cover) return;
  var block = !!BATTLE.active && battleNeedsPortrait();
  if (cover.hidden === !block) return;
  cover.hidden = !block;
  document.body.classList.toggle("battle-tilt", block);
  if (block) {
    /* 手机上写「平板」不合适，按设备换称呼 */
    var title = battleEl("rotateTitle");
    if (title) title.textContent = battleDeviceKind() === "tablet" ? "请把平板竖过来" : "请把手机竖过来";
    /* 支持的浏览器上顺带把屏幕锁竖屏；iPad 会失败，靠遮罩兜底 */
    battleTryLockPortrait();
  }
}
function battleTryLockPortrait() {
  try {
    if (screen.orientation && typeof screen.orientation.lock === "function") {
      var req = screen.orientation.lock("portrait");
      if (req && typeof req["catch"] === "function") req["catch"](function () {});
    }
  } catch (e) { /* 不支持的浏览器直接跳过，由遮罩兜底 */ }
}
function battleReleaseOrientation() {
  try {
    if (screen.orientation && typeof screen.orientation.unlock === "function") screen.orientation.unlock();
  } catch (e) { }
}
/* 战斗自己的「今日」账本：与 state.dailyCount 分开，因为那是练习量、这是发星额度。
   日期一变就清零额度与每关次数，解锁进度保留。 */
function battleSyncDaily() {
  var t = todayKey();
  if (state.battleDailyDate !== t) {
    state.battleDailyDate = t;
    state.battleDailyStars = 0;
    state.battlePlays = {};
  }
  if (!state.battlePlays || typeof state.battlePlays !== "object") state.battlePlays = {};
  if (!state.battleUnlocked || state.battleUnlocked < 1) state.battleUnlocked = 1;
  if (state.battleUnlocked > BATTLE_STAGES.length) state.battleUnlocked = BATTLE_STAGES.length;
}

/* ---------- 游戏时间：单场 + 每日两层闸门 ----------
 * 只限「战斗」，不限今日任务与阅读：12 词的任务有明确终点（做完就结束），
 * 连学习一起锁会把「学习」和「被剥夺」绑在一起，那是厌学的起点。
 *
 * 计时口径是墙钟——从进关到收工的真实经过时间，不是「答对多少题」。
 * 反沉迷要管的是占用多久，所以中途发呆、来回换关都算时间。
 * 刷新不清零：battleSessionStart 落在本地存档里，重新打开继续累加；
 * 关闭页面走 pagehide 结算，浏览器崩溃或进程被杀时这一场会漏记（已知局限）。
 * 每日上限防的是「关了再开重新拿 20 分钟」，单场上限防的是一口气打两小时。 */
var BATTLE_IDLE_MS = 30 * 60 * 1000;

function battleSyncTime() {
  var t = todayKey();
  if (state.battleMsDate !== t) {
    state.battleMsToday = 0;
    state.battleMsDate = t;
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
  }
  if (!(state.battleMsToday > 0)) state.battleMsToday = 0;
  /* 有一场没正常收尾：超过闲置上限就当人已经走了，把这一场作废。
     不能按实际间隔全记账——孩子关了页面三小时再打开，会被算成欠了三小时。 */
  if (state.battleSessionStart > 0 && Date.now() - state.battleSessionStart > BATTLE_IDLE_MS) {
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
  }
}
function battleSessionElapsed() {
  var start = state.battleSessionStart || 0;
  return start > 0 ? Math.max(0, Date.now() - start) : 0;
}
function battleOpenSession() {
  if (!(state.battleSessionStart > 0)) {
    state.battleSessionStart = Date.now();
    state.battleSessionStages = 0;
    BATTLE.warn5 = false;
  }
}
/* 收工：把这一场的时长落进今日账本，再清掉进行中的场次 */
function battleCloseSession() {
  if (state.battleSessionStart > 0) {
    state.battleMsToday = (state.battleMsToday || 0) + battleSessionElapsed();
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
    save();
  }
}
/* 还剩多少毫秒可玩：单场与每日两条线取小；null 表示家长把限制关了 */
function battleTimeLeftMs() {
  var left = null;
  var sessionCap = (SCORE.battleSessionMin || 0) * 60000;
  var dailyCap = (SCORE.battleDailyMin || 0) * 60000;
  if (sessionCap > 0) left = sessionCap - battleSessionElapsed();
  if (dailyCap > 0) {
    var d = dailyCap - ((state.battleMsToday || 0) + battleSessionElapsed());
    left = left === null ? d : Math.min(left, d);
  }
  return left;
}
/* 取整到分钟给孩子看；-1 表示不限 */
function battleTimeLeftMin() {
  var ms = battleTimeLeftMs();
  return ms === null ? -1 : Math.max(0, Math.ceil(ms / 60000));
}
function battleTimeBlocked() {
  var ms = battleTimeLeftMs();
  return ms !== null && ms <= 0;
}
/* 今天在战斗里一共待了多久（含正在进行的这一场），给家长页和结算页看 */
function battlePlayedToday(extra) {
  var ms = (state.battleMsToday || 0) + battleSessionElapsed() + (extra || 0);
  return Math.max(0, Math.floor(ms / 60000));
}

/* 进关时定本局倍率：今日额度用完返回 0（仍可练手），同一关重复打逐次衰减。 */function battleRunMult(stage) {
  var key = String(stage);
  var n = (state.battlePlays[key] || 0) + 1;
  state.battlePlays[key] = n;
  if (Math.max(0, BATTLE_TUNING.dailyStarCap - (state.battleDailyStars || 0)) <= 0) return 0;
  var steps = BATTLE_TUNING.replayMult;
  return steps[Math.min(n - 1, steps.length - 1)];
}
function battleComboMult() {
  if (!SCORE.comboBonus) return 1;
  /* 用了提示的这一题不享受连击倍率；不清空已有连击，避免对小孩双重惩罚 */
  var c = BATTLE.spellHinted ? 0 : BATTLE.combo;
  if (c >= BATTLE_TUNING.comboMaxAt) return BATTLE_TUNING.comboCap;
  if (c >= BATTLE_TUNING.comboAt) return BATTLE_TUNING.comboStep;
  return 1;
}
function battleTypeMult() {
  if (BATTLE.qType === "spell") return BATTLE_TUNING.typeSpell;
  if (BATTLE.invert) return BATTLE_TUNING.typeInvert;
  return BATTLE_TUNING.typeChoice;
}
/* 单题星数：题型 × 连击 × 本局倍率，减提示扣分；已掌握的词打折。
   复仇轮只清错词、不发星——否则「答错」反而变成一次额外得分机会。 */
function battleStarGain(isNew, mastered) {
  if (BATTLE.wave === "revenge" || BATTLE.runMult <= 0) return 0;
  var raw = SCORE.base * battleTypeMult() * battleComboMult() + (isNew ? SCORE.newBonus : 0);
  if (mastered) raw *= BATTLE_TUNING.masteredDiscount;
  var hints = BATTLE.spellHinted ? 1 : 0;
  return Math.max(0, Math.round(raw * BATTLE.runMult) - hints * SCORE.hintPenalty);
}
/* 唯一的入账入口：星星按结果结算，练习量与星数脱钩（答对就是练过，失败/退出也认）。 */
function battleCommit(mode) {
  if (BATTLE.committed) return 0;
  BATTLE.committed = true;
  var rate = mode === "win" ? 1 : mode === "fail" ? BATTLE_TUNING.failPayout : BATTLE_TUNING.quitPayout;
  var room = Math.max(0, BATTLE_TUNING.dailyStarCap - (state.battleDailyStars || 0));
  var pay = Math.max(0, Math.min(Math.round(BATTLE.pending * rate), room));
  state.stars += pay;
  state.totalEarned += pay;
  state.dailyStars += pay;
  state.battleDailyStars = (state.battleDailyStars || 0) + pay;
  if (BATTLE.pendingCount > 0) {
    syncDaily();
    state.dailyWords += BATTLE.pendingCount;
    if (SCORE.dailyWord) state.dailyCount += BATTLE.pendingCount;
    state.dailyNew += BATTLE.pendingNew;
    state.dailyBest = Math.max(state.dailyBest, BATTLE.pendingBest);
    if (!state.dailyDone && SCORE.dailyGoal > 0 && state.dailyCount >= SCORE.dailyGoal) state.dailyDone = true;
    touchStreak();
  }
  save();
  battleEl("starCount").textContent = state.stars;
  battleEl("comboCount").textContent = state.combo;
  battleEl("comboPill").classList.toggle("hot", state.combo >= 3);
  renderDailyPill("word");
  renderWrongRank();
  renderAlbum();
  renderRewards();
  return pay;
}
/* ceiling = 全对最多能打掉几格血，保证任何关卡都可通关；后段加血不越过这个上限。 */
/* 敌人血量严格由 need 推出：破甲关每 hitCost 次答对才掉 1 格，血量 = ceil(need / hitCost)。
 * 这样「全对要答几次」和「这一关练几个词」是同一个数，题量不会再被血量偷偷吃掉两题。 */
function battleEnemyMax(conf) {
  var need = conf.need > 0 ? conf.need : Math.max(2, conf.questions - 2);
  var cost = Math.max(1, conf.hitCost || 1);
  return Math.max(1, Math.ceil(need / cost));
}
/* 拼写题按题号固定出现，方便验收，也避免随机把孩子卡在同一类型上。 */
function battleQuestionType(index, total, conf) {
  var rule = conf.spell;
  var spell = false;
  if (rule === "last") spell = index >= total - 2;
  else if (rule === "mix") spell = index % 3 === 2;
  else if (rule === "half") spell = index % 2 === 1;
  else if (rule === "heavy") spell = index % 3 !== 2;
  else if (rule === "boss") spell = index >= total - 3 || index % 4 === 2;
  return spell ? "spell" : "choice";
}
function battleNorm(str) {
  return String(str || "").toLowerCase().replace(/[^a-z']/g, "");
}
function battleSetScene(conf) {
  var field = battleEl("battleField");
  field.className = "battle-field theme-" + conf.theme;
  var scenery = battleEl("battleScenery");
  if (scenery && typeof BATTLE_ART !== "undefined" && BATTLE_ART.scenery[conf.theme]) {
    var svg = BATTLE_ART.scenery[conf.theme];
    scenery.style.backgroundImage = "url(\"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) + "\")";
  } else if (scenery) {
    scenery.style.backgroundImage = "";
  }
  var deco = battleEl("battleDeco");
  deco.innerHTML = "";
  for (var i = 0; i < conf.deco.length; i += 1) {
    var span = document.createElement("i");
    span.className = "deco-" + (i + 1);
    span.textContent = conf.deco[i];
    deco.appendChild(span);
  }
}
/* 把 SVG 角色画进战场。enemyKey 由关卡序号决定，复仇轮固定用 revenge。 */
function battleRenderArt(enemyKey) {
  if (typeof BATTLE_ART === "undefined") return;
  var hero = battleEl("battleHero").querySelector(".fighter-sprite");
  var enemy = battleEl("battleEnemy").querySelector(".fighter-sprite");
  // 主角按换装屋里装备的皮肤取图；名字也跟着换，不然会出现「叫狐狸其实是兔子」
  if (hero) hero.innerHTML = BATTLE_ART.heroSvg(state.skinUse || "fox");
  if (enemy) enemy.innerHTML = BATTLE_ART.svg(enemyKey || "slime");
  var nameEl = battleEl("heroName");
  if (nameEl && typeof SKIN_LIST !== "undefined") {
    var skin = null;
    for (var i = 0; i < SKIN_LIST.length; i += 1) {
      if (SKIN_LIST[i].id === (state.skinUse || "fox")) skin = SKIN_LIST[i];
    }
    nameEl.textContent = skin ? skin.name : "狐狸猎手";
  }
  /* 出场称号：穿精品 / 达成收藏成就时显示。取高逻辑在 shopIdentity 里，
     战斗只读结果，不碰 need / questions / 掉心，红线不受影响。 */
  var tierEl = battleEl("heroTier");
  if (tierEl) {
    var title = typeof shopBattleTitle === "function" ? shopBattleTitle() : "";
    tierEl.textContent = title;
    tierEl.hidden = !title;
  }
}
/* 时间到：不弹一句就关掉，把今天打了什么摊开给孩子看——让「停」有个交代，
   而不是「被告知不能玩了」。数字都取真账，不用编的鼓励话。 */
function battleShowRest() {
  battleCloseSession();
  /* 拦截弹层挂在战斗层里，战斗层不立起来弹层就是 hidden 的子节点——点了像没反应。
     立起来之后用 rest-only 把背后的关卡界面藏掉，只留模糊底 + 卡片。 */
  battleShowLayer();
  battleEl("battleLayer").classList.add("rest-only");
  var rows = [
    ["今天在战斗里", battlePlayedToday() + " 分钟"],
    ["已解锁", "第 " + (state.battleUnlocked || 1) + " 关"],
    ["今日战斗星", (state.battleDailyStars || 0) + " / " + BATTLE_TUNING.dailyStarCap + " ⭐"],
    ["今日进度", state.dailyCount + " / " + SCORE.dailyGoal]
  ];
  var html = "";
  for (var i = 0; i < rows.length; i += 1) {
    html += '<div class="result-row"><span>' + esc(rows[i][0]) + '</span><b>' + esc(rows[i][1]) + "</b></div>";
  }
  battleEl("battleRestStats").innerHTML = html;
  battleEl("battleRest").hidden = false;
}
/* 什么时候该收工：连打 3 关 / 今日星额度用完 / 时间剩 5 分钟以内（含已到点）。
   三条里任意一条成立，结算页就把「今天到这儿」提成主按钮。 */
function battleRestDue() {
  var mins = battleTimeLeftMin();
  var capLeft = Math.max(0, BATTLE_TUNING.dailyStarCap - (state.battleDailyStars || 0));
  return {
    stages: (state.battleSessionStages || 0) >= 3,
    cap: capLeft <= 0,
    time: mins >= 0 && mins <= 5
  };
}
function battleRenderStagePicker() {
  var box = battleEl("battleStagePicker");
  box.innerHTML = "";
  for (var i = 0; i < BATTLE_STAGES.length; i += 1) {
    (function (n, conf) {
      var locked = n + 1 > (state.battleUnlocked || 1);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = locked ? "🔒" : String(n + 1);
      btn.title = locked ? "先通关第 " + n + " 关解锁" : "第 " + (n + 1) + " 关 · " + conf.name + " · " + conf.need + " 词";
      /* 已通关用小金点标记：battleUnlocked 是「最高解锁到第几关」，
         比它小的关卡都已通。纯 CSS 伪元素画点，不引图片资源。 */
      var passed = !locked && n + 1 < (state.battleUnlocked || 1);
      btn.className = "stage-chip" + (n + 1 === BATTLE.stage ? " active" : "") +
        (conf.hitCost > 1 ? " tough" : "") + (locked ? " locked" : "") + (passed ? " passed" : "");
      if (n + 1 === BATTLE_STAGES.length) btn.classList.add("boss");
      btn.disabled = locked;
      btn.addEventListener("click", function () {
        BATTLE.stage = n + 1;
        battleStart();
      });
      box.appendChild(btn);
    })(i, BATTLE_STAGES[i]);
  }
}
function battleStart() {
  if (document.body.classList.contains("gated")) return;
  if (battlePool().length < 4) {
    toast("战斗模式需要至少 4 个带中文释义的词", "oops");
    return;
  }
  battleSyncDaily();
  battleSyncTime();
  /* 时间闸门放在关卡选择之前：到点了连关都选不了，孩子不会先挑好关再被拦下来 */
  if (battleTimeBlocked()) {
    battleShowRest();
    return;
  }
  battleOpenSession();
  state.battleSessionStages = (state.battleSessionStages || 0) + 1;
  if (BATTLE.stage > state.battleUnlocked) BATTLE.stage = state.battleUnlocked;
  if (BATTLE.stage < 1) BATTLE.stage = 1;
  var conf = BATTLE_STAGES[(BATTLE.stage - 1) % BATTLE_STAGES.length];
  var tough = BATTLE.stage > BATTLE_TUNING.earlyStages;
  BATTLE.runMult = battleRunMult(BATTLE.stage);
  BATTLE.active = true;
  BATTLE.resultShown = false;
  BATTLE.locked = false;
  BATTLE.committed = false;
  BATTLE.combo = 0;
  BATTLE.correct = 0;
  BATTLE.wrong = 0;
  BATTLE.earned = 0;
  BATTLE.pending = 0;
  BATTLE.pendingCount = 0;
  BATTLE.pendingNew = 0;
  BATTLE.pendingBest = 0;
  BATTLE.heroMax = tough ? BATTLE_TUNING.heroMaxLate : BATTLE_TUNING.heroMaxEarly;
  BATTLE.heroHp = BATTLE.heroMax;
  /* 皮肤容错：260⭐ 以上的皮肤每关给 1 次免伤（答错不掉心）。
   * 只改掉心分支，不碰 need / questions / enemyMax —— 练词量完全不变。
   * shop.js 不存在时（老产物）退化为 0，不抛错。 */
  BATTLE.petShield = typeof shopShield === "function" ? shopShield(state.skinUse || "fox") : 0;
  BATTLE.shield = BATTLE.petShield;
  BATTLE.revenge = [];
  BATTLE.revengeMisses = {};
  BATTLE.stageConf = conf;
  BATTLE.hitCost = conf.hitCost;
  BATTLE.charge = 0;
  BATTLE.invert = conf.invert;
  BATTLE.optionCount = conf.options;
  BATTLE.enemyName = conf.enemy;
  BATTLE.enemySprite = conf.sprite;
  BATTLE.queue = battlePickWords(conf.questions);
  if (!BATTLE.sessionUsed) BATTLE.sessionUsed = {};
  for (var qi = 0; qi < BATTLE.queue.length; qi += 1) {
    BATTLE.sessionUsed[BATTLE.queue[qi].en.toLowerCase()] = true;
  }
  BATTLE.enemyMax = battleEnemyMax(conf);
  BATTLE.enemyHp = BATTLE.enemyMax;
  BATTLE.wave = "main";
  BATTLE.qIndex = 0;
  BATTLE.qType = "choice";
  BATTLE.spellHinted = false;
  /* 这一题有没有用过提示（不论免费券还是扣星）：券免掉扣星和断连击，但不该免掉「这题不是独立回忆」 */
  BATTLE.hintUsed = false;
  battleShowLayer();
  battleSetScene(conf);
  battleRenderArt(typeof BATTLE_ART !== "undefined" ? BATTLE_ART.enemyKey(BATTLE.stage) : "slime");
  battleEl("battleStageTitle").textContent = "第 " + BATTLE.stage + " 关 · " + conf.name;
  battleEl("battleStageSub").textContent = "「" + conf.skill + "」" + conf.tip + " · 本关 " + conf.need +
    " 词 · " + BATTLE.heroMax + " 颗心" + (BATTLE.petShield ? " + 🛡️ 免伤 " + BATTLE.petShield + " 次" : "");
  battleEl("enemyName").textContent = BATTLE.enemyName;
  battleRenderStagePicker();
  battleRenderHud();
  battleNextQuestion();
  if (BATTLE.runMult <= 0) toast("今天的战斗星星攒满啦，继续打只练手、不再计星", "oops");
  else if (BATTLE.runMult < 1) toast("这一关今天打过了，星星按 " + Math.round(BATTLE.runMult * 100) + "% 计算", "oops");
  /* 5 分钟提醒一场只给一次：提示多了就成了唠叨，孩子会直接无视 */
  var minsLeft = battleTimeLeftMin();
  if (minsLeft >= 0 && minsLeft <= 5 && !BATTLE.warn5) {
    BATTLE.warn5 = true;
    toast("今天还能玩约 " + minsLeft + " 分钟，这一关打完就收工吧", "oops");
  }
}
function battleClose() {
  /* 中途返回：暂存的星星不记账，但练过的题仍计入今日目标与连续天数 */
  if (BATTLE.active && !BATTLE.resultShown) {
    var dropped = BATTLE.pending;
    battleCommit("quit");
    if (dropped > 0) toast("中途退出，本关 " + dropped + " ⭐ 先不入账；练过的词已经记下", "oops");
  }
  BATTLE.active = false;
  BATTLE.resultShown = false;
  BATTLE.locked = false;
  battleEl("battleLayer").hidden = true;
  battleEl("battleLayer").classList.remove("rest-only");
  battleEl("battleResult").hidden = true;
  battleEl("battleRest").hidden = true;
  document.body.classList.remove("battle-open");
  document.body.classList.remove("battle-tilt");
  battleReleaseOrientation();
  battleSetModeActive(false);
  /* 收工才结算这一场的时长：中途返回、刷新都算玩过了 */
  battleCloseSession();
}
/* 换装屋底部「去打一局」：关掉商店直接进战斗，省得孩子还要自己找按钮 */
function battleOpenFromShop() {
  if (typeof BATTLE_STAGES === "undefined") return;
  battleStart();
}
function battleSetupRevenge() {
  if (!BATTLE.revenge.length) {
    battleFinish(true);
    return;
  }
  BATTLE.wave = "revenge";
  BATTLE.qIndex = 0;
  BATTLE.hitCost = 1;
  BATTLE.charge = 0;
  BATTLE.invert = false;
  BATTLE.optionCount = 3;
  BATTLE.qType = "choice";
  BATTLE.spellHinted = false;
  /* 这一题有没有用过提示（不论免费券还是扣星）：券免掉扣星和断连击，但不该免掉「这题不是独立回忆」 */
  BATTLE.hintUsed = false;
  battleSetScene({ theme: "revenge", deco: ["⚡", "👾", "⭐"] });
  battleRenderArt("revenge");
  BATTLE.enemyMax = BATTLE.revenge.length;
  BATTLE.enemyHp = BATTLE.enemyMax;
  BATTLE.enemyName = "错词复仇怪";
  BATTLE.enemySprite = "👾";
  battleEl("battleStageTitle").textContent = "复仇轮 · 把错词打回来";
  battleEl("battleStageSub").textContent = "这些词刚才答错啦，现在再认一次";
  battleEl("enemyName").textContent = BATTLE.enemyName;
  battleRenderHud();
  battleNextQuestion();
}
function battleNextQuestion() {
  if (!BATTLE.active || BATTLE.resultShown) return;
  if (BATTLE.wave === "revenge" && !BATTLE.revenge.length) {
    battleFinish(true);
    return;
  }
  if (BATTLE.qIndex >= BATTLE.queue.length && BATTLE.wave === "main") {
    battleFinish(false);
    return;
  }
  if (BATTLE.wave === "revenge" && BATTLE.qIndex >= BATTLE.revenge.length) BATTLE.qIndex = 0;
  BATTLE.current = BATTLE.wave === "main" ? BATTLE.queue[BATTLE.qIndex] : BATTLE.revenge[BATTLE.qIndex];
  if (!BATTLE.current) {
    battleFinish(BATTLE.wave === "revenge");
    return;
  }
  BATTLE.qType = BATTLE.wave === "main"
    ? battleQuestionType(BATTLE.qIndex, BATTLE.queue.length, BATTLE.stageConf)
    : "choice";
  BATTLE.spellHinted = false;
  /* 这一题有没有用过提示（不论免费券还是扣星）：券免掉扣星和断连击，但不该免掉「这题不是独立回忆」 */
  BATTLE.hintUsed = false;
  BATTLE.options = battleMakeOptions(BATTLE.current);
  BATTLE.locked = false;
  battleRenderQuestion();
}
/* 干扰项不再全库随机：词表按单元顺序录入，相邻词属同一语义场，
   靠「这个词明显不搭」排除就失效了，孩子得真认得才算答对。
   后段关卡邻近比例更高；近邻凑不够时再用全库补齐，保证选项数不变。 [假设] 词表顺序=单元顺序 */
function battleMakeOptions(word) {
  var field = BATTLE.invert ? "en" : "zh";
  var right = word[field];
  var out = [right];
  var seen = {};
  seen[right] = true;
  var pool = battlePool();
  var at = -1;
  for (var k = 0; k < pool.length; k += 1) {
    if (pool[k].en === word.en) { at = k; break; }
  }
  var tough = BATTLE.stage > BATTLE_TUNING.earlyStages;
  var ratio = tough ? BATTLE_TUNING.nearRatioLate : BATTLE_TUNING.nearRatioEarly;
  var nearNeed = Math.round((BATTLE.optionCount - 1) * ratio);
  var near = [];
  var nearSeen = {};
  nearSeen[right] = true;
  if (at >= 0) {
    var w = BATTLE_TUNING.nearWindow;
    for (var p = Math.max(0, at - w); p <= Math.min(pool.length - 1, at + w); p += 1) {
      if (p === at) continue;
      var v = pool[p][field];
      if (v && !nearSeen[v]) { nearSeen[v] = true; near.push(v); }
    }
  }
  near = shuffle(near);
  for (var m = 0; m < near.length && out.length - 1 < nearNeed; m += 1) {
    if (seen[near[m]]) continue;
    seen[near[m]] = true;
    out.push(near[m]);
  }
  var rest = shuffle(pool.slice());
  for (var i = 0; i < rest.length && out.length < BATTLE.optionCount; i += 1) {
    var value = rest[i][field];
    if (!value || seen[value]) continue;
    seen[value] = true;
    out.push(value);
  }
  return shuffle(out);
}
function battleRenderHud() {
  battleEl("heroHpText").textContent = BATTLE.heroHp + "/" + BATTLE.heroMax;
  /* 盾要一直看得见，否则孩子不知道买来的东西还在不在 */
  var shieldEl = battleEl("heroShield");
  if (shieldEl) {
    shieldEl.hidden = !BATTLE.shield;
    shieldEl.textContent = "🛡️" + (BATTLE.shield > 1 ? "×" + BATTLE.shield : "");
    shieldEl.title = "皮肤免伤：还能挡 " + BATTLE.shield + " 次，答错一次不掉心";
  }
  battleEl("enemyHpText").textContent = BATTLE.enemyHp + "/" + BATTLE.enemyMax;
  battleEl("heroHpFill").style.width = Math.max(0, BATTLE.heroHp / BATTLE.heroMax * 100) + "%";
  battleEl("enemyHpFill").style.width = Math.max(0, BATTLE.enemyHp / BATTLE.enemyMax * 100) + "%";
  /* 血量只增不减的场合（开新关、治疗、复盘回到满血）清掉拖尾，别留旧色块 */
  var hTrail = battleEl("heroHpTrail");
  var eTrail = battleEl("enemyHpTrail");
  if (hTrail && !hTrail.classList.contains("running")) hTrail.style.width = Math.max(0, BATTLE.heroHp / BATTLE.heroMax * 100) + "%";
  if (eTrail && !eTrail.classList.contains("running")) eTrail.style.width = Math.max(0, BATTLE.enemyHp / BATTLE.enemyMax * 100) + "%";
  /* 顶部只显示本关暂存，结算后才写进总星数——孩子能看见攒了多少，但拿不走未结算的 */
  battleEl("battleStars").textContent = BATTLE.pending;
  battleEl("battleWaveLabel").textContent = BATTLE.wave === "revenge" ? "🔥 错词复仇" : "⚔️ 普通波次";
  var skill = BATTLE.wave === "revenge" ? "复仇" : BATTLE.stageConf.skill;
  if (BATTLE.hitCost > 1 && BATTLE.wave !== "revenge") skill += " " + BATTLE.charge + "/" + BATTLE.hitCost;
  battleEl("battleSkill").textContent = skill;
  var capEl = battleEl("battleDailyCap");
  if (capEl) {
    var left = Math.max(0, BATTLE_TUNING.dailyStarCap - (state.battleDailyStars || 0));
    var capText = left <= 0 ? "今日已满 · 只练手" : "今日还能攒 " + left + "⭐";
    /* 时间也挂在同一行：孩子只需要看一个地方就知道「还能玩多久 / 还能赚多少」 */
    var minsLeft = battleTimeLeftMin();
    if (minsLeft >= 0) capText += minsLeft <= 0 ? " · 时间到" : " · 还能玩 " + minsLeft + " 分钟";
    capEl.textContent = capText;
    capEl.classList.toggle("full", left <= 0);
    capEl.classList.toggle("urgent", minsLeft >= 0 && minsLeft <= 5);
  }
}
function battleRenderQuestion() {
  var word = BATTLE.current;
  var isSpell = BATTLE.qType === "spell";
  battleEl("battleType").textContent = isSpell ? "⌨️ 拼写题" : "☝️ 选择题";
  battleEl("battleType").classList.toggle("spell", isSpell);
  battleEl("battlePrompt").textContent = isSpell
    ? "看中文，把英文单词拼出来"
    : BATTLE.invert ? "选出正确的英文" : "这个单词是什么意思？";
  battleEl("battleWord").textContent = isSpell || BATTLE.invert ? word.zh : word.en;
  /* 分母用 need（要答对的次数）而不是队列长度：队列 = need + 容错额度，
   * 显示队列长度会让孩子以为「还有 8 题」，其实答对 5 次就打完了。 */
  var needTotal = BATTLE.stageConf && BATTLE.stageConf.need ? BATTLE.stageConf.need : BATTLE.queue.length;
  battleEl("battleQuestionCount").textContent = BATTLE.wave === "main"
    ? "第 " + Math.min(BATTLE.qIndex + 1, needTotal) + " / " + needTotal + " 词"
    : "复仇 " + (BATTLE.qIndex + 1) + " / " + BATTLE.revenge.length;
  battleEl("battleFeedback").textContent = "";
  battleEl("battleFeedback").className = "battle-feedback";
  var box = battleEl("battleOptions");
  var spellBox = battleEl("battleSpell");
  box.hidden = isSpell;
  spellBox.hidden = !isSpell;
  if (isSpell) {
    var input = battleEl("battleSpellInput");
    input.value = "";
    input.disabled = false;
    battleEl("battleSpellSubmit").disabled = false;
    battleEl("battleSpellHintBtn").disabled = false;
    var hintTickets = (state.items && state.items.hint) || 0;
    battleEl("battleSpellHintBtn").textContent = hintTickets > 0 ? "💡 给点提示（券 " + hintTickets + "）" : "💡 给点提示";
    battleEl("battleSpellHint").textContent = hintTickets > 0
      ? "想不起来？点提示会用掉 1 张提示券，不扣星、也不断连击"
      : "想不起来？点提示扣 " + SCORE.hintPenalty + " ⭐，这一题也不算连击";
    setTimeout(function () {
      if (BATTLE.active && BATTLE.qType === "spell") input.focus();
    }, 60);
  } else {
    box.innerHTML = "";
    box.className = "battle-options" + (BATTLE.options.length === 4 ? " four" : "");
    for (var i = 0; i < BATTLE.options.length; i += 1) {
      (function (value, index) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "battle-option";
        btn.setAttribute("data-answer", value);
        btn.innerHTML = "<span>" + (index + 1) + "</span>" + esc(value);
        btn.addEventListener("click", function () { battleAnswer(value); });
        box.appendChild(btn);
      })(BATTLE.options[i], i);
    }
  }
  battleRenderHud();
}
function battleMarkCorrect() {
  var word = BATTLE.current;
  var key = word.en.toLowerCase();
  var rec = state.caught[key] || { times: 0, lastRound: -20, misses: 0 };
  var isNew = !rec.times;
  var mastered = (rec.times || 0) >= BATTLE_TUNING.masteredAt;
  state.caught[key] = rec;
  /* 记忆曲线记账必须在 times 自增之前（原因见 game.js check() 里的同名注释）：
     memNote 会触发按 times 推算 box 的懒迁移，先自增就等于把新词当成练过 1 次的词。
     判定口径跟上面的星星一致，但多认一个 hintUsed：
     - 选择/反选题：没提示，选项题本身就是这道题的检索任务，算独立回忆
     - 拼写题用了提示（扣星或券）：hintUsed = true，维持等级不升
   —— 2026-12-04 改：原来看 spellHinted，用券时它是 false，等于「花 30 星买一次升盒」，
      把记忆等级变成了可购买的东西。券的语义是免罚，不是免学。 */
  if (typeof memNote === "function") memNote(key, true, !BATTLE.spellHinted && !BATTLE.hintUsed);
  rec.times += 1;
  rec.lastRound = state.round;
  rec.misses = Math.max(0, (rec.misses || 0) - 1);
  rec.skips = 0;
  state.combo = BATTLE.combo;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  var gain = battleStarGain(isNew, mastered);
  BATTLE.earned += gain;
  BATTLE.pending += gain;
  BATTLE.pendingCount += 1;
  if (isNew) BATTLE.pendingNew += 1;
  BATTLE.pendingBest = Math.max(BATTLE.pendingBest, BATTLE.combo);
  /* 学习记录即时落盘；星星只留在 BATTLE.pending，结算/退出时由 battleCommit 入账 */
  save();
  battleEl("comboCount").textContent = state.combo;
  battleEl("comboPill").classList.toggle("hot", state.combo >= 3);
  renderWrongRank();
  renderAlbum();
  return gain;
}
function battleMarkWrong() {
  var word = BATTLE.current;
  var key = word.en.toLowerCase();
  var rec = state.caught[key] || { times: 0, lastRound: -20, misses: 0 };
  rec.misses = (rec.misses || 0) + 1;
  rec.lastRound = Math.max(-20, state.round - 4);
  state.caught[key] = rec;
  /* 答错归零重排。复仇轮里立刻再考一次是「即时复习」，
     间隔复习管的是「明天、四天后还记不记得」，两者互补不冲突。 */
  if (typeof memNote === "function") memNote(key, false, false);
  state.combo = 0;
  var lost = 0;
  /* 家长设的扣分从本关暂存里扣，不碰关外余额，也不会出现「越错越欠」 */
  if (SCORE.wrongPenalty > 0 && BATTLE.pending > 0) {
    lost = Math.min(SCORE.wrongPenalty, BATTLE.pending);
    BATTLE.pending -= lost;
    BATTLE.earned = Math.max(0, BATTLE.earned - lost);
  }
  if (BATTLE.wave === "main") {
    var exists = false;
    for (var i = 0; i < BATTLE.revenge.length; i += 1) {
      if (BATTLE.revenge[i].en.toLowerCase() === key) exists = true;
    }
    if (!exists) BATTLE.revenge.push(word);
  } else {
    BATTLE.revengeMisses[key] = (BATTLE.revengeMisses[key] || 0) + 1;
  }
  save();
  battleEl("starCount").textContent = state.stars;
  battleEl("comboCount").textContent = 0;
  battleEl("comboPill").classList.remove("hot");
  renderDailyPill("word");
  renderWrongRank();
  return lost;
}
function battleMood(target, mood) {
  var svg = target && target.querySelector(".art-svg");
  if (!svg) return;
  svg.classList.remove("mood-attack", "mood-hurt");
  if (mood) svg.classList.add("mood-" + mood);
}
/* 血条拖尾：视觉收据，只读 before/after 两个快照，绝不写回 BATTLE。
   主血条由 battleRenderHud() 立刻缩短；拖尾条停在旧血量 140ms 后
   用 550ms 追到新血量，给孩子眼睛一个「掉了多少」的缓冲。
   加血、重置、未掉血时把拖尾收掉，避免残留旧色块。 */
var HP_TRAIL_TIMERS = {};
function battleHpTrail(who, before, after) {
  var el = battleEl(who === "hero" ? "heroHpTrail" : "enemyHpTrail");
  if (!el) return;
  if (HP_TRAIL_TIMERS[who]) { clearTimeout(HP_TRAIL_TIMERS[who]); HP_TRAIL_TIMERS[who] = null; }
  var max = who === "hero" ? BATTLE.heroMax : BATTLE.enemyMax;
  if (after >= before || !max) {
    el.className = "hp-trail";
    return;
  }
  var from = Math.max(0, Math.min(100, before / max * 100));
  var to = Math.max(0, Math.min(100, after / max * 100));
  /* 先无过渡地摆到旧血量 → 强制回流 → 再挂上带延迟的过渡追到新血量，
     顺序反了会跳过 140ms 延迟直接动画。 */
  el.className = "hp-trail";
  el.style.width = from + "%";
  void el.offsetWidth;
  el.className = "hp-trail running";
  void el.offsetWidth;
  el.style.width = to + "%";
  HP_TRAIL_TIMERS[who] = setTimeout(function () {
    el.className = "hp-trail";
    HP_TRAIL_TIMERS[who] = null;
  }, 760);
}
/* 打击感覆盖层：只做视觉反馈，不碰伤害/题量/星星/BATTLE 任何数值。
   fx 四档：hit=真掉血（顿帧+闪光+冲击环+8粒子+震屏）、
   charge=蓄力（轻粒子）、guard=免伤（盾光，不震）、hurt=孩子掉心（冷红轻震不闪白）。
   全部用 class 开关 + CSS 动画，动画结束自动退回，不建常驻 DOM、不留定时器堆积。 */
function battleFx(fx, side) {
  /* 音效层：和视觉同档位一起触发。sfx() 内部会查静音开关，这里不用再判断。
     打击音延后 55ms：让 battleAnswer 随后那声 ok/combo 答题音先立住，
     听觉上是「叮（答对）→ 唰（砍中）」两层，不是糊成一团。
     打击音短而轻、音量低于答题音，只做动作层，不盖掉对错确认。 */
  if (fx) {
    setTimeout(function () {
      if (fx === "hit") sfx("hit");
      else if (fx === "charge") sfx("charge");
      else if (fx === "guard") sfx("guard");
      else if (fx === "hurt") sfx("hurt");
    }, 55);
  }
  var field = battleEl("battleField");
  var fxEl = battleEl("battleFx");
  if (!field || !fxEl) return;
  var flash = battleEl("fxFlash");
  var ring = battleEl("fxRing");
  var burst = battleEl("fxBurst");
  var combo = battleEl("comboBurst");
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* 侧别：攻击敌人=右侧，受击=左侧。冲击环与粒子落在对应角色脚下 */
  fxEl.className = "battle-fx at-" + (side === "hero" ? "hero" : "enemy");
  /* 重置三件套，强制回流后重放，连击时才能次次看到 */
  flash.className = "fx-flash";
  ring.className = "fx-ring";
  burst.innerHTML = "";
  void fxEl.offsetWidth;

  if (fx === "hit") {
    if (!reduced) {
      flash.className = "fx-flash on";
      ring.className = "fx-ring on";
      field.classList.add("shake");
      setTimeout(function () { field.classList.remove("shake"); }, 200);
    }
    var colors = ["brand", "hud", "gold"];
    for (var i = 0; i < 8; i += 1) {
      var p = document.createElement("i");
      p.className = "fx-p " + colors[i % colors.length] + " p" + i;
      burst.appendChild(p);
    }
    burst.className = "fx-burst on";
  } else if (fx === "charge") {
    for (var c = 0; c < 3; c += 1) {
      var q = document.createElement("i");
      q.className = "fx-p hud small p" + (c + 2);
      burst.appendChild(q);
    }
    burst.className = "fx-burst on soft";
  } else if (fx === "guard") {
    if (!reduced) {
      flash.className = "fx-flash guard on";
      ring.className = "fx-ring guard on";
    }
  } else if (fx === "hurt") {
    if (!reduced) {
      field.classList.add("shake-hurt");
      setTimeout(function () { field.classList.remove("shake-hurt"); }, 220);
    }
  }
  setTimeout(function () {
    flash.className = "fx-flash";
    ring.className = "fx-ring";
    burst.className = "fx-burst";
    burst.innerHTML = "";
  }, 620);
}
/* 连击里程碑播报：只在 3 / 5 / 10 的整数点触发，纯庆祝不改数值 */
function battleComboFx(n) {
  var el = battleEl("comboBurst");
  if (!el) return;
  var show = n === 3 || n === 5 || n === 10 || (n > 10 && n % 10 === 0);
  if (!show) return;
  var label = n >= 10 ? "COMBO ×" + n + "  🔥🔥" : "COMBO ×" + n + "  🔥";
  el.textContent = label;
  el.className = "combo-burst show" + (n >= 10 ? " hot" : "");
  setTimeout(function () { el.className = "combo-burst"; }, 900);
}
function battleAnimate(actor, cls, text, fx) {
  var target = actor === "hero" ? battleEl("battleHero") : battleEl("battleEnemy");
  target.classList.remove(cls);
  void target.offsetWidth;
  target.classList.add(cls);
  battleMood(target, "attack");
  var other = actor === "hero" ? battleEl("battleEnemy") : battleEl("battleHero");
  other.classList.remove("hit");
  void other.offsetWidth;
  other.classList.add("hit");
  battleMood(other, "hurt");
  setTimeout(function () {
    target.classList.remove(cls);
    other.classList.remove("hit");
    battleMood(target, "");
    battleMood(other, "");
  }, 520);
  var float = battleEl("battleFloat");
  float.textContent = text;
  float.className = "battle-float show " + (actor === "hero" ? "damage-enemy" : "damage-hero");
  setTimeout(function () { float.className = "battle-float"; }, 700);
  if (fx) battleFx(fx, actor === "hero" ? "enemy" : "hero");
}
function battleGainText(gain) {
  if (BATTLE.wave === "revenge") return "复仇轮只记词、不计星";
  if (BATTLE.runMult <= 0) return "今日额度已满，只练手";
  return "+" + gain + "⭐（结算入账）";
}
function battleAnswer(value, isSpellQuestion) {
  if (!BATTLE.active || BATTLE.locked || BATTLE.resultShown) return;
  BATTLE.locked = true;
  isSpellQuestion = !!isSpellQuestion;
  var answerField = BATTLE.invert ? "en" : "zh";
  var correct = isSpellQuestion
    ? battleNorm(value) === battleNorm(BATTLE.current.en)
    : value === BATTLE.current[answerField];
  var buttons = battleEl("battleOptions").querySelectorAll(".battle-option");
  for (var i = 0; i < buttons.length; i += 1) {
    buttons[i].disabled = true;
    if (buttons[i].getAttribute("data-answer") === BATTLE.current[answerField]) buttons[i].classList.add("right");
    if (buttons[i].getAttribute("data-answer") === value && !correct) buttons[i].classList.add("wrong");
  }
  if (isSpellQuestion) {
    battleEl("battleSpellInput").disabled = true;
    battleEl("battleSpellSubmit").disabled = true;
    battleEl("battleSpellHintBtn").disabled = true;
  }
  var feedback = battleEl("battleFeedback");
  if (correct) {
    BATTLE.combo += 1;
    BATTLE.correct += 1;
    BATTLE.charge += 1;
    var damage = 0;
    var enemyHpBefore = BATTLE.enemyHp;
    if (BATTLE.wave === "revenge" || BATTLE.charge >= BATTLE.hitCost) {
      damage = 1;
      BATTLE.enemyHp = Math.max(0, BATTLE.enemyHp - 1);
      BATTLE.charge = 0;
    }
    if (damage) battleHpTrail("enemy", enemyHpBefore, BATTLE.enemyHp);
    var gain = battleMarkCorrect();
    battleAnimate("hero", "attack", damage ? "-1" : "蓄力", damage ? "hit" : "charge");
    battleComboFx(BATTLE.combo);
    var gainText = battleGainText(gain);
    var hitText = isSpellQuestion
      ? "拼写正确！" + BATTLE.current.en + " = " + BATTLE.current.zh + "  " + gainText
      : damage
        ? "答对啦！" + BATTLE.current.en + " = " + BATTLE.current.zh + "  " + gainText
        : "破甲 +1，再答对 " + (BATTLE.hitCost - BATTLE.charge) + " 次才能造成伤害  " + gainText;
    feedback.textContent = hitText;
    feedback.className = "battle-feedback good";
    sfx(BATTLE.combo >= 3 ? "combo" : "ok");
    speak(BATTLE.current.en);
    if (BATTLE.wave === "main") {
      BATTLE.qIndex += 1;
    } else {
      var key = BATTLE.current.en.toLowerCase();
      for (var r = BATTLE.revenge.length - 1; r >= 0; r -= 1) {
        if (BATTLE.revenge[r].en.toLowerCase() === key) BATTLE.revenge.splice(r, 1);
      }
      if (BATTLE.qIndex >= BATTLE.revenge.length) BATTLE.qIndex = 0;
    }
  } else {
    BATTLE.combo = 0;
    BATTLE.charge = 0;
    BATTLE.wrong += 1;
    /* 皮肤免伤：有盾先破盾。盾只挡「掉心」，错词照记、照进复仇轮、照扣星，
     * 所以它降低的是中途阵亡、不是练习强度。 */
    var shielded = false;
    var heroHpBefore = BATTLE.heroHp;
    if (BATTLE.shield > 0) {
      BATTLE.shield -= 1;
      shielded = true;
    } else {
      BATTLE.heroHp = Math.max(0, BATTLE.heroHp - 1);
    }
    /* 盾挡下时不掉心，不触发拖尾——避免孩子误以为还是挨了打 */
    if (!shielded) battleHpTrail("hero", heroHpBefore, BATTLE.heroHp);
    var lost = battleMarkWrong();
    battleAnimate("enemy", "attack", shielded ? "🛡️ 挡住了" : "-1 ❤️", shielded ? "guard" : "hurt");
    feedback.textContent = isSpellQuestion
      ? "正确拼写是 " + BATTLE.current.en + "（" + BATTLE.current.zh + "）。" + (BATTLE.wave === "main" ? "这个词进入复仇轮！" : "再记一次。") + (lost ? " -" + lost + "⭐" : "")
      : "正确答案是 " + BATTLE.current.en + " = " + BATTLE.current.zh + "。" + (BATTLE.wave === "main" ? "这个词进入复仇轮！" : "再记一次，下次一定能认出来。") + (lost ? " -" + lost + "⭐" : "");
    feedback.className = "battle-feedback bad";
    /* 免伤要把「这次没掉心」讲出来，否则孩子以为盾是隐形的、白买了 */
    if (shielded) feedback.textContent += " 🛡️ 挡下了这次掉心！";
    sfx("no");
    if (BATTLE.wave === "main") {
      BATTLE.qIndex += 1;
    } else {
      var missKey = BATTLE.current.en.toLowerCase();
      if ((BATTLE.revengeMisses[missKey] || 0) >= 2) {
        for (var j = BATTLE.revenge.length - 1; j >= 0; j -= 1) {
          if (BATTLE.revenge[j].en.toLowerCase() === missKey) BATTLE.revenge.splice(j, 1);
        }
        if (BATTLE.qIndex >= BATTLE.revenge.length) BATTLE.qIndex = 0;
      } else {
        BATTLE.qIndex += 1;
      }
    }
  }
  battleRenderHud();
  setTimeout(function () {
    if (!BATTLE.active || BATTLE.resultShown) return;
    if (BATTLE.heroHp <= 0) {
      battleFinish(false);
      return;
    }
    if (BATTLE.wave === "main" && BATTLE.enemyHp <= 0) {
      battleSetupRevenge();
      return;
    }
    if (BATTLE.wave === "revenge" && !BATTLE.revenge.length) {
      battleFinish(true);
      return;
    }
    battleNextQuestion();
  }, 950);
}
function battleSpellAnswer() {
  if (!BATTLE.active || BATTLE.locked || BATTLE.qType !== "spell") return;
  if (!battleEl("battleRotate").hidden) return;
  var input = battleEl("battleSpellInput");
  var typed = String(input.value || "").trim();
  if (!typed) {
    toast("先写出英文单词再攻击", "oops");
    input.focus();
    return;
  }
  battleAnswer(typed, true);
}
function battleSpellHint() {
  if (!BATTLE.active || BATTLE.locked || BATTLE.qType !== "spell") return;
  var en = BATTLE.current.en;
  /* 有提示券就用券：免掉扣星和断连击。券要立刻落盘，否则刷新页面等于白嫖一张 */
  var free = !!(state.items && state.items.hint > 0);
  if (free) {
    state.items.hint -= 1;
    if (typeof save === "function") save();
  }
  BATTLE.spellHinted = !free;
  /* 券只免「扣星 + 断连击」，不免「这题算不算独立回忆」：
   * 否则 30 星就能买一次记忆升级，复习间隔被买高，曲线量到的不再是「记住了没有」。 */
  BATTLE.hintUsed = true;
  battleEl("battleSpellHint").textContent = "提示：首字母 " + en.charAt(0) + "，共 " + en.length + " 个字母 · " +
    (free
      ? "用掉 1 张提示券（还剩 " + state.items.hint + " 张），本题不扣星、不断连击，但不计入记忆等级"
      : "本题 -" + SCORE.hintPenalty + "⭐，连击不加倍，不计入记忆等级");
  battleEl("battleSpellHintBtn").disabled = true;
  sfx("ok");
}
function battleFinish(win) {
  if (BATTLE.resultShown) return;
  var payout = battleCommit(win ? "win" : "fail");
  BATTLE.resultShown = true;
  BATTLE.active = false;
  BATTLE.locked = true;
  if (win) {
    var next = Math.min(BATTLE_STAGES.length, BATTLE.stage + 1);
    if (next > (state.battleUnlocked || 1)) {
      state.battleUnlocked = next;
      save();
    }
    /* 结算页背后的关卡条也要立刻解锁，别等下一局开始才刷新 */
    battleRenderStagePicker();
  }
  var pct = Math.round(BATTLE_TUNING.failPayout * 100);
  battleEl("battleResultEmoji").textContent = win ? "🏆" : "🛡️️";
  battleEl("battleResultTitle").textContent = win ? "关卡完成！" : "先撤回营地";
  /* 长关（Boss 18 词）一局就能吃满当日额度，暂存会明显大于实发；把差额说清楚，别让孩子以为星星丢了 */
  var wasted = Math.max(0, BATTLE.pending - payout);
  var capNote = wasted > 0
    ? "（今日额度已满，超出的 " + wasted + " ⭐ 不再计入，明天再来）"
    : "";
  if (win) {
    battleEl("battleResultText").textContent = BATTLE.wave === "revenge"
      ? "错词也打回来了，已解锁到第 " + (state.battleUnlocked || 1) + " 关。" + payout + " 颗星星入账。" + capNote
      : "敌人被击败，" + payout + " 颗星星已经入账。" + capNote;
  } else {
    battleEl("battleResultText").textContent = BATTLE.heroHp <= 0
      ? "生命值用完了，本关按 " + pct + "% 结算 " + payout + " ⭐。答错的词已经记下。"
      : "敌人还剩 " + BATTLE.enemyHp + " 格血，本关按 " + pct + "% 结算 " + payout + " ⭐。再试一次吧。";
  }
  var rows = [
    ["关卡", "第 " + BATTLE.stage + " 关 · " + BATTLE.stageConf.name],
    ["答对", BATTLE.correct + " 题"],
    ["答错", BATTLE.wrong + " 题"],
    ["本关暂存", BATTLE.pending + " ⭐"],
    ["实际入账", payout + " ⭐" + (win ? "" : "（未通关打折）")],
    ["今日战斗星", (state.battleDailyStars || 0) + " / " + BATTLE_TUNING.dailyStarCap + " ⭐"],
    ["已解锁", "第 " + (state.battleUnlocked || 1) + " 关"],
    ["今日进度", state.dailyCount + " / " + SCORE.dailyGoal]
  ];
  if (state.dailyDone) rows.push(["今日目标", "已完成 🎉"]);
  rows.push(["今日已玩", battlePlayedToday() + " 分钟"]);
  var html = "";
  for (var i = 0; i < rows.length; i += 1) {
    html += '<div class="result-row"><span>' + esc(rows[i][0]) + '</span><b>' + esc(rows[i][1]) + "</b></div>";
  }
  battleEl("battleResultStats").innerHTML = html;
  /* 该收工时把「今天到这儿」提成主按钮、「再来一关」降成旁边的弱按钮。
     不剥夺继续的权利（硬闸门才管那个），只是不再主动勾着孩子往下走——
     孩子会点视觉上最重的那个，这是默认选项效应，比任何积分惩罚都管用。 */
  var due = battleRestDue();
  var shouldRest = due.stages || due.cap || due.time;
  var againEl = battleEl("battleAgain");
  var exitEl = battleEl("battleExit");
  againEl.textContent = win ? (shouldRest ? "还想再打一关" : "再打一关") : "再试一次";
  exitEl.textContent = shouldRest ? "今天到这儿" : "返回单词猎手";
  againEl.className = shouldRest ? "ghost" : "primary";
  exitEl.className = shouldRest ? "primary" : "ghost";
  againEl.style.order = shouldRest ? "2" : "1";
  exitEl.style.order = shouldRest ? "1" : "2";
  if (shouldRest) {
    var why = due.stages
      ? "已经连打 " + (state.battleSessionStages || 0) + " 关"
      : (due.cap ? "今天的星星攒满了" : "快到今天的游戏时间上限了");
    battleEl("battleResultText").textContent += " " + why + "，今天到这儿正好。";
  }
  battleEl("battleResult").hidden = false;
  battleSetModeActive(true);
  if (win) sfx("combo");
}

battleEl("battleBack").addEventListener("click", battleClose);
battleEl("battleExit").addEventListener("click", battleClose);
battleEl("battleRestExit").addEventListener("click", battleClose);
/* 关页面 / 切走也算收工：不结算的话，刷一次页面就等于白拿一段时长 */
window.addEventListener("pagehide", function () {
  if (state.battleSessionStart > 0) battleCloseSession();
});
battleEl("battleAgain").addEventListener("click", function () {
  if (BATTLE.heroHp > 0 && BATTLE.enemyHp <= 0) {
    BATTLE.stage = BATTLE.stage % BATTLE_STAGES.length + 1;
  }
  battleStart();
});
battleEl("battleListen").addEventListener("click", function () {
  if (BATTLE.current) speak(BATTLE.current.en);
});
battleEl("battleSpellSubmit").addEventListener("click", battleSpellAnswer);
battleEl("battleSpellHintBtn").addEventListener("click", battleSpellHint);
battleEl("battleSpellInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    battleSpellAnswer();
  }
});
document.addEventListener("keydown", function (e) {
  if (!BATTLE.active || BATTLE.locked || BATTLE.resultShown || BATTLE.qType === "spell") return;
  if (!battleEl("battleRotate").hidden) return;
  var max = BATTLE.options.length;
  if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
    var index = Number(e.key) - 1;
    if (index < max && BATTLE.options[index]) battleAnswer(BATTLE.options[index]);
  }
});
/* 转屏 / 改窗口大小都要重新判断是否该挡竖屏提示 */
window.addEventListener("resize", function () {
  if (BATTLE.active) battleSyncOrientation();
});
window.addEventListener("orientationchange", function () {
  setTimeout(function () {
    if (BATTLE.active) battleSyncOrientation();
  }, 160);
});
