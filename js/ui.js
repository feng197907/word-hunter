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
  document.getElementById("scoreDaily").value = SCORE.dailyGoal;
  document.getElementById("scoreCombo").checked = !!SCORE.comboBonus;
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
}
function saveScoreConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  SCORE = {
    base: clampInt(document.getElementById("scoreBase").value, 1, 10, DEFAULT_SCORE.base),
    newBonus: clampInt(document.getElementById("scoreNew").value, 0, 5, DEFAULT_SCORE.newBonus),
    hintPenalty: clampInt(document.getElementById("scoreHint").value, 0, 5, DEFAULT_SCORE.hintPenalty),
    wrongPenalty: clampInt(document.getElementById("scoreWrong").value, 0, 5, DEFAULT_SCORE.wrongPenalty),
    comboBonus: document.getElementById("scoreCombo").checked,
    dailyGoal: clampInt(document.getElementById("scoreDaily").value, 5, 30, DEFAULT_SCORE.dailyGoal)
  };
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(SCORE));
  } catch (e) {
    // 存储不可用时本次会话仍生效
  }
  render(); // 目标词数可能改了，右上角进度要立刻跟着变
  toast("积分规则已保存，立即生效", "good");
}
function resetScoreConfig() {
  if (!parentUnlocked) {
    toast("请先解锁家长模式", "oops");
    return;
  }
  SCORE = Object.assign({}, DEFAULT_SCORE);
  try {
    localStorage.removeItem(SCORE_KEY);
  } catch (e) {/* 忽略 */}
  fillScoreInputs();
  toast("已恢复默认积分规则", "good");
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
  toast("已切换：" + (state.mode === "word" ? "只练单词" : state.mode === "listen" ? "听写模式，只听读音" : state.mode === "sentence" ? "只练句子" : "单词句子混合"));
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
