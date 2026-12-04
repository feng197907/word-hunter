/* 游戏状态、出题、渲染与计分 */
var state = {
  stars: 0,
  combo: 0,
  bestCombo: 0,
  // 连续天数：只要当天答对过一题就算来过；断了只归 1，不扣星星
  streak: 0,
  bestStreak: 0,
  streakDate: "",
  caught: {},
  round: 0,
  idx: -1,
  picked: [],
  hintCount: 0,
  // 出题两段式：新词先认读（recognize），再进拼写（spell）
  stage: "spell",
  recogOpts: [],
  recogTries: 0,
  wrongOnce: false,
  // 同一题错到第 3 次就直接给答案，别让孩子在一个词上耗到烦
  wrongCount: 0,
  warmupOrder: [],
  badPos: -1,
  hintMsg: "",
  dailyCount: 0,
  dailyDate: "",
  dailyDone: false,
  dailyWords: 0,
  dailySentences: 0,
  dailyRead: 0,
  dailyStars: 0,
  dailyNew: 0,
  dailyBest: 0,
  // 练习模式的今日发星额度：战斗有 60 星/天上限，练习原来没有，6 星/题可以无限刷，
  // 结果是「刷练习」比「打关卡」快 6 倍，关卡和换装的价格体系都被绕过。
  // 单独一个字段，不和战斗额度共用：两者顺序不同，共用会让谁先玩谁占满。
  practiceStars: 0,
  practiceDate: "",
  dailyPushed: "",
  locked: false,
  redeems: [],
  totalEarned: 0,
  mode: "word",
  kind: "word",
  sentenceIdx: -1,
  skipWarmup: false,
  book: "4上",
  caughtByBook: {},
  // 今日任务：家长勾选的清单，孩子一题一题做完
  taskMode: false,
  taskQueue: [],
  taskDone: [],
  taskTotalCount: 0,
  taskDate: "",
  taskFinishedDate: "",
  taskFinishedAt: 0,
  /* 孩子手动把「今日任务已完成」那条点掉的日期。和 taskDate 相同就整天不再出现，
     第二天 taskDate 变了自然失效 —— 不靠定时器，也不再多存一个时间戳 */
  taskBannerOff: "",
  taskSkipUsed: [],
  // 阅读闯关：readDone 记已读完的篇目，readRedo 记答错过、下次该重读的篇目
  readDone: {},
  readRedo: {},
  /* 这篇的星星已经发过了。和 readDone 分开：readDone 记「读完」，readPaid 记「给过星」。
     只用 readDone 判重读会被「答一题就退出」绕过 —— 星星已发，但篇目还没算读完。 */
  readPaid: {},
  savedAt: 0,
  // 战斗：解锁到第几关 / 今日已发星额度 / 额度所属日期 / 今日各关打过几次（防重开刷分）
  battleUnlocked: 1,
  battleDailyStars: 0,
  battleDailyDate: "",
  battlePlays: {},
  // 游戏时间账本：battleMsToday 今天已玩毫秒 / battleMsDate 所属日期 /
  // battleSessionStart 本场开始时间戳（0 表示没有进行中的一场）/ battleSessionStages 本场已打几关
  battleMsToday: 0,
  battleMsDate: "",
  battleSessionStart: 0,
  battleSessionStages: 0,
  // 换装：已拥有的皮肤（id → {at,price}）、当前装备、道具数量、累计花在皮肤上的星
  // 注意：这几个字段必须同时写进 game.js 和 parent.js 的 save 白名单，漏一处就会「家长页存一下皮肤全没了」
  skins: {},
  skinUse: "fox",
  skinSpent: 0,
  items: {},
  // 错词特训：只练"还欠着错"的那几个词，不落盘（刷新就退出，避免卡在一个打不完的队列里）
  // drillKind 区分这一轮从哪来："wrong" = 错词特训，"memory" = 到期复习。
  // 两者共用同一套队列机制（出题、跳过、结算），只在奖励和文案上分开，
  // 所以这个字段也不落盘 —— 刷新就退出，跟 drillMode 一个待遇
  drillMode: false,
  drillKind: "wrong",
  drillQueue: [],
  drillDone: 0,
  drillTotal: 0
};
function load() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    state.stars = data.stars || 0;
    state.bestCombo = data.bestCombo || 0;
    state.streak = data.streak || 0;
    state.bestStreak = data.bestStreak || 0;
    state.streakDate = data.streakDate || "";
    state.savedAt = data.savedAt || 0;
    state.battleUnlocked = data.battleUnlocked || 1;
    state.battleDailyStars = data.battleDailyStars || 0;
    state.battleDailyDate = data.battleDailyDate || "";
    state.battlePlays = data.battlePlays && typeof data.battlePlays === "object" ? data.battlePlays : {};
    state.battleMsToday = data.battleMsToday > 0 ? data.battleMsToday : 0;
    state.battleMsDate = data.battleMsDate || "";
    state.battleSessionStart = data.battleSessionStart > 0 ? data.battleSessionStart : 0;
    state.battleSessionStages = data.battleSessionStages > 0 ? data.battleSessionStages : 0;
    state.skins = data.skins && _typeof(data.skins) === "object" ? data.skins : {};
    state.skinUse = data.skinUse || "fox";
    state.skinSpent = data.skinSpent || 0;
    state.items = data.items && _typeof(data.items) === "object" ? data.items : {};
    state.caught = data.caught || {};
    state.redeems = Array.isArray(data.redeems) ? data.redeems : [];
    state.totalEarned = data.totalEarned || 0;
    state.dailyCount = data.dailyCount || 0;
    state.dailyDate = data.dailyDate || "";
    state.dailyDone = !!data.dailyDone;
    state.dailyWords = data.dailyWords || 0;
    state.dailySentences = data.dailySentences || 0;
    state.dailyRead = data.dailyRead || 0;
    state.dailyStars = data.dailyStars || 0;
    state.dailyNew = data.dailyNew || 0;
    state.dailyBest = data.dailyBest || 0;
    state.practiceStars = data.practiceStars > 0 ? data.practiceStars : 0;
    state.practiceDate = data.practiceDate || "";
    state.dailyPushed = data.dailyPushed || "";
    state.taskDone = Array.isArray(data.taskDone) ? data.taskDone : [];
    state.taskQueue = Array.isArray(data.taskQueue) ? data.taskQueue : [];
    state.taskTotalCount = data.taskTotalCount || 0;
    state.taskDate = data.taskDate || "";
    state.taskFinishedDate = data.taskFinishedDate || "";
    state.taskFinishedAt = data.taskFinishedAt || 0;
    state.taskBannerOff = data.taskBannerOff || "";
    state.taskSkipUsed = Array.isArray(data.taskSkipUsed) ? data.taskSkipUsed : [];
    state.readDone = data.readDone && _typeof(data.readDone) === "object" ? data.readDone : {};
    state.readRedo = data.readRedo && _typeof(data.readRedo) === "object" ? data.readRedo : {};
    state.readPaid = data.readPaid && _typeof(data.readPaid) === "object" ? data.readPaid : {};
    state.taskMode = false; // 刷新后回到自由练习，孩子点任务按钮再继续
    state.mode = data.mode || "word";
    state.skipWarmup = !!data.skipWarmup || state.mode !== "word";
    state.book = TEXTBOOKS[data.book] ? data.book : "4上";
    try {
      var cb = JSON.parse(localStorage.getItem(CAUGHT_KEY) || "{}");
      state.caughtByBook = cb && _typeof(cb) === "object" ? cb : {};
    } catch (e) {/* 忽略 */}
    // 老存档：把旧的全局 caught 迁到当前册
    if (!state.caughtByBook[state.book] && Object.keys(state.caught).length) {
      state.caughtByBook[state.book] = state.caught;
    }
    state.caught = state.caughtByBook[state.book] || {};
  } catch (e) {
    // 存档损坏时忽略，不影响游戏
  }
  syncDaily();
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      stars: state.stars,
      bestCombo: state.bestCombo,
      streak: state.streak,
      bestStreak: state.bestStreak,
      streakDate: state.streakDate,
      caught: state.caught,
      redeems: state.redeems,
      totalEarned: state.totalEarned,
      dailyCount: state.dailyCount,
      dailyDate: state.dailyDate,
      dailyDone: state.dailyDone,
      dailyWords: state.dailyWords,
      dailySentences: state.dailySentences,
      dailyRead: state.dailyRead,
      dailyStars: state.dailyStars,
      dailyNew: state.dailyNew,
      dailyBest: state.dailyBest,
      practiceStars: state.practiceStars,
      practiceDate: state.practiceDate,
      dailyPushed: state.dailyPushed,
      taskDone: state.taskDone,
      taskQueue: state.taskQueue,
      taskTotalCount: state.taskTotalCount,
      taskDate: state.taskDate,
      taskFinishedDate: state.taskFinishedDate,
      taskFinishedAt: state.taskFinishedAt,
      taskBannerOff: state.taskBannerOff,
      taskSkipUsed: state.taskSkipUsed,
      readDone: state.readDone,
      readRedo: state.readRedo,
      readPaid: state.readPaid,
      battleUnlocked: state.battleUnlocked,
      battleDailyStars: state.battleDailyStars,
      battleDailyDate: state.battleDailyDate,
      battlePlays: state.battlePlays,
      battleMsToday: state.battleMsToday,
      battleMsDate: state.battleMsDate,
      battleSessionStart: state.battleSessionStart,
      battleSessionStages: state.battleSessionStages,
      skins: state.skins,
      skinUse: state.skinUse,
      skinSpent: state.skinSpent,
      items: state.items,
      mode: state.mode,
      skipWarmup: state.skipWarmup,
      book: state.book,
      savedAt: Date.now()
    }));
    state.caughtByBook[state.book] = state.caught;
    localStorage.setItem(CAUGHT_KEY, JSON.stringify(state.caughtByBook));
  } catch (e) {
    // 隐私模式下存储不可用，忽略
  }
  // 每次落盘顺手排一次账号同步（2.5 秒内多次保存合并成一次）
  if (typeof acctTouch === "function") acctTouch();
}
function todayKey() {
  var d = new Date();
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}
// 每天零点后自动重置今日进度
function syncDaily() {  var t = todayKey();
  if (state.dailyDate !== t) {
    state.dailyDate = t;
    state.dailyCount = 0;
    state.dailyDone = false;
    state.dailyWords = 0;
    state.dailySentences = 0;
    state.dailyRead = 0;
    state.dailyStars = 0;
    state.dailyNew = 0;
    state.dailyBest = 0;
    state.dailyPushed = "";
    // 战斗发星额度也按天清零，解锁进度保留
    state.battleDailyStars = 0;
    state.battleDailyDate = t;
    state.battlePlays = {};
    // 今天在战斗里待了多久也跟着清（毫秒），跨天不累计
    state.battleMsToday = 0;
    state.battleMsDate = t;
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
    state.practiceStars = 0;
    state.practiceDate = t;
    // 任务清单本身保留（家长不用每天重设），但今天的完成记录清零，明天重新做一遍
    state.taskDone = [];
    state.taskQueue = [];
    state.taskSkipUsed = [];
    state.taskDate = t;
    state.taskMode = false;
    state.taskFinishedDate = "";
    state.taskFinishedAt = 0;
    state.taskBannerOff = "";
  }
  /* 战斗时长有自己的日期键：dailyDate 可能被别的路径提前改成今天，
     那样上面整块不进来，时长就漏清了。这里单独判一次，代价只是多一次比较。 */
  if (state.battleMsDate !== t) {
    state.battleMsToday = 0;
    state.battleMsDate = t;
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
  }
  /* 练习额度同理：dailyDate 被别的路径提前改成今天时上面整块不进来，这里兜一次 */
  if (state.practiceDate !== t) {
    state.practiceStars = 0;
    state.practiceDate = t;
  }
}
// 推进今日目标的统一入口：拼写和阅读都从这里计数，
// 免得两边各写一套"够了没有"的判定，出现一个完成、一个没完成
function bumpDaily(step) {
  var n = step > 0 ? step : 0;
  if (!n) return false;
  syncDaily();
  state.dailyCount += n;
  if (!state.dailyDone && SCORE.dailyGoal > 0 && state.dailyCount >= SCORE.dailyGoal) {
    state.dailyDone = true;
    return true;
  }
  return false;
}

// 连续天数：当天答对过一题就算"来过"。断签只把计数归 1，不扣星也不清图鉴，
// 孩子请假一天回来还是能接着玩，惩罚感留给学校就够了
function yesterdayKey() {
  var d = new Date(Date.now() - 86400000);
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}
function touchStreak() {
  var t = todayKey();
  if (state.streakDate === t) return;
  var kept = state.streakDate === yesterdayKey();
  state.streak = kept ? (state.streak || 0) + 1 : 1;
  state.streakDate = t;
  if (state.streak > (state.bestStreak || 0)) state.bestStreak = state.streak;
  if (state.streak >= 2) toast("📆 已经连着来 " + state.streak + " 天了", "good");
}
function renderStreak() {
  var el = document.getElementById("streakCount");
  if (!el) return;
  el.textContent = String(state.streak || 0);
  var pill = document.getElementById("streakPill");
  if (pill) pill.title = "连续练习天数（今天来过就算）· 最长 " + (state.bestStreak || 0) + " 天";
}

