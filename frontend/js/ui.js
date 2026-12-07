/* 游戏页自己的弹窗与事件绑定。家长管理在独立的 parent.html（js/parent.js） */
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

/* 家长管理是独立页面：跳过去，配置改完回来这里刷新就生效 */
function goParent() {
  if (location.protocol === "file:") {
    toast("家长管理是独立页面，请从网址打开 …/word-hunter/parent.html", "oops");
    return;
  }
  location.href = "parent.html";
}
(function () {
  var link = document.getElementById("parentLink");
  if (!link) return;
  link.addEventListener("click", function (e) {
    // 微信里收到的单文件旁边没有 parent.html，别让孩子对着一个 404 发呆
    if (location.protocol === "file:") {
      e.preventDefault();
      toast("家长管理是独立页面，请从网址打开 …/word-hunter/parent.html", "oops");
    }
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
/* 换玩法/换题型统一委托在面板容器上：分段控件在答题卡里，
   战斗/阅读入口卡在答题卡下面，「换装」在「我的」页 —— 三处不在一棵子树里，
   挂在 #modeBar 上会让移出去的两个按钮彻底失效。 */
document.getElementById("tabPanels").addEventListener("click", function (e) {
  var btn = e.target;
  while (btn && btn !== this && btn.getAttribute && btn.getAttribute("data-mode") === null) {
    btn = btn.parentNode;
  }
  if (!btn || btn === this || btn.getAttribute("data-mode") === null) return;
  if (btn.getAttribute("data-mode") === "battle") {
    battleStart();
    return;
  }
  if (btn.getAttribute("data-mode") === "shop") {
    shopOpen();
    return;
  }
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
  if (!modal.hidden || !sentenceModal.hidden) return;
  // 登录闸门盖着的时候，键盘归输入框，别把密码字母喂给后台的拼词题
  if (document.body.classList.contains("gated")) return;
  if (window.BATTLE && BATTLE.active) return;
  if (!document.getElementById("skinLayer").hidden) return; // 换装屋盖着时，键盘不接拼词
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

/* 底部四格导航（第十版）：练习 / 图鉴 / 复习 / 我的。
 * 只做三件事：面板显隐、按钮高亮、滚动归顶。
 * 不建路由、不改 URL —— 这是「一屏一个动作」的单页，不需要历史记录；
 * 再点一次当前格等于回到顶部，代替手机上并不存在的「点状态栏回顶」。 */
(function bindTabs() {
  var bar = document.getElementById("tabBar");
  var panels = document.getElementById("tabPanels");
  if (!bar || !panels) return;
  var current = "";

  function show(name) {
    if (!name) return;
    if (name === current) {
      panels.scrollTop = 0;
      return;
    }
    current = name;
    var list = panels.querySelectorAll(".tab-panel");
    for (var i = 0; i < list.length; i += 1) {
      list[i].hidden = list[i].getAttribute("data-panel") !== name;
    }
    var btns = bar.querySelectorAll("button");
    for (var j = 0; j < btns.length; j += 1) {
      var on = btns[j].getAttribute("data-tab") === name;
      btns[j].classList.toggle("active", on);
      if (on) btns[j].setAttribute("aria-current", "page");
      else btns[j].removeAttribute("aria-current");
    }
    panels.scrollTop = 0;
  }

  bar.addEventListener("click", function (e) {
    var b = e.target;
    while (b && b !== bar && !(b.getAttribute && b.getAttribute("data-tab"))) b = b.parentNode;
    if (!b || b === bar || !b.getAttribute("data-tab")) return;
    show(b.getAttribute("data-tab"));
  });

  /* 复习页里的「开始复习」「错词特训」把题出在练习页的答题卡上，
     触发后必须把人带过去，否则点了没反应 —— 那是上一版最容易被骂的坑 */
  window.whShowTab = show;
  show("practice");
})();

/* 设置与工具面板：顶栏只留一个「⋯」，四个工具按钮搬进面板里。
 * 面板里的按钮 id 没变，各自的 click 绑定照旧；这里只管面板的开合。
 * 点完其中一行要关掉面板（除了音效开关——孩子可能连点几下试声音），
 * 但得等原来的 handler 先跑完，否则词表弹窗会被面板关掉的动画打断。 */
(function bindMoreSheet() {
  var layer = document.getElementById("moreSheet");
  var openBtn = document.getElementById("moreBtn");
  if (!layer || !openBtn) return;

  function open() {
    layer.hidden = false;
    openBtn.setAttribute("aria-expanded", "true");
  }
  function close() {
    layer.hidden = true;
    openBtn.setAttribute("aria-expanded", "false");
  }

  openBtn.addEventListener("click", open);
  document.getElementById("moreClose").addEventListener("click", close);
  document.getElementById("moreDone").addEventListener("click", close);

  // 点遮罩空白处关闭，点卡片内部不关
  layer.addEventListener("click", function (e) {
    if (e.target === layer) close();
  });

  document.getElementById("moreList").addEventListener("click", function (e) {
    var row = e.target;
    while (row && row !== this && !(row.className && String(row.className).indexOf("more-row") >= 0)) {
      row = row.parentNode;
    }
    if (!row || row === this) return;
    if (row.id === "sfxToggle") return;
    /* 教材册次是原地改值的行，点了不能关面板：
       一是手机上原生下拉正铺在面板上方，面板一收就把选择器一起带走了；
       二是切完册孩子常常还要接着换单词，留在面板里才顺 */
    if (row.className && String(row.className).indexOf("more-row-static") >= 0) return;
    setTimeout(close, 180);
  });
})();
