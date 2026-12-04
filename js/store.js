/* 本地存储、积分规则、家长密码与词句解析 */
var STORAGE_KEY = "wordHunter_v1";
var BOOK_KEY = "wordHunter_book_v1";
var CAUGHT_KEY = "wordHunter_caught_v1";
var WORDS_KEY = "wordHunter_words_v1";
var REWARDS_KEY = "wordHunter_rewards_v1";
var SCORE_KEY = "wordHunter_score_v1";
var PARENT_KEY = "wordHunter_parent_v1";
var PRICE_KEY = "wordHunter_price_v2";
var WORDS = DEFAULT_WORDS.slice();

// 积分规则由家长设置；孩子端只读，不能从界面改
// dailyGoal 是"今天练多少个算完成"，dailyWord / dailySentence 决定哪些题型计入进度
var DEFAULT_SCORE = {
  base: 2,
  newBonus: 1,
  hintPenalty: 1,
  wrongPenalty: 0,
  comboBonus: true,
  dailyGoal: 12,
  dailyWord: true,
  dailySentence: true,
  dailyReading: true,
  /* 游戏时间：只限「战斗」，不限今日任务与阅读——后者有明确终点（12 词做完就结束），
     连学习一起锁会让孩子把「学习」和「被剥夺」绑在一起。0 表示不限。
     20 分钟的依据：默认目标 12 词约 3 分钟，一场推进 8 关约 15 分钟，20 分钟正好容得下一次完整推进，
     不会把孩子卡在半路上。45 分钟是每日上限，留给他一天玩两场。 */
  battleSessionMin: 20,
  battleDailyMin: 45
};
var SCORE = Object.assign({}, DEFAULT_SCORE);

/* 练习模式的每日发星上限。放在 store.js 是为了孩子页和家长页共用一份：
 * 家长页要显示「已发 / 上限」，写死 60 迟早会和 game.js 里的值对不上。
 * 60 与战斗的 dailyStarCap 对齐：两种模式一天合计约 120 星。 */
var PRACTICE_DAILY_CAP = 60;

// 微信推送：无后端，走推送服务的 GET 接口（Server酱 / PushPlus），家长填密钥即可
var PUSH_KEY = "wordHunter_push_v1";
var PUSH_CHANNELS = {
  serverchan: "Server酱",
  pushplus: "PushPlus"
};
var DEFAULT_PUSH = {
  enabled: false,
  channel: "serverchan",
  key: ""
};
var PUSH = Object.assign({}, DEFAULT_PUSH);
function loadPush() {
  try {
    var raw = localStorage.getItem(PUSH_KEY);
    if (!raw) return;
    var d = JSON.parse(raw);
    if (!d || typeof d !== "object") return;
    PUSH = {
      enabled: d.enabled === true,
      channel: d.channel === "pushplus" ? "pushplus" : "serverchan",
      key: typeof d.key === "string" ? d.key : ""
    };
  } catch (e) {
    PUSH = Object.assign({}, DEFAULT_PUSH);
  }
}
function savePush() {
  try {
    localStorage.setItem(PUSH_KEY, JSON.stringify(PUSH));
  } catch (e) {
    // 存储不可用时本次会话仍生效
  }
}
function persistScore() {
  try {
    localStorage.setItem(SCORE_KEY, JSON.stringify(SCORE));
  } catch (e) {
    // 存储不可用时本次会话仍生效
  }
}
var parentUnlocked = false;
function clampInt(value, min, max, fallback) {
  var n = parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// 本地轻量摘要：不存明文密码；只防孩子误改，不防专业破解浏览器存储
function pinDigest(pin, salt) {
  var raw = String(salt) + "|" + String(pin);
  var h1 = 0x811c9dc5;
  var h2 = 0x01000193;
  for (var i = 0; i < raw.length; i += 1) {
    var c = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ c, 2246822519) + i >>> 0;
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) >>> 0;
  h2 = Math.imul(h2 ^ h2 >>> 13, 3266489909) >>> 0;
  return (h1 ^ h2).toString(36);
}
function readParentPin() {
  try {
    var data = JSON.parse(localStorage.getItem(PARENT_KEY) || "null");
    return data && data.salt && data.hash ? data : null;
  } catch (e) {
    return null;
  }
}
function hasParentPin() {
  return !!readParentPin();
}
function verifyParentPin(pin) {
  var data = readParentPin();
  return !!(data && pinDigest(pin, data.salt) === data.hash);
}
function writeParentPin(data) {
  localStorage.setItem(PARENT_KEY, JSON.stringify(data));
}
function setParentPin(pin) {
  var old = readParentPin();
  var salt = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  var data = {
    salt: salt,
    hash: pinDigest(pin, salt)
  };
  // 改密码不影响找回码：已生成过的继续有效
  if (old && old.recSalt && old.recHash) {
    data.recSalt = old.recSalt;
    data.recHash = old.recHash;
    data.recAt = old.recAt || 0;
  }
  writeParentPin(data);
}

