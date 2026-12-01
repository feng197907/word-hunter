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
      // 旧默认价 20/40/60/100 的兑换率严重失衡（去公园只要 7 分钟），一次性迁到按天计价
      if (!localStorage.getItem(PRICE_KEY) && REWARDS.map(function (r) {
        return r.cost;
      }).join(",") === "20,40,60,100") {
        REWARDS = DEFAULT_REWARDS.slice();
        localStorage.setItem(REWARDS_KEY, JSON.stringify(REWARDS));
      }
      localStorage.setItem(PRICE_KEY, "1");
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
  parentPwd.value = "";
  parentPwd2.value = "";
  gateMsg.textContent = "";
  document.getElementById("changePwdMsg").textContent = "";
}
function showGate() {
  parentGate.hidden = false;
  parentPanel.hidden = true;
  parentModalTitle.textContent = "🔒 家长管理";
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
  parentPanel.hidden = false;
  parentModalTitle.textContent = "🔓 家长管理（已解锁）";
  fillScoreInputs();
  fillDailyInputs();
  renderTaskEditor();
  fillPushInputs();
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
    showParentPanel();
    toast("家长密码已设置，已进入家长模式", "good");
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
  parentPwd.value = "";
  parentPwd2.value = "";
  gateMsg.textContent = "";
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
  if (!useWord && !useSentence) {
    toast("至少勾一种题型，否则每天的目标永远完成不了", "oops");
    return;
  }
  if (useSentence && !useWord && !SENTENCES.length) {
    toast("这一册还没有句子，先加几句或把单词也勾上", "oops");
    return;
  }
  SCORE.dailyWord = useWord;
  SCORE.dailySentence = useSentence;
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
parentModal.addEventListener("click", function (e) {
  if (e.target === parentModal) lockParent();
});
document.getElementById("lockParentBtn").addEventListener("click", lockParent);
document.getElementById("unlockParentBtn").addEventListener("click", unlockParent);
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
    mixed: "单词句子混合"
  };
  // 切到家长没勾选的题型时，明确告诉孩子"这题不推进今日目标"，免得他以为进度坏了
  var notCounted = state.kind === "sentence" ? !SCORE.dailySentence : !SCORE.dailyWord;
  toast("已切换：" + (modeNames[state.mode] || "") + (notCounted ? "（这个题型不计入今日目标）" : ""));
});
document.addEventListener("keydown", function (e) {
  if (!modal.hidden || !parentModal.hidden || !sentenceModal.hidden) return;
  if (state.locked) return;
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
