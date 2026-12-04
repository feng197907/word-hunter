/* 独立家长页 parent.html 的全部逻辑。
 * 不引 game.js / reading.js / ui.js（那是孩子端 + 全套出题渲染），所以这里自带：
 * 1) 一份和 game.js 相同字段的 state + load()/save()，直接读写同一份 localStorage 存档；
 * 2) esc / toast / todayKey 这几个小工具；
 * 3) 家长面板：密码门、找回码、积分、每日任务、奖品、推送、账号、数据重置。
 * 与弹窗时代的差别：整页操作，各分区「保存即生效、不关窗」，锁定靠右上角/底部按钮或离开页面。 */

/* ---------- 存档状态（字段与 game.js 的 save() 严格一致，两边才能互通） ---------- */
var state = {
  stars: 0,
  combo: 0,
  bestCombo: 0,
  streak: 0,
  bestStreak: 0,
  streakDate: "",
  caught: {},
  round: 0,
  wrongCount: 0,
  dailyCount: 0,
  dailyDate: "",
  dailyDone: false,
  dailyWords: 0,
  dailySentences: 0,
  dailyRead: 0,
  dailyStars: 0,
  dailyNew: 0,
  dailyBest: 0,
  dailyPushed: "",
  /* 练习模式的今日发星额度。家长页不玩练习，但 save() 是整份覆盖写的：
     漏掉这两个字段，家长进来改个设置就会把孩子的练习额度清零 —— 白送一天的刷星机会。 */
  practiceStars: 0,
  practiceDate: "",
  locked: false,
  redeems: [],
  totalEarned: 0,
  mode: "word",
  skipWarmup: false,
  book: "4上",
  caughtByBook: {},
  taskMode: false,
  taskQueue: [],
  taskDone: [],
  taskTotalCount: 0,
  taskDate: "",
  taskFinishedDate: "",
  taskFinishedAt: 0,
  /* 与 game.js 同步：孩子点掉「今日任务已完成」的日期键 */
  taskBannerOff: "",
  taskSkipUsed: [],
  readDone: {},
  readRedo: {},
  /* 这篇的星星已经发过了。和 readDone 分开：readDone 记「读完」，readPaid 记「给过星」。
     只用 readDone 判重读会被「答一题就退出」绕过 —— 星星已发，但篇目还没算读完。 */
  readPaid: {},
  battleUnlocked: 1,
  battleDailyStars: 0,
  battleDailyDate: "",
  battlePlays: {},
  skins: {},
  skinUse: "fox",
  skinSpent: 0,
  items: {},
  savedAt: 0
};

function loadState() {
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
    state.dailyPushed = data.dailyPushed || "";
    state.practiceStars = data.practiceStars > 0 ? data.practiceStars : 0;
    state.practiceDate = data.practiceDate || "";
    state.taskDone = Array.isArray(data.taskDone) ? data.taskDone : [];
    state.taskQueue = Array.isArray(data.taskQueue) ? data.taskQueue : [];
    state.taskTotalCount = data.taskTotalCount || 0;
    state.taskDate = data.taskDate || "";
    state.taskFinishedDate = data.taskFinishedDate || "";
    state.taskFinishedAt = data.taskFinishedAt || 0;
    state.taskBannerOff = data.taskBannerOff || "";
    state.taskSkipUsed = Array.isArray(data.taskSkipUsed) ? data.taskSkipUsed : [];
    state.readDone = data.readDone && typeof data.readDone === "object" ? data.readDone : {};
    state.readRedo = data.readRedo && typeof data.readRedo === "object" ? data.readRedo : {};
    state.readPaid = data.readPaid && typeof data.readPaid === "object" ? data.readPaid : {};
    state.skins = data.skins && typeof data.skins === "object" ? data.skins : {};
    state.skinUse = data.skinUse || "fox";
    state.skinSpent = data.skinSpent || 0;
    state.items = data.items && typeof data.items === "object" ? data.items : {};
    state.taskMode = false;
    state.mode = data.mode || "word";
    state.skipWarmup = !!data.skipWarmup || state.mode !== "word";
    state.book = TEXTBOOKS[data.book] ? data.book : "4上";
    try {
      var cb = JSON.parse(localStorage.getItem(CAUGHT_KEY) || "{}");
      state.caughtByBook = cb && typeof cb === "object" ? cb : {};
    } catch (e) {
      state.caughtByBook = {};
    }
    // 老存档：把旧的全局 caught 迁到当前册（与 game.js load() 同一条迁移规则）
    if (!state.caughtByBook[state.book] && Object.keys(state.caught).length) {
      state.caughtByBook[state.book] = state.caught;
    }
    state.caught = state.caughtByBook[state.book] || {};
  } catch (e) {
    // 存档损坏时忽略，不影响配置功能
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
      dailyPushed: state.dailyPushed,
      practiceStars: state.practiceStars,
      practiceDate: state.practiceDate,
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
  if (typeof acctTouch === "function") acctTouch();
}

function todayKey() {
  var d = new Date();
  return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
}

// 每天零点后自动重置今日进度（与 game.js 同一套规则，只动内存，保存时机交给各分区）
function syncDaily() {
  var t = todayKey();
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
    state.battleDailyStars = 0;
    state.battleDailyDate = t;
    state.battlePlays = {};
    state.battleMsToday = 0;
    state.battleMsDate = t;
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
    state.taskDone = [];
    state.taskQueue = [];
    state.taskSkipUsed = [];
    state.taskDate = t;
    state.taskMode = false;
    state.taskFinishedDate = "";
    state.taskFinishedAt = 0;
    state.taskBannerOff = "";
  }
  /* 与 game.js 同一条规则：战斗时长按自己的日期键单独清，避免 dailyDate 提前对齐时漏清 */
  if (state.battleMsDate !== t) {
    state.battleMsToday = 0;
    state.battleMsDate = t;
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
  }
}

/* 家长页只显示「现在是哪个孩子」，切换动作交回游戏页的选孩子界面：
   两处各维护一套存档键命名空间太容易错，切换只留一个入口。 */
function ppPaintChild() {
  var el = document.getElementById("ppChildName");
  if (!el) return;
  var mem = typeof acctChildMem === "function" ? acctChildMem() : null;
  el.textContent = mem && mem.name ? "当前孩子：" + mem.name : "当前孩子：未选择";
}

/* ---------- 小工具 ---------- */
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
function toast(msg, kind) {
  var el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.className = "toast show" + (kind ? " " + kind : "");
  clearTimeout(el._t);
  el._t = setTimeout(function () {
    return el.classList.remove("show");
  }, 3200);
}
/* 孩子端才有的整页重绘；家长页各分区自己刷新，这里留空壳让搬过来的代码不用改 */
function render() {}

