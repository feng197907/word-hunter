/* ---------- 视口高度兜底（iOS）----------
 * 新浏览器有 100dvh，它自己会跟着地址栏收起/展开变，直接交给它。
 * 老内核没有 dvh 只能退回 100vh —— 而 iOS 的 100vh 是「工具栏收起时」的大视口，
 * 比看得见的高度多一条地址栏，底部四格就会被工具栏压住。这时用 innerHeight 顶上。
 * 只在缺 dvh 时才设 --app-h：一设就变成固定像素，反而丢掉 dvh 的动态跟随。 */
(function () {
  var hasDvh = window.CSS && window.CSS.supports && window.CSS.supports("height", "100dvh");
  if (hasDvh) return;
  function fitViewport() {
    var h = window.innerHeight;
    if (h > 0) document.documentElement.style.setProperty("--app-h", h + "px");
  }
  fitViewport();
  window.addEventListener("resize", fitViewport);
  window.addEventListener("orientationchange", function () {
    /* 转屏后 Safari 要等工具栏归位才给新高度，立刻读会拿到旧值 */
    setTimeout(fitViewport, 300);
  });
})();

/* 启动入口：加载存档并开第一局 */
load();
// 启动时恢复上次选择的教材（词库要用对应册的内置数据）
try {
  var savedBook = localStorage.getItem(BOOK_KEY);
  if (TEXTBOOKS[savedBook]) {
    state.book = savedBook;
    state.caught = state.caughtByBook[savedBook] || {};
    WORDS = TEXTBOOKS[savedBook].words.slice();
    SENTENCES = TEXTBOOKS[savedBook].sentences.slice();
  }
} catch (e) {/* 忽略 */}
initBookSelect();
loadWords();
loadSentences();
loadTask();
loadSfx();
loadScore();
loadRewards();
loadPush();
try {
  var savedMode = localStorage.getItem(MODE_KEY);
  if (savedMode === "word" || savedMode === "listen" || savedMode === "sentence" || savedMode === "mixed" || savedMode === "reading") state.mode = savedMode;
} catch (e) {
  // 忽略
}
(function () {
  if (typeof paintSfx === "function") paintSfx();
})();
newRound();
// 账号放在最后：先把界面和存档都准备好，再决定放行还是弹出登录
if (typeof acctBoot === "function") acctBoot();
if (typeof acctFlush === "function") {
  // 切后台 / 关页面时别让那 2.5 秒的防抖把最后一次保存丢了
  window.addEventListener("pagehide", acctFlush);
  window.addEventListener("beforeunload", acctFlush);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") acctFlush();
  });
}
