/* 弹窗、家长管理、事件绑定 */
var modal = document.getElementById("wordModal");
var wordInput = document.getElementById("wordInput");
var parseInfo = document.getElementById("parseInfo");
function openModal() {
  var lines = WORDS.map(function (w) {
    return w.en + (w.zh ? " " + w.zh : "");
  });
  wordInput.value = lines.join("\n");
  parseInfo.textContent = "当前词库 " + WORDS.length + " 个词，可直接改，或全选粘贴课本内容。";
  parseInfo.classList.remove("warn");
  modal.hidden = false;
  wordInput.focus();
  wordInput.select();
}
function closeModal() {
  modal.hidden = true;
}
function previewParse() {
  var result = parseWords(wordInput.value);
  if (!result.list.length) {
    parseInfo.textContent = "没识别到单词，检查一下格式（每行至少一个英文单词）。";
    parseInfo.classList.add("warn");
    return;
  }
  var names = result.list.slice(0, 6).map(function (w) {
    return w.en;
  }).join("、");
  parseInfo.textContent = "识别到 " + result.list.length + " 个词：" + names + (result.list.length > 6 ? " …" : "") + (result.skipped ? "（跳过 " + result.skipped + " 行）" : "");
  parseInfo.classList.remove("warn");
}
function applyWords() {
  var result = parseWords(wordInput.value);
  if (!result.list.length) {
    toast("没识别到单词，先检查格式", "oops");
    return;
  }
  WORDS = result.list;
  try {
    localStorage.setItem(customWordsKey(), JSON.stringify(WORDS));
  } catch (e) {
    // 存储不可用时本次仍可用
  }
  state.caught = {};
  state.combo = 0;
  state.round = 0;
  save();
  closeModal();
  newRound();
  toast("已换成 " + WORDS.length + " 个课本单词，图鉴重新开始", "good");
}
function restoreDefault() {
  WORDS = TEXTBOOKS[state.book].words.slice();
  try {
    localStorage.removeItem(customWordsKey());
  } catch (e) {
    // 忽略
  }
  state.caught = {};
  state.combo = 0;
  state.round = 0;
  save();
  closeModal();
  newRound();
  toast("已恢复内置词库", "good");
}
document.getElementById("editWordsBtn").addEventListener("click", openModal);
document.getElementById("closeModal").addEventListener("click", closeModal);
modal.addEventListener("click", function (e) {
  if (e.target === modal) closeModal();
});
wordInput.addEventListener("input", previewParse);
document.getElementById("applyWords").addEventListener("click", applyWords);
document.getElementById("restoreDefault").addEventListener("click", restoreDefault);
document.getElementById("fillExample").addEventListener("click", function () {
  wordInput.value = "1. apple /ˈæpəl/ n. 苹果\n2. banana n. 香蕉\n3. orange 橙子\n4. school 学校\n🍎 5. fish 鱼\nbook 书\nmilk 牛奶";
  previewParse();
});
var parentModal = document.getElementById("parentModal");
var parentGate = document.getElementById("parentGate");
var parentPanel = document.getElementById("parentPanel");
var parentModalTitle = document.getElementById("parentModalTitle");
var parentPwd = document.getElementById("parentPwd");
var parentPwd2 = document.getElementById("parentPwd2");
var gateMsg = document.getElementById("gateMsg");
var gateTip = document.getElementById("gateTip");
var parentPwdLabel = document.getElementById("parentPwdLabel");
var unlockParentBtn = document.getElementById("unlockParentBtn");
/* 找回密码相关 */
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
function loadRewards() {
  try {
    var raw = localStorage.getItem(REWARDS_KEY);
    if (!raw) return;
    var arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.every(function (r) {
      return r && typeof r.name === "string" && typeof r.cost === "number";
    })) {
      REWARDS = arr;
      // 定价迁移：只改"还是老默认价"的存档，家长自己改过的价格一律不动
      // v1 默认 20/40/60/100（按分钟计价，去公园只要 7 分钟）
      // v2 默认 200/400/600/1200（按 12 分钟 200 星算，比默认目标快 4 倍）
      var prices = REWARDS.map(function (r) {
        return r.cost;
      }).join(",");
      var migrate = localStorage.getItem(PRICE_KEY) !== "3" && (prices === "20,40,60,100" || prices === "200,400,600,1200");
      if (migrate) {
        REWARDS = DEFAULT_REWARDS.slice();
        localStorage.setItem(REWARDS_KEY, JSON.stringify(REWARDS));
      }
      localStorage.setItem(PRICE_KEY, "3");
    }
  } catch (e) {
    // 配置损坏时回退默认
  }
}
function updateParentButton() {
  var btn = document.getElementById("editRewardsBtn");
  btn.textContent = parentUnlocked ? "🔓 家长管理中" : "🔒 家长管理";
  btn.classList.toggle("unlocked", parentUnlocked);
}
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
  parentGate.hidden = false;
  parentPanel.hidden = true;
  parentRecover.hidden = true;
  recCard.hidden = true;
  parentModalTitle.textContent = "🔒 家长管理";
}