// 音效：单文件要能离线打开，所以不引任何音频文件，用振荡器现场合成三声短音。
// 答对一声上行、答错一声下行、连击升级多一个高音，比只有文字提示更容易被记住
var SFX_CTX = null;
var SFX_MUTED = false;
var SFX_KEY = "wordHunter_sfx_v1";
/* 音色表：ok/no/combo 保持原有参数不变；hit/charge/guard/hurt 是战斗打击音。
   设计原则——打击音比答题音更短更轻，叠在答题音之上当「动作层」，
   不盖掉 ok/combo 那声「答对了」的确认音（孩子靠它判断对错）。
   slide=频率下滑（刀砍/闷击感），up=频率上扬（金属盾叮）。 */
var SFX_TONES = {
  ok:     { notes: [660, 990],      type: "sine",     peak: 0.14, dur: 0.17, gap: 0.08 },
  no:     { notes: [300, 210],      type: "triangle", peak: 0.09, dur: 0.17, gap: 0.08 },
  combo:  { notes: [660, 880, 1320],type: "sine",     peak: 0.14, dur: 0.17, gap: 0.08 },
  /* 攻击命中：方波快速下滑，像刀砍的「唰」，短而轻 */
  hit:    { notes: [820, 300],      type: "square",   peak: 0.10, dur: 0.10, gap: 0.045, slide: 0.45 },
  /* 蓄力：一声很轻的短音，提示「这题在攒破甲」 */
  charge: { notes: [520],           type: "sine",     peak: 0.05, dur: 0.09, gap: 0 },
  /* 免伤：高频上扬三角波，金属盾「叮」 */
  guard:  { notes: [1320, 1760],    type: "triangle", peak: 0.09, dur: 0.16, gap: 0.05, up: 1.15 },
  /* 被攻击：两层叠放。原来 220→154Hz / 150→105Hz 太低，笔记本和手机扬声器
     放不出来，听起来就是「没声音」；而且和答错的 no（300→210Hz 三角波）
     挤在同一频段，糊成一团。现在主体抬到 420→302Hz / 260→187Hz 仍保留
     闷击感，再叠一记 880Hz 极短方波当撞击点，和 no 明确分开。
     两层峰值都低于答题音 0.14，答对/答错的确认音依然最清楚。 */
  hurt: {
    layers: [
      { notes: [420, 260], type: "triangle", peak: 0.10, dur: 0.13, gap: 0.05, slide: 0.72 },
      { notes: [880],      type: "square",   peak: 0.035, dur: 0.045, gap: 0 }
    ]
  }
};
/* ---- 音频仲裁（借鉴 liuxiaoyan-action 的 battle_audio.gd）----
   朗读单词是学习内容，优先级最高；音效按重要性分层，不跟朗读抢声道。
   - 确认音 ok/no/combo：走独立总线，朗读时也全音量，孩子永远听得清对错
   - 打击音 hit/hurt/guard：走闪避总线，朗读时压到 0.35，读完平滑恢复
   - 蓄力音 charge：优先级最低，朗读期间不响，读完 6 秒内补播
   - 同名音效节流：打击音 45ms、其他 70ms，防止连击时叠成爆音
   注意：不能压确认音——这是和原项目最大的适配差异，那边是背单词，
   这边孩子靠 ok/no 判断对错，压了就等于把反馈拿掉。 */
var SFX_EFFECT_BUS = null;
var SFX_CONFIRM_BUS = null;
var SFX_DUCK_LEVEL = 0.35;
var SFX_DUCKED = false;
var SFX_PRIORITY = { ok: 3, combo: 3, no: 3, hit: 2, hurt: 2, guard: 2, charge: 1 };
var SFX_RECENT = {};
var SFX_PENDING = [];
var TT_ACTIVE = false;
var TT_ACTIVE_TIMER = null;
var TT_SERIAL = 0;

function sfxEnsureBuses() {
  if (!SFX_CTX) return;
  try {
    if (!SFX_EFFECT_BUS) {
      SFX_EFFECT_BUS = SFX_CTX.createGain();
      SFX_EFFECT_BUS.gain.value = 1;
      SFX_EFFECT_BUS.connect(SFX_CTX.destination);
    }
    if (!SFX_CONFIRM_BUS) {
      SFX_CONFIRM_BUS = SFX_CTX.createGain();
      SFX_CONFIRM_BUS.gain.value = 1;
      SFX_CONFIRM_BUS.connect(SFX_CTX.destination);
    }
  } catch (e) {}
}
/* 闪避开关：压低/恢复都走 80-180ms 斜坡，避免音量突变爆音。
   3 秒兜底计时器保证 TTS 卡住时音效不会被永久压住。 */
function sfxDuck(on) {
  if (SFX_DUCKED === on) return;
  SFX_DUCKED = on;
  if (!SFX_CTX || !SFX_EFFECT_BUS) return;
  try {
    var g = SFX_EFFECT_BUS.gain;
    var now = SFX_CTX.currentTime;
    if (g.cancelScheduledValues) g.cancelScheduledValues(now);
    if (g.setValueAtTime) g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(on ? SFX_DUCK_LEVEL : 1, now + (on ? 0.08 : 0.18));
  } catch (e) {}
  if (!on) sfxFlushPending();
}
function sfxFlushPending() {
  if (!SFX_PENDING.length) return;
  var pending = SFX_PENDING.splice(0, SFX_PENDING.length);
  var now = Date.now();
  for (var i = 0; i < pending.length; i += 1) {
    if (now - pending[i].at < 6000) sfx(pending[i].kind);
  }
}
/* 朗读状态由 speak() 打开、TTS 的 onend 或超时关闭。
   serial 防止上一句被 cancel 时的 onend 误关掉新一句的闪避。 */
function ttMarkActive(serial) {
  TT_SERIAL = serial;
  TT_ACTIVE = true;
  if (TT_ACTIVE_TIMER) clearTimeout(TT_ACTIVE_TIMER);
  TT_ACTIVE_TIMER = setTimeout(function () { ttMarkIdle(serial); }, 3000);
  sfxDuck(true);
}
function ttMarkIdle(serial) {
  if (serial !== undefined && serial !== TT_SERIAL) return;
  if (!TT_ACTIVE) return;
  TT_ACTIVE = false;
  if (TT_ACTIVE_TIMER) { clearTimeout(TT_ACTIVE_TIMER); TT_ACTIVE_TIMER = null; }
  sfxDuck(false);
}

function loadSfx() {
  try {
    SFX_MUTED = localStorage.getItem(SFX_KEY) === "off";
  } catch (e) {}
}
/* 音效开关的显示：按钮已经搬进「设置与工具」面板，里面还有图标和说明文字，
   所以不能再用 textContent 一把覆盖，否则整行结构会被抹掉 */
function paintSfx() {
  var btn = document.getElementById("sfxToggle");
  if (!btn) return;
  var state = btn.querySelector(".mstate");
  var ico = btn.querySelector(".more-ico");
  if (state) state.textContent = SFX_MUTED ? "关" : "开";else btn.textContent = SFX_MUTED ? "🔇" : "🔔";
  if (ico) ico.textContent = SFX_MUTED ? "🔕" : "🔔";
  btn.title = SFX_MUTED ? "音效已关，点一下打开" : "音效已开，点一下静音";
}
function toggleSfx() {
  SFX_MUTED = !SFX_MUTED;
  if (SFX_MUTED) {
    SFX_PENDING.length = 0;
    if (TT_ACTIVE_TIMER) { clearTimeout(TT_ACTIVE_TIMER); TT_ACTIVE_TIMER = null; }
    TT_ACTIVE = false;
    sfxDuck(false);
  }
  try {
    localStorage.setItem(SFX_KEY, SFX_MUTED ? "off" : "on");
  } catch (e) {}
  paintSfx();
  if (!SFX_MUTED) sfx("ok");
}
function sfx(kind) {
  if (SFX_MUTED) return;
  /* 节流：同名音效在窗口内重复调用直接丢，防止连击时叠成爆音。
     打击音窗口更短(45ms)，确认音 70ms——正常答题间隔远大于这两个值。 */
  var now = Date.now();
  var throttle = (kind === "hit" || kind === "hurt" || kind === "guard" || kind === "charge") ? 45 : 70;
  if (SFX_RECENT[kind] && now - SFX_RECENT[kind] < throttle) return;
  SFX_RECENT[kind] = now;
  /* 优先级：朗读中丢弃低优先级(蓄力)并排队补播；确认音永不丢、永不压。 */
  var priority = SFX_PRIORITY[kind] === undefined ? 2 : SFX_PRIORITY[kind];
  if (TT_ACTIVE && priority <= 1) {
    SFX_PENDING.push({ kind: kind, at: now });
    return;
  }
  var tone = SFX_TONES[kind] || SFX_TONES.ok;
  /* 单音色直接用自己；多图层（如 hurt 的闷击+撞击）逐层叠放。
     原有 ok/no/combo/hit/charge/guard 都没有 layers，走 [tone]，行为完全不变。 */
  var layers = tone.layers || [tone];
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!SFX_CTX) SFX_CTX = new AC();
    if (SFX_CTX.state === "suspended" && SFX_CTX.resume) SFX_CTX.resume();
    sfxEnsureBuses();
    /* 路由：确认音走独立总线（朗读时也全音量），其余走可被闪避的总线。 */
    var bus = priority >= 3 && SFX_CONFIRM_BUS ? SFX_CONFIRM_BUS : (SFX_EFFECT_BUS || SFX_CTX.destination);
    var t0 = SFX_CTX.currentTime;
    for (var l = 0; l < layers.length; l += 1) {
      var layer = layers[l];
      for (var i = 0; i < layer.notes.length; i += 1) {
        var osc = SFX_CTX.createOscillator();
        var g = SFX_CTX.createGain();
        osc.type = layer.type;
        osc.frequency.setValueAtTime(layer.notes[i], t0 + i * layer.gap);
        /* 刀砍的「唰」/闷击的「咚」：频率在音的过程中滑下去 */
        if (layer.slide) osc.frequency.exponentialRampToValueAtTime(
          layer.notes[i] * layer.slide, t0 + i * layer.gap + layer.dur);
        if (layer.up) osc.frequency.exponentialRampToValueAtTime(
          layer.notes[i] * layer.up, t0 + i * layer.gap + layer.dur);
        var at = t0 + i * layer.gap;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(layer.peak, at + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, at + layer.dur);
        osc.connect(g);
        g.connect(bus);
        osc.start(at);
        osc.stop(at + layer.dur + 0.03);
      }
    }
  } catch (e) {}
}

// 切换教材册次：图鉴熟练度按册隔离，星星/兑换/连击记录全局共用
function switchBook(key) {
  if (!TEXTBOOKS[key] || key === state.book) return;
  save(); // 先把当前册的图鉴存好
  state.book = key;
  state.caught = state.caughtByBook[key] || {};
  state.round = 0;
  state.combo = 0;
  state.skipWarmup = false;
  WORDS = TEXTBOOKS[key].words.slice();
  SENTENCES = TEXTBOOKS[key].sentences.slice();
  loadWords(); // 加载该册自定义词库（若有）
  loadSentences();
  loadTask(); // 任务清单也按册走
  state.taskMode = false;
  state.taskQueue = [];
  state.taskDone = [];
  state.taskSkipUsed = [];
  // 换了册，错词队列里的词已经不在词库里了，特训直接收摊
  state.drillMode = false;
  state.drillKind = "wrong";
  state.drillQueue = [];
  state.drillDone = 0;
  state.drillTotal = 0;
  document.getElementById("bookSelect").value = key;
  try {
    localStorage.setItem(BOOK_KEY, key);
  } catch (e) {/* 忽略 */}
  save();
  newRound();
  toast("已切换到 " + TEXTBOOKS[key].label + " · " + WORDS.length + " 词 / " + SENTENCES.length + " 句", "good");
}
function initBookSelect() {
  var sel = document.getElementById("bookSelect");
  sel.innerHTML = Object.keys(TEXTBOOKS).map(function (k) {
    return '<option value="' + k + '">' + TEXTBOOKS[k].label + "</option>";
  }).join("");
  sel.value = state.book;
  sel.addEventListener("change", function (e) {
    return switchBook(e.target.value);
  });
}
function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var _ref = [a[j], a[i]];
    a[i] = _ref[0];
    a[j] = _ref[1];
  }
  return a;
}
function repeatCount(en) {
  return state.caught[en] ? state.caught[en].times : 0;
}