/* ---------- 页面结构与标题 ---------- */
var ppTitle = document.getElementById("ppTitle");
var ppLockTop = document.getElementById("ppLockTop");
var parentGate = document.getElementById("parentGate");
var parentPanel = document.getElementById("parentPanel");
var parentPwd = document.getElementById("parentPwd");
var parentPwd2 = document.getElementById("parentPwd2");
var gateMsg = document.getElementById("gateMsg");
var gateTip = document.getElementById("gateTip");
var parentPwdLabel = document.getElementById("parentPwdLabel");
var unlockParentBtn = document.getElementById("unlockParentBtn");
var parentRecover = document.getElementById("parentRecover");
var recStep1 = document.getElementById("recStep1");
var recStep2 = document.getElementById("recStep2");
var recCodeInput = document.getElementById("recCode");
var recMsg = document.getElementById("recMsg");
var recMsg2 = document.getElementById("recMsg2");
var recNew1 = document.getElementById("recNew1");
var recNew2 = document.getElementById("recNew2");
var recCard = document.getElementById("recCard");
var recCardCode = document.getElementById("recCardCode");
var recCardTip = document.getElementById("recCardTip");
var recFallback = document.getElementById("recFallback");
var recResetWord = document.getElementById("recResetWord");
var recResetMsg = document.getElementById("recResetMsg");
var forgotBtn = document.getElementById("forgotBtn");
var recCardReturn = "gate";
var rewardRows = document.getElementById("rewardRows");

function refreshParentGate() {
  var has = hasParentPin();
  gateTip.textContent = has ? "请输入家长密码，解锁后才能修改积分规则和奖品。" : "首次使用请先设置家长密码，之后只有输入密码才能改积分和奖品。";
  parentPwdLabel.textContent = has ? "家长密码" : "设置家长密码";
  parentPwd2.hidden = has;
  unlockParentBtn.textContent = has ? "🔓 解锁配置" : "✅ 设置并进入";
  forgotBtn.hidden = !has;
  parentPwd.value = "";
  parentPwd2.value = "";
  gateMsg.textContent = "";
  document.getElementById("changePwdMsg").textContent = "";
}
function showGate() {
  /* 底栏只在解锁后出现：密码门上留着四格等于告诉孩子「这里有四个入口」 */
  var bar = document.getElementById("ppTabBar");
  if (bar) bar.hidden = true;
  parentGate.hidden = false;
  parentPanel.hidden = true;
  parentRecover.hidden = true;
  recCard.hidden = true;
  ppLockTop.hidden = true;
  ppTitle.textContent = "🔒 家长管理";
}
function showPanelTitle() {
  /* 标题别再写「（已解锁）」：顶栏只有 390 宽，返回按钮 + 标题 + 锁定按钮三家抢，
     加了括号就变成「家长管理（已…」。解锁状态由右边那颗绿色「锁定」按钮说 */
  ppTitle.textContent = "🔓 家长管理";
  ppLockTop.hidden = false;
}

/* ---------- 找回密码 ---------- */
function showRecoverView() {
  var left = recoveryLockLeft();
  parentGate.hidden = true;
  recCard.hidden = true;
  parentRecover.hidden = false;
  recStep1.hidden = false;
  recStep2.hidden = true;
  recFallback.hidden = true;
  recCodeInput.value = "";
  recMsg.textContent = "";
  recMsg2.textContent = "";
  recResetWord.value = "";
  recResetMsg.textContent = "";
  ppLockTop.hidden = true;
  ppTitle.textContent = "🔑 找回家长密码";
  if (!hasRecoveryCode()) {
    recMsg.textContent = "这台设备还没生成过找回码，只能用下面的「重置家长模式」。";
  } else if (left > 0) {
    recMsg.textContent = "试错次数太多了，" + Math.ceil(left / 60000) + " 分钟后再试。";
  }
  setTimeout(function () {
    try {
      recCodeInput.focus();
    } catch (e) {}
  }, 0);
}
function showRecoveryCard(code, from) {
  recCardReturn = from || "gate";
  parentGate.hidden = true;
  parentPanel.hidden = true;
  parentRecover.hidden = true;
  recCard.hidden = false;
  recCardCode.textContent = formatRecoveryCode(code);
  recCardTip.textContent = from === "panel" ? "新的找回码已生成，旧的立即失效。请抄下来或截图，关掉就看不到了。" : "这串码只在生成时显示一次，请抄在纸上或截图保存。忘记密码时只能靠它，关掉就看不到了。";
  ppLockTop.hidden = true;
  ppTitle.textContent = "🔑 请保存找回码";
}
function verifyRecoveryStep() {
  var left = recoveryLockLeft();
  if (left > 0) {
    recMsg.textContent = "试错次数太多了，" + Math.ceil(left / 60000) + " 分钟后再试。";
    return;
  }
  if (!hasRecoveryCode()) {
    recMsg.textContent = "这台设备没有找回码记录，只能用下面的重置。";
    return;
  }
  var code = normalizeRecoveryCode(recCodeInput.value);
  if (code.length !== REC_LEN) {
    recMsg.textContent = "找回码是 8 位（字母 + 数字），中间有没有横杠都行。";
    recCodeInput.focus();
    return;
  }
  if (!verifyRecoveryCode(code)) {
    var wait = noteRecoveryFail();
    recCodeInput.value = "";
    recMsg.textContent = wait > 0 ? "连错 " + REC_MAX_FAIL + " 次，锁 10 分钟后再试。" : "找回码不对，再看看抄下来的那串。";
    recCodeInput.focus();
    return;
  }
  clearRecoveryFail();
  recStep1.hidden = true;
  recStep2.hidden = false;
  recNew1.value = "";
  recNew2.value = "";
  recMsg2.textContent = "";
  recNew1.focus();
}
function saveRecoveredPin() {
  var p1 = recNew1.value.trim();
  var p2 = recNew2.value.trim();
  if (!isValidPin(p1)) {
    recMsg2.textContent = "请输入 4-8 位数字密码。";
    recNew1.focus();
    return;
  }
  if (p1 !== p2) {
    recMsg2.textContent = "两次输入的密码不一致。";
    recNew2.focus();
    return;
  }
  try {
    setParentPin(p1);
  } catch (e) {
    recMsg2.textContent = "浏览器不允许保存密码，请检查隐私设置。";
    return;
  }
  parentUnlocked = true;
  recNew1.value = "";
  recNew2.value = "";
  recCodeInput.value = "";
  showParentPanel();
  toast("密码已重置，找回码保持不变", "good");
}
// 兜底：连找回码也没有，重置家长模式（清密码和配置，孩子的星星不受影响）
function doResetParentMode() {
  if (recResetWord.value.trim() !== "重置家长") {
    recResetMsg.textContent = "请先在下框输入「重置家长」四个字。";
    recResetWord.focus();
    return;
  }
  var kill = [];
  try {
    localStorage.removeItem(PARENT_KEY);
    localStorage.removeItem(SCORE_KEY);
    localStorage.removeItem(REWARDS_KEY);
    localStorage.removeItem(PUSH_KEY);
    for (var i = 0; i < localStorage.length; i += 1) {
      var k = localStorage.key(i);
      if (k && k.indexOf(TASK_KEY) === 0) kill.push(k);
    }
    for (var j = 0; j < kill.length; j += 1) localStorage.removeItem(kill[j]);
  } catch (e) {
    recResetMsg.textContent = "浏览器不允许修改存储，请检查隐私设置。";
    return;
  }
  SCORE = JSON.parse(JSON.stringify(DEFAULT_SCORE));
  REWARDS = DEFAULT_REWARDS.slice();
  PUSH = Object.assign({}, DEFAULT_PUSH);
  loadTask();
  state.taskMode = false;
  state.taskQueue = [];
  state.taskSkipUsed = [];
  state.taskFinishedDate = "";
  state.taskFinishedAt = 0;
  save();
  parentUnlocked = false;
  taskDirty = false;
  showGate();
  refreshParentGate();
  toast("家长模式已重置，请重新设置密码", "good");
}

