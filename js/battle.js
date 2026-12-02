/* 答题动作战斗原型：保留现有词库、账号、积分与家长控制，只新增一层战斗表现。 */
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
  enemyHp: 4,
  enemyMax: 4,
  combo: 0,
  correct: 0,
  wrong: 0,
  earned: 0,
  locked: false,
  resultShown: false,
  enemyName: "苔藓史莱姆",
  enemySprite: "🟢"
};
var BATTLE_STAGES = [
  { name: "森林入口", enemy: "苔藓史莱姆", sprite: "🟢" },
  { name: "溪边小径", enemy: "岩石团子", sprite: "⛰️" },
  { name: "旧书城堡", enemy: "墨水瓶幽灵", sprite: "👻" },
  { name: "星光塔顶", enemy: "单词巨龙", sprite: "🐲" }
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
function battlePickWords(count) {
  var pool = battlePool();
  if (pool.length < 3) return [];
  var picked = shuffle(pool).slice(0, Math.min(count, pool.length));
  var seen = {};
  var out = [];
  for (var i = 0; i < picked.length; i += 1) {
    var key = picked[i].en.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(picked[i]);
  }
  return out;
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
}
function battleStart() {
  if (document.body.classList.contains("gated")) return;
  if (battlePool().length < 3) {
    toast("战斗模式需要至少 3 个带中文释义的词", "oops");
    return;
  }
  BATTLE.active = true;
  BATTLE.resultShown = false;
  BATTLE.locked = false;
  BATTLE.combo = 0;
  BATTLE.correct = 0;
  BATTLE.wrong = 0;
  BATTLE.earned = 0;
  BATTLE.heroMax = 3;
  BATTLE.heroHp = 3;
  BATTLE.revenge = [];
  BATTLE.revengeMisses = {};
  var stage = BATTLE_STAGES[(BATTLE.stage - 1) % BATTLE_STAGES.length];
  BATTLE.enemyName = stage.enemy;
  BATTLE.enemySprite = stage.sprite;
  BATTLE.queue = battlePickWords(6);
  BATTLE.enemyMax = Math.max(1, BATTLE.queue.length - 2);
  BATTLE.enemyHp = BATTLE.enemyMax;
  BATTLE.wave = "main";
  BATTLE.qIndex = 0;
  battleShowLayer();
  battleEl("battleStageTitle").textContent = "第 " + BATTLE.stage + " 关 · " + stage.name;
  battleEl("battleStageSub").textContent = "答对一次，攻击一次；答错的词进入复仇轮";
  battleEl("enemyName").textContent = BATTLE.enemyName;
  battleEl("enemySprite").textContent = BATTLE.enemySprite;
  battleRenderHud();
  battleNextQuestion();
}
function battleClose() {
  BATTLE.active = false;
  BATTLE.resultShown = false;
  BATTLE.locked = false;
  battleEl("battleLayer").hidden = true;
  battleEl("battleResult").hidden = true;
  document.body.classList.remove("battle-open");
  battleSetModeActive(false);
}
function battleSetupRevenge() {
  if (!BATTLE.revenge.length) {
    battleFinish(true);
    return;
  }
  BATTLE.wave = "revenge";
  BATTLE.qIndex = 0;
  BATTLE.enemyMax = BATTLE.revenge.length;
  BATTLE.enemyHp = BATTLE.enemyMax;
  BATTLE.enemyName = "错词复仇怪";
  BATTLE.enemySprite = "👾";
  battleEl("battleStageTitle").textContent = "复仇轮 · 把错词打回来";
  battleEl("battleStageSub").textContent = "这些词刚才答错啦，现在再认一次";
  battleEl("enemyName").textContent = BATTLE.enemyName;
  battleEl("enemySprite").textContent = BATTLE.enemySprite;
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
  BATTLE.options = battleMakeOptions(BATTLE.current);
  BATTLE.locked = false;
  battleRenderQuestion();
}
function battleMakeOptions(word) {
  var out = [word.zh];
  var seen = {};
  seen[word.zh] = true;
  var pool = shuffle(battlePool());
  for (var i = 0; i < pool.length && out.length < 3; i += 1) {
    var zh = pool[i].zh;
    if (!zh || seen[zh]) continue;
    seen[zh] = true;
    out.push(zh);
  }
  return shuffle(out);
}
function battleRenderHud() {
  battleEl("heroHpText").textContent = BATTLE.heroHp + "/" + BATTLE.heroMax;
  battleEl("enemyHpText").textContent = BATTLE.enemyHp + "/" + BATTLE.enemyMax;
  battleEl("heroHpFill").style.width = Math.max(0, BATTLE.heroHp / BATTLE.heroMax * 100) + "%";
  battleEl("enemyHpFill").style.width = Math.max(0, BATTLE.enemyHp / BATTLE.enemyMax * 100) + "%";
  battleEl("battleStars").textContent = BATTLE.earned;
  battleEl("battleWaveLabel").textContent = BATTLE.wave === "revenge" ? "🔥 错词复仇" : "⚔️ 普通波次";
}
function battleRenderQuestion() {
  var word = BATTLE.current;
  battleEl("battleWord").textContent = word.en;
  battleEl("battleQuestionCount").textContent = BATTLE.wave === "main"
    ? "第 " + (BATTLE.qIndex + 1) + " / " + BATTLE.queue.length + " 题"
    : "复仇 " + (BATTLE.qIndex + 1) + " / " + BATTLE.revenge.length;
  battleEl("battleFeedback").textContent = "";
  battleEl("battleFeedback").className = "battle-feedback";
  var box = battleEl("battleOptions");
  box.innerHTML = "";
  for (var i = 0; i < BATTLE.options.length; i += 1) {
    (function (zh, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "battle-option";
      btn.setAttribute("data-answer", zh);
      btn.innerHTML = "<span>" + (index + 1) + "</span>" + esc(zh);
      btn.addEventListener("click", function () { battleAnswer(zh); });
      box.appendChild(btn);
    })(BATTLE.options[i], i);
  }
  battleRenderHud();
}
function battleMarkCorrect() {
  var word = BATTLE.current;
  var key = word.en.toLowerCase();
  var rec = state.caught[key] || { times: 0, lastRound: -20, misses: 0 };
  var isNew = !rec.times;
  rec.times += 1;
  rec.lastRound = state.round;
  rec.misses = Math.max(0, (rec.misses || 0) - 1);
  rec.skips = 0;
  state.caught[key] = rec;
  state.combo = BATTLE.combo;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  var mult = SCORE.comboBonus ? BATTLE.combo >= 8 ? 3 : BATTLE.combo >= 5 ? 2 : BATTLE.combo >= 3 ? 1.5 : 1 : 1;
  var gain = Math.max(0, Math.round(SCORE.base * mult) + (isNew ? SCORE.newBonus : 0));
  state.stars += gain;
  state.totalEarned += gain;
  BATTLE.earned += gain;
  syncDaily();
  state.dailyStars += gain;
  state.dailyBest = Math.max(state.dailyBest, BATTLE.combo);
  if (isNew) state.dailyNew += 1;
  if (SCORE.dailyWord) {
    state.dailyWords += 1;
    state.dailyCount += 1;
    if (!state.dailyDone && SCORE.dailyGoal > 0 && state.dailyCount >= SCORE.dailyGoal) state.dailyDone = true;
  }
  touchStreak();
  save();
  battleEl("starCount").textContent = state.stars;
  battleEl("comboCount").textContent = state.combo;
  battleEl("comboPill").classList.toggle("hot", state.combo >= 3);
  renderDailyPill("word");
  renderWrongRank();
  renderAlbum();
  renderRewards();
  return gain;
}
function battleMarkWrong() {
  var word = BATTLE.current;
  var key = word.en.toLowerCase();
  var rec = state.caught[key] || { times: 0, lastRound: -20, misses: 0 };
  rec.misses = (rec.misses || 0) + 1;
  rec.lastRound = Math.max(-20, state.round - 4);
  state.caught[key] = rec;
  state.combo = 0;
  var lost = 0;
  if (SCORE.wrongPenalty > 0 && state.stars > 0) {
    lost = Math.min(SCORE.wrongPenalty, state.stars);
    state.stars -= lost;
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
function battleAnimate(actor, cls, text) {
  var target = actor === "hero" ? battleEl("battleHero") : battleEl("battleEnemy");
  target.classList.remove(cls);
  void target.offsetWidth;
  target.classList.add(cls);
  var other = actor === "hero" ? battleEl("battleEnemy") : battleEl("battleHero");
  other.classList.remove("hit");
  void other.offsetWidth;
  other.classList.add("hit");
  setTimeout(function () {
    target.classList.remove(cls);
    other.classList.remove("hit");
  }, 520);
  var float = battleEl("battleFloat");
  float.textContent = text;
  float.className = "battle-float show " + (actor === "hero" ? "damage-enemy" : "damage-hero");
  setTimeout(function () { float.className = "battle-float"; }, 700);
}
function battleAnswer(zh) {
  if (!BATTLE.active || BATTLE.locked || BATTLE.resultShown) return;
  BATTLE.locked = true;
  var correct = zh === BATTLE.current.zh;
  var buttons = battleEl("battleOptions").querySelectorAll(".battle-option");
  for (var i = 0; i < buttons.length; i += 1) {
    buttons[i].disabled = true;
    if (buttons[i].getAttribute("data-answer") === BATTLE.current.zh) buttons[i].classList.add("right");
    if (buttons[i].getAttribute("data-answer") === zh && !correct) buttons[i].classList.add("wrong");
  }
  var feedback = battleEl("battleFeedback");
  if (correct) {
    BATTLE.combo += 1;
    BATTLE.correct += 1;
    BATTLE.enemyHp = Math.max(0, BATTLE.enemyHp - 1);
    var gain = battleMarkCorrect();
    battleAnimate("hero", "attack", "-1");
    feedback.textContent = "答对啦！" + BATTLE.current.en + " = " + BATTLE.current.zh + "  +" + gain + "⭐";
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
    BATTLE.wrong += 1;
    BATTLE.heroHp = Math.max(0, BATTLE.heroHp - 1);
    var lost = battleMarkWrong();
    battleAnimate("enemy", "attack", "-1 ❤️");
    feedback.textContent = "正确答案是 " + BATTLE.current.zh + "。" + (BATTLE.wave === "main" ? "这个词进入复仇轮！" : "再记一次，下次一定能认出来。") + (lost ? " -" + lost + "⭐" : "");
    feedback.className = "battle-feedback bad";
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
function battleFinish(win) {
  if (BATTLE.resultShown) return;
  BATTLE.resultShown = true;
  BATTLE.active = false;
  BATTLE.locked = true;
  battleEl("battleResultEmoji").textContent = win ? "🏆" : "🛡️";
  battleEl("battleResultTitle").textContent = win ? "关卡完成！" : "先撤回营地";
  battleEl("battleResultText").textContent = win
    ? BATTLE.wave === "revenge" ? "错词也打回来了，森林入口恢复了平静。" : "敌人被击败，带着星星回营地吧。"
    : "生命值用完了。答错的词已经记下，下次再来报仇。";
  var rows = [
    ["答对", BATTLE.correct + " 题"],
    ["答错", BATTLE.wrong + " 题"],
    ["本关获得", BATTLE.earned + " ⭐"],
    ["今日进度", state.dailyCount + " / " + SCORE.dailyGoal]
  ];
  if (state.dailyDone) rows.push(["今日目标", "已完成 🎉"]);
  var html = "";
  for (var i = 0; i < rows.length; i += 1) {
    html += '<div class="result-row"><span>' + esc(rows[i][0]) + '</span><b>' + esc(rows[i][1]) + "</b></div>";
  }
  battleEl("battleResultStats").innerHTML = html;
  battleEl("battleResult").hidden = false;
  battleSetModeActive(true);
  if (win) sfx("combo");
}

battleEl("battleBack").addEventListener("click", battleClose);
battleEl("battleExit").addEventListener("click", battleClose);
battleEl("battleAgain").addEventListener("click", function () {
  if (BATTLE.heroHp > 0) BATTLE.stage += 1;
  battleStart();
});
battleEl("battleListen").addEventListener("click", function () {
  if (BATTLE.current) speak(BATTLE.current.en);
});
document.addEventListener("keydown", function (e) {
  if (!BATTLE.active || BATTLE.locked || BATTLE.resultShown) return;
  if (e.key === "1" || e.key === "2" || e.key === "3") {
    var index = Number(e.key) - 1;
    if (BATTLE.options[index]) battleAnswer(BATTLE.options[index]);
  }
});