/* 记忆盒 → 出题权重。box 0（还没独立回忆过）最该练，box 4（14 天保温档）最不该占题位。
 * 这套权重取代原来按 times 分档：times 只增不减，一个答对 5 次但每次靠提示的词会被永久排到最后，
 * 而它的 box 可能还是 0 —— 那才是真正没记住的词。box 是「记没记住」的度量，times 只是「碰过几次」。 */
var MEM_WEIGHT_BY_BOX = [12, 8, 5, 3, 2];

/* 读一个词的记忆盒。没有 box 字段（老存档还没被 memEnsure 迁移过）就按 times 推算，
 * 公式必须和 memEnsure 一致，否则迁移前后同一个词的权重会跳一下。 */
function wordBoxOf(rec) {
  if (!rec) return 0;
  if (typeof rec.box === "number") {
    var b = Math.round(rec.box);
    if (b < 0) return 0;
    return b > MEM_WEIGHT_BY_BOX.length - 1 ? MEM_WEIGHT_BY_BOX.length - 1 : b;
  }
  var t = rec.times || 0;
  return t <= 0 ? 0 : t === 1 ? 1 : t === 2 ? 2 : 3;
}

// 按「记忆盒低 + 隔一段时间没见到 + 还欠着错」加权抽一个索引
function weightedIndex(pool) {
  var today = typeof memToday === "function" ? memToday() : "";
  var weighted = pool.map(function (w, i) {
    var key = (w.en || "").toLowerCase();
    var rec = state.caught[key];
    var misses = rec ? (rec.misses || 0) : 0;
    var lastSeen = rec ? rec.lastRound : -20;
    var gap = state.round - lastSeen;
    var weight = MEM_WEIGHT_BY_BOX[wordBoxOf(rec)];
    weight += Math.min(gap, 12) * 0.8;
    weight += misses * 3; // 错词更快回来
    /* 到期词必须自己回到题面上。不接这一条，复习计划就只是「孩子主动点才生效」的清单，
     * 记忆曲线永远不自转 —— 这是它和错词特训最大的区别：错词靠欠账，复习靠日期。 */
    if (rec && typeof memIsDue === "function" && memIsDue(rec, today)) weight += 8;
    return {
      i: i,
      weight: weight
    };
  });
  var total = weighted.reduce(function (s, p) {
    return s + p.weight;
  }, 0);
  var r = Math.random() * total;
  var _iterator = _createForOfIteratorHelper(weighted),
    _step;
  try {
    for (_iterator.s(); !(_step = _iterator.n()).done;) {
      var p = _step.value;
      r -= p.weight;
      if (r <= 0) return p.i;
    }
  } catch (err) {
    _iterator.e(err);
  } finally {
    _iterator.f();
  }
  return weighted.length - 1;
}
function warmupIndex() {
  if (!state.warmupOrder || !state.warmupOrder.length) {
    var all = WORDS.map(function (w, i) { return i; });
    state.warmupOrder = shuffle(all).slice(0, 3);
  }
  return state.warmupOrder[state.round % state.warmupOrder.length];
}

// 今日任务：清单里还没做完的题（按家长勾选顺序）
function taskPendingItems() {
  var items = taskItems();
  var out = [];
  for (var i = 0; i < items.length; i += 1) {
    if (state.taskDone.indexOf(items[i].key) < 0) out.push(items[i]);
  }
  return out;
}
function taskDoneCount() {
  var items = taskItems();
  var n = 0;
  for (var i = 0; i < items.length; i += 1) {
    if (state.taskDone.indexOf(items[i].key) >= 0) n += 1;
  }
  return n;
}
function taskAllFinished() {
  var items = taskItems();
  return items.length > 0 && taskDoneCount() >= items.length;
}
// 当前这一题在任务清单里的 key（单词用 w:，句子用 s:）
function currentRoundKey() {
  if (state.kind === "sentence") {
    var s = SENTENCES[state.sentenceIdx];
    return s ? "s:" + s.text : "";
  }
  var w = WORDS[state.idx];
  return w ? "w:" + w.en : "";
}
function startTask() {
  syncDaily();
  var pending = taskPendingItems();
  if (!pending.length) {
    if (taskAllFinished()) toast("今天的任务已经做完啦，明天再来 ✨", "good");else {
      toast("家长还没勾今日任务，先去「家长管理 → 每日任务」选几题", "oops");
      goParent();
    }
    return;
  }
  // 任务清单只含单词和句子：人在阅读关时先切回拼写模式，否则出题逻辑会打架
  if (state.mode === "reading") {
    state.mode = "word";
    try {
      localStorage.setItem(MODE_KEY, "word");
    } catch (e) {/* 忽略 */}
  }
  // 特训和今日任务不能同时跑，两套队列会抢同一道题
  if (state.drillMode) {
    state.drillMode = false;
    state.drillKind = "wrong";
    state.drillQueue = [];
    state.drillDone = 0;
    state.drillTotal = 0;
  }
  var shuffled = shuffle(pending);
  var keys = [];
  for (var i = 0; i < shuffled.length; i += 1) keys.push(shuffled[i].key);
  state.taskMode = true;
  state.taskQueue = keys;
  state.taskTotalCount = taskItems().length;
  state.taskDate = todayKey();
  state.skipWarmup = true;
  state.round = 0;
  state.combo = 0;
  save();
  newRound();
  toast("今日任务开始：共 " + keys.length + " 题，做完就完成啦", "good");
}
function exitTask() {
  state.taskMode = false;
  state.taskQueue = [];
  state.round = 0;
  state.combo = 0;
  save();
  newRound();
  toast("已退出今日任务，随便练练吧", "good");
}

/* ---------- 错词排行：把"还欠着错"的词摆到孩子眼前 ----------
   不另开一套存储，直接用图鉴里已有的 misses 计数（答错 +1、答对 -1）：
   练到不欠账就自动下榜，孩子能看见"错词被自己练没了"这个变化，
   比一个只增不减的"错词黑名单"更像进度、也更有动力。 */
var WRONG_RANK_MAX = 6;
// 图鉴的 key 是小写（currentTask().key），词库里可能有 New York 这种大写，
// 精确查不到时再按小写找一遍，别让这类专有名词永远进不了错词榜
function findWordIndexLoose(key) {
  var i = findWordIndex(key);
  if (i >= 0) return i;
  for (var j = 0; j < WORDS.length; j += 1) {
    if (String(WORDS[j].en).toLowerCase() === key) return j;
  }
  return -1;
}
function wrongRanking(limit) {
  var out = [];
  for (var key in state.caught) {
    var rec = state.caught[key];
    if (!rec) continue;
    var owed = rec.misses || 0;
    if (owed <= 0) continue;
    var idx = findWordIndexLoose(key);
    if (idx < 0) continue; // 词已被家长从词库删掉，排上来也没法练
    out.push({
      en: key,
      show: WORDS[idx].en,
      idx: idx,
      zh: WORDS[idx].zh,
      emoji: WORDS[idx].emoji,
      owed: owed,
      times: rec.times || 0
    });
  }
  // 欠得多的排前面；欠得一样多时，练得少的先来（更需要被看见）
  out.sort(function (a, b) {
    if (b.owed !== a.owed) return b.owed - a.owed;
    if (a.times !== b.times) return a.times - b.times;
    return a.en < b.en ? -1 : a.en > b.en ? 1 : 0;
  });
  return limit ? out.slice(0, limit) : out;
}
function renderWrongRank() {
  var box = document.getElementById("wrongRank");
  if (!box) return;
  var all = wrongRanking(0);
  var list = all.slice(0, WRONG_RANK_MAX);
  var sub = document.getElementById("wrongCount");
  if (sub) sub.textContent = all.length ? "本册 " + all.length + " 个词还欠着错" : "本册没有欠账";
  box.innerHTML = "";
  if (!list.length) {
    var empty = document.createElement("div");
    empty.className = "wrong-empty";
    empty.textContent = "答错的词会自动排到这里，答对一次就少欠一次，欠账清零就下榜。";
    box.appendChild(empty);
    /* 这里原来直接 return，函数末尾那句 renderMemory() 就永远不执行。
       折叠时代没人发现（复习面板本来就看不见），现在两块并排在「复习」页，
       「今天没有欠账」的日子复习计划会整块空白。 */
    if (typeof renderMemory === "function") renderMemory();
    return;
  }
  list.forEach(function (item, i) {
    var row = document.createElement("div");
    row.className = "wr-row";
    var rank = document.createElement("span");
    rank.className = "wr-rank" + (i === 0 ? " top" : "");
    rank.textContent = String(i + 1);
    var face = document.createElement("span");
    face.className = "wr-face";
    face.innerHTML = spriteHtml(item.en, item.emoji);
    var word = document.createElement("span");
    word.className = "wr-word";
    var en = document.createElement("b");
    en.textContent = item.show || item.en;
    var zh = document.createElement("i");
    zh.textContent = item.zh || "";
    word.appendChild(en);
    if (item.zh) word.appendChild(zh);
    var owed = document.createElement("span");
    owed.className = "wr-owed";
    owed.textContent = "欠 " + item.owed;
    owed.title = "还要答对 " + item.owed + " 次才算练掉";
    var play = document.createElement("button");
    play.className = "wr-play";
    play.type = "button";
    play.textContent = "🔊";
    play.title = "听一听 " + (item.show || item.en);
    play.addEventListener("click", function () {
      speak(item.show || item.en);
    });
    row.appendChild(rank);
    row.appendChild(face);
    row.appendChild(word);
    row.appendChild(owed);
    row.appendChild(play);
    box.appendChild(row);
  });
  var foot = document.createElement("div");
  foot.className = "wr-foot";
  if (state.drillMode) {
    var tip = document.createElement("span");
    tip.className = "wr-tip";
    tip.textContent = "特训进行中 · 还剩 " + state.drillQueue.length + " 个";
    var quit = document.createElement("button");
    quit.className = "tiny-btn";
    quit.type = "button";
    quit.textContent = "⏸️ 退出特训";
    quit.addEventListener("click", exitDrill);
    foot.appendChild(tip);
    foot.appendChild(quit);
  } else {
    var go = document.createElement("button");
    go.className = "tiny-btn wr-go";
    go.type = "button";
    go.textContent = "🎯 特训这 " + list.length + " 个";
    go.addEventListener("click", startDrill);
    foot.appendChild(go);
    if (all.length > list.length) {
      var more = document.createElement("span");
      more.className = "wr-tip";
      more.textContent = "还有 " + (all.length - list.length) + " 个排在后面";
      foot.appendChild(more);
    }
  }
  box.appendChild(foot);
  /* 记忆曲线面板跟错词榜同步刷新：两者的调用点完全重合（答对、答错、战斗结算、切册），
     在这里挂一次就全覆盖，不用在 battle.js 的 3 处、game.js 的 2 处各补一遍。 */
  if (typeof renderMemory === "function") renderMemory();
}
function startDrill() {
  /* 复习轮进行中不允许再起一轮特训：两套队列会抢同一道题 */
  if (state.drillMode) {
    toast(state.drillKind === "memory" ? "先把复习这一轮练完，再练错词特训" : "特训已经在进行中了", "oops");
    return;
  }
  var list = wrongRanking(WRONG_RANK_MAX);
  if (!list.length) {
    toast("现在没有欠账的词，真棒 ✨", "good");
    return;
  }
  // 特训和今日任务不能同时跑，两套队列会抢同一道题
  if (state.taskMode) {
    state.taskMode = false;
    state.taskQueue = [];
  }
  if (state.mode === "reading") {
    state.mode = "word";
    try {
      localStorage.setItem(MODE_KEY, "word");
    } catch (e) {/* 忽略 */}
  }
  var keys = [];
  for (var i = 0; i < list.length; i += 1) keys.push(list[i].en);
  state.drillMode = true;
  state.drillKind = "wrong";
  state.drillQueue = shuffle(keys);
  state.drillTotal = keys.length;
  state.drillDone = 0;
  state.skipWarmup = true;
  state.round = 0;
  state.combo = 0;
  save();
  newRound();
  /* 特训入口在「复习」页，题却出在练习页的答题卡上 —— 不切过去孩子会以为没反应 */
  if (window.whShowTab) window.whShowTab("practice");
  toast("错词特训：这 " + keys.length + " 个词，练对一个就少欠一次", "good");
}
function exitDrill() {
  if (!state.drillMode) return;
  var wasMemory = state.drillKind === "memory";
  state.drillMode = false;
  state.drillKind = "wrong";
  state.drillQueue = [];
  state.drillDone = 0;
  state.drillTotal = 0;
  state.round = 0;
  state.combo = 0;
  save();
  newRound();
  toast(wasMemory
    ? "已退出复习，没练的词还排在计划里"
    : "已退出特训，没练掉的词还在榜上", "good");
}
var DRILL_BONUS = 3;
function finishDrill() {
  var done = state.drillDone;
  var wasMemory = state.drillKind === "memory";
  state.drillMode = false;
  state.drillKind = "wrong";
  state.drillQueue = [];
  state.drillDone = 0;
  state.drillTotal = 0;
  state.round = 0;
  state.combo = 0;
  /* 到期复习给 4 星，错词特训给 3 星：隔了几天还记得，比当场改错更难，值得多给一点。
     两个数都是小量级，不影响一天约 50 星的定价基准。 */
  var bonus = wasMemory ? MEM_REVIEW_BONUS : DRILL_BONUS;
  state.stars += bonus;
  state.totalEarned += bonus;
  save();
  newRound();
  sfx("combo");
  toast(wasMemory
    ? "🎉 复习完成：" + done + " 个词都温过一遍，记忆等级涨上去了 +" + bonus + "⭐"
    : "🎉 错词特训完成：" + done + " 个词都过了一遍 +" + bonus + "⭐", "good");
}