/* ---------- 数据概览与重置 ---------- */
function caughtCount() {
  var n = 0;
  for (var k in state.caught) {
    if (state.caught[k] && state.caught[k].times > 0) n += 1;
  }
  return n;
}
function readDoneCount() {
  var n = 0;
  for (var k in state.readDone) {
    if (state.readDone[k]) n += 1;
  }
  return n;
}
function fillResetStats() {
  var set = function (id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set("rstStatStars", String(state.stars));
  set("rstStatTotal", String(state.totalEarned));
  set("rstStatAlbum", caughtCount() + " / " + WORDS.length);
  /* 记忆曲线：家长最该看的是「有多少词拖着没复习」和「真记住了几个」。
     左边是到期未复习（含逾期），右边是已练到最高间隔（14 天）的词数。 */
  if (typeof memDueCount === "function") {
    set("rstStatMemory", memDueCount() + " / " + memMasteredCount());
  }
  /* 今日完成这条文案有两处要写：底部统计区的「今日完成」和首屏摘要的「今日任务」。
     同一份计算跑两遍迟早会不一致，所以先算出一个字符串再分别塞进去 */
  var dailyText;
  if (taskActive()) {
    dailyText = state.taskDone.length + " / " + taskItems().length + " 题";
  } else {
    dailyText = state.dailyCount + " / " + (SCORE.dailyGoal > 0 ? SCORE.dailyGoal : "-");
  }
  set("rstStatDaily", dailyText);
  set("ppSumDone", dailyText);
  set("ppSumStars", String(state.stars));
  set("ppSumStreak", (state.streak || 0) + " 天");
  set("ppSumDue", (typeof memDueCount === "function" ? memDueCount() : 0) + " 个");
  set("rstStatStreak", (state.streak || 0) + " / " + (state.bestStreak || 0));
  set("rstStatRead", readDoneCount() + " 篇");
  set("rstStatRedeem", String(state.redeems.length));
  set("rstStatBattle", "第 " + (state.battleUnlocked || 1) + " 关 / " + (state.battleDailyStars || 0) + "⭐");
  set("rstStatPractice", (state.practiceStars || 0) + " / " +
    (typeof PRACTICE_DAILY_CAP === "number" ? PRACTICE_DAILY_CAP : 60));
  // 皮肤：家长最想知道的是「孩子把多少星星花在了虚拟外观上」
  // 提示券数量放进 title，避免长文本在手机三列格里折成三行把整行撑高
  var skinCount = 0;
  for (var sk in state.skins) {
    if (state.skins[sk]) skinCount += 1;
  }
  var tickets = (state.items && state.items.hint) || 0;
  var skinEl = document.getElementById("rstStatSkin");
  if (skinEl) {
    skinEl.textContent = skinCount + " 套 / " + (state.skinSpent || 0) + "⭐";
    skinEl.title = "已买 " + skinCount + " 套皮肤，共花 " + (state.skinSpent || 0) + " 星；还剩 " + tickets + " 张提示券";
  }
}
// 重置学习数据：保留家长密码、找回码、积分配置、奖品配置和今日任务清单
function doResetProgress() {
  var msg = document.getElementById("rstMsg");
  var word = document.getElementById("rstWord");
  var boxes = [{
    id: "rstChkStars",
    label: "积分"
  }, {
    id: "rstChkAlbum",
    label: "精灵图鉴"
  }, {
    id: "rstChkDaily",
    label: "今日进度"
  }, {
    id: "rstChkStreak",
    label: "连续天数"
  }, {
    id: "rstChkRead",
    label: "阅读记录"
  }, {
    id: "rstChkRedeem",
    label: "兑换记录"
  }, {
    id: "rstChkWrong",
    label: "错词排行"
  }, {
    id: "rstChkBattle",
    label: "战斗进度"
  }, {
    id: "rstChkSkin",
    label: "皮肤与道具"
  }, {
    id: "rstChkMemory",
    label: "复习计划"
  }];
  if (String(word.value || "").trim() !== "重置") {
    msg.textContent = "请在下面输入「重置」两个字再执行。";
    word.focus();
    return;
  }
  var picked = [];
  for (var i = 0; i < boxes.length; i += 1) {
    if (document.getElementById(boxes[i].id).checked) picked.push(i);
  }
  if (!picked.length) {
    msg.textContent = "先勾选要重置的项目（至少一项）。";
    return;
  }
  if (picked.indexOf(0) >= 0) {
    state.stars = 0;
    state.totalEarned = 0;
  }
  if (picked.indexOf(1) >= 0) {
    state.caught = {};
    state.caughtByBook[state.book] = {};
    state.combo = 0;
    state.bestCombo = 0;
    state.round = 0;
  }
  if (picked.indexOf(2) >= 0) {
    state.dailyCount = 0;
    state.dailyWords = 0;
    state.dailySentences = 0;
    state.dailyRead = 0;
    state.dailyStars = 0;
    state.dailyNew = 0;
    state.dailyBest = 0;
    state.dailyPushed = "";
    state.dailyDone = false;
    state.dailyDate = todayKey();
    state.taskDone = [];
    state.taskQueue = [];
    state.taskSkipUsed = [];
    state.taskFinishedDate = "";
    state.taskFinishedAt = 0;
    state.taskMode = false;
    state.combo = 0;
  }
  if (picked.indexOf(3) >= 0) {
    // 顶部 📆 连续打卡：当前、最长、当天标记一起清，孩子页刷新后归零
    state.streak = 0;
    state.bestStreak = 0;
    state.streakDate = "";
  }
  if (picked.indexOf(4) >= 0) {
    state.readDone = {};
    state.readRedo = {};
  }
  if (picked.indexOf(5) >= 0) state.redeems = [];
  if (picked.indexOf(6) >= 0) {
    // 只清"欠账"，图鉴收集和熟练度不动：这两个数不是一回事
    for (var wk in state.caught) {
      if (state.caught[wk]) state.caught[wk].misses = 0;
    }
  }
  /* 新项一律追加在 boxes 末尾，索引 7 不会挪动前面已验收过的 picked.indexOf 序号 */
  if (picked.indexOf(7) >= 0) {
    state.battleUnlocked = 1;
    state.battleDailyStars = 0;
    state.battleDailyDate = todayKey();
    state.battlePlays = {};
    state.battleMsToday = 0;
    state.battleMsDate = todayKey();
    state.battleSessionStart = 0;
    state.battleSessionStages = 0;
  }
  /* 索引 8（皮肤与道具）：已花的星星不退，否则「买完重置再买」就成了套现漏洞 */
  if (picked.indexOf(8) >= 0) {
    state.skins = {};
    state.skinUse = "fox";
    state.skinSpent = 0;
    state.items = {};
  }
  /* 索引 9（复习计划）：只清记忆等级相关字段，图鉴的收集与熟练度（times）保留 ——
     「孩子收服了多少精灵」和「哪些词需要再温一遍」不是一回事，不该一起清。
     清掉 box/due/recall/lastDate 后，下次 memEnsure() 会按 times 重新懒迁移出合理起点。 */
  if (picked.indexOf(9) >= 0) {
    for (var mk in state.caught) {
      if (!state.caught.hasOwnProperty(mk) || !state.caught[mk]) continue;
      delete state.caught[mk].box;
      delete state.caught[mk].due;
      delete state.caught[mk].recall;
      delete state.caught[mk].lastDate;
    }
  }
  if (picked.indexOf(1) >= 0) state.caught = state.caughtByBook[state.book] || {};
  save();
  word.value = "";
  for (var j = 0; j < boxes.length; j += 1) document.getElementById(boxes[j].id).checked = false;
  state.locked = false;
  fillResetStats();
  var names = picked.map(function (k) {
    return boxes[k].label;
  }).join("、");
  msg.textContent = "已重置：" + names + "。";
  toast("已重置 " + names, "good");
}
function fillRecoveryBox() {
  var stateEl = document.getElementById("recBoxState");
  var genBtn = document.getElementById("recGenBtn");
  if (hasRecoveryCode()) {
    var at = recoveryCodeAt();
    var d = at ? new Date(at) : new Date();
    stateEl.textContent = "已设置（" + (d.getMonth() + 1) + "月" + d.getDate() + "日生成）";
    stateEl.className = "rec-box-state ok";
    var pwdHint = document.getElementById("accPwdHint");
    if (pwdHint) pwdHint.textContent = "已生成 · " + (d.getMonth() + 1) + "月" + d.getDate() + "日";
    genBtn.textContent = "重新生成";
  } else {
    stateEl.textContent = "还没设置，忘密码就只能重置";
    stateEl.className = "rec-box-state warn";
    genBtn.textContent = "生成找回码";
  }
}
function genRecoveryCodeFromPanel() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  if (hasRecoveryCode() && !window.confirm("重新生成后，旧的找回码立即失效。确定要换一串新的吗？")) return;
  var code = makeRecoveryCode();
  if (!setRecoveryCode(code)) {
    toast("生成失败，请刷新页面再试", "oops");
    return;
  }
  fillRecoveryBox();
  showRecoveryCard(code, "panel");
}

