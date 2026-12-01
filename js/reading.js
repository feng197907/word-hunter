/* 阅读闯关：短文 + 选择题 / 判断题
   题目来源：《星火英语 小学英语阅读训练 100 篇》四年级
   首批收录 10 篇（原书 Passage 9 为句子排序题，交互另做，暂未收录） */
var READING = [{
  id: 1,
  level: "基础",
  title: "About me",
  titleZh: "关于我",
  text: "Hello! My name is Peter. I'm ten years old. I'm 1.46 metres tall. I like blue best. Now I'm wearing a blue T-shirt. I like English. It's my favourite subject. I like pizza and dumplings. They're my favourite food. But I don't like hamburgers. I like playing football, and I often watch football matches on TV with my father.",
  words: [{
    en: "metre",
    ipa: "/ˈmiːtə(r)/",
    pos: "n.",
    zh: "米"
  }, {
    en: "dumpling",
    ipa: "/ˈdʌmplɪŋ/",
    pos: "n.",
    zh: "饺子"
  }, {
    en: "favourite",
    ipa: "/ˈfeɪvərɪt/",
    pos: "a.",
    zh: "最喜欢的"
  }, {
    en: "match",
    ipa: "/mætʃ/",
    pos: "n.",
    zh: "比赛"
  }],
  qtype: "choice",
  questions: [{
    stem: "How old is Peter?",
    options: ["10.", "11.", "12."],
    answer: 0
  }, {
    stem: "How tall is Peter?",
    options: ["136 cm.", "146 cm.", "156 cm."],
    answer: 1
  }, {
    stem: "What's Peter's favourite subject?",
    options: ["Chinese.", "Maths.", "English."],
    answer: 2
  }, {
    stem: "Peter doesn't like ____.",
    options: ["pizza", "dumplings", "hamburgers"],
    answer: 2
  }, {
    stem: "Peter likes playing ____.",
    options: ["chess", "football", "cards"],
    answer: 1
  }]
}, {
  id: 2,
  level: "基础",
  title: "Three good friends",
  titleZh: "三个好朋友",
  text: "Jack, Mike and Tim are good friends. They're in the same class. On Fridays, they have PE. They often play sports together. And basketball is their favourite sport. Jack studies hard. He usually reads books in the morning. Mike is very helpful at home. He often helps to wash the dishes after dinner. Tim likes drawing very much. He can draw very well.",
  words: [{
    en: "sport",
    ipa: "/spɔːt/",
    pos: "n.",
    zh: "运动"
  }, {
    en: "usually",
    ipa: "/ˈjuːʒuəli/",
    pos: "ad.",
    zh: "通常"
  }, {
    en: "helpful",
    ipa: "/ˈhelpfl/",
    pos: "a.",
    zh: "乐于帮助的"
  }, {
    en: "wash",
    ipa: "/wɒʃ/",
    pos: "v.",
    zh: "洗"
  }],
  qtype: "choice",
  questions: [{
    stem: "Jack, Mike and Tim have PE on ____.",
    options: ["Mondays", "Tuesdays", "Fridays"],
    answer: 2
  }, {
    stem: "Jack, Mike and Tim like ____ best.",
    options: ["football", "basketball", "ping-pong"],
    answer: 1
  }, {
    stem: "____ usually reads books in the morning.",
    options: ["Jack", "Mike", "Tim"],
    answer: 0
  }, {
    stem: "Mike often ____ after dinner.",
    options: ["cleans the rooms", "washes the dishes", "washes his clothes"],
    answer: 1
  }, {
    stem: "Tim can ____ very well.",
    options: ["sing", "dance", "draw"],
    answer: 2
  }]
}, {
  id: 3,
  level: "基础",
  title: "It's good to walk",
  titleZh: "散步是有好处的",
  text: "There is a group of penguins at a zoo in Japan. They need to take a walk to lose weight. Every day, the 20 penguins there walk 500 metres twice (两次). \"Just like humans, penguins don't exercise much in winter. They become fat easily. So it's good for them to walk,\" says a zookeeper (动物园管理员).",
  words: [{
    en: "penguin",
    ipa: "/ˈpeŋgwɪn/",
    pos: "n.",
    zh: "企鹅"
  }, {
    en: "lose weight",
    ipa: "",
    pos: "",
    zh: "减肥"
  }, {
    en: "human",
    ipa: "/ˈhjuːmən/",
    pos: "n.",
    zh: "人"
  }, {
    en: "become",
    ipa: "/bɪˈkʌm/",
    pos: "linking v.",
    zh: "变得"
  }],
  qtype: "tf",
  questions: [{
    stem: "The penguins take a walk to lose weight.",
    answer: true
  }, {
    stem: "There are 20 penguins at the zoo in Japan.",
    answer: true
  }, {
    stem: "The penguins walk 500 metres a day.",
    answer: false
  }, {
    stem: "The penguins become fat easily in winter.",
    answer: true
  }, {
    stem: "It's not good for the penguins to walk.",
    answer: false
  }]
}, {
  id: 4,
  level: "基础",
  title: "Bill is ill",
  titleZh: "比尔生病了",
  text: "Bill is a pupil. He's eight years old. He likes English. He can play ping-pong and he often goes swimming with his father on Sundays. He goes to school from Monday to Friday. He usually goes by school bus.\n\nToday is Monday. But Bill can't go to school. He is ill. He has a fever and a bad headache. His mother takes him to see a doctor. He has to stay at home for a week.",
  words: [{
    en: "ill",
    ipa: "/ɪl/",
    pos: "a.",
    zh: "有病的"
  }, {
    en: "headache",
    ipa: "/ˈhedeɪk/",
    pos: "n.",
    zh: "头疼"
  }, {
    en: "stay",
    ipa: "/steɪ/",
    pos: "v.",
    zh: "待"
  }],
  qtype: "choice",
  questions: [{
    stem: "How old is Bill?",
    options: ["7.", "8.", "9."],
    answer: 1
  }, {
    stem: "Bill likes ____.",
    options: ["Chinese", "Maths", "English"],
    answer: 2
  }, {
    stem: "Bill can play ____.",
    options: ["ping-pong", "football", "basketball"],
    answer: 0
  }, {
    stem: "Bill usually goes to school ____.",
    options: ["by bike", "on foot", "by school bus"],
    answer: 2
  }, {
    stem: "Bill has a ____ and a bad ____.",
    options: ["fever; cough", "fever; headache", "headache; cough"],
    answer: 1
  }]
}, {
  id: 5,
  level: "基础",
  title: "Mary's pet",
  titleZh: "玛丽的宠物",
  text: "Mary has a pet parrot. Her name is Alice. She's very beautiful. Her feathers are red, green and blue. Every morning, Alice wakes Mary up. Then Mary gets up and gives Alice some rice to eat. Alice can speak. She can say \"Thank you!\" and \"Goodbye!\" Mary likes her very much.",
  words: [{
    en: "feather",
    ipa: "/ˈfeðə(r)/",
    pos: "n.",
    zh: "羽毛"
  }, {
    en: "wake... up",
    ipa: "",
    pos: "",
    zh: "叫醒……"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mary has a pet cat.",
    answer: false
  }, {
    stem: "Alice is very beautiful.",
    answer: true
  }, {
    stem: "Alice's feathers are red, yellow and green.",
    answer: false
  }, {
    stem: "Mary wakes Alice up every morning.",
    answer: false
  }, {
    stem: "Alice can speak English.",
    answer: true
  }]
}, {
  id: 6,
  level: "基础",
  title: "I have a goldfish",
  titleZh: "我有一条金鱼",
  text: "Hi! I'm Jack. I have a goldfish. I call him Xiaoyu. Xiaoyu lives in a fish bowl. He has an orange body. His mouth is small. But he has two big and round eyes. His tail is big, too. He can swim very fast. I give him nice food to eat every day. Sometimes, I tell stories to him. Sometimes, I sing to him. And sometimes, I read to him. I really like him very much.",
  words: [{
    en: "bowl",
    ipa: "/bəʊl/",
    pos: "n.",
    zh: "碗"
  }, {
    en: "sometimes",
    ipa: "/ˈsʌmtaɪmz/",
    pos: "ad.",
    zh: "有时"
  }],
  qtype: "tf",
  questions: [{
    stem: "Xiaoyu lives in a fish bowl.",
    answer: true
  }, {
    stem: "Xiaoyu has a red body.",
    answer: false
  }, {
    stem: "Xiaoyu's mouth is small.",
    answer: true
  }, {
    stem: "Xiaoyu can't swim fast.",
    answer: false
  }, {
    stem: "Jack sometimes reads to Xiaoyu.",
    answer: true
  }]
}, {
  id: 7,
  level: "基础",
  title: "The K Day",
  titleZh: "风筝节",
  text: "Children in the USA like the K Day very much. K is for kites. The K Day is in March this year. On the K Day, lots of children go out into the open air. They take their kites with them. Some kites are very big. Some are small. They are in different colours. Every kite has a long string. To get the kites up, the children need to run. They each want their own kite to be the highest one.",
  words: [{
    en: "March",
    ipa: "/mɑːtʃ/",
    pos: "n.",
    zh: "三月"
  }, {
    en: "different",
    ipa: "/ˈdɪfrənt/",
    pos: "a.",
    zh: "不同的"
  }, {
    en: "string",
    ipa: "/strɪŋ/",
    pos: "n.",
    zh: "线，细绳"
  }],
  qtype: "choice",
  questions: [{
    stem: "Children in ____ like the K Day very much.",
    options: ["the UK", "the USA", "Canada"],
    answer: 1
  }, {
    stem: "What is the \"K\" in the \"K Day\" for?",
    options: ["Kids.", "Keys.", "Kites."],
    answer: 2
  }, {
    stem: "The K Day is in the ____ month of this year.",
    options: ["third", "second", "first"],
    answer: 0
  }, {
    stem: "Every kite has a ____.",
    options: ["long string", "long tail", "big body"],
    answer: 0
  }, {
    stem: "To get the kites up, the children need to ____.",
    options: ["jump", "stand", "run"],
    answer: 2
  }]
}, {
  id: 8,
  level: "基础",
  title: "Mike's room",
  titleZh: "迈克的房间",
  text: "Hello! I'm Mike. This is my room. There is a desk beside the window. I often do my homework there. You can see some books, a ruler, a pen and a vase (花瓶) on it. There are some pretty flowers in the vase. There is a chair beside the desk. I often sit there to watch the beautiful garden outside. On the wall, there is a picture of a lovely cat. I like it very much. There is a football under my bed. In my spare time, I often play football with my friends.",
  words: [{
    en: "lovely",
    ipa: "/ˈlʌvli/",
    pos: "a.",
    zh: "可爱的"
  }, {
    en: "in one's spare time",
    ipa: "",
    pos: "",
    zh: "在某人的空闲时间"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mike's bed is beside the window.",
    answer: false
  }, {
    stem: "There are some books, a ruler, a pen and a vase on Mike's desk.",
    answer: true
  }, {
    stem: "There is a picture of a cat on the wall.",
    answer: true
  }, {
    stem: "There is a doll under Mike's bed.",
    answer: false
  }, {
    stem: "Mike often plays basketball with his friends in his spare time.",
    answer: false
  }]
}, {
  id: 10,
  level: "基础",
  title: "What subjects do you like?",
  titleZh: "你喜欢什么科目？",
  text: "Danny: What subjects do you have, Wang Li?\nWang Li: We have many subjects. Maths, English, Chinese and...\nDanny: What subjects do you like?\nWang Li: I like English and Maths. What about you, Danny?\nDanny: I like English and Maths, too. But I like PE best!\nWang Li: Oh, Ken and Ann have PE today. They will play football together with their PE teacher, Mr Li.\nDanny: That sounds like a lot of fun.",
  words: [{
    en: "like... best",
    ipa: "",
    pos: "",
    zh: "最喜欢……"
  }, {
    en: "sound",
    ipa: "/saʊnd/",
    pos: "linking v.",
    zh: "听起来"
  }],
  qtype: "tf",
  questions: [{
    stem: "Wang Li has many subjects, such as Maths, English and Chinese.",
    answer: true
  }, {
    stem: "Wang Li likes English and Chinese.",
    answer: false
  }, {
    stem: "Danny doesn't like PE.",
    answer: false
  }, {
    stem: "Ken and Ann have PE today.",
    answer: true
  }, {
    stem: "Mr Li is Wang Li's PE teacher.",
    answer: false
  }]
}, {
  id: 11,
  level: "基础",
  title: "The first day of school",
  titleZh: "开学第一天",
  text: "It's the first day of school. Emma wants to go back to school. She wants to see her friends. She wants to meet her new teachers, too.\n\nEmma gets up early in the morning. She washes her face and eats breakfast. Then she goes to school by bus. She sees her friends on the playground. She plays hide-and-seek with them. In the classroom, Emma meets her new English teacher. Her name is Kate Green. Mrs Green is tall and thin. She is nice. She is funny, too. Emma likes her very much.",
  words: [{
    en: "hide-and-seek",
    ipa: "/ˌhaɪd n ˈsiːk/",
    pos: "n.",
    zh: "捉迷藏游戏"
  }, {
    en: "funny",
    ipa: "/ˈfʌni/",
    pos: "a.",
    zh: "有趣的"
  }],
  qtype: "choice",
  questions: [{
    stem: "It's the ____ day of school.",
    options: ["first", "second"],
    answer: 0
  }, {
    stem: "Emma gets up ____ in the morning.",
    options: ["early", "late"],
    answer: 0
  }, {
    stem: "Emma goes to school by ____.",
    options: ["bike", "bus"],
    answer: 1
  }, {
    stem: "Emma meets her new ____ teacher, Kate Green.",
    options: ["English", "Chinese"],
    answer: 0
  }, {
    stem: "Mrs Green is ____.",
    options: ["tall and fat", "tall and thin"],
    answer: 1
  }]
}];
var RD_LEVEL_LABEL = {
  "基础": "基础篇",
  "提升": "提升篇",
  "实战": "实战篇"
};