function pickNext() {
  // 错词特训：只按队列出词。队列不在这里 shift：没拼对就一直还是这个词，
  // 拼对了由 check() 划掉，孩子绕不过去，也没法靠"换一只"把特训刷完
  if (state.drillMode) {
    while (state.drillQueue.length) {
      var di = findWordIndexLoose(state.drillQueue[0]);
      if (di < 0) {
        state.drillQueue.shift();
        continue;
      }
      return {
        kind: "word",
        idx: di
      };
    }
    state.drillMode = false;
  }
  // 今日任务模式：严格按家长勾选的清单出题，做完一题从队列里去掉一题
  if (state.taskMode) {
    while (state.taskQueue.length) {
      var item = itemByKey(state.taskQueue[0]);
      if (!item) {
        state.taskQueue.shift(); // 这个词/句已经被家长从词库删掉了，直接跳过
        continue;
      }
      return {
        kind: item.kind,
        idx: item.idx
      };
    }
    state.taskMode = false; // 队列空了就退回自由练习，别把孩子卡在空题上
  }
  // 前 3 关为单词热身：随机抽 3 个，但保证第一次一定赢；切换过题型后立即按新题型出题
  if (state.round < 3 && !state.skipWarmup) return {
    kind: "word",
    idx: warmupIndex()
  };
  var kind = "word";
  if (state.mode === "sentence" && SENTENCES.length) kind = "sentence";else if (state.mode === "mixed" && SENTENCES.length) kind = state.round % 2 === 1 ? "sentence" : "word";
  if (kind === "sentence") return {
    kind: kind,
    idx: weightedIndex(SENTENCES)
  };
  return {
    kind: "word",
    idx: weightedIndex(WORDS)
  };
}

// 当前题目的答案词与展示信息
function currentTask() {
  if (state.kind === "sentence") {
    var s = SENTENCES[state.sentenceIdx];
    return {
      en: s.answer,
      zh: s.zh,
      emoji: "✏️",
      sentence: s.text,
      groups: s.groups && s.groups.length ? s.groups : [s.answer.length],
      key: s.answer.toLowerCase()
    };
  }
  var w = WORDS[state.idx];
  return {
    en: w.en,
    zh: w.zh,
    emoji: w.emoji,
    sentence: "",
    key: w.en.toLowerCase()
  };
}
// 易混字母表：针对 b/d、p/q、i/e 这类小学生最常混的形近字母
var CONFUSABLE = {
  a: "eiou", b: "dpv", c: "ksz", d: "btg", e: "aiy", f: "tv",
  g: "jqc", h: "nk", i: "ey", j: "gi", k: "cq", l: "rt",
  m: "nw", n: "mru", o: "aue", p: "qb", q: "pg", r: "ln",
  s: "cz", t: "fd", u: "ov", v: "fu", w: "mv", x: "sz",
  y: "iu", z: "sx"
};

// 带空格或连字符的词（post office / twenty-third / hard-working）：
// 非字母位自动占位，孩子只需要点字母
function isLetterChar(ch) {
  return /[a-z]/i.test(ch);
}
function answerLetters(en) {
  var out = "";
  var s = String(en || "");
  for (var i = 0; i < s.length; i += 1) {
    if (isLetterChar(s.charAt(i))) out += s.charAt(i);
  }
  return out;
}
// 干扰字母不再随机取 a-z：优先取「本册里长度相近的其他词的字母」和「形近字母」
// 这样孩子必须真的记住拼写，而不是把答案的字母随便换个顺序
function decoyPool(answer) {
  var pool = [];
  var base = answerLetters(answer);
  var i;
  var k;
  for (i = 0; i < WORDS.length; i += 1) {
    var w = answerLetters(WORDS[i].en);
    if (!w || w === base) continue;
    if (Math.abs(w.length - base.length) > 1) continue;
    for (k = 0; k < w.length; k += 1) pool.push(w.charAt(k));
  }
  for (i = 0; i < base.length; i += 1) {
    var conf = CONFUSABLE[base.charAt(i)];
    if (!conf) continue;
    for (k = 0; k < conf.length; k += 1) pool.push(conf.charAt(k));
  }
  return shuffle(pool);
}
function makeTiles(answer, extra) {
  var letters = answerLetters(answer).split("");
  var pool = decoyPool(answer);
  var decoys = [];
  var i;
  for (i = 0; i < pool.length && decoys.length < extra; i += 1) decoys.push(pool[i]);
  var fallback = shuffle("abcdefghijklmnopqrstuvwxyz".split(""));
  for (i = 0; i < fallback.length && decoys.length < extra; i += 1) decoys.push(fallback[i]);
  return shuffle(letters.concat(decoys)).map(function (ch, idx) {
    return {
      ch: ch,
      id: idx,
      used: false
    };
  });
}
function newRound() {
  // 阅读模式不走拼写出题：一篇短文 5 道题，由阅读模块自己推进
  if (state.mode === "reading") {
    if (rd.idx < 0) newPassage();else renderReading();
    return;
  }
  if (state.round === 0) state.warmupOrder = [];
  var next = pickNext();
  state.kind = next.kind;
  state.idx = next.idx;
  if (next.kind === "sentence") state.sentenceIdx = next.idx;
  state.round++;
  var warmup = !state.taskMode && state.round <= 3;
  var extra = warmup ? 0 : Math.min(3, 1 + Math.floor((state.round - 3) / 8));
  state.tiles = makeTiles(currentTask().en, extra);
  // 新词第一次出现：先出"这个词什么意思"三选一，认过再拼。
  // 一上来就默写陌生词，等于让孩子用拼写去猜一个从没见过的词，挫败感最高
  var recNow = state.caught[currentTask().key];
  // 听写模式不插认读：把单词亮出来就把听力题毁了，那个模式本来就是"只听不看"
  // 自由练习前 3 题是热身（skipWarmup 例外），但今日任务没有热身期：
  // 家长布置的生词如果跳过认读，就直接变成"默写没见过的词"，恰恰是最该铺垫的场景。
  var firstMeet = state.mode !== "listen" && state.kind === "word" && (!recNow || !recNow.times) &&
    (state.taskMode || state.round > 3);
  state.stage = firstMeet ? "recognize" : "spell";
  state.recogOpts = firstMeet ? makeRecogOptions(currentTask()) : [];
  state.recogTries = 0;
  state.picked = [];
  state.hintCount = 0;
  state.wrongOnce = false;
  state.wrongCount = 0;
  state.badPos = -1;
  state.hintMsg = "";
  state.locked = false;
  syncDaily();
  render();
  // 听写模式：题目一出就自动读一遍，不读就没有任何线索
  if (state.mode === "listen") {
    var autoTask = currentTask();
    if (autoTask) speak(autoTask.en);
  }
}
// 认读题：正确释义 + 两个同册的干扰释义（不从别的册借，避免出现孩子没学过的意思）
function makeRecogOptions(task) {
  var out = [task.zh];
  var seen = {};
  seen[task.zh] = true;
  var pool = shuffle(WORDS);
  for (var i = 0; i < pool.length && out.length < 3; i += 1) {
    var zh = pool[i].zh;
    if (!zh || seen[zh] || pool[i].en === task.en) continue;
    seen[zh] = true;
    out.push(zh);
  }
  return shuffle(out);
}

function renderRecognize() {
  var task = currentTask();
  document.getElementById("readingBody").hidden = true;
  document.getElementById("creatureRow").hidden = false;
  document.getElementById("slots").hidden = true;
  document.getElementById("letters").hidden = true;
  document.getElementById("toolsRow").hidden = true;
  document.getElementById("hintbox").hidden = true;
  document.getElementById("recognizeBox").hidden = false;
  // 中文释义就是这道题的答案，认读阶段先藏起来
  document.getElementById("zhWord").style.display = "none";
  document.getElementById("sentenceText").style.display = "none";
  document.getElementById("hintZh").textContent = "认一次，接着就要把它拼出来";
  document.getElementById("creatureFace").innerHTML = spriteHtml(task.en, task.emoji);
  document.getElementById("recWord").textContent = task.en;
  /* 认读是插入的一步，但**不是死路**：四个分段留在这儿，孩子随时能切回单词/句子。
     原来这里直接 add("gone")，而清掉它的 toggle 写在 render() 的后半段 ——
     render() 在认读分支提前 return，永远走不到那行，于是分段栏一消失就再也不回来。
     「什么时候隐藏」统一由 render() 开头那处 toggle 决定，这里只管 active。 */
  document.getElementById("gameCard").classList.add("rec-mode");
  var bar = document.getElementById("modeBar");
  bar.querySelectorAll("button").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-mode") === state.mode);
  });
  document.getElementById("prompt").textContent = "第 " + state.round + " 关 · 先认一认这个新词";
  var box = document.getElementById("recOpts");
  box.innerHTML = "";
  state.recogOpts.forEach(function (zh, i) {
    var btn = document.createElement("button");
    btn.className = "rec-opt";
    btn.setAttribute("data-i", String(i));
    btn.textContent = zh;
    box.appendChild(btn);
  });
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("comboCount").textContent = state.combo;
  document.getElementById("comboPill").classList.toggle("hot", state.combo >= 3);
  renderDailyPill("word");
}

function toSpell() {
  if (state.stage !== "recognize") return;
  state.stage = "spell";
  render();
}

function answerRecog(i) {
  if (state.stage !== "recognize") return;
  var task = currentTask();
  var opts = document.getElementById("recOpts").querySelectorAll(".rec-opt");
  if (state.recogOpts[i] === task.zh) {
    for (var k = 0; k < opts.length; k += 1) opts[k].disabled = true;
    if (opts[i]) opts[i].classList.add("right");
    toast("认对了！现在动手把它拼出来 👇", "good");
    sfx("ok");
    setTimeout(toSpell, 700);
    return;
  }
  state.recogTries += 1;
  // 认读答错也是"不认识"，同样记一次欠账——这个词会出现在错词榜上。
  // 只记第一次错：同一题连着点错两个选项只算一次，别让手滑刷高欠账
  if (state.recogTries === 1) {
    var rr = state.caught[task.key] || {
      times: 0,
      lastRound: -20
    };
    rr.misses = (rr.misses || 0) + 1;
    rr.lastRound = Math.max(-20, state.round - 4);
    state.caught[task.key] = rr;
    /* 认读没认出来 = 这个词其实不认识，记忆等级归零、明天重新排。
       后面真拼对了，check() 里会再记一次把它升回来，最终状态和「直接拼对」一致，
       不会重复惩罚；但孩子要是认读失败后就跳过/退出，这一次记账正好兜住。 */
    if (typeof memNote === "function") memNote(task.key, false, false);
    save();
    renderWrongRank();
  }
  if (opts[i]) {
    opts[i].classList.add("wrong");
    opts[i].disabled = true;
  }
  if (state.recogTries >= 2) {
    // 两次都没认出来：直接把意思摆明，再进拼写。认读本来就不该卡人
    for (var m = 0; m < opts.length; m += 1) {
      opts[m].disabled = true;
      if (state.recogOpts[m] === task.zh) opts[m].classList.add("right");
    }
    document.getElementById("hintZh").textContent = task.en + " = " + task.zh + "，记住它，接着拼一遍";
    toast("记住：" + task.en + " 就是「" + task.zh + "」", "oops");
    sfx("no");
    setTimeout(toSpell, 1500);
    return;
  }
  document.getElementById("hintZh").textContent = "这个不对，再看一眼上面的单词";
  toast("不对，再想想", "oops");
  sfx("no");
}

/* 工具按钮 = SVG 图标 + 文字 span。这里只改 span：
   直接写 btn.textContent 会把图标一起冲掉，文案里再补个 ⏭️ 就成了叠两个图标。 */
function setToolText(id, text) {
  var btn = document.getElementById(id);
  if (!btn) return;
  var tx = btn.querySelector(".tool-tx");
  if (tx) tx.textContent = text;
  else btn.textContent = text;
}