/* ---------- 积分 / 数量目标 ---------- */
function fillScoreInputs() {
  document.getElementById("scoreBase").value = SCORE.base;
  document.getElementById("scoreNew").value = SCORE.newBonus;
  document.getElementById("scoreHint").value = SCORE.hintPenalty;
  document.getElementById("scoreWrong").value = SCORE.wrongPenalty;
  document.getElementById("scoreCombo").checked = !!SCORE.comboBonus;
}
function fillDailyInputs() {
  document.getElementById("scoreDaily").value = SCORE.dailyGoal;
  document.getElementById("dailyUseWord").checked = !!SCORE.dailyWord;
  document.getElementById("dailyUseSentence").checked = !!SCORE.dailySentence;
  document.getElementById("dailyUseReading").checked = SCORE.dailyReading !== false;
}
function saveScoreConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  // 只改积分字段，每日目标和推送设置各自独立保存，互不覆盖
  SCORE.base = clampInt(document.getElementById("scoreBase").value, 1, 10, DEFAULT_SCORE.base);
  SCORE.newBonus = clampInt(document.getElementById("scoreNew").value, 0, 5, DEFAULT_SCORE.newBonus);
  SCORE.hintPenalty = clampInt(document.getElementById("scoreHint").value, 0, 5, DEFAULT_SCORE.hintPenalty);
  SCORE.wrongPenalty = clampInt(document.getElementById("scoreWrong").value, 0, 5, DEFAULT_SCORE.wrongPenalty);
  SCORE.comboBonus = document.getElementById("scoreCombo").checked;
  persistScore();
  fillScoreInputs();
  toast("积分规则已保存，孩子端刷新后生效", "good");
}
function resetScoreConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  SCORE.base = DEFAULT_SCORE.base;
  SCORE.newBonus = DEFAULT_SCORE.newBonus;
  SCORE.hintPenalty = DEFAULT_SCORE.hintPenalty;
  SCORE.wrongPenalty = DEFAULT_SCORE.wrongPenalty;
  SCORE.comboBonus = DEFAULT_SCORE.comboBonus;
  persistScore();
  fillScoreInputs();
  toast("已恢复默认积分规则（每日目标不受影响）", "good");
}
function saveDailyConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var useWord = document.getElementById("dailyUseWord").checked;
  var useSentence = document.getElementById("dailyUseSentence").checked;
  var useReading = document.getElementById("dailyUseReading").checked;
  if (!useWord && !useSentence && !useReading) {
    toast("至少勾一种题型，否则每天的目标永远完成不了", "oops");
    return;
  }
  if (useSentence && !useWord && !SENTENCES.length) {
    toast("这一册还没有句子，先加几句或把单词也勾上", "oops");
    return;
  }
  SCORE.dailyWord = useWord;
  SCORE.dailySentence = useSentence;
  SCORE.dailyReading = useReading;
  SCORE.dailyGoal = clampInt(document.getElementById("scoreDaily").value, 3, 40, DEFAULT_SCORE.dailyGoal);
  persistScore();
  fillDailyInputs();
  toast(taskActive() ? "数量目标已保存（有任务清单时以清单为准）" : "数量目标已保存：" + dailyScopeText() + "，每天 " + SCORE.dailyGoal + " 个", "good");
}

/* ---------- 游戏时间 ----------
 * 家长页不加载 battle.js，所以这里自己算一遍「今天玩了多久」：
 * 已落账的 battleMsToday + 正在进行中的那一场（超过 30 分钟没动静视为已离开，不计）。 */
function timePlayedToday() {
  var ms = state.battleMsToday || 0;
  var start = state.battleSessionStart || 0;
  if (start > 0) {
    var gap = Date.now() - start;
    if (gap > 0 && gap <= 30 * 60 * 1000) ms += gap;
  }
  return Math.max(0, Math.floor(ms / 60000));
}
function fillTimeInputs() {
  var sEl = document.getElementById("battleSessionMin");
  var dEl = document.getElementById("battleDailyMin");
  if (sEl) sEl.value = String(SCORE.battleSessionMin || 0);
  if (dEl) dEl.value = String(SCORE.battleDailyMin || 0);
  var now = document.getElementById("battleTimeNow");
  if (now) {
    var mins = timePlayedToday();
    now.textContent = (mins > 0 ? "今天在战斗里待了 " + mins + " 分钟" : "今天还没打过战斗") +
      " · 已解锁第 " + (state.battleUnlocked || 1) + " 关";
  }
}
function saveTimeConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var s = parseInt(document.getElementById("battleSessionMin").value, 10);
  var d = parseInt(document.getElementById("battleDailyMin").value, 10);
  if (!(s >= 0)) s = 0;
  if (!(d >= 0)) d = 0;
  // 单次比每天还长没有意义，多半是选错了，直接拦下来而不是悄悄改数
  if (s > 0 && d > 0 && s > d) {
    toast("单次上限不能大于每日上限", "oops");
    return;
  }
  SCORE.battleSessionMin = s;
  SCORE.battleDailyMin = d;
  persistScore();
  fillTimeInputs();
  toast(s === 0 && d === 0
    ? "已关闭游戏时间限制"
    : "已保存：一次最多 " + (s > 0 ? s + " 分钟" : "不限") + "，每天最多 " + (d > 0 ? d + " 分钟" : "不限"), "good");
}