// 当前这一篇的作答进度（不进存档，刷新就从头读，反正只有 5 题）
var rd = {
  idx: -1,
  qi: 0,
  picked: -1,
  correct: 0,
  finished: false
};
function readingDone() {
  return state.readDone && typeof state.readDone === "object" ? state.readDone : {};
}
function readingDoneCount() {
  var done = readingDone();
  var n = 0;
  for (var i = 0; i < READING.length; i += 1) {
    if (done[READING[i].id]) n += 1;
  }
  return n;
}
function nextPassageIndex() {
  var done = readingDone();
  for (var i = 0; i < READING.length; i += 1) {
    if (!done[READING[i].id]) return i;
  }
  // 全部读过了就从当前这篇往后轮
  return (rd.idx + 1) % READING.length;
}
function newPassage() {
  rd.idx = nextPassageIndex();
  rd.qi = 0;
  rd.picked = -1;
  rd.correct = 0;
  rd.finished = false;
  renderReading();
}
function rdQuestion(p) {
  return p.questions[rd.qi];
}
// 把短文按行拆开渲染，段与段之间留白
function renderReading() {
  var p = READING[rd.idx];
  if (!p) {
    newPassage();
    return;
  }
  var bar = document.getElementById("modeBar");
  bar.querySelectorAll("button").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-mode") === "reading");
  });
  bar.classList.toggle("gone", !!state.taskMode);
  document.getElementById("creatureRow").hidden = true;
  document.getElementById("slots").hidden = true;
  document.getElementById("letters").hidden = true;
  document.getElementById("toolsRow").hidden = true;
  document.getElementById("hintbox").hidden = true;
  var body = document.getElementById("readingBody");
  body.hidden = false;
  document.getElementById("rdLevel").textContent = RD_LEVEL_LABEL[p.level] || p.level;
  document.getElementById("rdCount").textContent = "第 " + readingDoneCount() + " / " + READING.length + " 篇已读";
  document.getElementById("rdTitle").textContent = p.title;
  document.getElementById("rdTitleZh").textContent = p.titleZh;
  document.getElementById("prompt").textContent = "📖 阅读闯关 · 答对 5 道题就通关";
  // 短文
  var paper = document.getElementById("rdPaper");
  paper.innerHTML = "";
  var lines = p.text.split("\n");
  for (var i = 0; i < lines.length; i += 1) {
    var t = lines[i].replace(/^\s+|\s+$/g, "");
    if (!t) continue;
    var el = document.createElement("p");
    el.className = "rd-line";
    el.textContent = t;
    paper.appendChild(el);
  }
  // 词汇速记
  var wbox = document.getElementById("rdWords");
  wbox.innerHTML = "";
  if (p.words && p.words.length) {
    for (var k = 0; k < p.words.length; k += 1) {
      var w = p.words[k];
      var chip = document.createElement("span");
      chip.className = "rd-word";
      var html = "<b>" + esc(w.en) + "</b>";
      if (w.ipa) html += " <i>" + esc(w.ipa) + "</i>";
      if (w.pos) html += " <em>" + esc(w.pos) + "</em>";
      if (w.zh) html += " " + esc(w.zh);
      chip.innerHTML = html;
      wbox.appendChild(chip);
    }
    wbox.hidden = false;
  } else {
    wbox.hidden = true;
  }
  // 星星与连击要跟着走
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("comboCount").textContent = state.combo;
  document.getElementById("comboPill").classList.toggle("hot", state.combo >= 3);
  document.getElementById("dailyCount").textContent = readingDoneCount();
  document.getElementById("dailyGoal").textContent = READING.length;
  document.getElementById("dailyPill").classList.toggle("done", readingDoneCount() >= READING.length);
  document.getElementById("dailyPill").classList.remove("off");
  document.getElementById("dailyPill").title = "已读完的篇数";
  renderReadingQuiz();
  renderAlbum();
  renderRewards();
}
function renderReadingQuiz() {
  var p = READING[rd.idx];
  var quiz = document.getElementById("rdQuiz");
  var result = document.getElementById("rdResult");
  if (rd.finished) {
    quiz.hidden = true;
    result.hidden = false;
    renderReadingResult();
    return;
  }
  quiz.hidden = false;
  result.hidden = true;
  var q = rdQuestion(p);
  document.getElementById("rdQnum").textContent = "第 " + (rd.qi + 1) + " 题 / 共 " + p.questions.length + " 题";
  document.getElementById("rdStem").textContent = q.stem;
  var box = document.getElementById("rdOpts");
  box.innerHTML = "";
  document.getElementById("rdFb").textContent = "";
  document.getElementById("rdFb").className = "rd-fb";
  if (p.qtype === "tf") {
    var labels = ["✓ 对（T）", "✗ 错（F）"];
    for (var i = 0; i < 2; i += 1) {
      var b = document.createElement("button");
      b.className = "rd-opt rd-tf";
      b.textContent = labels[i];
      b.setAttribute("data-i", String(i));
      box.appendChild(b);
    }
  } else {
    for (var j = 0; j < q.options.length; j += 1) {
      var bt = document.createElement("button");
      bt.className = "rd-opt";
      bt.textContent = String.fromCharCode(65 + j) + ". " + q.options[j];
      bt.setAttribute("data-i", String(j));
      box.appendChild(bt);
    }
  }
  // 已作答时把状态标回去（防止渲染被别处触发后丢失）
  if (rd.picked >= 0) markReadingAnswer();
}
function markReadingAnswer() {
  var p = READING[rd.idx];
  var q = rdQuestion(p);
  var right = rdIsRight(rd.picked);
  var rightIdx = p.qtype === "tf" ? (q.answer ? 0 : 1) : q.answer;
  var opts = document.getElementById("rdOpts").querySelectorAll(".rd-opt");
  for (var i = 0; i < opts.length; i += 1) {
    var idx = parseInt(opts[i].getAttribute("data-i"), 10);
    opts[i].disabled = true;
    if (idx === rightIdx) opts[i].classList.add("right");
    if (idx === rd.picked && !right) opts[i].classList.add("wrong");
  }
}
function rdIsRight(pick) {
  var p = READING[rd.idx];
  var q = rdQuestion(p);
  if (p.qtype === "tf") {
    var chosenTrue = pick === 0;
    return chosenTrue === !!q.answer;
  }
  return pick === q.answer;
}
function answerReading(pick) {
  if (rd.finished || rd.picked >= 0) return;
  var p = READING[rd.idx];
  var q = rdQuestion(p);
  var right = rdIsRight(pick);
  rd.picked = pick;
  var fb = document.getElementById("rdFb");
  if (right) {
    rd.correct += 1;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    var gain = SCORE.base || 1;
    if (SCORE.comboBonus && state.combo >= 3) gain += 1;
    state.stars += gain;
    state.totalEarned += gain;
    fb.textContent = "✅ 答对了！+" + gain + " ⭐" + (state.combo >= 3 ? "　连击 " + state.combo : "");
    fb.className = "rd-fb ok";
  } else {
    state.combo = 0;
    var truth = p.qtype === "tf" ? (q.answer ? "对（T）" : "错（F）") : String.fromCharCode(65 + q.answer) + ".";
    fb.textContent = "❌ 再读一遍短文，正确答案是 " + truth;
    fb.className = "rd-fb no";
  }
  markReadingAnswer();
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("comboCount").textContent = state.combo;
  document.getElementById("comboPill").classList.toggle("hot", state.combo >= 3);
  save();
  setTimeout(function () {
    if (rd.finished) return;
    if (rd.qi < p.questions.length - 1) {
      rd.qi += 1;
      rd.picked = -1;
      renderReadingQuiz();
    } else {
      finishPassage();
    }
  }, right ? 700 : 1500);
}
function finishPassage() {
  var p = READING[rd.idx];
  rd.finished = true;
  if (!state.readDone) state.readDone = {};
  var firstTime = !state.readDone[p.id];
  if (firstTime) {
    state.readDone[p.id] = true;
    // 首次读完一篇额外奖励，鼓励孩子把 10 篇都读完
    var bonus = SCORE.newBonus || 1;
    state.stars += bonus;
    state.totalEarned += bonus;
  }
  save();
  renderReadingQuiz();
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("rdCount").textContent = "第 " + readingDoneCount() + " / " + READING.length + " 篇已读";
  document.getElementById("dailyCount").textContent = readingDoneCount();
  document.getElementById("dailyPill").classList.toggle("done", readingDoneCount() >= READING.length);
}
function renderReadingResult() {
  var p = READING[rd.idx];
  var total = p.questions.length;
  var box = document.getElementById("rdResult");
  var tip = rd.correct === total ? "全对！这篇你读透了。" : rd.correct >= total - 1 ? "很不错，只差一点。" : "再读一遍短文，下次会更好。";
  var again = document.getElementById("rdAgainBtn");
  var next = document.getElementById("rdNextBtn");
  box.innerHTML = "";
  var h = document.createElement("div");
  h.className = "rd-done-emoji";
  h.textContent = rd.correct === total ? "🏆" : "📖";
  box.appendChild(h);
  var title = document.createElement("div");
  title.className = "rd-done-title";
  title.textContent = "答对 " + rd.correct + " / " + total + " 题";
  box.appendChild(title);
  var sub = document.createElement("div");
  sub.className = "rd-done-sub";
  sub.textContent = tip + "　已读完 " + readingDoneCount() + " / " + READING.length + " 篇";
  box.appendChild(sub);
  var actions = document.createElement("div");
  actions.className = "rd-done-actions";
  var b1 = document.createElement("button");
  b1.className = "primary";
  b1.id = "rdNextBtn";
  b1.textContent = "▶️ 下一篇";
  b1.addEventListener("click", function () {
    newPassage();
  });
  actions.appendChild(b1);
  var b2 = document.createElement("button");
  b2.id = "rdAgainBtn";
  b2.textContent = "🔄 再读这一篇";
  b2.addEventListener("click", function () {
    rd.qi = 0;
    rd.picked = -1;
    rd.correct = 0;
    rd.finished = false;
    renderReadingQuiz();
  });
  actions.appendChild(b2);
  box.appendChild(actions);
}

// 选项点击：事件委托，题目换掉也不用重新绑定
document.getElementById("rdOpts").addEventListener("click", function (e) {
  var btn = e.target;
  while (btn && btn !== this && !(btn.getAttribute && btn.getAttribute("data-i") !== null)) {
    btn = btn.parentNode;
  }
  if (!btn || btn === this || !btn.getAttribute) return;
  var i = parseInt(btn.getAttribute("data-i"), 10);
  if (isNaN(i)) return;
  answerReading(i);
});
