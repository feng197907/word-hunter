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
updateParentButton();
try {
  var savedMode = localStorage.getItem(MODE_KEY);
  if (savedMode === "word" || savedMode === "listen" || savedMode === "sentence" || savedMode === "mixed" || savedMode === "reading") state.mode = savedMode;
} catch (e) {
  // 忽略
}
(function () {
  var btn = document.getElementById("sfxToggle");
  if (btn) {
    btn.textContent = SFX_MUTED ? "🔇" : "🔔";
    btn.title = SFX_MUTED ? "音效已关，点一下打开" : "音效已开，点一下静音";
  }
})();
newRound();