/* ---------- 每日任务清单 ---------- */
var taskWordList = document.getElementById("taskWordList");
var taskSentenceList = document.getElementById("taskSentenceList");
var taskCountEl = document.getElementById("taskCount");
// 有没有改了还没保存的勾选，用来提醒家长"点保存才会生效"
var taskDirty = false;
function taskEditorStats() {
  var w = 0;
  var s = 0;
  var done = 0;
  for (var i = 0; i < WORDS.length; i += 1) {
    if (TASK.words.indexOf(WORDS[i].en) >= 0) w += 1;
  }
  for (var j = 0; j < SENTENCES.length; j += 1) {
    if (TASK.sentences.indexOf(SENTENCES[j].text) >= 0) s += 1;
  }
  // 孩子今天做过的题：和"家长勾选布置"是两回事，分开统计
  var items = taskItems();
  for (var k = 0; k < items.length; k += 1) {
    if (state.taskDone.indexOf(items[k].key) >= 0) done += 1;
  }
  return {
    w: w,
    s: s,
    done: done,
    total: w + s
  };
}
function updateTaskCount() {
  var st = taskEditorStats();
  taskCountEl.textContent = "已选 " + st.w + " 个单词 · " + st.s + " 个句子，共 " + st.total + " 题" + (st.done ? " · 孩子已完成 " + st.done + " 题" : "") + (taskDirty ? " · 还没保存" : "");
  taskCountEl.classList.toggle("none", st.total === 0);
  taskCountEl.classList.toggle("dirty", !!taskDirty);
}
function toggleTaskWord(en, btn) {
  var i = TASK.words.indexOf(en);
  if (i >= 0) {
    TASK.words.splice(i, 1);
    btn.classList.remove("on");
  } else {
    TASK.words.push(en);
    btn.classList.add("on");
  }
  taskDirty = true;
  updateTaskCount();
}
function toggleTaskSent(text, row) {
  var i = TASK.sentences.indexOf(text);
  var on;
  if (i >= 0) {
    TASK.sentences.splice(i, 1);
    on = false;
  } else {
    TASK.sentences.push(text);
    on = true;
  }
  row.classList.toggle("on", on);
  var tick = row.querySelector(".tk");
  if (tick) tick.textContent = on ? "✓" : "";
  taskDirty = true;
  updateTaskCount();
}
function renderTaskEditor() {
  if (!taskWordList || !taskSentenceList) return;
  // 词库/句库改过之后，清单里已经不存在的内容自动剔除
  TASK.words = TASK.words.filter(function (en) {
    return findWordIndex(en) >= 0;
  });
  TASK.sentences = TASK.sentences.filter(function (t) {
    return findSentenceIndex(t) >= 0;
  });
  taskWordList.innerHTML = "";
  WORDS.forEach(function (w) {
    var on = TASK.words.indexOf(w.en) >= 0;
    var done = state.taskDone.indexOf("w:" + w.en) >= 0;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "task-chip" + (on ? " on" : "") + (done ? " done" : "");
    btn.innerHTML = (done ? '<span class="td">✓</span>' : "") + esc(w.en + (w.zh ? " " + w.zh : ""));
    btn.title = w.en + (w.zh ? " · " + w.zh : "") + (done ? " · 孩子今天已完成" : "");
    btn.addEventListener("click", function () {
      toggleTaskWord(w.en, btn);
    });
    taskWordList.appendChild(btn);
  });
  var wordHint = document.getElementById("taskWordHint");
  if (wordHint) wordHint.textContent = WORDS.length ? "共 " + WORDS.length + " 个，点一下选中" : "这一册还没有单词";
  taskSentenceList.innerHTML = "";
  SENTENCES.forEach(function (s) {
    var on = TASK.sentences.indexOf(s.text) >= 0;
    var done = state.taskDone.indexOf("s:" + s.text) >= 0;
    var row = document.createElement("button");
    row.type = "button";
    row.className = "task-sent" + (on ? " on" : "") + (done ? " done" : "");
    var full = s.text.replace("___", s.answer);
    row.innerHTML = '<span class="tk">' + (on ? "✓" : "") + "</span>" + '<span class="st">' + esc(full) + (s.zh ? "<em>" + esc(s.zh) + "</em>" : "") + "</span>" + (done ? '<span class="td">✓</span>' : "");
    row.title = done ? "孩子今天已完成" : "";
    row.addEventListener("click", function () {
      toggleTaskSent(s.text, row);
    });
    taskSentenceList.appendChild(row);
  });
  var sentHint = document.getElementById("taskSentHint");
  if (sentHint) sentHint.textContent = SENTENCES.length ? "共 " + SENTENCES.length + " 句，点一下选中" : "这一册还没有句子";
  updateTaskCount();
}
// 保存清单后统一收尾：清掉已不在清单里的完成记录，退出任务模式
function applyTaskChange() {
  TASK.words = TASK.words.filter(function (en) {
    return findWordIndex(en) >= 0;
  });
  TASK.sentences = TASK.sentences.filter(function (t) {
    return findSentenceIndex(t) >= 0;
  });
  TASK.savedAt = Date.now();
  persistTask();
  var keep = [];
  var items = taskItems();
  for (var i = 0; i < items.length; i += 1) {
    if (state.taskDone.indexOf(items[i].key) >= 0) keep.push(items[i].key);
  }
  state.taskDone = keep;
  state.taskMode = false;
  state.taskQueue = [];
  state.taskSkipUsed = [];
  if (!taskActive()) { state.taskFinishedDate = ""; state.taskFinishedAt = 0; }
  taskDirty = false;
  save();
  renderTaskEditor();
  fillResetStats();
}
function saveTaskConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  applyTaskChange();
  var st = taskEditorStats();
  if (!st.total) {
    toast("已清空今日任务，孩子端回到按数量达标", "good");
  } else {
    toast("今日任务已保存：" + st.w + " 个单词 + " + st.s + " 个句子，共 " + st.total + " 题", "good");
  }
}
function clearTaskConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  TASK.words = [];
  TASK.sentences = [];
  applyTaskChange();
  toast("已清空今日任务，回到按数量达标", "good");
}
function selectAllWords(on) {
  TASK.words = [];
  if (on) {
    for (var i = 0; i < WORDS.length; i += 1) TASK.words.push(WORDS[i].en);
  }
  taskDirty = true;
  renderTaskEditor();
}
function selectAllSentences(on) {
  TASK.sentences = [];
  if (on) {
    for (var i = 0; i < SENTENCES.length; i += 1) TASK.sentences.push(SENTENCES[i].text);
  }
  taskDirty = true;
  renderTaskEditor();
}

/* ---------- 奖品 ---------- */
function renderRewardRowsForEdit() {
  rewardRows.innerHTML = "";
  REWARDS.forEach(addRewardRow);
  if (!REWARDS.length) addRewardRow({
    icon: "🎁",
    name: "",
    cost: 10
  });
}
function addRewardRow(r) {
  var row = document.createElement("div");
  row.className = "edit-row";
  row.innerHTML = '<input class="f-emoji" maxlength="4" title="图标" value="' + esc(r.icon || "🎁") + '">' + '<input class="f-name" maxlength="24" placeholder="奖励名称，如：看一集动画片" value="' + esc(r.name) + '">' + '<input class="f-cost" type="number" min="1" max="99999" title="需要多少星" value="' + (r.cost || 10) + '">' + '<button class="del" title="删除这一行">✕</button>';
  row.querySelector(".del").addEventListener("click", function () {
    return row.remove();
  });
  rewardRows.appendChild(row);
}
function saveRewards() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var next = [];
  Array.from(rewardRows.children).forEach(function (row) {
    var inputs = row.querySelectorAll("input");
    var name = inputs[1].value.trim();
    var cost = Math.max(1, Math.min(99999, parseInt(inputs[2].value, 10) || 10));
    if (name) next.push({
      icon: inputs[0].value.trim() || "🎁",
      name: name,
      cost: cost
    });
  });
  REWARDS = next;
  try {
    localStorage.setItem(REWARDS_KEY, JSON.stringify(REWARDS));
  } catch (e) {
    // 存储不可用时本次仍可用
  }
  toast("已保存 " + REWARDS.length + " 个奖品，孩子端刷新后生效", "good");
}
function resetRewards() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  REWARDS = DEFAULT_REWARDS.slice();
  try {
    localStorage.removeItem(REWARDS_KEY);
  } catch (e) {/* 忽略 */}
  renderRewardRowsForEdit();
  toast("已恢复默认奖品", "good");
}