function render() {
  // Logo 跟着装备的皮肤走；放在最前面，阅读/认读模式提前 return 时也能同步
  if (typeof shopSyncAvatar === "function") shopSyncAvatar();
  document.getElementById("gameCard").classList.remove("rec-mode");
  /* 分段栏显隐只在这一处决定。原来散在拼写分支里：认读分支提前 return，
     加了 gone 却没人清，孩子点进认读就再也回不到单词/句子页面。
     任务/特训的题型由家长或错词榜定，孩子切了会把队列做乱，只有这两种隐藏。 */
  document.getElementById("modeBar").classList.toggle("gone", !!(state.taskMode || state.drillMode));
  /* 认读时不摆「去打一关 / 读一篇」：这一步要认完才能继续，
     两张入口卡正好落在拇指够得着的下方，最容易被点走。
     顺带把 52px 还回分段栏 —— 认读卡加回分段栏后正好还是 663px 一屏。 */
  document.getElementById("launchRow").hidden = state.stage === "recognize";
  renderWrongRank();
  /* banner 必须在这里刷，不能放在函数末尾：下面「阅读」和「认读」两个分支会提前 return，
     而任务里的新词现在默认先出认读（M6），点「完成当日任务」后正好落进那个分支 ——
     结果状态已经进了任务、按钮还写着「先复习」。 */
  renderTaskBanner();
  // 阅读模式界面是短文 + 选项，和拼写区完全两套，提前分流
  if (state.mode === "reading") {
    renderReading();
    return;
  }
  // 新词首见：整块拼写区收起，先出认读题
  if (state.stage === "recognize") {
    renderRecognize();
    return;
  }
  // 从阅读模式切回拼写：把藏起来的拼写区还原
  document.getElementById("readingBody").hidden = true;
  document.getElementById("recognizeBox").hidden = true;
  document.getElementById("creatureRow").hidden = false;
  document.getElementById("slots").hidden = false;
  document.getElementById("letters").hidden = false;
  document.getElementById("toolsRow").hidden = false;
  document.getElementById("hintbox").hidden = false;
  var task = currentTask();
  var isSentence = state.kind === "sentence";
  var isListen = state.mode === "listen" && !isSentence;
  // 任务/特训的题型由家长或错词榜决定，隐藏题型切换栏，省得孩子把队列做乱
  // （显隐已在函数开头统一处理，这里只同步高亮）
  document.getElementById("modeBar").querySelectorAll("button").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-mode") === state.mode);
  });
  var promptText;
  if (isSentence) promptText = "补全句子，拼出空格里的词";else if (isListen) promptText = "只听读音，拼出这个单词";else if (state.round <= 3 && !state.skipWarmup) promptText = "先热个身，拼出来就行";else promptText = "拼出它的英文名字，收服这只小精灵";
  if (state.drillMode) {
    var drillPos = Math.min(state.drillDone + 1, state.drillTotal);
    var drillName = state.drillKind === "memory" ? "📅 到期复习" : "🔍 错词特训";
    document.getElementById("prompt").textContent = drillName + " · 第 " + drillPos + " / " + state.drillTotal + " 个";
  } else if (state.taskMode) {
    var finishTotal = Math.max(taskItems().length, taskDoneCount() + state.taskQueue.length);
    var finishPos = Math.min(taskDoneCount() + 1, finishTotal);
    document.getElementById("prompt").textContent = "📋 今日任务 · 第 " + finishPos + " / " + finishTotal + " 题";
  } else {
    document.getElementById("prompt").textContent = "第 " + state.round + " 关 · " + promptText;
  }
  document.getElementById("creatureFace").innerHTML = isListen ? '<span class="sprite-emoji">🎧</span>' : spriteHtml(task.en, task.emoji);
  var zhWord = document.getElementById("zhWord");
  var sentText = document.getElementById("sentenceText");
  if (isSentence) {
    zhWord.style.display = "none";
    sentText.style.display = "block";
    var parts = task.sentence.split("___");
    var groups = task.groups && task.groups.length ? task.groups : [task.en.length];
    var marks = groups.map(function (n) {
      var s = "";
      for (var k = 0; k < n; k += 1) s += "?";
      return s;
    }).join(" ");
    sentText.innerHTML = esc(parts[0]) + '<span class="blank">' + marks + "</span>" + esc(parts[1] || "");
  } else if (isListen) {
    sentText.style.display = "none";
    zhWord.style.display = "block";
    zhWord.textContent = "听一听";
  } else {
    sentText.style.display = "none";
    zhWord.style.display = "block";
    zhWord.textContent = task.zh;
  }
  var subText;
  if (isSentence) subText = task.zh || "读读句子，想想空格里缺什么词";else if (isListen) subText = "听不清就再点一次 🔊，把听到的词拼出来";else subText = repeatCount(task.en) ? "老朋友又来了，还认识吗？" : "点下面的字母，按顺序拼出来";
  document.getElementById("hintZh").textContent = subText;
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("comboCount").textContent = state.combo;
  document.getElementById("comboPill").classList.toggle("hot", state.combo >= 3);
  renderDailyPill(isSentence ? "sentence" : "word");
  /* 原来第 1 关会把答案直接写出来（「按顺序点 r → i → g → h → t」）。
     省下的只是第一次点击，代价是孩子学会等提示，而不是先自己读一遍单词。
     现在这里只显示真的点了「提示」之后的话；没点过就是空，:empty 不占高度。 */
  document.getElementById("hintbox").textContent = state.hintMsg || "";
  var slots = document.getElementById("slots");
  slots.innerHTML = "";
  var slotAnswer = task.en;
  var letterI = 0;
  var _loop = function _loop(i) {
    var ch = slotAnswer.charAt(i);
    var s = document.createElement("div");
    if (!isLetterChar(ch)) {
      // 空格 / 连字符：直接摆在原位，不用点
      s.className = ch === "-" ? "slot fixed fixed-hyphen" : "slot fixed";
      s.textContent = ch === " " ? "\u00a0" : ch;
      s.title = "这一位不用点，自动填好";
      slots.appendChild(s);
      return;
    }
    var li = letterI;
    s.className = "slot";
    if (li < state.picked.length) {
      s.classList.add("filled");
      s.textContent = state.tiles[state.picked[li]].ch;
      s.title = "点一下退回这个字母";
      s.addEventListener("click", function () {
        return undoAt(li);
      });
    } else if (li === state.picked.length) {
      if (li === state.badPos) {
        s.classList.add("bad");
        s.innerHTML = '<span class="ghost">?</span>';
      } else {
        s.innerHTML = '<span class="ghost">·</span>';
      }
    }
    slots.appendChild(s);
  };
  for (var i = 0; i < slotAnswer.length; i++) {
    _loop(i);
    if (isLetterChar(slotAnswer.charAt(i))) letterI += 1;
  }
  var box = document.getElementById("letters");
  box.innerHTML = "";
  state.tiles.forEach(function (t) {
    var b = document.createElement("button");
    b.className = "tile";
    b.textContent = t.ch;
    b.disabled = t.used;
    b.addEventListener("click", function () {
      return pick(t.id);
    });
    box.appendChild(b);
  });
  // 跳过的词：连续跳 2 次后锁住「换一只」，必须拼完才能过
  var skipBtn = document.getElementById("skipBtn");
  if (state.drillMode) {
    // 特训/复习里允许跳过，但跳过的词不会消失，等于白练一轮
    var isMemSkip = state.drillKind === "memory";
    skipBtn.disabled = false;
    setToolText("skipBtn", "跳过这个");
    skipBtn.title = isMemSkip
      ? "跳过的话，这个词明天还会到期"
      : "跳过的话，这个词还留在错词榜上";
  } else if (state.taskMode) {
    // 任务清单必须做完：实在卡住只能「先放一放」一次，这道题会被排到队尾
    var skipKey = currentRoundKey();
    var usedSkip = state.taskSkipUsed.indexOf(skipKey) >= 0;
    var lastOne = state.taskQueue.length <= 1;
    skipBtn.disabled = usedSkip || lastOne;
    setToolText("skipBtn", lastOne ? "最后一题" : usedSkip ? "放过了" : "先放一放");
    skipBtn.title = lastOne ? "这是今日任务的最后一题，拼完就完成啦" : usedSkip ? "这道题已经放过一次，这次要拼完" : "想不出来可以先放到最后";
  } else {
    var skipRec = state.caught[task.key];
    var skipLocked = !!(skipRec && skipRec.skips >= 2);
    skipBtn.disabled = skipLocked;
    setToolText("skipBtn", skipLocked ? "跑不掉了" : "换一只");
    skipBtn.title = "";
  }
  renderAlbum();
  renderRewards();
}
/* 统一形象入口：有参数化精灵就用精灵，没有就退回 emoji。
 * 同一个词在图鉴、答题区、错词榜里必须是同一只，孩子才能靠形象记词。 */
function spriteHtml(word, fallback) {
  if (typeof SPRITES !== "undefined" && word) return SPRITES.svg(word);
  return '<span class="sprite-emoji">' + (fallback || "🌱") + "</span>";
}
function renderAlbum() {
  var album = document.getElementById("album");
  album.innerHTML = "";
  var owned = 0;
  // 只显示已收服的精灵：拼对一个，图鉴里就多一个；没拼对的不占位
  // 跳过或答错过的词也会留下记录（times 仍是 0），这里要排除掉
  WORDS.forEach(function (w) {
    var rec = state.caught[w.en];
    if (!rec || !rec.times) return;
    owned++;
    var d = document.createElement("div");
    d.className = "card-slot owned";
    if (rec.times >= 3) d.classList.add("mastered");
    d.innerHTML = '<div class="face">' + spriteHtml(w.en, w.emoji) + '</div><div class="en">' + w.en + '</div>';
    d.title = w.zh + " · 已拼对 " + rec.times + " 次" + (rec.times >= 3 ? " · 已掌握" : "");
    album.appendChild(d);
  });
  if (owned === 0) {
    var tip = document.createElement("div");
    tip.className = "album-empty";
    tip.textContent = "图鉴还是空的 🌱 拼对一个单词，就会有一只小精灵出现在这里。";
    album.appendChild(tip);
  }
  document.getElementById("albumCount").textContent = "已收服 " + owned + " / " + WORDS.length;
}
function renderRewards() {
  var box = document.getElementById("rewards");
  box.innerHTML = "";
  if (!REWARDS.length) {
    box.innerHTML = '<div class="empty-tip">还没配置奖品，请家长点右上角「家长管理」添加。</div>';
  }
  REWARDS.forEach(function (r, i) {
    var can = state.stars >= r.cost;
    var d = document.createElement("div");
    d.className = "reward" + (can ? " ready" : "");
    d.innerHTML = '<div class="rface">' + esc(r.icon) + '</div>' + '<div class="rinfo"><div class="rname">' + esc(r.name) + '</div>' + '<div class="rcost">⭐ ' + r.cost + (can ? " · 可以换啦" : " · 还差 " + (r.cost - state.stars)) + '</div></div>';
    var btn = document.createElement("button");
    btn.className = "rget";
    btn.textContent = can ? "兑换" : "攒一攒";
    btn.disabled = !can;
    btn.addEventListener("click", function () {
      return redeem(i);
    });
    d.appendChild(btn);
    box.appendChild(d);
  });
  document.getElementById("shopCount").textContent = "共 " + REWARDS.length + " 项 · 累计赚得 " + state.totalEarned + " 星";
  var hist = document.getElementById("redeems");
  hist.innerHTML = "";
  if (!state.redeems.length) return;
  var title = document.createElement("div");
  title.style.cssText = "font-weight:800;margin:14px 2px 4px;";
  title.textContent = "🧾 兑换记录";
  hist.appendChild(title);
  state.redeems.slice().reverse().forEach(function (rec, ri) {
    var row = document.createElement("div");
    row.className = "redeem-row";
    var when = rec.time ? new Date(rec.time).toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }) : "";
    row.innerHTML = '<span class="time">' + when + '</span>' + '<span class="rname2">' + esc(rec.icon) + " " + esc(rec.name) + '</span>' + '<span>⭐ ' + rec.cost + '</span>' + '<span class="badge ' + (rec.done ? "done" : "wait") + '">' + (rec.done ? "已兑现" : "待兑现") + '</span>';
    if (!rec.done) {
      var btn = document.createElement("button");
      btn.className = "tiny-btn";
      btn.textContent = "✓ 已给奖励";
      btn.addEventListener("click", function () {
        var original = state.redeems.length - 1 - ri;
        state.redeems[original].done = true;
        state.redeems[original].doneAt = Date.now();
        save();
        renderRewards();
        toast("已标记为兑现", "good");
      });
      row.appendChild(btn);
    }
    hist.appendChild(row);
  });
}
// 首页任务入口条：家长没勾任务时整条隐藏，勾了就一直是孩子看得见的"今日待办"
var TASK_BANNER_SHOW_MS = 5 * 60 * 1000; // 完成后庆祝条只留 5 分钟
var taskBannerTimer = null;
/* 手动收起「今日任务已完成」。
   原来是干等 5 分钟自动消失，孩子想接着看题也得跟这条抢地方；
   现在主按钮直接叫「知道了」，点一下就到明天。
   只记日期不记时间：第二天 taskDate 变了，这条自然重新出现，不需要清理逻辑。 */
