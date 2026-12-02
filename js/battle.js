/* 答题动作战斗：保留现有词库、账号、积分与家长控制，只新增一层关卡表现。
 * 8 关分成普通 / 硬壳 / 迷雾 / 反选 / Boss 五类规则，奖励仍走原 SCORE。 */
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
  hitCost: 1,
  charge: 0,
  combo: 0,
  correct: 0,
  wrong: 0,
  earned: 0,
  locked: false,
  resultShown: false,
  enemyName: "苔藓史莱姆",
  enemySprite: "🟢",
  stageConf: null,
  invert: false,
  optionCount: 3,
  qType: "choice",
  spellHinted: false
};

/* hitCost = 答对几次造成 1 点伤害；spell = 拼写题出现规则；deco = 场景装饰。 */
var BATTLE_STAGES = [
  { name: "森林入口", enemy: "苔藓史莱姆", sprite: "🟢", questions: 6, hitCost: 1, options: 3, invert: false, spell: "none", theme: "forest", deco: ["🌿", "🍃", "✨"], skill: "普通", tip: "答对一次，攻击一次" },
  { name: "露珠草坡", enemy: "露珠蜗牛", sprite: "🐌", questions: 6, hitCost: 2, options: 3, invert: false, spell: "last", theme: "dew", deco: ["💧", "🌱", "✨"], skill: "硬壳", tip: "答对 2 次才能打掉 1 格血；最后是拼写题" },
  { name: "迷雾花田", enemy: "迷雾蘑菇", sprite: "🍄", questions: 6, hitCost: 1, options: 4, invert: false, spell: "mix", theme: "mist", deco: ["🌫️", "🌸", "✨"], skill: "迷雾", tip: "四个选项里找答案，隔题要拼写" },
  { name: "旧书城堡", enemy: "墨水瓶幽灵", sprite: "👻", questions: 7, hitCost: 1, options: 3, invert: true, spell: "mix", theme: "book", deco: ["📖", "🕯️", "✒️"], skill: "反选", tip: "看中文选英文，隔题要拼写" },
  { name: "风车草原", enemy: "旋风稻草人", sprite: "🌾", questions: 7, hitCost: 2, options: 4, invert: false, spell: "half", theme: "wind", deco: ["🌬️", "🌾", "🍃"], skill: "旋风护甲", tip: "两次答对破一次甲，一半题目要拼写" },
  { name: "糖果沼泽", enemy: "果冻双胞胎", sprite: "🍬", questions: 8, hitCost: 1, options: 4, invert: true, spell: "half", theme: "candy", deco: ["🍬", "✨", "🍭"], skill: "糖衣迷阵", tip: "看中文选英文，一半题目要拼写" },
  { name: "月光峡谷", enemy: "夜行猫头鹰", sprite: "🦉", questions: 8, hitCost: 2, options: 3, invert: true, spell: "heavy", theme: "moon", deco: ["🌙", "⭐", "🦉"], skill: "夜影", tip: "反选 + 破甲，多数题目要拼写" },
  { name: "星光塔顶", enemy: "单词巨龙", sprite: "🐲", questions: 10, hitCost: 2, options: 4, invert: false, spell: "boss", theme: "boss", deco: ["⭐", "🔥", "🐉"], skill: "龙鳞 Boss", tip: "终极关：十题、四选项、后半段拼写" }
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
  battleSyncOrientation();
}
/* 竖屏约束：平板横屏时战斗排版会被压扁，先用遮罩挡住并提示转屏。
   iOS Safari 不支持 screen.orientation.lock，所以遮罩是主手段，锁屏只是加分项。 */