/* ---------- 找回密码：找回码 / 兜底重置 ---------- */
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
  parentModalTitle.textContent = "🔑 找回家长密码";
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
  parentModalTitle.textContent = "🔑 请保存找回码";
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
  save();
  parentUnlocked = false;
  taskDirty = false;
  render();
  showGate();
  refreshParentGate();
  toast("家长模式已重置，请重新设置密码", "good");
}
// 数据概览：家长一眼看到孩子攒了多少
function caughtCount() {
  var n = 0;
  for (var k in state.caught) {
    if (state.caught[k] && state.caught[k].times > 0) n += 1;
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
  if (taskActive()) {
    var total = taskItems().length;
    var done = state.taskDone.length;
    set("rstStatDaily", done + " / " + total + " 题");
  } else {
    var goal = SCORE.dailyGoal > 0 ? SCORE.dailyGoal : "-";
    set("rstStatDaily", state.dailyCount + " / " + goal);
  }
  set("rstStatRead", readingDoneCount() + " / " + READING.length);
  set("rstStatRedeem", String(state.redeems.length));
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
    id: "rstChkRead",
    label: "阅读记录"
  }, {
    id: "rstChkRedeem",
    label: "兑换记录"
  }, {
    id: "rstChkWrong",
    label: "错词排行"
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
    state.taskMode = false;
    state.combo = 0;
  }
  if (picked.indexOf(3) >= 0) {
    state.readDone = {};
    state.readRedo = {};
  }
  if (picked.indexOf(4) >= 0) state.redeems = [];
  if (picked.indexOf(5) >= 0) {
    // 只清"欠账"，图鉴收集和熟练度不动：这两个数不是一回事
    for (var wk in state.caught) {
      if (state.caught[wk]) state.caught[wk].misses = 0;
    }
  }
  if (picked.indexOf(1) >= 0) state.caught = state.caughtByBook[state.book] || {};
  save();
  word.value = "";
  for (var j = 0; j < boxes.length; j += 1) document.getElementById(boxes[j].id).checked = false;
  state.locked = false;
  render();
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
/* 每日任务：家长在词库/句库里勾选具体内容，孩子端只练勾的这些 */
var taskWordList = document.getElementById("taskWordList");
var taskSentenceList = document.getElementById("taskSentenceList");
var taskCountEl = document.getElementById("taskCount");
// 有没有改了还没保存的勾选，用来提醒家长"点保存才会生效"
var taskDirty = false;
function taskEditorStats() {
  var w = 0;
  var s = 0;
  for (var i = 0; i < WORDS.length; i += 1) {
    if (TASK.words.indexOf(WORDS[i].en) >= 0) w += 1;
  }
  for (var j = 0; j < SENTENCES.length; j += 1) {
    if (TASK.sentences.indexOf(SENTENCES[j].text) >= 0) s += 1;
  }
  return {
    w: w,
    s: s,
    total: w + s
  };
}
function updateTaskCount() {
  var st = taskEditorStats();
  taskCountEl.textContent = "已选 " + st.w + " 个单词 · " + st.s + " 个句子，共 " + st.total + " 题" + (taskDirty ? " · 还没保存" : "");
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
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "task-chip" + (TASK.words.indexOf(w.en) >= 0 ? " on" : "");
    btn.textContent = w.en + (w.zh ? " " + w.zh : "");
    btn.title = w.en + (w.zh ? " · " + w.zh : "");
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
    var row = document.createElement("button");
    row.type = "button";
    row.className = "task-sent" + (on ? " on" : "");
    var full = s.text.replace("___", s.answer);
    row.innerHTML = '<span class="tk">' + (on ? "✓" : "") + "</span>" + '<span class="st">' + esc(full) + (s.zh ? "<em>" + esc(s.zh) + "</em>" : "") + "</span>";
    row.addEventListener("click", function () {
      toggleTaskSent(s.text, row);
    });
    taskSentenceList.appendChild(row);
  });
  var sentHint = document.getElementById("taskSentHint");
  if (sentHint) sentHint.textContent = SENTENCES.length ? "共 " + SENTENCES.length + " 句，点一下选中" : "这一册还没有句子";
  updateTaskCount();
}
// 保存清单后统一收尾：清掉已不在清单里的完成记录，退出任务模式，重渲染孩子端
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
  if (!taskActive()) state.taskFinishedDate = "";
  taskDirty = false;
  save();
  render();
  renderTaskEditor();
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
  // 保存后直接关窗，家长一眼就能看到孩子端顶部的新任务
  lockParent();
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
  lockParent();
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
function fillPushInputs() {
  document.getElementById("pushEnabled").checked = !!PUSH.enabled;
  document.getElementById("pushChannel").value = PUSH.channel === "pushplus" ? "pushplus" : "serverchan";
  document.getElementById("pushKey").value = PUSH.key || "";
}
/* ---------- 存档导出码：换设备搬家 ---------- */
var saveCodeOut = document.getElementById("saveCodeOut");
var saveCodeIn = document.getElementById("saveCodeIn");
var saveCodeMsg = document.getElementById("saveCodeMsg");
function setSaveCodeMsg(text, ok) {
  if (!saveCodeMsg) return;
  saveCodeMsg.textContent = text || "";
  saveCodeMsg.className = "gate-msg" + (ok ? " ok" : "");
}
function clearSaveCodeBox(meta) {
  if (saveCodeOut) saveCodeOut.value = "";
  if (saveCodeIn) saveCodeIn.value = "";
  setSaveCodeMsg("");
  var m = document.getElementById("saveCodeMeta");
  if (m) m.textContent = meta || "";
}
function genSaveCode() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var code;
  try {
    code = exportSaveCode();
  } catch (e) {
    setSaveCodeMsg("生成失败，请刷新页面再试。");
    return;
  }
  saveCodeOut.value = code;
  // 码长了就把框撑高：别让家长在一个两行高的框里对着两千字符发呆
  try {
    var lines = Math.ceil(code.length / 52);
    saveCodeOut.style.height = Math.min(240, 62 + lines * 18) + "px";
  } catch (e) {/* 忽略 */}
  var words = 0;
  for (var k in state.caught) {
    if (state.caught[k] && state.caught[k].times > 0) words += 1;
  }
  document.getElementById("saveCodeMeta").textContent = "码长 " + code.length + " 字符 · 本册收服 " + words + " 个词 · ⭐ " + state.stars + " · 兑换记录 " + state.redeems.length + " 条。这串码只在本机生成，没有上传到任何地方。";
  // 生成完直接把内容选中，家长按 Ctrl+C 或长按复制都省一步
  saveCodeOut.focus();
  saveCodeOut.select();
  if (saveCodeOut.setSelectionRange) {
    try {
      saveCodeOut.setSelectionRange(0, code.length);
    } catch (e) {/* 部分浏览器对 readonly 这样设置会抛错，忽略 */}
  }
  setSaveCodeMsg("已生成。先复制存好，再去新设备粘贴恢复。", true);
}
function copySaveCode() {
  if (!saveCodeOut || !saveCodeOut.value) {
    toast("先点「生成导出码」", "oops");
    return;
  }
  var ok = copyText(saveCodeOut.value);
  toast(ok ? "导出码已复制，存到微信收藏或备忘录里" : "复制没成功，长按输入框手动复制", ok ? "good" : "oops");
}
function doApplySaveCode() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  var res = readSaveCode(saveCodeIn ? saveCodeIn.value : "");
  if (!res.ok) {
    setSaveCodeMsg(res.msg);
    return;
  }
  var sum = saveCodeSummary(res.data);
  var ok = window.confirm("这串码里装着：\n⭐ " + sum.stars + " 星\n🐾 收服 " + sum.words + " 个词（" + sum.books + " 册）\n📖 读完 " + sum.read + " 篇\n🎁 兑换记录 " + sum.redeems + " 条\n\n恢复会覆盖这台设备现在的学习进度（家长密码和各项配置不动）。确定恢复吗？");
  if (!ok) return;
  try {
    applySaveData(res.data);
  } catch (e) {
    setSaveCodeMsg("恢复失败：浏览器不允许写入本地存储，请检查隐私设置。");
    return;
  }
  state.locked = false;
  render();
  fillResetStats();
  setSaveCodeMsg("✅ 已恢复：⭐ " + res.data.stars + " · 收服 " + sum.words + " 个词 · 读完 " + sum.read + " 篇", true);
  toast("存档已恢复", "good");
}