function dismissTaskBanner() {
  if (!state.taskDate) return;
  state.taskBannerOff = state.taskDate;
  save();
  renderTaskBanner();
}
function renderTaskBanner() {
  var el = document.getElementById("taskBanner");
  if (!el) return;
  var items = taskItems();
  /* 到期复习也走这条 banner：原来它只认家长任务，没布置任务时整条隐藏，
     而「复习计划」在错词榜下面的折叠区里 —— 最该做的事在最不显眼的地方。
     现在把到期词提到 banner 上，和任务共用同一个主按钮。 */
  var due = typeof memDueCount === "function" ? memDueCount() : 0;
  var inMem = !!(state.drillMode && state.drillKind === "memory");
  if (!items.length && due <= 0 && !inMem) {
    if (taskBannerTimer) {
      clearTimeout(taskBannerTimer);
      taskBannerTimer = null;
    }
    el.hidden = true;
    return;
  }
  // 完成态：满 5 分钟就把整条收起，第二天清单重置后会重新出现。
  // 有到期词或正在复习时不能收 —— 否则复习做到一半按钮就没了，退不出去。
  var doneNow = taskDoneCount();
  var finishedNow = items.length > 0 && doneNow >= items.length;
  if (finishedNow && !state.taskMode && !inMem && due <= 0) {
    if (state.taskDate && state.taskBannerOff === state.taskDate) {
      if (taskBannerTimer) {
        clearTimeout(taskBannerTimer);
        taskBannerTimer = null;
      }
      el.hidden = true;
      return;
    }
    if (!state.taskFinishedAt) {
      // 老存档：以前完成过但没记时间，从这次看到开始给 5 分钟
      state.taskFinishedAt = Date.now();
      save();
    }
    var leftMs = TASK_BANNER_SHOW_MS - (Date.now() - state.taskFinishedAt);
    if (leftMs <= 0) {
      el.hidden = true;
      return;
    }
    if (taskBannerTimer) clearTimeout(taskBannerTimer);
    (function (wait) {
      taskBannerTimer = setTimeout(function () {
        taskBannerTimer = null;
        renderTaskBanner();
      }, wait + 50);
    })(leftMs);
  } else if (taskBannerTimer) {
    clearTimeout(taskBannerTimer);
    taskBannerTimer = null;
  }
  el.hidden = false;
  var total = items.length;
  var done = taskDoneCount();
  var wCount = 0;
  var sCount = 0;
  for (var i = 0; i < items.length; i += 1) {
    if (items[i].kind === "sentence") sCount += 1;else wCount += 1;
  }
  var finished = total > 0 && done >= total;
  var pct = total ? Math.round(done * 100 / total) : 0;
  var pending = Math.max(0, total - done);
  /* 一轮复习最多练几个（memReviewMax 会按 dailyGoal 浮动），
     按钮上写这一轮的数，不写积压总数 —— 否则写着「复习 30 个」，实际只出 20 道，等于骗人 */
  var reviewN = due;
  if (reviewN > 0 && typeof memReviewMax === "function") reviewN = Math.min(reviewN, memReviewMax());
  var titleEl = document.getElementById("taskBannerTitle");
  var subEl = document.getElementById("taskBannerSub");
  var barEl = document.getElementById("taskBarFill");
  var barWrap = barEl ? barEl.parentNode : null;
  if (barWrap) barWrap.hidden = total === 0;
  var goBtn = document.getElementById("taskGoBtn");
  if (inMem) {
    titleEl.textContent = "📅 到期复习进行中";
    subEl.textContent = "还剩 " + state.drillQueue.length + " 个 · 练完就回今天的正题";
  } else if (state.taskMode) {
    titleEl.textContent = "📋 今日任务进行中";
    subEl.textContent = "已完成 " + done + " / " + total + " 题 · 坚持一下就到啦";
  } else if (due > 0) {
    /* 优先级：到期复习 > 家长任务。复习只有 2-3 分钟，而且拖一天就要多背一遍；
       任务做完还有 banner 上的「已完成」可以看，顺序反过来则复习永远排在最后。 */
    titleEl.textContent = total > 0 ? "📅 先复习，再做任务" : "📅 复习时间";
    subEl.textContent = "有 " + reviewN + " 个词到期了（约 2-3 分钟）" +
      (pending > 0 ? "，练完还剩 " + pending + " 道今日任务" : "，温一遍才记得牢");
  } else if (finished) {
    titleEl.textContent = "🎉 今日任务已完成";
    subEl.textContent = "共 " + total + " 题（" + wCount + " 词 · " + sCount + " 句）· 明天再来";
  } else {
    titleEl.textContent = "📋 今日任务";
    subEl.textContent = "共 " + total + " 题（" + wCount + " 词 · " + sCount + " 句），做完自动发成绩";
  }
  if (barEl) barEl.style.width = pct + "%";
  el.classList.toggle("on", !!(state.taskMode || inMem));
  el.classList.toggle("finished", finished && !inMem && due <= 0);
  if (inMem) goBtn.textContent = "退出复习";
  else if (state.taskMode) goBtn.textContent = "先退出";
  else if (due > 0) goBtn.textContent = "先复习 " + reviewN + " 个词";
  /* 完成态没有「再点一下继续」的语义，这个按钮就是关闭键，别再叫「已做完」——
     那读起来像状态标签，孩子不会去点，只好干等 5 分钟 */
  else if (finished) goBtn.textContent = "知道了";
  else if (done > 0) goBtn.textContent = "继续做 · 还剩 " + pending;
  else goBtn.textContent = "完成当日任务";
  /* 主按钮被复习占用时，任务必须还有一条路可走：孩子可能今天就想先做家长布置的，
     或者复习练一半退出来 —— 不能让任务点不到。 */
  var altBtn = document.getElementById("taskAltBtn");
  if (altBtn) {
    var showAlt = due > 0 && pending > 0 && !state.taskMode && !inMem;
    altBtn.hidden = !showAlt;
    if (showAlt) altBtn.textContent = "或先做今日任务（还剩 " + pending + "）";
  }
}

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c];
  });
}
function redeem(i) {
  var r = REWARDS[i];
  if (!r || state.stars < r.cost) return;
  state.stars -= r.cost;
  state.redeems.push({
    icon: r.icon,
    name: r.name,
    cost: r.cost,
    time: Date.now(),
    done: false
  });
  save();
  render();
  toast("🎉 兑换成功：" + r.name + "，记得找爸爸妈妈兑现哦", "good");
}
function toast(msg, kind) {
  var el = document.getElementById("toast");
  el.textContent = msg;
  el.className = "toast show" + (kind ? " " + kind : "");
  clearTimeout(el._t);
  el._t = setTimeout(function () {
    return el.classList.remove("show");
  }, 3200);
}
function pick(id) {
  if (state.locked) return;
  if (state.stage === "recognize") return; // 认读阶段不接收字母输入
  var t = state.tiles.find(function (x) {
    return x.id === id;
  });
  if (!t || t.used) return;
  t.used = true;
  state.picked.push(id);
  render();
  if (state.picked.length === answerLetters(currentTask().en).length) {
    state.locked = true;
    setTimeout(check, 220);
  }
}
function undoAt(pos) {
  if (state.locked || pos >= state.picked.length) return;
  var id = state.picked[pos];
  state.tiles.find(function (x) {
    return x.id === id;
  }).used = false;
  state.picked.splice(pos, 1);
  render();
}
function undoLast() {
  if (state.locked || !state.picked.length) return;
  undoAt(state.picked.length - 1);
}
// 同一题错满 3 次直接给答案：既不让"答错就有答案"变成习惯，也不让孩子卡死
var ANSWER_AFTER_WRONG = 3;

/* ---------- 练习模式的星星地板与天花板 ----------
 * 背景：战斗有 60 星/天上限、熟词半价、重开衰减三重限制，练习模式一个都没有。
 * 单题 6 星（base 2 × 连击 3 倍）可以无限刷，约 2 小时就能把 1980 星的换装目录买空，
 * 而皮肤定价的假设是「一天约 50 星、精品 480 ≈ 8 天」。两个入口必须用同一把尺。
 *
 * 上限 60 与战斗对齐：两种模式一天合计约 120 星，最便宜的 120 星皮肤 = 1 天、480 = 4 天。
 * 常量 PRACTICE_DAILY_CAP 定义在 store.js（家长页也要显示同一个上限）。
 * 熟词半价沿用战斗的 masteredAt=3 口径（也就是「，已掌握！」那句提示的阈值）。 */
