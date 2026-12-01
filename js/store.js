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
  dailyReading: true
};
var SCORE = Object.assign({}, DEFAULT_SCORE);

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
      dailyReading: data.dailyReading !== false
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
/* ---------- 存档导出码：换设备 / 清浏览器缓存前的备份 ----------
   只带"孩子的成果"：星星、图鉴熟练度、阅读记录、兑换记录。
   家长密码、积分配置、奖品、今日任务属于这台设备的管理设置，刻意不打包：
   码是可以随便转发的东西，带上密码摘要等于把家长锁一并送人；
   带上积分配置，孩子在新设备恢复后还能顺手把自己那份改松。
   格式：WH1.<base64url(正文)>.<校验>
   正文 = 用 ~ 分 10 段，词条里再用 | ; , 分级。
   全 ASCII、无换行，粘到微信里被自动换行也不会坏（导入时会去掉所有空白）；
   末尾校验位就是为了拦住"复制少了一截"这种最难查的坏档。 */
var SAVE_CODE_PREFIX = "WH1";
var SAVE_CODE_SEP = "~";
var BOOK_CODES = {
  "4上": "a",
  "4下": "b",
  "5上": "c",
  "5下": "d",
  "6上": "e",
  "6下": "f",
  "重点": "g"
};
function bookCodeOf(name) {
  return BOOK_CODES[name] || "";
}
function bookNameOf(code) {
  for (var k in BOOK_CODES) {
    if (BOOK_CODES[k] === code) return k;
  }
  return "";
}
// 数字一律转 36 进制：星星、轮次这些能省掉一半字符，码短一点家长才愿意抄
function n36(n) {
  var v = Math.round(Number(n) || 0);
  if (v < 0) v = 0;
  if (v > 1e12) v = 1e12;
  return v.toString(36);
}
function u36(s) {
  var v = parseInt(String(s || "0"), 36);
  if (!isFinite(v) || v < 0) return 0;
  return v > 1e12 ? 1e12 : Math.round(v);
}
function cleanField(s) {
  return String(s == null ? "" : s).replace(/[~|^,;:.\r\n\t]+/g, " ").replace(/^\s+|\s+$/g, "").slice(0, 40);
}
function b64urlEncode(str) {
  var b = btoa(unescape(encodeURIComponent(str)));
  return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(s) {
  var t = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4) t += "=";
  return decodeURIComponent(escape(atob(t)));
}
function codeChecksum(str) {
  var h = 0x811c9dc5;
  for (var i = 0; i < str.length; i += 1) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  }
  return ("0000000" + h.toString(36)).slice(-7);
}
// 词键只可能是小写字母（含 New York 这种带空格的专有名词），其余一律不打包
function isSaveKey(key) {
  return /^[a-z]+(?: [a-z]+){0,3}$/.test(key) && key.length <= 24;
}
function buildSaveBody() {
  var map = {};
  for (var b in state.caughtByBook) {
    if (state.caughtByBook[b]) map[b] = state.caughtByBook[b];
  }
  // 当前册以内存里的 state.caught 为准：它可能比落盘的那份更新
  map[state.book] = state.caught || {};
  var caughtParts = [];
  for (var book in map) {
    var bc = bookCodeOf(book);
    if (!bc) continue; // 教材被删掉或改名了，这一册跳过，别拼出个读不回来的码
    var rec = map[book];
    for (var key in rec) {
      var r = rec[key];
      if (!r || typeof r !== "object") continue;
      if (!isSaveKey(key)) continue;
      var times = r.times || 0;
      var misses = r.misses || 0;
      var skips = r.skips || 0;
      var last = r.lastRound || 0;
      if (!times && !misses && !skips) continue; // 什么都没发生过的记录不占地方
      caughtParts.push([bc, key, n36(times), n36(last > 0 ? last : 0), n36(misses), n36(skips)].join(","));
    }
  }
  var readDone = [];
  for (var id in state.readDone) {
    if (state.readDone[id]) readDone.push(n36(id));
  }
  var readRedo = [];
  for (var id2 in state.readRedo) {
    if (state.readRedo[id2]) readRedo.push(n36(id2));
  }
  var redeems = [];
  for (var i = 0; i < (state.redeems || []).length; i += 1) {
    var it = state.redeems[i] || {};
    redeems.push([cleanField(it.icon), cleanField(it.name), n36(it.cost), n36(it.time), it.done ? 1 : 0, n36(it.doneAt)].join("^"));
  }
  return [n36(state.stars), n36(state.totalEarned), n36(state.bestCombo), n36(state.streak), n36(state.bestStreak), String(state.streakDate || "").replace(/[^0-9\-]/g, ""), caughtParts.join("|"), readDone.join(","), readRedo.join(","), redeems.join("|")].join(SAVE_CODE_SEP);
}
function exportSaveCode() {
  var body = buildSaveBody();
  var b64 = b64urlEncode(body);
  return SAVE_CODE_PREFIX + "." + b64 + "." + codeChecksum(b64);
}
// 估算码里装了多少东西，恢复前先让家长看清"要覆盖掉什么"
function saveCodeSummary(data) {
  var words = 0;
  var books = 0;
  for (var b in data.caughtByBook) {
    books += 1;
    for (var k in data.caughtByBook[b]) {
      if (data.caughtByBook[b][k] && data.caughtByBook[b][k].times > 0) words += 1;
    }
  }
  var read = 0;
  for (var id in data.readDone) {
    if (data.readDone[id]) read += 1;
  }
  return {
    stars: data.stars,
    books: books,
    words: words,
    read: read,
    redeems: data.redeems.length
  };
}
// 返回 { ok, msg, data }：宁可拒绝，也不要恢复出一份半截存档
function readSaveCode(code) {
  var raw = String(code || "").replace(/\s+/g, "");
  if (!raw) return { ok: false, msg: "先把导出码粘贴进来。" };
  var parts = raw.split(".");
  if (parts.length !== 3) return { ok: false, msg: "这不像是完整的导出码，请整段复制。" };
  if (parts[0] !== SAVE_CODE_PREFIX) return { ok: false, msg: "导出码版本不对，请用同一个游戏生成的码。" };
  if (codeChecksum(parts[1]) !== parts[2]) return { ok: false, msg: "导出码校验不通过，多半是复制时少了一截。" };
  var body;
  try {
    body = b64urlDecode(parts[1]);
  } catch (e) {
    return { ok: false, msg: "导出码内容已损坏，无法解析。" };
  }
  var seg = body.split(SAVE_CODE_SEP);
  if (seg.length !== 10) return { ok: false, msg: "导出码结构不对，请重新生成一份。" };
  var data = {
    stars: u36(seg[0]),
    totalEarned: u36(seg[1]),
    bestCombo: u36(seg[2]),
    streak: u36(seg[3]),
    bestStreak: u36(seg[4]),
    streakDate: /^\d{4}-\d{1,2}-\d{1,2}$/.test(seg[5]) ? seg[5] : "",
    caughtByBook: {},
    readDone: {},
    readRedo: {},
    redeems: []
  };
  var entries = seg[6] ? seg[6].split("|") : [];
  for (var i = 0; i < entries.length; i += 1) {
    var f = entries[i].split(",");
    if (f.length < 6) continue;
    var name = bookNameOf(f[0]);
    if (!name) continue;
    var key = f[1];
    if (!isSaveKey(key)) continue;
    if (!data.caughtByBook[name]) data.caughtByBook[name] = {};
    data.caughtByBook[name][key] = {
      times: u36(f[2]),
      lastRound: u36(f[3]),
      misses: u36(f[4]),
      skips: u36(f[5])
    };
  }
  seg[7].split(",").forEach(function (s) {
    var id = u36(s);
    if (id) data.readDone[id] = true;
  });
  seg[8].split(",").forEach(function (s) {
    var id = u36(s);
    if (id) data.readRedo[id] = true;
  });
  (seg[9] ? seg[9].split("|") : []).forEach(function (line) {
    var f = line.split("^");
    if (f.length < 5) return;
    var rec = {
      icon: cleanField(f[0]),
      name: cleanField(f[1]),
      cost: u36(f[2]),
      time: u36(f[3]),
      done: f[4] === "1"
    };
    if (f[5]) rec.doneAt = u36(f[5]);
    data.redeems.push(rec);
  });
  return { ok: true, data: data };
}
// 恢复只覆盖"成果"，本地管理设置和密码原样保留
function applySaveData(data) {
  state.stars = data.stars;
  state.totalEarned = data.totalEarned;
  state.bestCombo = data.bestCombo;
  state.streak = data.streak;
  state.bestStreak = data.bestStreak;
  state.streakDate = data.streakDate;
  state.caughtByBook = data.caughtByBook;
  state.caught = state.caughtByBook[state.book] || {};
  state.readDone = data.readDone;
  state.readRedo = data.readRedo;
  state.redeems = data.redeems;
  state.combo = 0;
  state.round = 0;
  state.locked = false;
  save();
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