/* ---------- 微信推送 ---------- */
function fillPushInputs() {
  var pushHint = document.getElementById("accPushHint");
  if (pushHint) {
    pushHint.textContent = !PUSH.enabled ? "未开启 · 每天的成绩不会自动发给你"
      : "已开启 · " + (PUSH.channel === "pushplus" ? "PushPlus" : "Server酱");
  }
  document.getElementById("pushEnabled").checked = !!PUSH.enabled;
  document.getElementById("pushChannel").value = PUSH.channel === "pushplus" ? "pushplus" : "serverchan";
  document.getElementById("pushKey").value = PUSH.key || "";
}
function savePushConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var enabled = document.getElementById("pushEnabled").checked;
  var key = document.getElementById("pushKey").value.trim();
  if (enabled && !key) {
    toast("开启推送需要先填密钥", "oops");
    document.getElementById("pushKey").focus();
    return;
  }
  PUSH.enabled = enabled;
  PUSH.channel = document.getElementById("pushChannel").value === "pushplus" ? "pushplus" : "serverchan";
  PUSH.key = key;
  savePush();
  fillPushInputs();
  toast(enabled ? "已开启：完成目标后自动推送到微信" : "已关闭自动推送", "good");
}
function testPush() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var key = document.getElementById("pushKey").value.trim();
  if (!key) {
    toast("先填密钥再测试", "oops");
    document.getElementById("pushKey").focus();
    return;
  }
  var btn = document.getElementById("testPushBtn");
  btn.disabled = true;
  btn.textContent = "发送中…";
  var cfg = {
    channel: document.getElementById("pushChannel").value === "pushplus" ? "pushplus" : "serverchan",
    key: key
  };
  sendPush("🎯 单词猎手 · 测试消息", "这是一条测试消息。孩子完成每日目标时，成绩会以这个格式发到你的微信。", function (ok, info) {
    btn.disabled = false;
    btn.textContent = "发送测试消息";
    toast(ok ? "请求已发出，去微信「服务通知」看看收到没有" : "发送失败：" + info, ok ? "good" : "oops");
  }, cfg);
}

/* ---------- 改密码 ---------- */
function changeParentPin() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var msg = document.getElementById("changePwdMsg");
  var oldPin = document.getElementById("oldParentPwd").value.trim();
  var nextPin = document.getElementById("newParentPwd1").value.trim();
  var confirmPin = document.getElementById("newParentPwd2").value.trim();
  if (!verifyParentPin(oldPin)) {
    msg.textContent = "当前密码不对。";
    return;
  }
  if (!isValidPin(nextPin)) {
    msg.textContent = "新密码需要 4-8 位数字。";
    return;
  }
  if (nextPin !== confirmPin) {
    msg.textContent = "两次新密码不一致。";
    return;
  }
  try {
    setParentPin(nextPin);
  } catch (e) {
    msg.textContent = "浏览器不允许保存密码，请检查隐私设置。";
    return;
  }
  document.getElementById("oldParentPwd").value = "";
  document.getElementById("newParentPwd1").value = "";
  document.getElementById("newParentPwd2").value = "";
  msg.textContent = "";
  toast("家长密码已修改", "good");
}

/* ---------- 解锁 / 锁定 ---------- */
function unlockParent() {
  var pin = parentPwd.value.trim();
  if (!isValidPin(pin)) {
    gateMsg.textContent = "请输入 4-8 位数字密码。";
    parentPwd.focus();
    return;
  }
  if (!hasParentPin()) {
    if (pin !== parentPwd2.value.trim()) {
      gateMsg.textContent = "两次输入的密码不一致。";
      parentPwd2.focus();
      return;
    }
    try {
      setParentPin(pin);
    } catch (e) {
      gateMsg.textContent = "浏览器不允许保存密码，请检查隐私设置。";
      return;
    }
    parentUnlocked = true;
    parentPwd.value = "";
    parentPwd2.value = "";
    // 首次设密码顺手生成找回码，逼家长当场抄下来，免得以后忘了没法救
    var freshCode = makeRecoveryCode();
    var codeOk = false;
    try {
      codeOk = setRecoveryCode(freshCode);
    } catch (e2) {
      codeOk = false;
    }
    if (codeOk) {
      showRecoveryCard(freshCode, "gate");
      toast("家长密码已设置，先把找回码记下来", "good");
    } else {
      showParentPanel();
      toast("家长密码已设置，已进入家长模式", "good");
    }
    return;
  }
  if (!verifyParentPin(pin)) {
    gateMsg.textContent = "密码不对，再试一次。";
    parentPwd.value = "";
    parentPwd.focus();
    return;
  }
  parentUnlocked = true;
  parentPwd.value = "";
  gateMsg.textContent = "";
  showParentPanel();
  toast("已解锁积分和奖品配置", "good");
}
// 锁定：回到密码页，勾了没保存的任务清单按落盘那份回滚
function ppLock() {
  var unsavedTask = taskDirty;
  parentUnlocked = false;
  parentRecover.hidden = true;
  recCard.hidden = true;
  recFallback.hidden = true;
  parentPwd.value = "";
  parentPwd2.value = "";
  gateMsg.textContent = "";
  if (recCodeInput) recCodeInput.value = "";
  if (recResetWord) recResetWord.value = "";
  if (recResetMsg) recResetMsg.textContent = "";
  document.getElementById("oldParentPwd").value = "";
  document.getElementById("newParentPwd1").value = "";
  document.getElementById("newParentPwd2").value = "";
  document.getElementById("changePwdMsg").textContent = "";
  if (unsavedTask) {
    loadTask();
    taskDirty = false;
    toast("任务勾选还没点「保存今日任务」，已还原成上次的清单", "oops");
  }
  showGate();
  refreshParentGate();
}

/* ---------- 家长面板：一次把所有分区填好 ---------- */
function showParentPanel() {
  var bar = document.getElementById("ppTabBar");
  if (bar) bar.hidden = false;
  ppShowTab("today");
  parentGate.hidden = true;
  parentRecover.hidden = true;
  recCard.hidden = true;
  parentPanel.hidden = false;
  showPanelTitle();
  fillScoreInputs();
  fillDailyInputs();
  fillTimeInputs();
  ppPaintChild();
  renderTaskEditor();
  fillPushInputs();
  fillRecoveryBox();
  fillResetStats();
  renderRewardRowsForEdit();
  ppAcctPaint();
}