var PRACTICE_MASTERED_AT = 3;
function revealSpelling(task) {
  var ans = answerLetters(task.en);
  // 已经放对的字母保留，剩下的一次补齐，让孩子看到完整的词
  for (var i = state.picked.length; i < ans.length; i += 1) {
    var ch = ans.charAt(i);
    var t = state.tiles.find(function (x) {
      return !x.used && x.ch === ch;
    });
    if (!t) continue;
    t.used = true;
    state.picked.push(t.id);
  }
  state.locked = true;
  state.hintMsg = "答案是 " + task.en + (task.zh ? "（" + task.zh + "）" : "") + "。跟我读一遍，下一题再来认它。";
  save();
  render();
  speak(task.en);
  toast("这题看了答案：" + task.en + "，不计星星", "oops");
  setTimeout(function () {
    newRound();
  }, 4500);
}
function check() {
  var task = currentTask();
  var typed = state.picked.map(function (id) {
    return state.tiles.find(function (x) {
      return x.id === id;
    }).ch;
  }).join("");
  if (typed === answerLetters(task.en)) {
    var rec = state.caught[task.key] || {
      times: 0,
      lastRound: -20
    };
    var isNew = rec.times === 0;
    /* 熟词判定要在 times 自增之前取，和 battleMarkCorrect() 的口径一致：
       第 3 次答对这句给「已掌握」，这一次仍按全价，从下一次起半价。 */
    var masteredNow = rec.times >= PRACTICE_MASTERED_AT;
    state.caught[task.key] = rec;
    /* 记忆曲线记账必须在 times 自增之前：memNote 内部会触发 memEnsure 的懒迁移，
       而迁移是「按 times 推算初始 box」的。先自增再记账，等于告诉迁移「这词已经练过 1 次」，
       新词会被判成 box 1，再被 memNote 加到 2 —— 一次作答记了两步。 */
    if (typeof memNote === "function") {
      var hintNow = state.hintCount || 0;
      if (hintNow >= 2) memNote(task.key, false, false);   // 看了答案 = 没回忆起来
      else memNote(task.key, true, hintNow === 0);          // 零提示才算独立回忆
    }
    rec.times += 1;
    rec.lastRound = state.round;
    rec.misses = Math.max(0, (rec.misses || 0) - 1);
    rec.skips = 0;
    // 错词特训：拼对一个就从队列里划掉一个，划空就算这一轮过完
    var drillFinished = false;
    if (state.drillMode) {
      var dqi = state.drillQueue.indexOf(task.key);
      if (dqi >= 0) {
        state.drillQueue.splice(dqi, 1);
        state.drillDone += 1;
      }
      if (!state.drillQueue.length) drillFinished = true;
    }
    // 提示按次计费：第 1 次只给一个字母，算"帮了一把"；第 2 次直接把整词答案摆出来，
    // 那就等于抄答案——本词不给星、不计目标和任务清单，连击也断，否则刷提示就能完成今日目标
    var hints = state.hintCount || 0;
    var answerShown = hints >= 2;
    // 特训里自己拼出来，等于当场证明会了：一次把欠账清掉。
    // 否则欠 3 次的词练一轮只少 1 次，孩子会觉得"白练了"，错词榜永远清不干净
    if (state.drillMode && !answerShown) rec.misses = 0;
    if (answerShown) state.combo = 0;else state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    var mult = SCORE.comboBonus ? state.combo >= 8 ? 3 : state.combo >= 5 ? 2 : state.combo >= 3 ? 1.5 : 1 : 1;
    var gain = Math.max(0, Math.round(SCORE.base * mult) + (isNew ? SCORE.newBonus : 0) - hints * SCORE.hintPenalty);
    if (answerShown) gain = 0;
    /* 熟词半价：times 只增不减，一个词练到第 4 次还按全价发星，等于鼓励刷最熟的那几个词 */
    if (masteredNow && gain > 0) gain = Math.round(gain / 2);
    /* 今日练习额度：练满 60 星后照样算练习、算目标、算记忆曲线，只是不再发星 */
    var practiceRoom = Math.max(0, PRACTICE_DAILY_CAP - (state.practiceStars || 0));
    var capHit = false;
    if (gain > practiceRoom) {
      gain = practiceRoom;
      capHit = true;
    }
    state.practiceStars = (state.practiceStars || 0) + gain;
    state.stars += gain;
    state.totalEarned += gain;
    state.badPos = -1;
    state.hintMsg = "";
    // 今日目标：只统计家长勾选的题型；没勾的题型照常练、照常给星，只是不推进目标
    syncDaily();
    var sentenceTask = state.kind === "sentence";
    var countsToday = sentenceTask ? SCORE.dailySentence : SCORE.dailyWord;
    state.dailyStars += gain;
    state.dailyBest = Math.max(state.dailyBest, state.combo);
    if (isNew && !answerShown) state.dailyNew += 1;
    if (!answerShown) {
      if (sentenceTask) state.dailySentences += 1;else state.dailyWords += 1;
      if (countsToday) state.dailyCount += 1;
    }
    // 任务清单：答对一题就划掉一题，清单全部做完才算完成
    var roundKey = currentRoundKey();
    var inTaskList = false;
    if (taskActive() && roundKey) {
      var listItems = taskItems();
      for (var li = 0; li < listItems.length; li += 1) {
        if (listItems[li].key === roundKey) {
          inTaskList = true;
          break;
        }
      }
    }
    if (!answerShown) {
      if (inTaskList && state.taskDone.indexOf(roundKey) < 0) state.taskDone.push(roundKey);
      if (state.taskMode && roundKey) {
        var qi = state.taskQueue.indexOf(roundKey);
        if (qi >= 0) state.taskQueue.splice(qi, 1);
      }
    } else if (state.taskMode && roundKey && state.taskQueue.length > 1) {
      // 看了答案不能算做过：排到队尾，过一会儿还要自己拼一遍
      var ai = state.taskQueue.indexOf(roundKey);
      if (ai >= 0) {
        state.taskQueue.splice(ai, 1);
        state.taskQueue.push(roundKey);
      }
    }
    var goalReached = false;
    if (taskActive()) {
      if (taskAllFinished() && !state.dailyDone) {
        state.dailyDone = true;
        state.taskFinishedDate = state.dailyDate;
        state.taskFinishedAt = Date.now();
        state.taskMode = false;
        state.taskQueue = [];
        goalReached = true;
      }
    } else if (!state.dailyDone && SCORE.dailyGoal > 0 && state.dailyCount >= SCORE.dailyGoal) {
      state.dailyDone = true;
      goalReached = true;
    }
    save();
    render();
    document.getElementById("creatureFace").classList.remove("pop");
    void document.getElementById("creatureFace").offsetWidth;
    document.getElementById("creatureFace").classList.add("pop");
    speakTask(task);
    touchStreak();
    sfx(answerShown ? "no" : state.combo >= 3 ? "combo" : "ok");
    var tag = rec.times >= 3 ? "，已掌握！" : isNew ? "，新精灵！" : "，老朋友！";
    if (answerShown) {
      toast("这题看了答案，先不记星也不算数——下次自己拼出来 ⭐", "oops");
    } else {
      toast(capHit && gain === 0
        ? "🎉 答对了！今天的练习星星拿满了，明天再来——接着练照样算数、照常升记忆等级 ✨"
        : "🎉 答对 " + task.en + tag + " +" + gain + "⭐", "good");
    }
    if (goalReached) setTimeout(showDailyDone, 700);
    if (drillFinished) setTimeout(finishDrill, 1150);else setTimeout(newRound, 1150);
  } else {
    // 逐位比对：定位到第一个拼错的字母，只退回它和它后面的，不整词清空
    var pos = 0;
    var ansLetters = answerLetters(task.en);
    while (pos < typed.length && pos < ansLetters.length && typed.charAt(pos) === ansLetters.charAt(pos)) pos += 1;
    state.badPos = pos;
    state.locked = false;
    var back = state.picked.splice(pos, state.picked.length - pos);
    back.forEach(function (id) {
      var t = state.tiles.find(function (x) {
        return x.id === id;
      });
      if (t) t.used = false;
    });
    var lost = 0;
    // 同一题只记一次错、只扣一次星，改的时候不再重复惩罚
    if (!state.wrongOnce) {
      state.wrongOnce = true;
      state.combo = 0;
      var missRec = state.caught[task.key] || { times: 0, lastRound: -20, misses: 0 };
      missRec.misses = (missRec.misses || 0) + 1;
      missRec.lastRound = Math.max(-20, state.round - 4);
      state.caught[task.key] = missRec;
      /* 答错：记忆等级归零、明天重新到期。这是间隔复习有效的前提 ——
         错了还留在高等级，等于告诉孩子「忘了也没关系」。
         同一题只记一次（外面已有 wrongOnce 守卫），改答案不重复惩罚。 */
      if (typeof memNote === "function") memNote(task.key, false, false);
      if (SCORE.wrongPenalty > 0 && state.stars > 0) {
        lost = Math.min(SCORE.wrongPenalty, state.stars);
        state.stars -= lost;
      }
    }
    // 先给"再想想"：只退回错的那一位，答案不揭晓；错到第 3 次才给答案
    state.wrongCount = (state.wrongCount || 0) + 1;
    if (state.wrongCount >= ANSWER_AFTER_WRONG) {
      revealSpelling(task);
      return;
    }
    state.hintMsg = "第 " + (pos + 1) + " 个字母不太对，再想想——从这一位重新选。";
    save();
    render();
    var card = document.getElementById("gameCard");
    card.classList.remove("shake");
    void card.offsetWidth;
    card.classList.add("shake");
    sfx("no");
    toast(lost ? "第 " + (pos + 1) + " 个字母不对，扣 " + lost + " ⭐" : "第 " + (pos + 1) + " 个字母不对，重选这一位", "oops");
  }
}
function giveHint() {
  if (state.locked) return;
  var task = currentTask();
  var pos = state.picked.length;
  var ch = answerLetters(task.en).charAt(pos);
  if (!ch) return;
  var target = state.tiles.find(function (t) {
    return !t.used && t.ch === ch;
  });
  if (!target) return;
  state.hintCount = (state.hintCount || 0) + 1;
  var hintMsg = "第 " + (pos + 1) + " 个字母是 “" + ch + "”，点金色发光的那块。";
  // 第二次提示等于抄答案，必须先讲清代价，别让孩子以为白给
  hintMsg += state.hintCount >= 2 ? "完整答案：" + task.en + "。这题不记星、不算今日目标，拼完记得再自己来一遍。" : "再点一次提示会给完整答案，但这题就不记星了。";
  state.hintMsg = hintMsg;
  document.getElementById("hintbox").textContent = hintMsg;
  var btn = Array.from(document.querySelectorAll(".tile")).find(function (b) {
    return b.textContent === ch && !b.disabled;
  });
  if (btn) {
    btn.classList.add("hinted");
    setTimeout(function () {
      btn.classList.remove("hinted");
    }, 1600);
  }
}
// ---------- 朗读（Web Speech API） ----------
// 手机和电脑的语音引擎差别很大：要等 voices 加载完、要挑到英语音色、
// 还不能再 cancel() 之后立刻 speak()（Chrome 会把这一句吞掉），所以统一收在这里。
var TT_VOICES = [];
var TT_TIMER = null;
var TT_WARNED = false;
function ttRefreshVoices() {
  if (!("speechSynthesis" in window)) return;
  try {
    TT_VOICES = window.speechSynthesis.getVoices() || [];
  } catch (e) {
    TT_VOICES = [];
  }
}
function ttPickVoice() {
  if (!TT_VOICES.length) ttRefreshVoices();
  var i, v;
  // 第一优先：本地合成的英文音色。Chrome 那些 "Google US English" 是网络音色，
  // 国内请求不到 Google 的 TTS 服务，会一直挂着队列不出声（就是不报错也不响）
  for (i = 0; i < TT_VOICES.length; i += 1) {
    v = TT_VOICES[i];
    if (v.localService !== false && /^en[-_]/i.test(v.lang || "")) return v;
  }
  for (i = 0; i < TT_VOICES.length; i += 1) {
    v = TT_VOICES[i];
    if (v.localService !== false && (/en/i.test(v.lang || "") || /english|英语/i.test(v.name || ""))) return v;
  }
  return null;
}
// 只有网络音色可用的环境，别再等合成器了
function ttHasUsableVoice() {
  return !!ttPickVoice();
}
if ("speechSynthesis" in window) {
  ttRefreshVoices();
  if (typeof window.speechSynthesis.addEventListener === "function") {
    window.speechSynthesis.addEventListener("voiceschanged", ttRefreshVoices);
  } else {
    window.speechSynthesis.onvoiceschanged = ttRefreshVoices;
  }
  // 有些浏览器要用户先碰一下页面才允许发声，第一下手势时静默"解锁"
  var ttUnlock = function () {
    try {
      window.speechSynthesis.resume();
    } catch (e) {}
    document.removeEventListener("touchstart", ttUnlock, true);
    document.removeEventListener("mousedown", ttUnlock, true);
  };
  document.addEventListener("touchstart", ttUnlock, true);
  document.addEventListener("mousedown", ttUnlock, true);
}
var TT_AUDIO = null;
var TT_LAST_TEXT = null;
// 播放彻底失败时的提示：把"被浏览器拦了"和"声音/网络有问题"分开说，别让人瞎猜
function ttFail(err) {
  if (err && err.name === "NotAllowedError") {
    if (!TT_WARNED) {
      TT_WARNED = true;
      toast("浏览器拦了自动播放：右键标签页看看是否静音，点一下页面我再放一次", "oops");
    }
    ttRetryOnGesture();
    return;
  }
  if (TT_WARNED) return;
  TT_WARNED = true;
  toast("没听到声音？检查一下系统音量，或换个网络再试", "oops");
}
// 下次点击/触摸时自动补播一次，避免"点了一次没声就再也点不出来"
function ttRetryOnGesture() {
  var once = function (evt) {
    document.removeEventListener("click", once, true);
    document.removeEventListener("touchstart", once, true);
    // 点的是"听一听"按钮本身：按钮自己会读，别叠着放两遍
    var el = evt && evt.target;
    while (el && el !== document.body) {
      if (el.id === "listenBtn") return;
      el = el.parentNode;
    }
    if (!TT_LAST_TEXT) return;
    var t = TT_LAST_TEXT;
    TT_WARNED = false;
    setTimeout(function () {
      speak(t, true);
    }, 0);
  };
  document.addEventListener("click", once, true);
  document.addEventListener("touchstart", once, true);
}
// 兜底发音：本地语音引擎不出声时，直接播在线音频
function ttSpeakFallback(str, onFail) {
  if (!str) return false;
  try {
    // 上一句还没播完就打断，别两句话叠在一起；顺手留个引用，避免被回收导致播到一半断掉
    if (TT_AUDIO) {
      try {
        TT_AUDIO.pause();
      } catch (e0) {}
      TT_AUDIO = null;
    }
    ttPlayQueue(ttAudioUrls(str), 0, onFail);
    return true;
  } catch (e) {
    return false;
  }
}
// 要读的文本先洗干净：下划线换成目标词、压掉多余空格、去掉标点前的空格
function ttCleanText(s) {
  var t = s === undefined || s === null ? "" : String(s);
  t = t.replace(/_+/g, " ");
  t = t.replace(/\s+/g, " ");
  t = t.replace(/\s+([,.!?;:])/g, "$1");
  t = t.trim();
  return t;
}
// 发音源队列：整句走百度（有道对随便一句常返回 500），单词走有道词典音（更准）
function ttAudioUrls(text) {
  var t = ttCleanText(text);
  if (!t) return [];
  var enc = encodeURIComponent(t);
  var youdao = "https://dict.youdao.com/dictvoice?type=2&audio=" + enc;
  var baidu = "https://fanyi.baidu.com/gettts?lan=en&text=" + enc + "&spd=3&source=web";
  var isSentence = t.indexOf(" ") >= 0;
  return isSentence ? [baidu, youdao] : [youdao, baidu];
}
function ttPlayQueue(urls, i, onFail) {
  if (i >= urls.length) {
    // 兜底音频播完/全部失败：关掉闪避，别让音效一直被压着
    ttMarkIdle(TT_SERIAL);
    if (typeof onFail === "function") onFail();
    return;
  }
  var done = false;
  var a;
  try {
    a = new Audio(urls[i]);
  } catch (e) {
    ttPlayQueue(urls, i + 1, onFail);
    return;
  }
  TT_AUDIO = a;
  a.volume = 1;
  var next = function () {
    if (done) return;
    done = true;
    ttPlayQueue(urls, i + 1, onFail);
  };
  var stop = function (err) {
    if (done) return;
    done = true;
    if (typeof onFail === "function") onFail(err);
  };
  a.onerror = next;
  var p = a.play();
  if (p && typeof p.catch === "function") {
    p.catch(function (err) {
      // 被自动播放策略拦住时换源也没用，直接交给上层提示
      if (err && err.name === "NotAllowedError") {
        stop(err);
        return;
      }
      next();
    });
  }
}
function speak(text, quiet) {
  var str = text === undefined || text === null ? "" : String(text);
  if (!str) return false;
  TT_LAST_TEXT = str;
  TT_SERIAL += 1;
  ttMarkActive(TT_SERIAL);
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    if (ttSpeakFallback(str, ttFail)) return true;
    ttMarkIdle(TT_SERIAL);
    if (!quiet && !TT_WARNED) {
      TT_WARNED = true;
      toast("这个浏览器不支持朗读，换 Chrome / Edge 试试", "oops");
    }
    return false;
  }
  // 系统里一个英文音色都没有：别等合成器干瞪眼，直接在点击当下放兜底音
  // 音色列表已加载、但本地一个英文音色都没有（Chrome 常见的 "Google US English"
  // 是网络音色，国内请求不到 Google TTS，队列一直挂着，不报错也不出声）。
  // 这种情况直接播在线音频；音频也放不出来，再退回合成器试一次。
  if (TT_VOICES.length && !ttHasUsableVoice()) {
    if (ttSpeakFallback(str, function (err) {
      if (err && err.name === "NotAllowedError") {
        ttMarkIdle(TT_SERIAL);
        ttFail(err);
        return;
      }
      ttSpeakSynth(str, quiet);
    })) return true;
  }
  if (!ttSpeakSynth(str, quiet)) ttMarkIdle(TT_SERIAL);
  return true;
}
function ttSpeakSynth(str, quiet) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return false;
  try {
    var synth = window.speechSynthesis;
    // 只有真在播的时候才 cancel，否则空 cancel 会让下一句哑掉
    if (synth.speaking || synth.pending) synth.cancel();
    if (TT_TIMER) {
      clearTimeout(TT_TIMER);
      TT_TIMER = null;
    }
    var voice = ttPickVoice();
    var settled = false;
    var useFallback = function () {
      if (settled) return;
      settled = true;
      try {
        synth.cancel();
      } catch (e1) {}
      ttSpeakFallback(str, function (err) {
        if (!quiet) ttFail(err);
      });
    };
    var play = function () {
      // 有些机器上一句播完会停在 paused，先恢复再播
      try {
        if (synth.paused) synth.resume();
      } catch (e2) {}
      var u = new SpeechSynthesisUtterance(str);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang || "en-US";
      } else {
        u.lang = "en-US";
      }
      u.rate = 0.8;
      u.pitch = 1;
      u.volume = 1;
      var serial = TT_SERIAL;
      var started = false;
      u.onstart = function () {
        started = true;
        settled = true;
      };
      u.onend = function () {
        settled = true;
        ttMarkIdle(serial);
      };
      u.onerror = function () {
        if (!started) useFallback();
        else ttMarkIdle(serial);
      };
      synth.speak(u);
      // 不能只看 speaking：假播放时队列里也挂着，1 秒还没开口就换在线音频
      setTimeout(function () {
        if (settled || started) return;
        useFallback();
      }, 1000);
    };
    // 隔一小会儿再播，绕开 Chrome"取消后立刻播放被吞"的坑
    TT_TIMER = setTimeout(play, 60);
    return true;
  } catch (e) {
    // 不支持语音的浏览器不影响主流程
    return false;
  }
}
document.getElementById("listenBtn").addEventListener("click", function () {
  speakTask(currentTask());
});
// 读这道题该读的东西：句型模式读整句，没有句型或单词模式就读单词
function speakTask(task) {
  if (!task) return false;
  var text = task.en || "";
  if (state.kind === "sentence" && task.sentence) {
    text = String(task.sentence).replace(/_+/, task.en);
  }
  return speak(text);
}
document.getElementById("hintBtn").addEventListener("click", giveHint);
document.getElementById("undoBtn").addEventListener("click", undoLast);
document.getElementById("resetBtn").addEventListener("click", function () {
  if (state.locked) return;
  state.tiles.forEach(function (t) {
    return t.used = false;
  });
  state.picked = [];
  render();
});
// 认读选项用事件委托：选项每次重建，不用重复绑定
document.getElementById("recOpts").addEventListener("click", function (e) {
  var btn = e.target;
  while (btn && btn !== this && !btn.classList.contains("rec-opt")) btn = btn.parentNode;
  if (!btn || btn === this || btn.disabled) return;
  answerRecog(parseInt(btn.getAttribute("data-i"), 10));
});
document.getElementById("sfxToggle").addEventListener("click", toggleSfx);

