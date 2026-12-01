/* 游戏状态、出题、渲染与计分 */
var state = {
  stars: 0,
  combo: 0,
  bestCombo: 0,
  caught: {},
  round: 0,
  idx: -1,
  picked: [],
  hintUsed: false,
  hintCount: 0,
  wrongOnce: false,
  warmupOrder: [],
  locked: false,
  redeems: [],
  totalEarned: 0,
  mode: "word",
  kind: "word",
  sentenceIdx: -1,
  skipWarmup: false,
  book: "4上",
  caughtByBook: {}
};
function load() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    state.stars = data.stars || 0;
    state.bestCombo = data.bestCombo || 0;
    state.caught = data.caught || {};
    state.redeems = Array.isArray(data.redeems) ? data.redeems : [];
    state.totalEarned = data.totalEarned || 0;
    state.mode = data.mode || "word";
    state.skipWarmup = !!data.skipWarmup || state.mode !== "word";
    state.book = TEXTBOOKS[data.book] ? data.book : "4上";
    try {
      var cb = JSON.parse(localStorage.getItem(CAUGHT_KEY) || "{}");
      state.caughtByBook = cb && _typeof(cb) === "object" ? cb : {};
    } catch (e) {/* 忽略 */}
    // 老存档：把旧的全局 caught 迁到当前册
    if (!state.caughtByBook[state.book] && Object.keys(state.caught).length) {
      state.caughtByBook[state.book] = state.caught;
    }
    state.caught = state.caughtByBook[state.book] || {};
  } catch (e) {
    // 存档损坏时忽略，不影响游戏
  }
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      stars: state.stars,
      bestCombo: state.bestCombo,
      caught: state.caught,
      redeems: state.redeems,
      totalEarned: state.totalEarned,
      mode: state.mode,
      skipWarmup: state.skipWarmup,
      book: state.book
    }));
    state.caughtByBook[state.book] = state.caught;
    localStorage.setItem(CAUGHT_KEY, JSON.stringify(state.caughtByBook));
  } catch (e) {
    // 隐私模式下存储不可用，忽略
  }
}

// 切换教材册次：图鉴熟练度按册隔离，星星/兑换/连击记录全局共用
function switchBook(key) {
  if (!TEXTBOOKS[key] || key === state.book) return;
  save(); // 先把当前册的图鉴存好
  state.book = key;
  state.caught = state.caughtByBook[key] || {};
  state.round = 0;
  state.combo = 0;
  state.skipWarmup = false;
  WORDS = TEXTBOOKS[key].words.slice();
  SENTENCES = TEXTBOOKS[key].sentences.slice();
  loadWords(); // 加载该册自定义词库（若有）
  loadSentences();
  document.getElementById("bookSelect").value = key;
  try {
    localStorage.setItem(BOOK_KEY, key);
  } catch (e) {/* 忽略 */}
  save();
  newRound();
  toast("已切换到 " + TEXTBOOKS[key].label + " · " + WORDS.length + " 词 / " + SENTENCES.length + " 句", "good");
}
function initBookSelect() {
  var sel = document.getElementById("bookSelect");
  sel.innerHTML = Object.keys(TEXTBOOKS).map(function (k) {
    return '<option value="' + k + '">' + TEXTBOOKS[k].label + "</option>";
  }).join("");
  sel.value = state.book;
  sel.addEventListener("change", function (e) {
    return switchBook(e.target.value);
  });
}
function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var _ref = [a[j], a[i]];
    a[i] = _ref[0];
    a[j] = _ref[1];
  }
  return a;
}
function repeatCount(en) {
  return state.caught[en] ? state.caught[en].times : 0;
}

// 按「熟练度低 + 隔一段时间没见到」加权抽一个索引
function weightedIndex(pool) {
  var weighted = pool.map(function (w, i) {
    var key = (w.en || "").toLowerCase();
    var rec = state.caught[key];
    var times = rec ? rec.times : 0;
    var misses = rec ? (rec.misses || 0) : 0;
    var lastSeen = rec ? rec.lastRound : -20;
    var gap = state.round - lastSeen;
    var weight = times === 0 ? 12 : times === 1 ? 8 : times === 2 ? 5 : 2;
    weight += Math.min(gap, 12) * 0.8;
    weight += misses * 3; // 错词更快回来
    return {
      i: i,
      weight: weight
    };
  });
  var total = weighted.reduce(function (s, p) {
    return s + p.weight;
  }, 0);
  var r = Math.random() * total;
  var _iterator = _createForOfIteratorHelper(weighted),
    _step;
  try {
    for (_iterator.s(); !(_step = _iterator.n()).done;) {
      var p = _step.value;
      r -= p.weight;
      if (r <= 0) return p.i;
    }
  } catch (err) {
    _iterator.e(err);
  } finally {
    _iterator.f();
  }
  return weighted.length - 1;
}
function warmupIndex() {
  if (!state.warmupOrder || !state.warmupOrder.length) {
    var all = WORDS.map(function (w, i) { return i; });
    state.warmupOrder = shuffle(all).slice(0, 3);
  }
  return state.warmupOrder[state.round % state.warmupOrder.length];
}