function battleNeedsPortrait() {
  return window.innerWidth >= 600 && window.innerWidth > window.innerHeight;
}
function battleSyncOrientation() {
  var cover = battleEl("battleRotate");
  if (!cover) return;
  var block = !!BATTLE.active && battleNeedsPortrait();
  if (cover.hidden === !block) return;
  cover.hidden = !block;
  document.body.classList.toggle("battle-tilt", block);
  /* 支持的浏览器上顺带把屏幕锁竖屏；iPad 会失败，靠遮罩兜底 */
  if (block) battleTryLockPortrait();
}
function battleTryLockPortrait() {
  try {
    if (screen.orientation && typeof screen.orientation.lock === "function") {
      var req = screen.orientation.lock("portrait");
      if (req && typeof req["catch"] === "function") req["catch"](function () {});
    }
  } catch (e) { /* 不支持的浏览器直接跳过，由遮罩兜底 */ }
}
function battleReleaseOrientation() {
  try {
    if (screen.orientation && typeof screen.orientation.unlock === "function") screen.orientation.unlock();
  } catch (e) { }
}
function battleEnemyMax(conf, questionCount) {
  var byRule = conf.hitCost > 1
    ? Math.max(2, Math.floor(questionCount / conf.hitCost))
    : Math.max(2, questionCount - 2);
  return Math.max(1, Math.min(byRule, Math.floor(questionCount / conf.hitCost)));
}
/* 拼写题按题号固定出现，方便验收，也避免随机把孩子卡在同一类型上。 */
function battleQuestionType(index, total, conf) {
  var rule = conf.spell;
  var spell = false;
  if (rule === "last") spell = index >= total - 2;
  else if (rule === "mix") spell = index % 3 === 2;
  else if (rule === "half") spell = index % 2 === 1;
  else if (rule === "heavy") spell = index % 3 !== 2;
  else if (rule === "boss") spell = index >= total - 3 || index % 4 === 2;
  return spell ? "spell" : "choice";
}
function battleNorm(str) {
  return String(str || "").toLowerCase().replace(/[^a-z']/g, "");
}
function battleSetScene(conf) {
  var field = battleEl("battleField");
  field.className = "battle-field theme-" + conf.theme;
  var scenery = battleEl("battleScenery");
  if (scenery && typeof BATTLE_ART !== "undefined" && BATTLE_ART.scenery[conf.theme]) {
    var svg = BATTLE_ART.scenery[conf.theme];
    scenery.style.backgroundImage = "url(\"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) + "\")";
  } else if (scenery) {
    scenery.style.backgroundImage = "";
  }
  var deco = battleEl("battleDeco");
  deco.innerHTML = "";
  for (var i = 0; i < conf.deco.length; i += 1) {
    var span = document.createElement("i");
    span.className = "deco-" + (i + 1);
    span.textContent = conf.deco[i];
    deco.appendChild(span);
  }
}
/* 把 SVG 角色画进战场。enemyKey 由关卡序号决定，复仇轮固定用 revenge。 */
function battleRenderArt(enemyKey) {
  if (typeof BATTLE_ART === "undefined") return;
  var hero = battleEl("battleHero").querySelector(".fighter-sprite");
  var enemy = battleEl("battleEnemy").querySelector(".fighter-sprite");
  if (hero) hero.innerHTML = BATTLE_ART.svg("hero");
  if (enemy) enemy.innerHTML = BATTLE_ART.svg(enemyKey || "slime");
}
function battleRenderStagePicker() {
  var box = battleEl("battleStagePicker");
  box.innerHTML = "";
  for (var i = 0; i < BATTLE_STAGES.length; i += 1) {
    (function (n, conf) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = String(n + 1);
      btn.title = "第 " + (n + 1) + " 关 · " + conf.name;
      btn.className = "stage-chip" + (n + 1 === BATTLE.stage ? " active" : "") + (conf.hitCost > 1 ? " tough" : "");
      if (n + 1 === BATTLE_STAGES.length) btn.classList.add("boss");
      btn.addEventListener("click", function () {
        BATTLE.stage = n + 1;
        battleStart();
      });
      box.appendChild(btn);
    })(i, BATTLE_STAGES[i]);
  }
}
function battleStart() {
  if (document.body.classList.contains("gated")) return;
  if (battlePool().length < 4) {
    toast("战斗模式需要至少 4 个带中文释义的词", "oops");
    return;
  }
  var conf = BATTLE_STAGES[(BATTLE.stage - 1) % BATTLE_STAGES.length];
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
  BATTLE.stageConf = conf;
  BATTLE.hitCost = conf.hitCost;
  BATTLE.charge = 0;
  BATTLE.invert = conf.invert;
  BATTLE.optionCount = conf.options;
  BATTLE.enemyName = conf.enemy;
  BATTLE.enemySprite = conf.sprite;
  BATTLE.queue = battlePickWords(conf.questions);
  BATTLE.enemyMax = battleEnemyMax(conf, BATTLE.queue.length);
  BATTLE.enemyHp = BATTLE.enemyMax;
  BATTLE.wave = "main";
  BATTLE.qIndex = 0;
  BATTLE.qType = "choice";
  BATTLE.spellHinted = false;
  battleShowLayer();
  battleSetScene(conf);
  battleRenderArt(typeof BATTLE_ART !== "undefined" ? BATTLE_ART.enemyKey(BATTLE.stage) : "slime");
  battleEl("battleStageTitle").textContent = "第 " + BATTLE.stage + " 关 · " + conf.name;
  battleEl("battleStageSub").textContent = "「" + conf.skill + "」" + conf.tip;
  battleEl("enemyName").textContent = BATTLE.enemyName;
  battleRenderStagePicker();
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
  document.body.classList.remove("battle-tilt");
  battleReleaseOrientation();
  battleSetModeActive(false);
}
function battleSetupRevenge() {
  if (!BATTLE.revenge.length) {
    battleFinish(true);
    return;
  }
  BATTLE.wave = "revenge";
  BATTLE.qIndex = 0;
  BATTLE.hitCost = 1;
  BATTLE.charge = 0;
  BATTLE.invert = false;
  BATTLE.optionCount = 3;
  BATTLE.qType = "choice";
  BATTLE.spellHinted = false;
  battleSetScene({ theme: "revenge", deco: ["⚡", "👾", "⭐"] });
  battleRenderArt("revenge");
  BATTLE.enemyMax = BATTLE.revenge.length;
  BATTLE.enemyHp = BATTLE.enemyMax;
  BATTLE.enemyName = "错词复仇怪";
  BATTLE.enemySprite = "👾";
  battleEl("battleStageTitle").textContent = "复仇轮 · 把错词打回来";
  battleEl("battleStageSub").textContent = "这些词刚才答错啦，现在再认一次";
  battleEl("enemyName").textContent = BATTLE.enemyName;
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
  BATTLE.qType = BATTLE.wave === "main"
    ? battleQuestionType(BATTLE.qIndex, BATTLE.queue.length, BATTLE.stageConf)
    : "choice";
  BATTLE.spellHinted = false;
  BATTLE.options = battleMakeOptions(BATTLE.current);
  BATTLE.locked = false;
  battleRenderQuestion();
}
function battleMakeOptions(word) {
  var field = BATTLE.invert ? "en" : "zh";
  var out = [word[field]];
  var seen = {};
  seen[word[field]] = true;
  var pool = shuffle(battlePool());
  for (var i = 0; i < pool.length && out.length < BATTLE.optionCount; i += 1) {
    var value = pool[i][field];
    if (!value || seen[value]) continue;
    seen[value] = true;
    out.push(value);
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
  var skill = BATTLE.wave === "revenge" ? "复仇" : BATTLE.stageConf.skill;
  if (BATTLE.hitCost > 1 && BATTLE.wave !== "revenge") skill += " " + BATTLE.charge + "/" + BATTLE.hitCost;
  battleEl("battleSkill").textContent = skill;
}
function battleRenderQuestion() {
  var word = BATTLE.current;
  var isSpell = BATTLE.qType === "spell";
  battleEl("battleType").textContent = isSpell ? "⌨️ 拼写题" : "☝️ 选择题";
  battleEl("battleType").classList.toggle("spell", isSpell);
  battleEl("battlePrompt").textContent = isSpell
    ? "看中文，把英文单词拼出来"
    : BATTLE.invert ? "选出正确的英文" : "这个单词是什么意思？";
  battleEl("battleWord").textContent = isSpell || BATTLE.invert ? word.zh : word.en;
  battleEl("battleQuestionCount").textContent = BATTLE.wave === "main"
    ? "第 " + (BATTLE.qIndex + 1) + " / " + BATTLE.queue.length + " 题"
    : "复仇 " + (BATTLE.qIndex + 1) + " / " + BATTLE.revenge.length;
  battleEl("battleFeedback").textContent = "";
  battleEl("battleFeedback").className = "battle-feedback";
  var box = battleEl("battleOptions");
  var spellBox = battleEl("battleSpell");
  box.hidden = isSpell;
  spellBox.hidden = !isSpell;
  if (isSpell) {
    var input = battleEl("battleSpellInput");
    input.value = "";
    input.disabled = false;
    battleEl("battleSpellSubmit").disabled = false;
    battleEl("battleSpellHintBtn").disabled = false;
    battleEl("battleSpellHint").textContent = "想不起来？点这里看首字母（不扣星）";
    setTimeout(function () {
      if (BATTLE.active && BATTLE.qType === "spell") input.focus();
    }, 60);
  } else {
    box.innerHTML = "";
    box.className = "battle-options" + (BATTLE.options.length === 4 ? " four" : "");
    for (var i = 0; i < BATTLE.options.length; i += 1) {
      (function (value, index) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "battle-option";
        btn.setAttribute("data-answer", value);
        btn.innerHTML = "<span>" + (index + 1) + "</span>" + esc(value);
        btn.addEventListener("click", function () { battleAnswer(value); });
        box.appendChild(btn);
      })(BATTLE.options[i], i);
    }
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
function battleMood(target, mood) {
  var svg = target && target.querySelector(".art-svg");
  if (!svg) return;
  svg.classList.remove("mood-attack", "mood-hurt");
  if (mood) svg.classList.add("mood-" + mood);
}
function battleAnimate(actor, cls, text) {
  var target = actor === "hero" ? battleEl("battleHero") : battleEl("battleEnemy");
  target.classList.remove(cls);
  void target.offsetWidth;
  target.classList.add(cls);
  battleMood(target, "attack");
  var other = actor === "hero" ? battleEl("battleEnemy") : battleEl("battleHero");
  other.classList.remove("hit");
  void other.offsetWidth;
  other.classList.add("hit");
  battleMood(other, "hurt");
  setTimeout(function () {
    target.classList.remove(cls);
    other.classList.remove("hit");
    battleMood(target, "");
    battleMood(other, "");
  }, 520);
  var float = battleEl("battleFloat");
  float.textContent = text;
  float.className = "battle-float show " + (actor === "hero" ? "damage-enemy" : "damage-hero");
  setTimeout(function () { float.className = "battle-float"; }, 700);
}
function battleAnswer(value, isSpellQuestion) {
  if (!BATTLE.active || BATTLE.locked || BATTLE.resultShown) return;
  BATTLE.locked = true;
  isSpellQuestion = !!isSpellQuestion;
  var answerField = BATTLE.invert ? "en" : "zh";
  var correct = isSpellQuestion
    ? battleNorm(value) === battleNorm(BATTLE.current.en)
    : value === BATTLE.current[answerField];
  var buttons = battleEl("battleOptions").querySelectorAll(".battle-option");
  for (var i = 0; i < buttons.length; i += 1) {
    buttons[i].disabled = true;
    if (buttons[i].getAttribute("data-answer") === BATTLE.current[answerField]) buttons[i].classList.add("right");
    if (buttons[i].getAttribute("data-answer") === value && !correct) buttons[i].classList.add("wrong");
  }
  if (isSpellQuestion) {
    battleEl("battleSpellInput").disabled = true;
    battleEl("battleSpellSubmit").disabled = true;
    battleEl("battleSpellHintBtn").disabled = true;
  }
  var feedback = battleEl("battleFeedback");
  if (correct) {
    BATTLE.combo += 1;
    BATTLE.correct += 1;
    BATTLE.charge += 1;
    var damage = 0;
    if (BATTLE.wave === "revenge" || BATTLE.charge >= BATTLE.hitCost) {
      damage = 1;
      BATTLE.enemyHp = Math.max(0, BATTLE.enemyHp - 1);
      BATTLE.charge = 0;
    }
    var gain = battleMarkCorrect();
    battleAnimate("hero", "attack", damage ? "-1" : "蓄力");
    var hitText = isSpellQuestion
      ? "拼写正确！" + BATTLE.current.en + " = " + BATTLE.current.zh + "  +" + gain + "⭐"
      : damage
        ? "答对啦！" + BATTLE.current.en + " = " + BATTLE.current.zh + "  +" + gain + "⭐"
        : "破甲 +1，再答对 " + (BATTLE.hitCost - BATTLE.charge) + " 次才能造成伤害  +" + gain + "⭐";
    feedback.textContent = hitText;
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
    BATTLE.charge = 0;
    BATTLE.wrong += 1;
    BATTLE.heroHp = Math.max(0, BATTLE.heroHp - 1);
    var lost = battleMarkWrong();
    battleAnimate("enemy", "attack", "-1 ❤️");
    feedback.textContent = isSpellQuestion
      ? "正确拼写是 " + BATTLE.current.en + "（" + BATTLE.current.zh + "）。" + (BATTLE.wave === "main" ? "这个词进入复仇轮！" : "再记一次。") + (lost ? " -" + lost + "⭐" : "")
      : "正确答案是 " + BATTLE.current.en + " = " + BATTLE.current.zh + "。" + (BATTLE.wave === "main" ? "这个词进入复仇轮！" : "再记一次，下次一定能认出来。") + (lost ? " -" + lost + "⭐" : "");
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
function battleSpellAnswer() {
  if (!BATTLE.active || BATTLE.locked || BATTLE.qType !== "spell") return;
  if (!battleEl("battleRotate").hidden) return;
  var input = battleEl("battleSpellInput");
  var typed = String(input.value || "").trim();
  if (!typed) {
    toast("先写出英文单词再攻击", "oops");
    input.focus();
    return;
  }
  battleAnswer(typed, true);
}
function battleSpellHint() {
  if (!BATTLE.active || BATTLE.locked || BATTLE.qType !== "spell") return;
  var en = BATTLE.current.en;
  BATTLE.spellHinted = true;
  battleEl("battleSpellHint").textContent = "提示：首字母 " + en.charAt(0) + "，共 " + en.length + " 个字母（不扣星）";
  battleEl("battleSpellHintBtn").disabled = true;
  sfx("ok");
}
function battleFinish(win) {
  if (BATTLE.resultShown) return;
  BATTLE.resultShown = true;
  BATTLE.active = false;
  BATTLE.locked = true;
  battleEl("battleResultEmoji").textContent = win ? "🏆" : "🛡️";
  battleEl("battleResultTitle").textContent = win ? "关卡完成！" : "先撤回营地";
  if (win) {
    battleEl("battleResultText").textContent = BATTLE.wave === "revenge"
      ? "错词也打回来了，" + BATTLE.stageConf.name + "恢复了平静。"
      : "敌人被击败，带着星星回营地吧。";
  } else {
    battleEl("battleResultText").textContent = BATTLE.heroHp <= 0
      ? "生命值用完了。答错的词已经记下，下次再来报仇。"
      : "回合结束，敌人还剩 " + BATTLE.enemyHp + " 格血。答错的词已经记下，再试一次吧。";
  }
  var rows = [
    ["关卡", "第 " + BATTLE.stage + " 关 · " + BATTLE.stageConf.name],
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
  if (BATTLE.heroHp > 0 && BATTLE.enemyHp <= 0) {
    BATTLE.stage = BATTLE.stage % BATTLE_STAGES.length + 1;
  }
  battleStart();
});
battleEl("battleListen").addEventListener("click", function () {
  if (BATTLE.current) speak(BATTLE.current.en);
});
battleEl("battleSpellSubmit").addEventListener("click", battleSpellAnswer);
battleEl("battleSpellHintBtn").addEventListener("click", battleSpellHint);
battleEl("battleSpellInput").addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    battleSpellAnswer();
  }
});
document.addEventListener("keydown", function (e) {
  if (!BATTLE.active || BATTLE.locked || BATTLE.resultShown || BATTLE.qType === "spell") return;
  if (!battleEl("battleRotate").hidden) return;
  var max = BATTLE.options.length;
  if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") {
    var index = Number(e.key) - 1;
    if (index < max && BATTLE.options[index]) battleAnswer(BATTLE.options[index]);
  }
});
/* 转屏 / 改窗口大小都要重新判断是否该挡竖屏提示 */
window.addEventListener("resize", function () {
  if (BATTLE.active) battleSyncOrientation();
});
window.addEventListener("orientationchange", function () {
  setTimeout(function () {
    if (BATTLE.active) battleSyncOrientation();
  }, 160);
});