document.getElementById("skipBtn").addEventListener("click", function () {
  if (state.locked) return;
  // 错词特训：允许跳过，但词留在榜上——跳过等于白练一轮，孩子自己会算这笔账
  if (state.drillMode) {
    var dkey = currentTask().key;
    var dqi = state.drillQueue.indexOf(dkey);
    if (dqi >= 0) state.drillQueue.splice(dqi, 1);
    state.combo = 0;
    if (!state.drillQueue.length) {
      finishDrill();
      return;
    }
    save();
    newRound();
    toast(state.drillKind === "memory"
      ? "跳过了，这个词还在复习计划里"
      : "跳过了，这个词还留在错词榜上");
    return;
  }
  // 任务模式：只能"先放一放"，把这道题排到队尾，不能跳过不做
  if (state.taskMode) {
    var tkey = currentRoundKey();
    if (state.taskQueue.length <= 1 || state.taskSkipUsed.indexOf(tkey) >= 0) return;
    state.taskSkipUsed.push(tkey);
    var ti = state.taskQueue.indexOf(tkey);
    if (ti >= 0) state.taskQueue.splice(ti, 1);
    state.taskQueue.push(tkey);
    state.combo = 0;
    save();
    toast("先放一放，这道题待会儿再拼 ⏭️");
    newRound();
    return;
  }
  var task = currentTask();
  var rec = state.caught[task.key] || { times: 0, lastRound: -20, misses: 0 };
  if ((rec.skips || 0) >= 2) return; // 已锁：必须拼完
  rec.skips = (rec.skips || 0) + 1;
  rec.lastRound = Math.max(-20, state.round - 3);
  state.caught[task.key] = rec;
  state.combo = 0;
  save();
  toast(rec.skips >= 2 ? "这只精灵跑不掉了，下次遇到必须拼完" : "换一只，连击从头再来");
  newRound();
});

// 完成今日目标的仪式：给一次"今天到此为止"的明确收尾，替代无限刷关
var dailyDoneEl = document.getElementById("dailyDone");
var lastReport = null;

// 顶栏目标胶囊：拼写、阅读共用一套显示，避免两处各写一份后进度对不上
function renderDailyPill(scope) {
  var hasTask = taskActive();
  var taskDoneN = taskDoneCount();
  var taskTotalN = taskItems().length;
  document.getElementById("dailyCount").textContent = hasTask ? taskDoneN : state.dailyCount;
  document.getElementById("dailyGoal").textContent = hasTask ? taskTotalN : SCORE.dailyGoal;
  var dailyPill = document.getElementById("dailyPill");
  dailyPill.classList.toggle("done", hasTask ? taskDoneN >= taskTotalN : state.dailyDone);
  var kind = scope || (state.mode === "reading" ? "reading" : state.kind === "sentence" ? "sentence" : "word");
  var countsNow = kind === "reading" ? SCORE.dailyReading !== false : kind === "sentence" ? SCORE.dailySentence : SCORE.dailyWord;
  dailyPill.classList.toggle("off", !hasTask && !countsNow && !state.dailyDone);
  dailyPill.title = hasTask ? "今日任务进度：把家长勾选的题做完就算完成" : countsNow ? "今天的练习目标" : "这个题型不计入今日目标，换成勾选的题型才有进度";
  renderStreak();
}

function renderDailyStats() {
  var rows = [];
  if (taskActive()) {
    var items = taskItems();
    rows.push(["今日任务", taskDoneCount() + " / " + items.length + " 题"]);
  }
  rows.push(["今日练习", "单词 " + state.dailyWords + " 个 · 句子 " + state.dailySentences + " 句" + (state.dailyRead ? " · 阅读 " + state.dailyRead + " 题" : "")]);
  rows.push(["获得星星", "+" + state.dailyStars + " ⭐"]);
  rows.push(["最高连击", state.dailyBest + " 连"]);
  if (state.dailyNew > 0) rows.push(["新收服", state.dailyNew + " 只精灵"]);
  var miss = topMissWords(3);
  if (miss.length) {
    var names = [];
    for (var i = 0; i < miss.length; i += 1) names.push(miss[i].en);
    rows.push(["要多练", names.join("、")]);
  }
  var html = "";
  for (var j = 0; j < rows.length; j += 1) {
    html += '<div class="stat-row"><span>' + esc(rows[j][0]) + "</span><b>" + esc(rows[j][1]) + "</b></div>";
  }
  var box = document.getElementById("dailyStats");
  if (box) box.innerHTML = html;
}

function pushDailyReport(auto) {
  var report = lastReport || buildDailyReport();
  var msg = document.getElementById("dailyPushMsg");
  if (msg) {
    msg.className = "push-msg";
    msg.textContent = "正在发送…";
  }
  sendPush(report.title, report.text, function (ok, info) {
    if (msg) {
      msg.textContent = ok ? "已发送，家长微信的「服务通知」里会收到。" : "发送失败：" + info;
      msg.className = "push-msg " + (ok ? "ok" : "bad");
    }
    if (ok) {
      state.dailyPushed = state.dailyDate;
      save();
      if (!auto) toast("成绩已发到家长微信 📤", "good");
    } else if (!auto) {
      toast("没发出去，可以改用「复制成绩」", "oops");
    }
  });
}

function showDailyDone() {
  var viaTask = taskActive() && taskAllFinished();
  lastReport = buildDailyReport();
  var titleEl = document.getElementById("dailyDoneTitle");
  if (titleEl) titleEl.textContent = viaTask ? "今天的任务全部做完啦！" : "今天的目标完成啦！";
  var textEl = document.getElementById("dailyDoneText");
  if (viaTask) {
    var items = taskItems();
    var wNum = 0;
    var sNum = 0;
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].kind === "sentence") sNum += 1;else wNum += 1;
    }
    textEl.textContent = "家长勾的 " + items.length + " 题（" + wNum + " 个单词 · " + sNum + " 个句子）全部练完了。精灵们都记住你了。";
  } else {
    textEl.textContent = "今天拼对 " + state.dailyCount + " 个（" + dailyScopeText() + "），目标完成。精灵们都记住你了。";
  }
  renderDailyStats();
  var msg = document.getElementById("dailyPushMsg");
  if (msg) {
    msg.className = "push-msg";
    msg.textContent = PUSH.enabled && PUSH.key ? "" : "还没配微信推送，家长可以在「家长管理 → 微信推送」里开启。";
  }
  var autoSend = !!(PUSH.enabled && PUSH.key && state.dailyPushed !== state.dailyDate);
  dailyDoneEl.hidden = false;
  speak("Well done!");
  // 等仪式动画走完再发，避免弹窗还没看清就跳状态
  if (autoSend) setTimeout(function () { pushDailyReport(true); }, 900);
}
document.getElementById("dailyContinue").addEventListener("click", function () {
  dailyDoneEl.hidden = true;
});
document.getElementById("taskGoBtn").addEventListener("click", function () {
  /* 主按钮的语义完全由 renderTaskBanner 的优先级决定，这里必须按同一顺序判断，
     否则「文字写复习、点了却起任务」这种错位最难查。 */
  if (state.drillMode && state.drillKind === "memory") {
    exitDrill();
    return;
  }
  if (state.taskMode) {
    exitTask();
    return;
  }
  var dueNow = typeof memDueCount === "function" ? memDueCount() : 0;
  if (dueNow > 0 && typeof startMemReview === "function") {
    startMemReview();
    return;
  }
  if (taskAllFinished()) {
    dismissTaskBanner();
    toast("今天的任务做完啦，明天再来", "good");
    return;
  }
  startTask();
});
var taskAltBtn = document.getElementById("taskAltBtn");
if (taskAltBtn) taskAltBtn.addEventListener("click", function () {
  // startTask 自己会收掉 drillMode，这里不用重复处理
  startTask();
});
document.getElementById("dailyRest").addEventListener("click", function () {
  dailyDoneEl.hidden = true;
  toast("今天到这儿，明天再来喂精灵 🌙", "good");
});
document.getElementById("dailyPush").addEventListener("click", function () {
  if (!PUSH.key) {
    toast("还没配微信推送，先去家长管理里设置 🎯", "oops");
    goParent();
    return;
  }
  pushDailyReport(false);
});
document.getElementById("dailyCopy").addEventListener("click", function () {
  var report = lastReport || buildDailyReport();
  if (copyText(report.title + "\n" + report.text)) toast("成绩已复制，粘贴到微信发给家长就行", "good");else toast("复制失败，可以长按页面手动选择", "oops");
});