/* ---------- 找回码：忘记密码时的唯一自救通道 ---------- */
// 去掉容易看错的 0/O/1/I，8 位约 1.1 万亿种组合
var REC_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
var REC_LEN = 8;
var REC_MAX_FAIL = 5;
var REC_LOCK_MS = 10 * 60 * 1000;
function makeRecoveryCode() {
  var out = "";
  for (var i = 0; i < REC_LEN; i += 1) {
    out += REC_ALPHABET.charAt(Math.floor(Math.random() * REC_ALPHABET.length));
  }
  return out;
}
function formatRecoveryCode(code) {
  var c = String(code || "");
  return c.length === REC_LEN ? c.slice(0, 4) + "-" + c.slice(4) : c;
}
function normalizeRecoveryCode(input) {
  return String(input || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
}
function setRecoveryCode(code) {
  var data = readParentPin();
  if (!data) return false;
  var salt = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  data.recSalt = salt;
  data.recHash = pinDigest(code, salt);
  data.recAt = Date.now();
  data.recFails = 0;
  data.recUntil = 0;
  writeParentPin(data);
  return true;
}
function hasRecoveryCode() {
  var data = readParentPin();
  return !!(data && data.recSalt && data.recHash);
}
function recoveryCodeAt() {
  var data = readParentPin();
  return data && data.recAt ? data.recAt : 0;
}
function recoveryLockLeft() {
  var data = readParentPin();
  if (!data || !data.recUntil) return 0;
  var left = data.recUntil - Date.now();
  return left > 0 ? left : 0;
}
function verifyRecoveryCode(code) {
  var data = readParentPin();
  var c = normalizeRecoveryCode(code);
  if (!data || !data.recSalt || c.length !== REC_LEN) return false;
  return pinDigest(c, data.recSalt) === data.recHash;
}
// 连错 5 次锁 10 分钟，防孩子拿着键盘乱试
function noteRecoveryFail() {
  var data = readParentPin();
  if (!data) return 0;
  data.recFails = (data.recFails || 0) + 1;
  if (data.recFails >= REC_MAX_FAIL) {
    data.recUntil = Date.now() + REC_LOCK_MS;
    data.recFails = 0;
  }
  writeParentPin(data);
  return recoveryLockLeft();
}
function clearRecoveryFail() {
  var data = readParentPin();
  if (!data || (!data.recFails && !data.recUntil)) return;
  data.recFails = 0;
  data.recUntil = 0;
  writeParentPin(data);
}
function isValidPin(pin) {
  return /^\d{4,8}$/.test(String(pin || ""));
}
function loadScore() {
  try {
    var raw = localStorage.getItem(SCORE_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    SCORE = {
      base: clampInt(data.base, 1, 10, DEFAULT_SCORE.base),
      newBonus: clampInt(data.newBonus, 0, 5, DEFAULT_SCORE.newBonus),
      hintPenalty: clampInt(data.hintPenalty, 0, 5, DEFAULT_SCORE.hintPenalty),
      wrongPenalty: clampInt(data.wrongPenalty, 0, 5, DEFAULT_SCORE.wrongPenalty),
      comboBonus: data.comboBonus !== false,
      dailyGoal: clampInt(data.dailyGoal, 3, 40, DEFAULT_SCORE.dailyGoal),
      dailyWord: data.dailyWord !== false,
      dailySentence: data.dailySentence !== false,
      dailyReading: data.dailyReading !== false,
      battleSessionMin: clampInt(data.battleSessionMin, 0, 60, DEFAULT_SCORE.battleSessionMin),
      battleDailyMin: clampInt(data.battleDailyMin, 0, 180, DEFAULT_SCORE.battleDailyMin)
    };
  } catch (e) {
    SCORE = Object.assign({}, DEFAULT_SCORE);
  }
}
// 定价按"默认每日目标"算，不是按"孩子能玩多久"算：
// 默认目标 12 词，连击涨起来后约 4 星/词，一天 ≈ 50 星（约 3 分钟）。
// 所以小奖励 = 1 天（60），中奖励 = 3-4 天（180），大奖励 = 1 周半（900）。
// 旧版按"一次玩 12 分钟 200 星"定价（200/400/600/1200），跟默认目标的赚钱速度差了 4 倍，
// 按目标走的孩子要 4 天才能换到最便宜的那个，首发反馈太慢。
var DEFAULT_REWARDS = [{
  icon: "📺",
  name: "看一集动画片",
  cost: 60
}, {
  icon: "🍦",
  name: "吃一个冰淇淋",
  cost: 180
}, {
  icon: "🎮",
  name: "玩游戏 30 分钟",
  cost: 400
}, {
  icon: "🎡",
  name: "周末去一次公园",
  cost: 900
}];
var REWARDS = DEFAULT_REWARDS.slice();

// 奖品读档：游戏页和独立家长页都要用，所以放在 store 里而不是页面脚本里
function loadRewards() {
  try {
    var raw = localStorage.getItem(REWARDS_KEY);
    if (!raw) return;
    var arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.every(function (r) {
      return r && typeof r.name === "string" && typeof r.cost === "number";
    })) {
      REWARDS = arr;
      // 定价迁移：只改"还是老默认价"的存档，家长自己改过的价格一律不动
      // v1 默认 20/40/60/100（按分钟计价，去公园只要 7 分钟）
      // v2 默认 200/400/600/1200（按 12 分钟 200 星算，比默认目标快 4 倍）
      var prices = REWARDS.map(function (r) {
        return r.cost;
      }).join(",");
      var migrate = localStorage.getItem(PRICE_KEY) !== "3" && (prices === "20,40,60,100" || prices === "200,400,600,1200");
      if (migrate) {
        REWARDS = DEFAULT_REWARDS.slice();
        localStorage.setItem(REWARDS_KEY, JSON.stringify(REWARDS));
      }
      localStorage.setItem(PRICE_KEY, "3");
    }
  } catch (e) {
    // 配置损坏时回退默认
  }
}

var SENTENCES_KEY = "wordHunter_sentences_v1";
var MODE_KEY = "wordHunter_mode_v1";
var DEFAULT_SENTENCES = TEXTBOOKS["4上"].sentences;
var SENTENCES = DEFAULT_SENTENCES.slice();

// 句子解析：每行 "句子[要填的词] | 中文意思"，方括号里的词就是答案，程序自动挖空
function parseSentences(text) {
  var lines = String(text || "").split(/\r?\n/);
  var out = [];
  var skipped = 0;
  lines.forEach(function (line) {
    var s = line.trim();
    if (!s) return;
    s = s.replace(/^\s*(?:\d+[.、)）])\s*/, "");
    var parts = s.split(/\s*[|｜]\s*/);
    var raw = parts[0].trim();
    var zh = (parts[1] || "").trim();
    var br = raw.match(/\[([^\]]+)\]/);
    if (!br) {
      skipped++;
      return;
    }
    var answer = br[1].trim().toLowerCase().replace(/[^a-z]/g, "");
    if (!answer || answer.length > 18) {
      skipped++;
      return;
    }
    // 多词答案（如 [look after]）按词长分组显示空格，输入仍只认字母
    var groups = [];
    br[1].trim().split(/[\s\-_]+/).forEach(function (part) {
      var n = part.replace(/[^a-z]/gi, "").length;
      if (n > 0) groups.push(n);
    });
    if (!groups.length) groups.push(answer.length);
    var template = raw.replace(/\[[^\]]+\]/, "___").replace(/\s+/g, " ").trim();
    out.push({
      text: template,
      answer: answer,
      groups: groups,
      zh: zh
    });
  });
  return {
    list: out,
    skipped: skipped
  };
}