/* ---------- 账号：登录 / 注册 / 立即同步 / 退出 ---------- */
var ppAcctMode = "login";
function ppAcctPaint() {
  var logged = !!ACCT.token;
  var loginBox = document.getElementById("ppAcctLogin");
  var inBox = document.getElementById("ppAcctIn");
  if (loginBox) loginBox.hidden = logged;
  if (inBox) inBox.hidden = !logged;
  if (typeof acctPaint === "function") acctPaint();
  var acctHint = document.getElementById("accAcctHint");
  if (acctHint) acctHint.textContent = (ACCT.token && ACCT.user ? "已登录：" + ACCT.user : "未登录") +
    (typeof acctChildMem === "function" && acctChildMem() && acctChildMem().name ? " · " + acctChildMem().name : "");
}
function ppAcctSetMode(mode) {
  ppAcctMode = mode === "register" ? "register" : "login";
  var btn = document.getElementById("acctSubmit");
  var msg = document.getElementById("acctMsg");
  if (btn) btn.textContent = ppAcctMode === "register" ? "注册并登录" : "登录";
  if (msg) msg.textContent = "";
}
function ppAcctSubmit() {
  if (!acctHttp()) {
    toast("本地文件打开时没有账号服务，登录不可用", "oops");
    return;
  }
  var uEl = document.getElementById("acctUser");
  var pEl = document.getElementById("acctPwd");
  var msg = document.getElementById("acctMsg");
  var u = uEl ? String(uEl.value).trim() : "";
  var p = pEl ? String(pEl.value) : "";
  function fail(txt, status) {
    if (msg) msg.textContent = acctWhy(txt, status === 429 ? "试得太频繁了，过一会儿再试" : "登录失败");
  }
  if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) {
    if (msg) msg.textContent = "账号用 3-20 位字母、数字或下划线";
    return;
  }
  if (p.length < 6) {
    if (msg) msg.textContent = "密码至少 6 位";
    return;
  }
  var isReg = ppAcctMode === "register";
  if (msg) msg.textContent = "";
  var body = JSON.stringify({
    u: u,
    p: acctSha256(u.toLowerCase() + "\u0000" + p)
  });
  acctXhr("POST", acctUrl(isReg ? "auth/register" : "auth/login"), body, function (txt) {
    var res = null;
    try {
      res = JSON.parse(txt);
    } catch (e) {}
    if (!res || !res.ok || !res.token) {
      if (msg) msg.textContent = (res && res.msg) || "服务没有返回登录凭据";
      return;
    }
    ACCT.token = res.token;
    ACCT.user = res.user || u;
    ACCT.at = acctLocalSavedAt();
    acctSave();
    ACCT.booted = true;
    var pwdEl = document.getElementById("acctPwd");
    if (pwdEl) pwdEl.value = "";
    ppAcctPaint();
    toast(isReg ? "账号建好了，进度从这里开始记" : "欢迎回来，" + ACCT.user, "good");
    acctPull(function () {
      ppAcctPaint();
    });
  }, fail);
}

/* ---------- 启动 ---------- */
loadState();
loadScore();
loadRewards();
loadPush();
loadWords();
loadSentences();
loadTask();

// 账号：读 sessionStorage 里的登录态（新标签页要重新登录，和游戏页一个规矩）
acctLoad();
if (ACCT.token) {
  ACCT.booted = true;
  ACCT.at = acctLocalSavedAt();
}
ppAcctSetMode("login");
ppAcctPaint();
showGate();
refreshParentGate();

/* ---------- 事件绑定 ---------- */
document.getElementById("ppLockTop").addEventListener("click", ppLock);
document.getElementById("unlockParentBtn").addEventListener("click", unlockParent);
/* 找回密码入口与流程 */
forgotBtn.addEventListener("click", showRecoverView);
document.getElementById("recBackBtn").addEventListener("click", function () {
  showGate();
  refreshParentGate();
});
document.getElementById("recVerifyBtn").addEventListener("click", verifyRecoveryStep);
document.getElementById("recSaveBtn").addEventListener("click", saveRecoveredPin);
document.getElementById("recFallbackBtn").addEventListener("click", function () {
  recFallback.hidden = !recFallback.hidden;
  if (!recFallback.hidden) recResetWord.focus();
});
document.getElementById("recResetBtn").addEventListener("click", doResetParentMode);
document.getElementById("recGenBtn").addEventListener("click", genRecoveryCodeFromPanel);
document.getElementById("recCardCopy").addEventListener("click", function () {
  if (copyText(recCardCode.textContent)) toast("找回码已复制，粘贴到备忘录里存好", "good");else toast("复制失败，请长按文字手动抄下", "oops");
});
document.getElementById("recCardDone").addEventListener("click", function () {
  recCard.hidden = true;
  if (parentUnlocked) showParentPanel();else {
    showGate();
    refreshParentGate();
  }
});
[recCodeInput, recResetWord].forEach(function (input) {
  input.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    if (input === recCodeInput) verifyRecoveryStep();else doResetParentMode();
  });
});
[recNew1, recNew2].forEach(function (input) {
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") saveRecoveredPin();
  });
});
[parentPwd, parentPwd2].forEach(function (input) {
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") unlockParent();
  });
});
document.getElementById("saveScoreBtn").addEventListener("click", saveScoreConfig);
document.getElementById("resetScoreBtn").addEventListener("click", resetScoreConfig);
document.getElementById("saveDailyBtn").addEventListener("click", saveDailyConfig);
document.getElementById("saveTimeBtn").addEventListener("click", saveTimeConfig);
/* 回游戏页的文件名：源码目录里是 index.html，dist 产物里叫 word-hunter.html。
   构建时 scripts/build.js 会把下面这行的文件名按产物名重写，别手改成别的常量——
   写死 index.html 的后果是线上 /word-hunter/index.html 直接 404（nginx index 配的是
   word-hunter.html，目录里根本没有 index.html 这个文件）。 */
var PP_GAME_PAGE = "index.html";
var ppChildSwitchBtn = document.getElementById("ppChildSwitch");
if (ppChildSwitchBtn) ppChildSwitchBtn.addEventListener("click", function () {
  if (typeof acctChildMemSet === "function") acctChildMemSet("", "");
  location.href = PP_GAME_PAGE;
});
document.getElementById("saveTaskBtn").addEventListener("click", saveTaskConfig);
document.getElementById("clearTaskBtn").addEventListener("click", clearTaskConfig);
document.getElementById("taskAllWords").addEventListener("click", function () {
  return selectAllWords(true);
});
document.getElementById("taskNoWords").addEventListener("click", function () {
  return selectAllWords(false);
});
document.getElementById("taskAllSents").addEventListener("click", function () {
  return selectAllSentences(true);
});
document.getElementById("taskNoSents").addEventListener("click", function () {
  return selectAllSentences(false);
});
document.getElementById("savePushBtn").addEventListener("click", savePushConfig);
document.getElementById("testPushBtn").addEventListener("click", testPush);
document.getElementById("addRewardRow").addEventListener("click", function () {
  return addRewardRow({
    icon: "🎁",
    name: "",
    cost: 10
  });
});
document.getElementById("saveRewards").addEventListener("click", saveRewards);
document.getElementById("resetRewards").addEventListener("click", resetRewards);
document.getElementById("changePwdBtn").addEventListener("click", changeParentPin);
document.getElementById("rstBtn").addEventListener("click", doResetProgress);