function pickNext() {
  // 前 3 关为单词热身：随机抽 3 个，但保证第一次一定赢；切换过题型后立即按新题型出题
  if (state.round < 3 && !state.skipWarmup) return {
    kind: "word",
    idx: warmupIndex()
  };
  var kind = "word";
  if (state.mode === "sentence" && SENTENCES.length) kind = "sentence";else if (state.mode === "mixed" && SENTENCES.length) kind = state.round % 2 === 1 ? "sentence" : "word";
  if (kind === "sentence") return {
    kind: kind,
    idx: weightedIndex(SENTENCES)
  };
  return {
    kind: "word",
    idx: weightedIndex(WORDS)
  };
}

// 当前题目的答案词与展示信息
function currentTask() {
  if (state.kind === "sentence") {
    var s = SENTENCES[state.sentenceIdx];
    return {
      en: s.answer,
      zh: s.zh,
      emoji: "✏️",
      sentence: s.text,
      key: s.answer.toLowerCase()
    };
  }
  var w = WORDS[state.idx];
  return {
    en: w.en,
    zh: w.zh,
    emoji: w.emoji,
    sentence: "",
    key: w.en.toLowerCase()
  };
}
function makeTiles(answer, extra) {
  var letters = answer.split("");
  var decoys = "abcdefghijklmnopqrstuvwxyz".split("");
  var tiles = letters.concat(shuffle(decoys).slice(0, extra));
  return shuffle(tiles).map(function (ch, i) {
    return {
      ch: ch,
      id: i,
      used: false
    };
  });
}
function newRound() {
  if (state.round === 0) state.warmupOrder = [];
  var next = pickNext();
  state.kind = next.kind;
  state.idx = next.idx;
  if (next.kind === "sentence") state.sentenceIdx = next.idx;
  state.round++;
  var warmup = state.round <= 3;
  var extra = warmup ? 0 : Math.min(3, 1 + Math.floor((state.round - 3) / 8));
  state.tiles = makeTiles(currentTask().en, extra);
  state.picked = [];
  state.hintUsed = false;
  state.hintCount = 0;
  state.wrongOnce = false;
  state.locked = false;
  render();
}
function render() {
  var task = currentTask();
  var isSentence = state.kind === "sentence";
  document.getElementById("modeBar").querySelectorAll("button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.mode === state.mode);
  });
  document.getElementById("prompt").textContent = "第 " + state.round + " 关 · " + (isSentence ? "补全句子，拼出空格里的词" : state.round <= 3 ? "先热个身，拼出来就行" : "拼出它的英文名字，收服这只小精灵");
  document.getElementById("creatureFace").textContent = task.emoji;
  var zhWord = document.getElementById("zhWord");
  var sentText = document.getElementById("sentenceText");
  if (isSentence) {
    zhWord.style.display = "none";
    sentText.style.display = "block";
    var parts = task.sentence.split("___");
    sentText.innerHTML = esc(parts[0]) + '<span class="blank">?</span>' + esc(parts[1] || "");
  } else {
    sentText.style.display = "none";
    zhWord.style.display = "block";
    zhWord.textContent = task.zh;
  }
  document.getElementById("hintZh").textContent = isSentence ? task.zh || "读读句子，想想空格里缺什么词" : repeatCount(task.en) ? "老朋友又来了，还认识吗？" : "点下面的字母，按顺序拼出来";
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("comboCount").textContent = state.combo;
  document.getElementById("comboPill").classList.toggle("hot", state.combo >= 3);
  document.getElementById("hintbox").textContent = state.round === 1 ? "第一关送分：按顺序点 " + task.en.split("").join(" → ") + " 就能收服它！" : "";
  var slots = document.getElementById("slots");
  slots.innerHTML = "";
  var _loop = function _loop(i) {
    var s = document.createElement("div");
    s.className = "slot";
    if (i < state.picked.length) {
      s.classList.add("filled");
      s.textContent = state.tiles[state.picked[i]].ch;
      s.title = "点一下退回这个字母";
      s.addEventListener("click", function () {
        return undoAt(i);
      });
    } else if (i === state.picked.length) {
      s.innerHTML = '<span class="ghost">·</span>';
    }
    slots.appendChild(s);
  };
  for (var i = 0; i < task.en.length; i++) {
    _loop(i);
  }
  var box = document.getElementById("letters");
  box.innerHTML = "";
  state.tiles.forEach(function (t) {
    var b = document.createElement("button");
    b.className = "tile";
    b.textContent = t.ch;
    b.disabled = t.used;
    b.addEventListener("click", function () {
      return pick(t.id);
    });
    box.appendChild(b);
  });
  renderAlbum();
  renderRewards();
}
function renderAlbum() {
  var album = document.getElementById("album");
  album.innerHTML = "";
  var owned = 0;
  // 只显示已收服的精灵：拼对一个，图鉴里就多一个；没拼对的不占位
  WORDS.forEach(function (w) {
    var rec = state.caught[w.en];
    if (!rec) return;
    owned++;
    var d = document.createElement("div");
    d.className = "card-slot owned";
    if (rec.times >= 3) d.classList.add("mastered");
    d.innerHTML = '<div class="face">' + w.emoji + '</div><div class="en">' + w.en + '</div>';
    d.title = w.zh + " · 已拼对 " + rec.times + " 次" + (rec.times >= 3 ? " · 已掌握" : "");
    album.appendChild(d);
  });
  if (owned === 0) {
    var tip = document.createElement("div");
    tip.className = "album-empty";
    tip.textContent = "图鉴还是空的 🌱 拼对一个单词，就会有一只小精灵出现在这里。";
    album.appendChild(tip);
  }
  document.getElementById("albumCount").textContent = "已收服 " + owned + " / " + WORDS.length;
}
function renderRewards() {
  var box = document.getElementById("rewards");
  box.innerHTML = "";
  if (!REWARDS.length) {
    box.innerHTML = '<div class="empty-tip">还没配置奖品，请家长点右上角「家长管理」添加。</div>';
  }
  REWARDS.forEach(function (r, i) {
    var can = state.stars >= r.cost;
    var d = document.createElement("div");
    d.className = "reward" + (can ? " ready" : "");
    d.innerHTML = '<div class="rface">' + esc(r.icon) + '</div>' + '<div class="rinfo"><div class="rname">' + esc(r.name) + '</div>' + '<div class="rcost">⭐ ' + r.cost + (can ? " · 可以换啦" : " · 还差 " + (r.cost - state.stars)) + '</div></div>';
    var btn = document.createElement("button");
    btn.className = "rget";
    btn.textContent = can ? "兑换" : "攒一攒";
    btn.disabled = !can;
    btn.addEventListener("click", function () {
      return redeem(i);
    });
    d.appendChild(btn);
    box.appendChild(d);
  });
  document.getElementById("shopCount").textContent = "共 " + REWARDS.length + " 项 · 累计赚得 " + state.totalEarned + " 星";
  var hist = document.getElementById("redeems");
  hist.innerHTML = "";
  if (!state.redeems.length) return;
  var title = document.createElement("div");
  title.style.cssText = "font-weight:800;margin:14px 2px 4px;";
  title.textContent = "🧾 兑换记录";
  hist.appendChild(title);
  state.redeems.slice().reverse().forEach(function (rec, ri) {
    var row = document.createElement("div");
    row.className = "redeem-row";
    var when = rec.time ? new Date(rec.time).toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }) : "";
    row.innerHTML = '<span class="time">' + when + '</span>' + '<span class="rname2">' + esc(rec.icon) + " " + esc(rec.name) + '</span>' + '<span>⭐ ' + rec.cost + '</span>' + '<span class="badge ' + (rec.done ? "done" : "wait") + '">' + (rec.done ? "已兑现" : "待兑现") + '</span>';
    if (!rec.done) {
      var btn = document.createElement("button");
      btn.className = "tiny-btn";
      btn.textContent = "✓ 已给奖励";
      btn.addEventListener("click", function () {
        var original = state.redeems.length - 1 - ri;
        state.redeems[original].done = true;
        state.redeems[original].doneAt = Date.now();
        save();
        renderRewards();
        toast("已标记为兑现", "good");
      });
      row.appendChild(btn);
    }
    hist.appendChild(row);
  });
}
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
function redeem(i) {
  var r = REWARDS[i];
  if (!r || state.stars < r.cost) return;
  state.stars -= r.cost;
  state.redeems.push({
    icon: r.icon,
    name: r.name,
    cost: r.cost,
    time: Date.now(),
    done: false
  });
  save();
  render();
  toast("🎉 兑换成功：" + r.name + "，记得找爸爸妈妈兑现哦", "good");
}
function toast(msg, kind) {
  var el = document.getElementById("toast");
  el.textContent = msg;
  el.className = "toast show" + (kind ? " " + kind : "");
  clearTimeout(el._t);
  el._t = setTimeout(function () {
    return el.classList.remove("show");
  }, 2200);
}
function pick(id) {
  if (state.locked) return;
  var t = state.tiles.find(function (x) {
    return x.id === id;
  });
  if (!t || t.used) return;
  t.used = true;
  state.picked.push(id);
  render();
  if (state.picked.length === currentTask().en.length) {
    state.locked = true;
    setTimeout(check, 220);
  }
}
function undoAt(pos) {
  if (state.locked || pos >= state.picked.length) return;
  var id = state.picked[pos];
  state.tiles.find(function (x) {
    return x.id === id;
  }).used = false;
  state.picked.splice(pos, 1);
  render();
}
function undoLast() {
  if (state.locked || !state.picked.length) return;
  undoAt(state.picked.length - 1);
}
function check() {
  var task = currentTask();
  var typed = state.picked.map(function (id) {
    return state.tiles.find(function (x) {
      return x.id === id;
    }).ch;
  }).join("");
  if (typed === task.en) {
    var rec = state.caught[task.key] || {
      times: 0,
      lastRound: -20
    };
    var isNew = rec.times === 0;
    rec.times += 1;
    rec.lastRound = state.round;
    rec.misses = Math.max(0, (rec.misses || 0) - 1);
    state.caught[task.key] = rec;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    var mult = SCORE.comboBonus ? state.combo >= 8 ? 3 : state.combo >= 5 ? 2 : state.combo >= 3 ? 1.5 : 1 : 1;
    var gain = Math.max(1, Math.round(SCORE.base * mult) + (isNew ? SCORE.newBonus : 0) - (state.hintUsed ? SCORE.hintPenalty : 0));
    state.stars += gain;
    state.totalEarned += gain;
    save();
    render();
    document.getElementById("creatureFace").classList.remove("pop");
    void document.getElementById("creatureFace").offsetWidth;
    document.getElementById("creatureFace").classList.add("pop");
    speak(state.kind === "sentence" ? task.sentence.replace("___", task.en) : task.en);
    var tag = rec.times >= 3 ? "，已掌握！" : isNew ? "，新精灵！" : "，老朋友！";
    toast("🎉 答对 " + task.en + tag + " +" + gain + "⭐", "good");
    setTimeout(newRound, 1150);
  } else {
    state.combo = 0;
    state.wrongOnce = true;
    state.locked = false;
    var missRec = state.caught[task.key] || { times: 0, lastRound: -20, misses: 0 };
    missRec.misses = (missRec.misses || 0) + 1;
    missRec.lastRound = Math.max(-20, state.round - 4);
    state.caught[task.key] = missRec;
    var lost = 0;
    if (SCORE.wrongPenalty > 0 && state.stars > 0) {
      lost = Math.min(SCORE.wrongPenalty, state.stars);
      state.stars -= lost;
    }
    save();
    render();
    var card = document.getElementById("gameCard");
    card.classList.remove("shake");
    void card.offsetWidth;
    card.classList.add("shake");
    toast(lost ? "差一点点，扣 " + lost + " ⭐，点已拼的字母改一改" : "差一点点，点已拼的字母改一改，不会扣星", "oops");
  }
}
function giveHint() {
  if (state.locked) return;
  var task = currentTask();
  var pos = state.picked.length;
  var ch = task.en[pos];
  if (!ch) return;
  var target = state.tiles.find(function (t) {
    return !t.used && t.ch === ch;
  });
  if (!target) return;
  state.hintCount = (state.hintCount || 0) + 1;
  var hintMsg = "第 " + (pos + 1) + " 个字母是 “" + ch + "”，点金色发光的那块。";
  hintMsg += state.hintCount >= 2 ? "完整答案：" + task.en : "再点一次提示才会给完整答案。";
  document.getElementById("hintbox").textContent = hintMsg;
  var btn = Array.from(document.querySelectorAll(".tile")).find(function (b) {
    return b.textContent === ch && !b.disabled;
  });
  if (btn) {
    btn.classList.add("hinted");
    setTimeout(function () {
      btn.classList.remove("hinted");
    }, 1600);
  }
  state.hintUsed = true;
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.8;
    window.speechSynthesis.speak(u);
  } catch (e) {
    // 不支持语音的浏览器不影响主流程
  }
}
document.getElementById("listenBtn").addEventListener("click", function () {
  var task = currentTask();
  speak(state.kind === "sentence" ? task.sentence.replace("___", task.en) : task.en);
});
document.getElementById("hintBtn").addEventListener("click", giveHint);
document.getElementById("undoBtn").addEventListener("click", undoLast);
document.getElementById("resetBtn").addEventListener("click", function () {
  if (state.locked) return;
  state.tiles.forEach(function (t) {
    return t.used = false;
  });
  state.picked = [];
  render();
});
document.getElementById("skipBtn").addEventListener("click", function () {
  if (state.locked) return;
  state.combo = 0;
  toast("换一只，连击从头再来");
  newRound();
});
