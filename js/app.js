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
newRound();