/* 账号分区：登录/注册切换、提交、同步、退出 */
(function () {
  var btnSubmit = document.getElementById("acctSubmit");
  var btnSync = document.getElementById("acctSyncNow");
  var btnOut = document.getElementById("acctLogout");
  var btnReg = document.createElement("button");
  // 「没有账号？注册一个」做成登录按钮旁边的小链接样式按钮
  btnReg.type = "button";
  btnReg.className = "tiny-btn";
  btnReg.textContent = "没有账号？注册一个";
  if (btnSubmit && btnSubmit.parentNode) btnSubmit.parentNode.appendChild(btnReg);
  btnReg.addEventListener("click", function () {
    ppAcctSetMode(ppAcctMode === "register" ? "login" : "register");
    btnReg.textContent = ppAcctMode === "register" ? "用已有账号登录" : "没有账号？注册一个";
  });

  if (btnSubmit) btnSubmit.addEventListener("click", ppAcctSubmit);
  var fields = [document.getElementById("acctUser"), document.getElementById("acctPwd")];
  for (var i = 0; i < fields.length; i += 1) {
    if (!fields[i]) continue;
    fields[i].addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.keyCode === 13) {
        e.preventDefault();
        ppAcctSubmit();
      }
    });
  }
  if (btnSync) btnSync.addEventListener("click", function () {
    if (!ACCT.token) {
      toast("还没登录，先登录再同步", "oops");
      return;
    }
    if (!ACCT.booted) ACCT.booted = true;
    acctPush(true);
  });
  if (btnOut) btnOut.addEventListener("click", function () {
    if (!window.confirm("退出后这个标签页不再同步，游戏端的登录不受影响。\n确定退出账号吗？")) return;
    acctLogout();
    ppAcctPaint();
    toast("已退出账号", "good");
  });
})();

/* ---------- 使用说明：第一次打开「设置」时自动展开一次 ----------
 * 第十二版把说明从「今天」搬到「设置」第一行。它原来默认展开是因为
 * 当它是今天页的头一块；现在挂在设置页里，家长模式一进来根本看不到它，
 * 在 showParentPanel 时展开没有意义 —— 改为「第一次切到设置」时展开。
 * 看过就写标记，之后一律收起。标记不跟孩子走（一个家长多个孩子，看过就是看过），
 * 所以不走 acctApplyChildKeys。 */
var HELP_SEEN_KEY = "wordHunter_help_seen_v1";
/* 看过之后副标题不该继续说「第一次用先看这里」—— 那是在骗已经读过的人 */
function guidePaintHint(seen) {
  var hint = document.getElementById("accHelpHint");
  if (hint) hint.textContent = seen ? "随时回看 · 约 2 分钟" : "第一次用先看这里 · 约 2 分钟";
}
function guideMarkSeen() {
  try {
    localStorage.setItem(HELP_SEEN_KEY, "1");
  } catch (e) {/* 无痕模式写不进去，下次再展开一次也无所谓 */}
}
/* 自动展开只记「展示过了」，副标题保持不变 —— 刚展开就写「随时回看」很怪 */
function guideRemember() {
  guideMarkSeen();
  guidePaintHint(true);
}
function guideHead() {
  return document.querySelector('.pp-acc-head[data-acc="help"]');
}
function guideAutoOpen() {
  var head = guideHead();
  if (!head) return;
  var seen = false;
  try {
    seen = localStorage.getItem(HELP_SEEN_KEY) === "1";
  } catch (e) {/* 读不到就按没看过处理 */}
  if (seen) return;
  ppAccOpen(head);
  guideMarkSeen();
}
(function initGuideDone() {
  var done = document.getElementById("ppGuideDone");
  var seen = false;
  try {
    seen = localStorage.getItem(HELP_SEEN_KEY) === "1";
  } catch (e) {/* 读不到按没看过 */}
  guidePaintHint(seen);
  if (!done) return;
  done.addEventListener("click", function () {
    ppAccOpen(null);
    guideRemember();
    toast("说明收起来了，随时到「设置 › 使用说明」再看", "good");
  });
})();

/* ---------- 四格骨架：今天 / 规则 / 奖励 / 设置 ----------
   和游戏页同一套：固定顶栏、唯一滚动主区、固定底栏。
   家长页原来是 9 个分区平铺的 5462px 长卷，每天要用的「今日任务」和
   一学期点一次的「重置数据」长得一模一样，找东西只能从头往下翻。
   现在按「多久用一次」分堆：今天（每天）、规则（配一次）、奖励（每周）、
   设置（极少）。四个面板都在 DOM 里，切换只改 hidden，不建路由。 */
var ppTabBar = document.getElementById("ppTabBar");

function ppShowTab(name) {
  var panels = document.querySelectorAll(".pp-panel");
  var i;
  for (i = 0; i < panels.length; i += 1) {
    panels[i].hidden = panels[i].getAttribute("data-pp-panel") !== name;
  }
  if (!ppTabBar) return;
  var btns = ppTabBar.querySelectorAll("button");
  for (i = 0; i < btns.length; i += 1) {
    var on = btns[i].getAttribute("data-pp-tab") === name;
    btns[i].classList.toggle("active", on);
    if (on) btns[i].setAttribute("aria-current", "page");
    else btns[i].removeAttribute("aria-current");
  }
  var main = document.getElementById("ppMain");
  if (main) main.scrollTop = 0;
  /* 第一次进设置才展开使用说明。放在切页之后、滚回顶部之前，
     展开不会把已滚到顶的视图推走。 */
  if (name === "setting") guideAutoOpen();
}

if (ppTabBar) {
  ppTabBar.addEventListener("click", function (e) {
    var btn = e.target;
    while (btn && btn !== ppTabBar && !btn.getAttribute("data-pp-tab")) btn = btn.parentNode;
    if (!btn || btn === ppTabBar) return;
    var name = btn.getAttribute("data-pp-tab");
    /* 再点当前格回到顶部：和游戏页一致，长列表里这个手势比滚回顶端好用 */
    if (btn.classList.contains("active")) {
      var main = document.getElementById("ppMain");
      if (main) main.scrollTop = 0;
      return;
    }
    ppShowTab(name);
  });
}

/* ---------- 设置页的五个折叠行 ----------
   一次只开一个：五块同时展开又回到 2775px 的长卷，等于没整理。
   点击已展开的那行会收起，所以没有「全部关上」这个额外状态要维护。
   ppAccOpen 单独提出来，供使用说明的「首次自动展开」复用同一套互斥 ——
   两套各开各的，第一次进设置就会出现说明和推送同时展开。 */
var ppAccHeads = (function () {
  var acc = document.getElementById("ppAcc");
  return acc ? acc.querySelectorAll(".pp-acc-head") : [];
})();

function ppAccPaint(head, open) {
  head.setAttribute("aria-expanded", open ? "true" : "false");
  var body = document.getElementById(head.getAttribute("aria-controls"));
  if (body) body.hidden = !open;
}

/* 传 null 表示全部收起 */
function ppAccOpen(head) {
  var i;
  for (i = 0; i < ppAccHeads.length; i += 1) ppAccPaint(ppAccHeads[i], false);
  if (head) ppAccPaint(head, true);
}

(function initAccordion() {
  var i;
  for (i = 0; i < ppAccHeads.length; i += 1) {
    ppAccHeads[i].addEventListener("click", function () {
      ppAccOpen(this.getAttribute("aria-expanded") === "true" ? null : this);
    });
  }
  /* 手动收起说明也算看过：否则下次进设置又会被自动展开一次。
     绑在互斥监听之后，读到的 aria-expanded 已是点击后的状态。 */
  var helpHead = guideHead();
  if (helpHead) helpHead.addEventListener("click", function () {
    if (this.getAttribute("aria-expanded") !== "true") guideRemember();
  });
})();