/* ---------- 家长管理面板：一次把所有分区填好 ---------- */
function renderRewardRowsForEdit() {
  rewardRows.innerHTML = "";
  REWARDS.forEach(addRewardRow);
  if (!REWARDS.length) addRewardRow({
    icon: "🎁",
    name: "",
    cost: 10
  });
}
function showParentPanel() {
  parentGate.hidden = true;
  parentRecover.hidden = true;
  recCard.hidden = true;
  parentPanel.hidden = false;
  parentModalTitle.textContent = "🔓 家长管理（已解锁）";
  fillScoreInputs();
  fillDailyInputs();
  renderTaskEditor();
  fillPushInputs();
  fillRecoveryBox();
  fillResetStats();
  clearSaveCodeBox("导出码在本机生成，只有点了「恢复」才会覆盖进度。");
  if (typeof syncPaint === "function") syncPaint();
  renderRewardRowsForEdit();
  updateParentButton();
}
function openParentModal() {
  if (parentUnlocked) {
    showParentPanel();
  } else {
    refreshParentGate();
    showGate();
  }
  parentModal.hidden = false;
  setTimeout(function () {
    return parentPwd.focus();
  }, 0);
}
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
function lockParent() {
  var unsavedTask = taskDirty;
  parentUnlocked = false;
  parentModal.hidden = true;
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
  updateParentButton();
  // 勾了没保存就关窗：以落盘的清单为准回滚，避免"看着改了、刷新又变回去"
  if (unsavedTask) {
    loadTask();
    taskDirty = false;
  }
  // 关窗后孩子端立刻按最新配置重绘，顶部任务条/进度必须马上跟上
  try {
    render();
  } catch (e) {
    // 当前题目已失效时也不能卡住配置生效
  }
  if (unsavedTask) toast("任务勾选还没点「保存今日任务」，已还原成上次的清单", "oops");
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
  render(); // 计分规则可能影响连击显示，顺手重渲染一次
  fillScoreInputs();
  toast("积分规则已保存，立即生效", "good");
  lockParent();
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
  render();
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
  render(); // 右上角进度要立刻跟着变
  toast(taskActive() ? "数量目标已保存（有任务清单时以清单为准）" : "数量目标已保存：" + dailyScopeText() + "，每天 " + SCORE.dailyGoal + " 个", "good");
  lockParent();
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
  lockParent();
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
  renderRewards();
  toast("已保存 " + REWARDS.length + " 个奖品", "good");
  lockParent();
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
  renderRewards();
  toast("已恢复默认奖品", "good");
}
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
  lockParent();
}
document.getElementById("editRewardsBtn").addEventListener("click", openParentModal);
document.getElementById("closeParentModal").addEventListener("click", lockParent);
document.getElementById("closeParentBottom").addEventListener("click", lockParent);
parentModal.addEventListener("click", function (e) {
  if (e.target === parentModal) lockParent();
});
document.getElementById("lockParentBtn").addEventListener("click", lockParent);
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
  if (recCardReturn === "panel" && parentUnlocked) {
    parentPanel.hidden = false;
    parentModalTitle.textContent = "🔓 家长管理（已解锁）";
    fillRecoveryBox();
    return;
  }
  if (parentUnlocked) {
    showParentPanel();
  } else {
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
document.getElementById("saveCodeGen").addEventListener("click", genSaveCode);
document.getElementById("saveCodeCopy").addEventListener("click", copySaveCode);
document.getElementById("saveCodeApply").addEventListener("click", doApplySaveCode);

/* ---------- 自动同步：复制码 / 复制链接 / 立即同步 / 暂停 / 接管 ---------- */
(function () {
  var btnCode = document.getElementById("syncCopyCode");
  var btnLink = document.getElementById("syncCopyLink");
  var btnNow = document.getElementById("syncNow");
  var btnToggle = document.getElementById("syncToggle");
  var btnAdopt = document.getElementById("syncAdopt");
  var adoptIn = document.getElementById("syncAdoptIn");

  if (btnCode) btnCode.addEventListener("click", function () {
    if (!SYNC.code) {
      toast("还没有同步码，做一题就会自动生成", "oops");
      return;
    }
    toast(copyText(SYNC.code) ? "同步码已复制" : "复制没成功，长按选中手动复制", "good");
  });

  if (btnLink) btnLink.addEventListener("click", function () {
    if (!SYNC.code) {
      toast("先做一题，等同步码生成", "oops");
      return;
    }
    var link = syncShareLink();
    toast(copyText(link) ? "同步链接已复制，在新浏览器里打开它就行" : "复制没成功，长按上面的输入框手动复制", "good");
  });

  if (btnNow) btnNow.addEventListener("click", function () {
    if (!syncHttp()) {
      toast("本地文件打开时没有服务器，用网址打开才同步", "oops");
      return;
    }
    if (!SYNC.code) syncEnsureCode();
    syncPush(true);
  });

  if (btnToggle) btnToggle.addEventListener("click", function () {
    SYNC.on = !SYNC.on;
    syncSave();
    syncPaint();
    toast(SYNC.on ? "自动同步已打开" : "已暂停自动同步", SYNC.on ? "good" : "oops");
    if (SYNC.on) syncPush(true);
  });

  if (btnAdopt) btnAdopt.addEventListener("click", function () {
    var code = adoptIn ? adoptIn.value : "";
    if (!code) {
      toast("先把旧设备的同步码填进来", "oops");
      return;
    }
    if (!window.confirm("接管会用云端那份存档覆盖这台设备现在的进度。\n确定要用这个同步码吗？")) return;
    syncAdopt(code);
  });
})();
var sentenceModal = document.getElementById("sentenceModal");
var sentenceInput = document.getElementById("sentenceInput");
var sentenceParseInfo = document.getElementById("sentenceParseInfo");
function openSentenceModal() {
  sentenceInput.value = SENTENCES.map(function (s) {
    return s.text.replace("___", "[" + s.answer + "]") + (s.zh ? " | " + s.zh : "");
  }).join("\n");
  sentenceParseInfo.textContent = "当前 " + SENTENCES.length + " 个句子，可直接改或全选粘贴课本句子。";
  sentenceParseInfo.classList.remove("warn");
  sentenceModal.hidden = false;
  sentenceInput.focus();
  sentenceInput.select();
}
function previewSentences() {
  var result = parseSentences(sentenceInput.value);
  if (!result.list.length) {
    sentenceParseInfo.textContent = "没识别到句子，检查格式：I like [apples] very much.";
    sentenceParseInfo.classList.add("warn");
    return;
  }
  sentenceParseInfo.textContent = "识别到 " + result.list.length + " 句：" + result.list.slice(0, 4).map(function (s) {
    return s.answer;
  }).join("、") + (result.list.length > 4 ? " …" : "") + (result.skipped ? "（跳过 " + result.skipped + " 行）" : "");
  sentenceParseInfo.classList.remove("warn");
}
function applySentences() {
  var result = parseSentences(sentenceInput.value);
  if (!result.list.length) {
    toast("没识别到句子，先检查格式", "oops");
    return;
  }
  SENTENCES = result.list;
  try {
    localStorage.setItem(customSentencesKey(), JSON.stringify(SENTENCES));
  } catch (e) {
    // 忽略
  }
  sentenceModal.hidden = true;
  state.combo = 0;
  state.round = 0;
  save();
  newRound();
  toast("已换成 " + SENTENCES.length + " 个句子", "good");
}
function resetSentences() {
  SENTENCES = TEXTBOOKS[state.book].sentences.slice();
  try {
    localStorage.removeItem(customSentencesKey());
  } catch (e) {
    // 忽略
  }
  sentenceModal.hidden = true;
  state.combo = 0;
  state.round = 0;
  save();
  newRound();
  toast("已恢复内置句子", "good");
}
document.getElementById("editSentencesBtn").addEventListener("click", openSentenceModal);
document.getElementById("closeSentenceModal").addEventListener("click", function () {
  sentenceModal.hidden = true;
});
sentenceModal.addEventListener("click", function (e) {
  if (e.target === sentenceModal) sentenceModal.hidden = true;
});
sentenceInput.addEventListener("input", previewSentences);
document.getElementById("applySentences").addEventListener("click", applySentences);
document.getElementById("restoreDefaultSentences").addEventListener("click", resetSentences);
document.getElementById("fillSentenceExample").addEventListener("click", function () {
  sentenceInput.value = "I like [apples] very much. | 我非常喜欢苹果\nThis is my [book]. | 这是我的书\nI go to [school] every day. | 我每天去上学\nThe [sun] is in the sky. | 太阳在天上";
  previewSentences();
});
document.getElementById("modeBar").addEventListener("click", function (e) {
  var btn = e.target;
  while (btn && btn !== this && btn.getAttribute && btn.getAttribute("data-mode") === null) {
    btn = btn.parentNode;
  }
  if (!btn || btn === this || btn.getAttribute("data-mode") === null) return;
  var prevMode = state.mode;
  state.mode = btn.getAttribute("data-mode");
  if (state.mode === "sentence" && !SENTENCES.length) {
    toast("句子库是空的，先添加几句", "oops");
    state.mode = "word";
    render();
    return;
  }
  // 阅读闯关和今日任务清单是两套进度，进阅读前先退出任务模式，免得两边互相打架
  if (state.mode === "reading" && state.taskMode) exitTask();
  try {
    localStorage.setItem(MODE_KEY, state.mode);
  } catch (err) {
    // 忽略
  }
  if (state.mode !== prevMode) {
    state.skipWarmup = true; // 切换后立即出新模式的题，不再卡在前 3 关单词热身
    save();
    newRound();
  } else {
    render();
  }
  var modeNames = {
    word: "只练单词",
    listen: "听写模式，只听读音",
    sentence: "只练句子",
    mixed: "单词句子混合",
    reading: "阅读闯关，读完答 5 道题"
  };
  // 切到家长没勾选的题型时，明确告诉孩子"这题不推进今日目标"，免得他以为进度坏了
  var notCounted = state.mode === "reading" ? false : state.kind === "sentence" ? !SCORE.dailySentence : !SCORE.dailyWord;
  toast("已切换：" + (modeNames[state.mode] || "") + (notCounted ? "（这个题型不计入今日目标）" : ""));
});
document.addEventListener("keydown", function (e) {
  if (!modal.hidden || !parentModal.hidden || !sentenceModal.hidden) return;
  if (state.locked) return;
  if (state.mode === "reading") return; // 阅读关靠点选项，键盘不接管
  if (state.stage === "recognize") return; // 认读关也只能点选项，别让键盘先把字母点进去
  if (/^[a-zA-Z]$/.test(e.key)) {
    var ch = e.key.toLowerCase();
    var t = state.tiles.find(function (x) {
      return !x.used && x.ch === ch;
    });
    if (t) pick(t.id);
  } else if (e.key === "Backspace") {
    e.preventDefault();
    undoLast();
  }
});