// 自定义词库按册存储，切换教材互不干扰
function customWordsKey(book) {
  return WORDS_KEY + "_" + (book || state.book);
}
function customSentencesKey(book) {
  return SENTENCES_KEY + "_" + (book || state.book);
}
function loadSentences() {
  try {
    var raw = localStorage.getItem(customSentencesKey());
    if (!raw) return;
    var arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.length && arr.every(function (s) {
      return s && typeof s.text === "string" && typeof s.answer === "string";
    })) {
      SENTENCES = arr;
    }
  } catch (e) {
    // 句子库损坏时回退默认
  }
}

// 默认精灵脸，自定义词没有 emoji 时按顺序分配
var FACES = ["🦊", "🐻", "🐼", "🐰", "🐨", "🦁", "🐯", "🐮", "🐸", "🦄", "🐙", "🦋", "🌻", "🍀", "🚀", "🌈"];

// 把粘贴的文本解析成词库：支持英中混排、序号、音标、词性、emoji、逗号/制表符分隔
function parseWords(text) {
  var lines = String(text || "").split(/\r?\n/);
  var out = [];
  var seen = {};
  var skipped = 0;
  lines.forEach(function (line) {
    var s = line.trim();
    if (!s) return;

    // 去掉行首序号：1. / 1、/ 1) / Unit 3 / 第5个
    s = s.replace(/^\s*(?:unit\s*)?\d+\s*[.、)）:：-]?\s*/i, "");
    s = s.replace(/^\s*第\s*\d+\s*[个张单元]?\s*/, "");

    // 去掉音标 /.../ 和 [...]
    s = s.replace(/\/[^\/]{1,40}\//g, " ").replace(/\[[^\]]{1,40}\]/g, " ");

    // 提取行首 emoji
    var emoji = "";
    var em = s.match(/^((?:[\u200D\u2600-\u27BF\uFE0F]|\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDC00-\uDEFF])+)[\t-\r \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]*/);
    if (em) {
      emoji = em[1];
      s = s.slice(em[0].length).trim();
    }
    if (!s) return;

    // 词性缩写
    s = s.replace(/\b(?:n|v|vt|vi|adj|adv|prep|conj|pron|art|int|num)\s*\./gi, " ");

    // 中文部分
    var zhMatch = s.match(/[\u4e00-\u9fff][\u4e00-\u9fff\s，,、（）()]{0,30}/);
    var zh = zhMatch ? zhMatch[0].trim() : "";
    var enPart;
    if (zhMatch && zhMatch.index === 0) {
      enPart = s.slice(zhMatch[0].length);
    } else if (zhMatch) {
      enPart = s.slice(0, zhMatch.index);
    } else {
      enPart = s;
    }

    // 英文部分：去掉多余符号，只留 a-z 和撇号，再压成纯字母（拼写游戏只认字母）
    var enMatch = enPart.match(/[a-zA-Z][a-zA-Z'’\- ]*/);
    if (!enMatch) {
      skipped++;
      return;
    }
    var en = enMatch[0].toLowerCase().replace(/[^a-z]/g, "");
    if (!en || en.length > 18) {
      skipped++;
      return;
    }
    if (seen[en]) {
      skipped++;
      return;
    }
    seen[en] = true;
    out.push({
      zh: zh,
      en: en,
      emoji: emoji || FACES[out.length % FACES.length]
    });
  });
  return {
    list: out,
    skipped: skipped
  };
}
function loadWords() {
  try {
    var raw = localStorage.getItem(customWordsKey());
    if (!raw) return;
    var arr = JSON.parse(raw);
    if (Array.isArray(arr) && arr.length && arr.every(function (w) {
      return w && typeof w.en === "string";
    })) {
      WORDS = arr;
    }
  } catch (e) {
    // 词库损坏时回退内置词库
  }
}

// 每日任务：家长从当前册的词库/句库里勾选具体内容，孩子点「完成当日任务」逐题做完
// 清单按册存，切换教材各管各的；单词存 en，句子存挖空后的模板文本（两者都是稳定标识）
var TASK_KEY = "wordHunter_task_v1";
var TASK = {
  words: [],
  sentences: [],
  savedAt: 0
};
function taskStoreKey() {
  return TASK_KEY + "_" + (state.book || "4上");
}
function loadTask() {
  TASK = {
    words: [],
    sentences: [],
    savedAt: 0
  };
  try {
    var raw = localStorage.getItem(taskStoreKey());
    if (!raw) return;
    var d = JSON.parse(raw);
    if (!d || typeof d !== "object") return;
    TASK.words = Array.isArray(d.words) ? d.words.filter(function (w) {
      return typeof w === "string" && w.length > 0;
    }) : [];
    TASK.sentences = Array.isArray(d.sentences) ? d.sentences.filter(function (s) {
      return typeof s === "string" && s.length > 0;
    }) : [];
    TASK.savedAt = d.savedAt || 0;
  } catch (e) {
    TASK = {
      words: [],
      sentences: [],
      savedAt: 0
    };
  }
}
function persistTask() {
  try {
    localStorage.setItem(taskStoreKey(), JSON.stringify(TASK));
  } catch (e) {
    // 存储不可用时本次会话仍生效
  }
}

// 清单里的词句可能已经被家长从词库删掉，出题前按现有词库过滤一遍
function taskItems() {
  var out = [];
  var i;
  var j;
  for (i = 0; i < TASK.words.length; i += 1) {
    for (j = 0; j < WORDS.length; j += 1) {
      if (WORDS[j].en === TASK.words[i]) {
        out.push({
          kind: "word",
          key: "w:" + WORDS[j].en,
          en: WORDS[j].en,
          zh: WORDS[j].zh,
          emoji: WORDS[j].emoji
        });
        break;
      }
    }
  }
  for (i = 0; i < TASK.sentences.length; i += 1) {
    for (j = 0; j < SENTENCES.length; j += 1) {
      if (SENTENCES[j].text === TASK.sentences[i]) {
        out.push({
          kind: "sentence",
          key: "s:" + SENTENCES[j].text,
          text: SENTENCES[j].text,
          answer: SENTENCES[j].answer
        });
        break;
      }
    }
  }
  return out;
}
function taskActive() {
  return TASK.words.length > 0 || TASK.sentences.length > 0;
}
function findWordIndex(en) {
  for (var i = 0; i < WORDS.length; i += 1) {
    if (WORDS[i].en === en) return i;
  }
  return -1;
}
function findSentenceIndex(text) {
  for (var i = 0; i < SENTENCES.length; i += 1) {
    if (SENTENCES[i].text === text) return i;
  }
  return -1;
}
// 队列里存的是 key，出题时要还原成词库/句库里的下标
function itemByKey(key) {
  var k = String(key || "");
  if (k.slice(0, 2) === "w:") {
    var wi = findWordIndex(k.slice(2));
    if (wi < 0) return null;
    return {
      kind: "word",
      key: k,
      idx: wi
    };
  }
  if (k.slice(0, 2) === "s:") {
    var si = findSentenceIndex(k.slice(2));
    if (si < 0) return null;
    return {
      kind: "sentence",
      key: k,
      idx: si
    };
  }
  return null;
}
