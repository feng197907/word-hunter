/* 账号与云端存档
 *
 * 一个账号一份进度：星星、图鉴、阅读、兑换、错词全在账号里，换设备登录就接上。
 * 每次打开页面都要登录（token 只放 sessionStorage，关掉标签页就没了；刷新不丢）。
 *
 * 两个不得不这么写的地方：
 * 1) 密码不能明文发。但服务器走的是 http，页面不是"安全上下文"，浏览器在这种
 *    页面上根本不提供 crypto.subtle —— 所以 SHA-256 只能在本地用 JS 算。
 *    服务端拿到的只是摘要，再自己 PBKDF2 加盐存。
 * 2) 冲突按"最后改动时间"。本机存档里带 savedAt，登录时拿它当基准，
 *    这样离线玩了一阵再登录，也不会被账号里的旧进度盖掉。
 */

var ACCT_KEY = "wordHunter_acct_v1";
var ACCT_BACKUP_KEY = "wordHunter_backup_v1";
var ACCT_APPLIED_KEY = "wordHunter_acct_applied_v1"; // 一次会话只覆盖一次，兜底防刷新循环
var ACCT_CHILD_KEY = "wordHunter_child_v1";          // 本机记住上次选的孩子 {id,name}
var ACCT_MIGRATE_KEY = "wordHunter_kid_migrated_v1"; // 老存档已搬进某个孩子命名空间的标记
var ACCT = {
  token: "", user: "", at: 0,
  lastOk: 0, lastErr: "",
  booted: false,     // 认证通过之前不推存档，避免把账号里的进度刷成空
  pulling: false,
  running: false,
  dirty: false,
  pending: false,
  mode: "login",
  child: "",         // 当前孩子的 id（""=还没选）
  children: [],      // 服务端返回的孩子列表
  delTarget: null,   // 待确认删除的孩子
  renameTarget: null // 待改名的孩子
};
var ACCT_TIMER = 0;

/* ---------- 多孩子：存档命名空间 ----------
 * 一个家长号管多个孩子，每个孩子一份独立存档。隔离靠键前缀 wh_<childId>_：
 * 同一台平板上哥哥妹妹各一份，换人不会把星星算错。
 *
 * 前缀必须在任何 load() 之前套上（store.js 里那些键是全局变量，game.js 启动时才读），
 * 所以这里文件一加载就按「上次选的孩子」设好，页面重载后第一次读盘就是对的。
 * 换孩子一律整页 reload —— 内存里的 state 是上一个孩子的，热切换必串数据。
 */
function acctChildMem() {
  try {
    var o = JSON.parse(localStorage.getItem(ACCT_CHILD_KEY) || "null");
    return o && o.id ? o : null;
  } catch (e) {
    return null;
  }
}

function acctChildMemSet(id, name) {
  try {
    if (id) localStorage.setItem(ACCT_CHILD_KEY, JSON.stringify({ id: id, name: name || "" }));
    else localStorage.removeItem(ACCT_CHILD_KEY);
  } catch (e) {/* 存不了就每次重新选，不影响玩 */}
}

function acctKeyPrefix(cid) {
  return cid ? "wh_" + cid + "_" : "";
}

/* 家长密码是账号级的，不跟孩子走。老版本把它存在孩子前缀里，这里往上提一次，
   免得升级后家长以为密码丢了、每个孩子还得各自再设一遍。读写失败都当没设过。 */
function acctLiftParentPin(pre) {
  if (!pre) return;
  try {
    if (localStorage.getItem(PARENT_KEY)) return;
    var old = localStorage.getItem(pre + "wordHunter_parent_v1");
    if (old) localStorage.setItem(PARENT_KEY, old);
  } catch (e) {/* 存储不可用就别管，设为新密码时会写公共键 */}
}

/* 把 store.js 里的存档键切到某个孩子的命名空间 */
function acctApplyChildKeys(cid) {
  ACCT.child = cid || "";
  var p = acctKeyPrefix(cid);
  STORAGE_KEY = p + "wordHunter_v1";
  BOOK_KEY = p + "wordHunter_book_v1";
  CAUGHT_KEY = p + "wordHunter_caught_v1";
  WORDS_KEY = p + "wordHunter_words_v1";
  REWARDS_KEY = p + "wordHunter_rewards_v1";
  SCORE_KEY = p + "wordHunter_score_v1";
  /* 家长密码不前缀：一个家长一套密码管所有孩子，切换孩子时才验得动 */
  PARENT_KEY = "wordHunter_parent_v1";
  PRICE_KEY = p + "wordHunter_price_v2";
  PUSH_KEY = p + "wordHunter_push_v1";
  SENTENCES_KEY = p + "wordHunter_sentences_v1";
  MODE_KEY = p + "wordHunter_mode_v1";
  TASK_KEY = p + "wordHunter_task_v1";
  acctLiftParentPin(p);
  kidChipPaint();
}

/* 老设备上还留着改造前不带前缀的存档：第一次选孩子时搬进去一次，别让孩子白玩。
   只搬一次（ACCT_MIGRATE_KEY 打标记），否则第二个孩子会把同一份进度也认领走。 */
function acctAdoptLegacy(cid) {
  if (!cid) return;
  try {
    if (localStorage.getItem(ACCT_MIGRATE_KEY)) return;
    var p = acctKeyPrefix(cid);
    var moved = 0;
    for (var i = 0; i < localStorage.length; i += 1) {
      var k = localStorage.key(i);
      if (!k || k.indexOf("wordHunter_") !== 0) continue;
      if (k === ACCT_CHILD_KEY || k === ACCT_MIGRATE_KEY) continue;
      if (localStorage.getItem(p + k) !== null) continue;
      localStorage.setItem(p + k, localStorage.getItem(k));
      moved += 1;
    }
    if (moved) localStorage.setItem(ACCT_MIGRATE_KEY, cid);
  } catch (e) {/* 搬不动就算了，云端还有一份 */}
}

/* 文件加载即生效：必须在 game.js 的 load() 之前把键改好 */
(function () {
  var mem = acctChildMem();
  if (mem && mem.id) {
    acctApplyChildKeys(mem.id);
    acctAdoptLegacy(mem.id);
  }
})();

/* ---------- 存档键与工具 ---------- */

function acctStorageOk() {
  try {
    sessionStorage.setItem("__wh_t", "1");
    sessionStorage.removeItem("__wh_t");
    return true;
  } catch (e) {
    return false;
  }
}

function acctHttp() {
  return location.protocol === "http:" || location.protocol === "https:";
}

/* 相对当前页面所在目录解析 api/xxx，不依赖 URL 构造函数 */
function acctUrl(p) {
  var base = String(location.href).split("#")[0].split("?")[0];
  base = base.replace(/[^\/]*$/, "");
  return base + "api/" + p;
}

function acctAgo(ts) {
  if (!ts) return "还没同步过";
  var d = Math.floor((Date.now() - ts) / 1000);
  if (d < 5) return "刚刚";
  if (d < 60) return d + " 秒前";
  if (d < 3600) return Math.floor(d / 60) + " 分钟前";
  if (d < 86400) return Math.floor(d / 3600) + " 小时前";
  return Math.floor(d / 86400) + " 天前";
}

/* ---------- SHA-256（纯 JS，ES5 写法） ---------- */

var ACCT_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function acctUtf8(str) {
  var out = [];
  for (var i = 0; i < str.length; i += 1) {
    var c = str.charCodeAt(i);
    if (c < 0x80) {
      out.push(c);
    } else if (c < 0x800) {
      out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    } else if (c >= 0xD800 && c < 0xDC00 && i + 1 < str.length) {
      var cp = 0x10000 + ((c - 0xD800) << 10) + (str.charCodeAt(i + 1) - 0xDC00);
      i += 1;
      out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    } else {
      out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
  }
  return out;
}

function acctSha256(str) {
  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }
  var bytes = acctUtf8(str);
  var bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  var hi = Math.floor(bitLen / 4294967296);
  bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
  bytes.push((bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);

  var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  var w = new Array(64);
  for (var i = 0; i < bytes.length; i += 64) {
    var j;
    for (j = 0; j < 16; j += 1) {
      w[j] = (bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3];
    }
    for (j = 16; j < 64; j += 1) {
      var s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      var s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (j = 0; j < 64; j += 1) {
      var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      var ch = (e & f) ^ (~e & g);
      var t1 = (h + S1 + ch + ACCT_K[j] + w[j]) | 0;
      var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      var maj = (a & b) ^ (a & c) ^ (b & c);
      var t2 = (S0 + maj) | 0;
      h = g; g = f; f = e;
      e = (d + t1) | 0;
      d = c; c = b; b = a;
      a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  var hex = "";
  for (var k = 0; k < 8; k += 1) {
    var v = (H[k] >>> 0).toString(16);
    while (v.length < 8) v = "0" + v;
    hex += v;
  }
  return hex;
}

/* ---------- 登录态（只放 sessionStorage） ---------- */

function acctLoad() {
  try {
    var raw = sessionStorage.getItem(ACCT_KEY);
    if (!raw) return;
    var o = JSON.parse(raw);
    ACCT.token = String(o.token || "");
    ACCT.user = String(o.user || "");
  } catch (e) {/* 读不到就当没登录 */}
}

function acctSave() {
  try {
    if (!ACCT.token) {
      sessionStorage.removeItem(ACCT_KEY);
      return;
    }
    sessionStorage.setItem(ACCT_KEY, JSON.stringify({ token: ACCT.token, user: ACCT.user }));
  } catch (e) {/* 存不了就只在本页有效 */}
}

/* ---------- 网络 ---------- */

function acctXhr(method, url, body, ok, fail) {
  var settled = false;
  function finish(fn, a, b) {
    if (settled) return;
    settled = true;
    // b 是 HTTP 状态码：401 要靠它判断 token 失效，不能吞掉
    fn(a, b);
  }
  try {
    var x = new XMLHttpRequest();
    x.open(method, url, true);
    x.timeout = 9000;
    if (body) x.setRequestHeader("Content-Type", "application/json");
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      if (x.status >= 200 && x.status < 300) finish(ok, x.responseText);
      else finish(fail, x.responseText || ("服务返回 " + x.status), x.status);
    };
    x.ontimeout = function () {
      finish(fail, "连接超时", 0);
    };
    x.onerror = function () {
      finish(fail, "网络不通", 0);
    };
    x.send(body || null);
  } catch (e) {
    finish(fail, "发不出去", 0);
  }
}

/* 失败时尽量把服务端给的中文提示拿出来，落不到就用兜底话 */
function acctWhy(txt, fallback) {
  try {
    var o = JSON.parse(txt);
    if (o && o.msg) return String(o.msg);
  } catch (e) {}
  return fallback;
}

/* ---------- 登录 / 注册 / 登出 ---------- */

function acctSetBusy(on, text) {
  var btn = document.getElementById("acctSubmit");
  if (btn) {
    btn.disabled = !!on;
    btn.textContent = on ? (text || "请稍候…") : (ACCT.mode === "register" ? "注册并进入" : "登录");
  }
}

function acctGateMsg(text, ok) {
  var el = document.getElementById("acctMsg");
  if (!el) return;
  el.textContent = text || "";
  el.className = "acct-msg" + (ok ? " ok" : "");
}

function acctSubmit() {
  var userEl = document.getElementById("acctUser");
  var pwdEl = document.getElementById("acctPwd");
  var u = userEl ? String(userEl.value).trim() : "";
  var p = pwdEl ? String(pwdEl.value) : "";
  if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) {
    acctGateMsg("账号用 3-20 位字母、数字或下划线", false);
    return;
  }
  if (p.length < 6) {
    acctGateMsg("密码至少 6 位", false);
    return;
  }
  var isReg = ACCT.mode === "register";
  acctSetBusy(true, isReg ? "正在创建…" : "正在登录…");
  acctGateMsg("", false);
  var body = JSON.stringify({ u: u, p: acctSha256(u.toLowerCase() + "\u0000" + p) });
  acctXhr("POST", acctUrl(isReg ? "auth/register" : "auth/login"), body, function (txt) {
    var res = null;
    try {
      res = JSON.parse(txt);
    } catch (e) {}
    if (!res || !res.ok || !res.token) {
      acctSetBusy(false);
      acctGateMsg((res && res.msg) || "服务没有返回登录凭据", false);
      return;
    }
    ACCT.token = res.token;
    ACCT.user = res.user || u;
    // 登录基准取本机存档的修改时间：离线玩过几天也不会被账号里的旧进度盖掉
    ACCT.at = acctLocalSavedAt();
    acctSave();
    acctSetBusy(false);
    toast(isReg ? "家长账号建好了，先加一个孩子" : "欢迎回来，" + ACCT.user, "good");
    acctAfterAuth();
  }, function (txt, status) {
    acctSetBusy(false);
    acctGateMsg(acctWhy(txt, status === 429 ? "试得太频繁了，过一会儿再试" : "登录失败"), false);
  });
}

function acctLogout() {
  var token = ACCT.token;
  ACCT.token = "";
  ACCT.user = "";
  ACCT.at = 0;
  ACCT.lastOk = 0;
  ACCT.lastErr = "";
  ACCT.booted = false;
  if (ACCT_TIMER) {
    clearTimeout(ACCT_TIMER);
    ACCT_TIMER = 0;
  }
  acctSave();
  if (token) {
    try {
      acctXhr("POST", acctUrl("auth/logout"), JSON.stringify({ token: token }), function () {}, function () {});
    } catch (e) {}
  }
  if (typeof lockParent === "function") lockParent();
  // 换家长登录时不能沿用上一位家长记住的孩子，否则会往别人的存档里写
  acctChildMemSet("", "");
  acctApplyChildKeys("");
  acctHideChildGate();
  acctShowGate("login");
  toast("已退出账号，进度留在账号里", "good");
}

/* ---------- 选孩子 ----------
 * 认证通过 ≠ 可以玩：还要确认「以哪个孩子的身份玩」。没选孩子之前一直是 gated，
 * 否则 game.js 的 load() 会去读一份还没确定归属的存档。 */

function acctChildMsg(text, ok) {
  var el = document.getElementById("childMsg");
  if (!el) return;
  el.textContent = text || "";
  el.className = "acct-msg" + (ok ? " ok" : "");
}

function acctKidLine(st) {
  if (!st || !st.savedAt) return "还没开始";
  var parts = ["⭐ " + (st.stars || 0)];
  if (st.streak > 0) parts.push("连续 " + st.streak + " 天");
  parts.push("已学 " + (st.caught || 0) + " 词");
  parts.push("第 " + (st.unlocked || 1) + " 关");
  if (st.playedMin > 0) parts.push("今天 " + st.playedMin + " 分钟");
  return parts.join(" · ");
}

function acctRenderChildren() {
  var box = document.getElementById("childList");
  if (!box) return;
  var list = ACCT.children || [];
  var hello = document.getElementById("childHello");
  if (hello) hello.textContent = "家长账号 " + (ACCT.user || "");
  var cnt = document.getElementById("childCount");
  if (cnt) cnt.textContent = list.length + " 个孩子";
  box.innerHTML = "";
  if (!list.length) {
    var empty = document.createElement("p");
    empty.className = "child-empty";
    empty.textContent = "还没有孩子，先在下面加一个吧。";
    box.appendChild(empty);
    return;
  }
  for (var i = 0; i < list.length; i += 1) {
    (function (c) {
      var card = document.createElement("div");
      card.className = "child-item";
      /* 卡片主体用 div 而不是 button：里面还要放「改名 / 删除」两个按钮，
         button 里嵌 button 是非法结构，点了会连卡片一起触发，直接进游戏。 */
      var go = document.createElement("div");
      go.className = "child-go";
      go.setAttribute("role", "button");
      go.setAttribute("tabindex", "0");
      go.setAttribute("aria-label", "用 " + String(c.name || "") + " 进入游戏");
      var nm = document.createElement("b");
      nm.textContent = String(c.name || "");
      var meta = document.createElement("small");
      meta.textContent = acctKidLine(c.stats);
      go.appendChild(nm);
      go.appendChild(meta);
      go.addEventListener("click", function () {
        acctEnterChild(c);
      });
      go.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          acctEnterChild(c);
        }
      });
      var ops = document.createElement("div");
      ops.className = "child-ops";
      var rn = document.createElement("button");
      rn.type = "button";
      rn.className = "child-op";
      rn.textContent = "改名";
      rn.addEventListener("click", function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        acctAskRename(c);
      });
      var del = document.createElement("button");
      del.type = "button";
      del.className = "child-op danger";
      del.textContent = "删除";
      del.setAttribute("aria-label", "删除 " + String(c.name || ""));
      del.addEventListener("click", function (e) {
        if (e && e.stopPropagation) e.stopPropagation();
        acctAskDelete(c);
      });
      ops.appendChild(rn);
      ops.appendChild(del);
      card.appendChild(go);
      card.appendChild(ops);
      box.appendChild(card);
    })(list[i]);
  }
}

function acctShowChildGate() {
  var gate = document.getElementById("childGate");
  if (!gate) return;
  document.body.classList.add("gated");
  var login = document.getElementById("acctGate");
  if (login) login.hidden = true;
  gate.hidden = false;
  acctRenderChildren();
  acctChildMsg("", true);
  var inp = document.getElementById("childName");
  if (inp) inp.value = "";
}

function acctHideChildGate() {
  var gate = document.getElementById("childGate");
  if (gate) gate.hidden = true;
  var del = document.getElementById("childDel");
  if (del) del.hidden = true;
  var rn = document.getElementById("childRename");
  if (rn) rn.hidden = true;
}

/* 进入某个孩子。换人一律整页重载：state、词库、皮肤全在内存里，热切换必串数据。 */
function acctEnterChild(c) {
  var mem = acctChildMem();
  if (mem && mem.id === c.id) {
    acctHideChildGate();
    ACCT.booted = true;
    acctPull();
    return;
  }
  acctChildMemSet(c.id, c.name);
  acctApplyChildKeys(c.id);
  acctAdoptLegacy(c.id);
  try {
    sessionStorage.removeItem(ACCT_APPLIED_KEY);
  } catch (e) {}
  location.reload();
}

function acctLoadChildren(cb) {
  if (!ACCT.token) {
    if (cb) cb();
    return;
  }
  var url = acctUrl("children") + "?token=" + encodeURIComponent(ACCT.token) + "&t=" + Date.now();
  acctXhr("GET", url, null, function (txt) {
    var res = null;
    try {
      res = JSON.parse(txt);
    } catch (e) {}
    if (res && res.ok) ACCT.children = res.children || [];
    acctRenderChildren();
    kidChipPaint();
    if (cb) cb();
  }, function () {
    if (cb) cb();
  });
}

function acctAddChild() {
  var inp = document.getElementById("childName");
  var name = inp ? String(inp.value).trim() : "";
  if (!name) {
    acctChildMsg("先给孩子起个名字", false);
    return;
  }
  var btn = document.getElementById("childAddBtn");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "添加中…";
  }
  acctChildMsg("", true);
  acctXhr("POST", acctUrl("children"), JSON.stringify({ token: ACCT.token, name: name }), function (txt) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "添加";
    }
    var res = null;
    try {
      res = JSON.parse(txt);
    } catch (e) {}
    if (!res || res.ok === false) {
      acctChildMsg((res && res.msg) || "添加失败", false);
      return;
    }
    if (inp) inp.value = "";
    acctChildMsg("加好了，点卡片就能进去玩", true);
    acctLoadChildren();
  }, function (txt) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "添加";
    }
    acctChildMsg(acctWhy(txt, "网络不通"), false);
  });
}

function acctAskRename(c) {
  ACCT.renameTarget = c;
  var box = document.getElementById("childRename");
  var inp = document.getElementById("childRenameName");
  if (inp) inp.value = String(c.name || "");
  var msg = document.getElementById("childRenameMsg");
  if (msg) {
    msg.textContent = "";
    msg.className = "acct-msg";
  }
  var ok = document.getElementById("childRenameOk");
  if (ok) {
    ok.disabled = false;
    ok.textContent = "保存";
  }
  if (box) box.hidden = false;
  if (inp) {
    inp.focus();
    try {
      inp.setSelectionRange(0, String(inp.value).length);
    } catch (e) {}
  }
}

function acctDoRename() {
  var c = ACCT.renameTarget;
  if (!c) return;
  var inp = document.getElementById("childRenameName");
  var name = inp ? String(inp.value).trim() : "";
  var msg = document.getElementById("childRenameMsg");
  if (!name) {
    if (msg) msg.textContent = "名字不能为空";
    return;
  }
  var ok = document.getElementById("childRenameOk");
  if (ok) {
    ok.disabled = true;
    ok.textContent = "保存中…";
  }
  acctXhr("POST", acctUrl("children/rename"),
    JSON.stringify({ token: ACCT.token, id: c.id, name: name }), function (txt) {
      if (ok) {
        ok.disabled = false;
        ok.textContent = "保存";
      }
      var res = null;
      try {
        res = JSON.parse(txt);
      } catch (e) {}
      if (!res || res.ok === false) {
        if (msg) msg.textContent = (res && res.msg) || "改名失败";
        return;
      }
      var mem = acctChildMem();
      if (mem && mem.id === c.id) acctChildMemSet(c.id, name);
      var box = document.getElementById("childRename");
      if (box) box.hidden = true;
      ACCT.renameTarget = null;
      acctChildMsg("改名好了", true);
      acctLoadChildren();
    }, function (txt) {
      if (ok) {
        ok.disabled = false;
        ok.textContent = "保存";
      }
      if (msg) msg.textContent = acctWhy(txt, "网络不通");
    });
}

function acctAskDelete(c) {
  ACCT.delTarget = c;
  var box = document.getElementById("childDel");
  var sub = document.getElementById("childDelSub");
  if (sub) {
    sub.textContent = "删掉「" + String(c.name || "") + "」后，这个孩子就不在列表里了。" +
      "存档会保留 30 天，删错了还能找回。";
  }
  var inp = document.getElementById("childDelName");
  if (inp) inp.value = "";
  var msg = document.getElementById("childDelMsg");
  if (msg) {
    msg.textContent = "";
    msg.className = "acct-msg";
  }
  var ok = document.getElementById("childDelOk");
  if (ok) {
    ok.disabled = false;
    ok.textContent = "确认删除";
  }
  if (box) box.hidden = false;
}

function acctDoDelete() {
  var c = ACCT.delTarget;
  if (!c) return;
  var inp = document.getElementById("childDelName");
  var typed = inp ? String(inp.value).trim() : "";
  var msg = document.getElementById("childDelMsg");
  if (msg) {
    msg.textContent = "";
    msg.className = "acct-msg";
  }
  var ok = document.getElementById("childDelOk");
  if (ok) {
    ok.disabled = true;
    ok.textContent = "删除中…";
  }
  acctXhr("POST", acctUrl("children/delete"),
    JSON.stringify({ token: ACCT.token, id: c.id, name: typed }), function (txt) {
      if (ok) {
        ok.disabled = false;
        ok.textContent = "确认删除";
      }
      var res = null;
      try {
        res = JSON.parse(txt);
      } catch (e) {}
      if (!res || res.ok === false) {
        if (msg) {
          msg.textContent = (res && res.msg) || "删除失败";
          msg.className = "acct-msg";
        }
        return;
      }
      var mem = acctChildMem();
      if (mem && mem.id === c.id) acctChildMemSet("", "");
      var box = document.getElementById("childDel");
      if (box) box.hidden = true;
      ACCT.delTarget = null;
      acctChildMsg("已删除「" + String(c.name || "") + "」", true);
      acctLoadChildren();
    }, function (txt) {
      if (ok) {
        ok.disabled = false;
        ok.textContent = "确认删除";
      }
      if (msg) {
        msg.textContent = acctWhy(txt, "网络不通");
        msg.className = "acct-msg";
      }
    });
}

/* 认证成功后统一入口：拿到孩子列表 → 记住的那个还在就直接进，否则先选孩子。
   /account 已经带回 children 时走 children 参数，省一次请求。 */
function acctAfterAuth(children) {
  acctHideGate();
  acctPaint();
  if (children) {
    ACCT.children = children;
    acctDecideChild();
    return;
  }
  acctLoadChildren(acctDecideChild);
}

function acctDecideChild() {
  var mem = acctChildMem();
  var hit = null;
  for (var i = 0; i < (ACCT.children || []).length; i += 1) {
    if (mem && ACCT.children[i].id === mem.id) hit = ACCT.children[i];
  }
  if (!hit) {
    /* 记住的孩子不在这个家长名下（换了家长号，或孩子被删了）：清掉，别用别人的命名空间 */
    acctChildMemSet("", "");
    acctApplyChildKeys("");
    acctShowChildGate();
    return;
  }
  acctApplyChildKeys(hit.id);
  ACCT.booted = true;
  acctHideChildGate();
  acctPull();
}

/* ---------- 拉 / 推 ---------- */

/* 本机存档自己的修改时间（save() 每次都写 savedAt） */
function acctLocalSavedAt() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    var d = JSON.parse(raw);
    return Number(d.savedAt) || 0;
  } catch (e) {
    return 0;
  }
}

/* 服务端快照里「存档自身」的修改时间。
   不能用 res.at：那是推送时刻，acctTouch 有 2.5 秒防抖，推送天生比 savedAt 晚，
   拿它跟本机比会永远判定「云端更新」→ 覆盖 + reload → 无限刷新直到被限流。 */
function acctSnapSavedAt(res) {
  try {
    var raw = res && res.data && res.data["wordHunter_v1"];
    if (!raw) return 0;
    return Number(JSON.parse(raw).savedAt) || 0;
  } catch (e) {
    return 0;
  }
}

/* 收集当前孩子的存档。上传给服务端的是**去掉前缀**的原始键名，
   这样同一个孩子的存档格式和改造前完全一样，服务端不需要理解前缀。 */
function acctCollect() {
  var data = {};
  var pre = acctKeyPrefix(ACCT.child);
  try {
    for (var i = 0; i < localStorage.length; i += 1) {
      var k = localStorage.key(i);
      if (!k) continue;
      if (k === ACCT_BACKUP_KEY || k === ACCT_CHILD_KEY || k === ACCT_MIGRATE_KEY) continue;
      if (pre) {
        if (k.indexOf(pre) !== 0) continue;
        data[k.slice(pre.length)] = localStorage.getItem(k);
      } else if (k.indexOf("wordHunter_") === 0) {
        data[k] = localStorage.getItem(k);
      }
    }
  } catch (e) {/* 读不到就当空 */}
  /* 家长密码是公共键，不挂在任何孩子前缀下，单独带上，换设备登录也能接着用同一个密码 */
  if (pre) {
    try {
      var pp = localStorage.getItem("wordHunter_parent_v1");
      if (pp) data["wordHunter_parent_v1"] = pp;
    } catch (e) {/* 读不到就算了 */}
  }
  return data;
}

/* 有没有真进度：键名固定是 wordHunter_v1，前缀已在 acctCollect 里剥掉 */
function acctHasProgress(data) {
  return !!(data && data["wordHunter_v1"]);
}

function acctPull(cb) {
  /* 没选孩子就别拉：服务端会退化成"第一个孩子"，把别人的存档搬进这台设备 */
  if (!ACCT.token || !ACCT.child) {
    if (cb) cb();
    return;
  }
  ACCT.pulling = true;
  function done() {
    ACCT.pulling = false;
    if (ACCT.dirty) {
      ACCT.dirty = false;
      acctTouch();
    }
    if (cb) cb();
  }
  var url = acctUrl("save") + "?token=" + encodeURIComponent(ACCT.token) +
    "&child=" + encodeURIComponent(ACCT.child) + "&t=" + Date.now();
  acctXhr("GET", url, null, function (txt) {
    var res = null;
    try {
      res = JSON.parse(txt);
    } catch (e) {}
    if (!res || res.ok === false) {
      if (res && res.msg === "unauthorized") {
        acctLostSession();
        return;
      }
      ACCT.lastErr = (res && res.msg) || "拉取失败";
      acctPaint();
      done();
      return;
    }
    if (res.empty || !res.data) {
      // 账号里还没有存档：把本机这份推上去（没有进度就不会推）
      ACCT.pulling = false;
      acctPush();
      done();
      return;
    }
    var remoteAt = acctSnapSavedAt(res);
    var localAt = acctLocalSavedAt();
    if (remoteAt > 0 && remoteAt > localAt + 1500) {
      // 云端存档确实更新：覆盖一次。返回 false 说明本次会话已覆盖过，绝不重复 reload
      if (acctApply(res)) return;
    }
    ACCT.pulling = false;
    acctPush();
    done();
  }, function (txt, status) {
    if (status === 401) {
      acctLostSession();
      return;
    }
    ACCT.lastErr = acctWhy(txt, "网络不通");
    acctPaint();
    done();
  });
}

/* 服务端说 token 不认了：回登录页，别让孩子对着一个假登录态玩 */
function acctLostSession() {
  ACCT.token = "";
  ACCT.user = "";
  ACCT.booted = false;
  ACCT.pulling = false;
  acctSave();
  acctPaint();
  acctShowGate("login");
  acctGateMsg("登录状态过期了，请重新登录", false);
}

/* 账号里的存档覆盖本机，然后刷新让内存状态重建。
   返回 true 表示真的覆盖了并触发刷新；false 表示本次会话已经做过，直接跳过。 */
function acctApply(res) {
  try {
    if (sessionStorage.getItem(ACCT_APPLIED_KEY)) return false;
  } catch (e) {/* 读不到就当没覆盖过 */}
  // 覆盖前把本机这份留个底，万一账号里是旧的还能捞回来
  try {
    var backup = acctCollect();
    if (acctHasProgress(backup)) localStorage.setItem(ACCT_BACKUP_KEY, JSON.stringify(backup));
  } catch (e) {/* 留不了底也继续，别卡住登录 */}
  try {
    var pre = acctKeyPrefix(ACCT.child);
    for (var k in res.data) {
      if (!Object.prototype.hasOwnProperty.call(res.data, k)) continue;
      localStorage.setItem(pre + k, res.data[k]);
    }
    /* 快照里带下来的家长密码会落到前缀键上，拉完再提一次到公共键 */
    acctLiftParentPin(pre);
    ACCT.at = res.at || 0;
    ACCT.lastOk = Date.now();
    ACCT.lastErr = "";
    acctSave();
  } catch (e) {
    ACCT.lastErr = "本机存储写不进去";
    acctPaint();
    return false;
  }
  try {
    sessionStorage.setItem(ACCT_APPLIED_KEY, "1");
  } catch (e) {/* 存不了也不影响，判定已经改对 */}
  try {
    location.reload();
  } catch (e) {}
  return true;
}

function acctPush(manual) {
  if (!ACCT.booted || !ACCT.token || !ACCT.child) return;
  if (ACCT.running) {
    ACCT.pending = true;
    return;
  }
  var data = acctCollect();
  // 一条进度都没有时不推：新设备刚登录就把账号里的存档抹成空
  if (!acctHasProgress(data)) return;
  ACCT.running = true;
  var at = Date.now();
  var body = JSON.stringify({ token: ACCT.token, child: ACCT.child, at: at, data: data });
  function finish(ok, msg, status) {
    ACCT.running = false;
    if (ok) {
      ACCT.at = at;
      ACCT.lastOk = at;
      ACCT.lastErr = "";
    } else if (status === 401) {
      acctLostSession();
      return;
    } else {
      ACCT.lastErr = msg;
    }
    acctPaint();
    if (manual) toast(ok ? "已同步到账号" : "同步失败：" + msg, ok ? "good" : "oops");
    if (ACCT.pending) {
      ACCT.pending = false;
      setTimeout(function () {
        acctPush();
      }, 600);
    }
  }
  acctXhr("POST", acctUrl("save"), body, function () {
    finish(true, "", 200);
  }, function (txt, status) {
    finish(false, acctWhy(txt, "网络不通"), status);
  });
}

/* 存档一变就排一次推送，2.5 秒内的连续保存合并成一次 */
function acctTouch() {
  if (!acctHttp() || !ACCT.token) return;
  if (!ACCT.booted || ACCT.pulling) {
    ACCT.dirty = true;
    return;
  }
  if (ACCT_TIMER) clearTimeout(ACCT_TIMER);
  ACCT_TIMER = setTimeout(function () {
    ACCT_TIMER = 0;
    acctPush();
  }, 2500);
}

/* 关页面/切后台时把还没发出去的那次立刻送走（sendBeacon 能在卸载后继续） */
function acctFlush() {
  if (!ACCT_TIMER || !ACCT.token || !ACCT.booted || !ACCT.child) return;
  clearTimeout(ACCT_TIMER);
  ACCT_TIMER = 0;
  var data = acctCollect();
  if (!acctHasProgress(data)) return;
  var body = JSON.stringify({ token: ACCT.token, child: ACCT.child, at: Date.now(), data: data });
  try {
    if (navigator.sendBeacon) {
      var blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon(acctUrl("save"), blob)) return;
    }
  } catch (e) {/* 落到下面的同步请求 */}
  acctPush();
}

/* ---------- 闸门 ---------- */

/* 登录闸门上的按钮/回车绑定归账号模块自己管。
   以前挂在 ui.js 里，家长管理拆成独立页面时被连带删掉过一次，
   结果「登录」点了没反应、Network 里连请求都没有。 */
function acctBindGate() {
  if (ACCT.bound) return;
  ACCT.bound = true;
  var loginTab = document.getElementById("acctTabLogin");
  var regTab = document.getElementById("acctTabReg");
  var submitBtn = document.getElementById("acctSubmit");
  if (loginTab) loginTab.addEventListener("click", function () {
    acctSetMode("login");
  });
  if (regTab) regTab.addEventListener("click", function () {
    acctSetMode("register");
  });
  if (submitBtn) submitBtn.addEventListener("click", function () {
    acctSubmit();
  });
  var ids = ["acctUser", "acctPwd"];
  for (var i = 0; i < ids.length; i += 1) {
    var el = document.getElementById(ids[i]);
    if (!el) continue;
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.keyCode === 13) {
        e.preventDefault();
        acctSubmit();
      }
    });
  }
  /* 选孩子 / 加孩子 / 删孩子 的绑定也归账号模块，
     和家长页拆出去时被连带删掉的那次教训：按钮上的事必须在同一个模块里绑。 */
  var addBtn = document.getElementById("childAddBtn");
  if (addBtn) addBtn.addEventListener("click", acctAddChild);
  var nameInp = document.getElementById("childName");
  if (nameInp) nameInp.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.keyCode === 13) {
      e.preventDefault();
      acctAddChild();
    }
  });
  var delOk = document.getElementById("childDelOk");
  if (delOk) delOk.addEventListener("click", acctDoDelete);
  var delCancel = document.getElementById("childDelCancel");
  if (delCancel) delCancel.addEventListener("click", function () {
    var box = document.getElementById("childDel");
    if (box) box.hidden = true;
    ACCT.delTarget = null;
  });
  var renameOk = document.getElementById("childRenameOk");
  if (renameOk) renameOk.addEventListener("click", acctDoRename);
  var renameCancel = document.getElementById("childRenameCancel");
  if (renameCancel) renameCancel.addEventListener("click", function () {
    var box = document.getElementById("childRename");
    if (box) box.hidden = true;
    ACCT.renameTarget = null;
  });
  var renameInp = document.getElementById("childRenameName");
  if (renameInp) renameInp.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.keyCode === 13) {
      e.preventDefault();
      acctDoRename();
    }
  });
  var delInp = document.getElementById("childDelName");
  if (delInp) delInp.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.keyCode === 13) {
      e.preventDefault();
      acctDoDelete();
    }
  });
  var logoutBtn = document.getElementById("childLogout");
  if (logoutBtn) logoutBtn.addEventListener("click", acctLogout);
}

function acctShowGate(mode) {
  ACCT.mode = mode === "register" ? "register" : "login";
  var gate = document.getElementById("acctGate");
  if (!gate) return;
  acctHideChildGate();
  gate.hidden = false;
  document.body.classList.add("gated");
  acctSyncGateUi();
  var uEl = document.getElementById("acctUser");
  if (uEl) setTimeout(function () {
    try { uEl.focus(); } catch (e) {}
  }, 30);
}

function acctHideGate() {
  var gate = document.getElementById("acctGate");
  if (gate) gate.hidden = true;
  document.body.classList.remove("gated");
  var pwd = document.getElementById("acctPwd");
  if (pwd) pwd.value = "";
  acctGateMsg("", false);
}

function acctSyncGateUi() {
  var isReg = ACCT.mode === "register";
  var t1 = document.getElementById("acctTabLogin");
  var t2 = document.getElementById("acctTabReg");
  if (t1) t1.className = "acct-tab" + (isReg ? "" : " on");
  if (t2) t2.className = "acct-tab" + (isReg ? " on" : "");
  var title = document.getElementById("acctTitle");
  if (title) title.textContent = isReg ? "创建账号" : "登录后继续";
  var sub = document.getElementById("acctSub");
  if (sub) {
    sub.textContent = isReg
      ? "账号用来存孩子的星星、图鉴和阅读记录。这台设备上已有的进度会自动并进去。"
      : "进度存在账号里，换手机或换浏览器用同一个账号登录就能接上。";
  }
  var btn = document.getElementById("acctSubmit");
  if (btn) {
    btn.textContent = isReg ? "注册并进入" : "登录";
    btn.disabled = false;
  }
  var foot = document.getElementById("acctFoot");
  if (foot) {
    foot.textContent = isReg
      ? "账号用 3-20 位字母、数字或下划线；密码至少 6 位，忘了只能靠家长重置。"
      : "每次打开都要登录一次；同一浏览器里刷新不用重新登录。";
  }
}

function acctSetMode(mode) {
  ACCT.mode = mode === "register" ? "register" : "login";
  acctGateMsg("", false);
  acctSyncGateUi();
}

/* ---------- 面板 ---------- */

function acctPaint() {
  var userEl = document.getElementById("acctName");
  if (userEl) userEl.textContent = ACCT.user || "未登录";
  var st = document.getElementById("acctStatus");
  if (st) {
    if (!ACCT.token) st.textContent = "未登录";
    else if (ACCT.lastErr) st.textContent = "同步失败：" + ACCT.lastErr;
    else st.textContent = "已同步 · " + acctAgo(ACCT.lastOk || ACCT.at || 0);
  }
}

function acctBoot() {
  acctLoad();
  acctBindGate();
  if (!acctHttp()) {
    // 双击本地文件打开：没有服务器，登录不可用，直接放行让孩子能玩
    acctHideGate();
    ACCT.lastErr = "本地文件打开，没有账号服务";
    acctPaint();
    toast("本地文件打开时没有账号服务，进度只存在这台电脑上", "oops");
    return;
  }
  if (!ACCT.token) {
    /* 第一次来这台设备：默认停在「注册家长账号」，别让家长先看到登录框发懵 */
    var seen = false;
    try {
      seen = localStorage.getItem("wordHunter_seen_v1") === "1";
      if (!seen) localStorage.setItem("wordHunter_seen_v1", "1");
    } catch (e) {}
    acctShowGate(seen ? "login" : "register");
    return;
  }
  acctXhr("GET", acctUrl("account") + "?token=" + encodeURIComponent(ACCT.token) + "&t=" + Date.now(), null, function (txt) {
    var res = null;
    try {
      res = JSON.parse(txt);
    } catch (e) {}
    if (!res || res.ok === false) {
      ACCT.token = "";
      ACCT.user = "";
      acctSave();
      acctShowGate("login");
      return;
    }
    ACCT.user = res.user || ACCT.user;
    ACCT.at = acctLocalSavedAt();
    acctAfterAuth(res.children || []);
  }, function (txt, status) {
    if (status === 401) {
      ACCT.token = "";
      acctSave();
      acctShowGate("login");
      return;
    }
    // 服务器连不上：先让孩子玩，进度存在本机，等下次登录再推
    ACCT.booted = true;
    ACCT.lastErr = acctWhy(txt, "网络不通");
    acctHideGate();
    acctPaint();
    toast(status === 429
      ? "同步请求太频繁，进度先存在本机，稍后会自动重试"
      : "没连上账号服务器，这次的进度先存在本机", "oops");
  });
}

/* ---------- 顶部「当前孩子」胶囊 + 切换 ----------
 * 胶囊既是身份显示也是切换入口。切换走两步：家长管理密码 → 二次确认，
 * 目的不是防住专业破解，而是挡住孩子自己点着玩换人。
 * 密码用 store.js 的 verifyParentPin，和家长管理页同一份（账号级，不跟孩子走）。 */
var KID_SWITCH = { step: "", fails: 0, cool: 0 };

function kidChipName(id) {
  var list = ACCT.children || [];
  for (var i = 0; i < list.length; i += 1) {
    if (list[i] && list[i].id === id) return String(list[i].name || "");
  }
  var mem = acctChildMem();
  if (mem && mem.id === id) return String(mem.name || "");
  return "";
}

function kidChipPaint() {
  var chip = document.getElementById("kidChip");
  if (!chip) return;
  var id = ACCT.child || "";
  chip.hidden = !id;
  if (!id) return;
  var name = kidChipName(id);
  var label = document.getElementById("kidChipName");
  if (label) label.textContent = name || "当前孩子";
  chip.title = "当前孩子：" + (name || "未命名") + "，点一下切换";
}

function kidSwitchMsg(text, ok) {
  var el = document.getElementById("ksMsg");
  if (!el) return;
  el.textContent = text || "";
  el.className = "acct-msg" + (ok ? " ok" : "");
}

function kidSwitchStep(step) {
  KID_SWITCH.step = step;
  var ico = document.getElementById("ksIco");
  var title = document.getElementById("ksTitle");
  var text = document.getElementById("ksText");
  var pinRow = document.getElementById("ksPinWrap");
  var ok = document.getElementById("ksOk");
  if (pinRow) pinRow.hidden = step !== "pin";
  if (step === "pin") {
    if (ico) ico.textContent = "🔒";
    if (title) title.textContent = "切换孩子";
    if (text) text.textContent = "先输一遍家长管理密码，确认是家长在操作。";
    if (ok) { ok.textContent = "下一步"; ok.className = "ks-ok"; }
    return;
  }
  if (step === "setup") {
    if (ico) ico.textContent = "🔑";
    if (title) title.textContent = "还没有家长密码";
    if (text) text.textContent = "先去家长管理页设一个 4-8 位数字密码，之后切换孩子都要用它。";
    if (ok) { ok.textContent = "去设置"; ok.className = "ks-ok"; }
    return;
  }
  if (ico) ico.textContent = "🧒";
  if (title) title.textContent = "确认切换";
  if (text) text.textContent = "切过去要重新选孩子，进度不会丢。";
  if (ok) { ok.textContent = "确定切换"; ok.className = "ks-ok"; }
}

function kidSwitchOpen() {
  if (!ACCT.child) return;
  var now = Date.now();
  if (KID_SWITCH.cool && now < KID_SWITCH.cool) {
    toast("刚输错太多次，等 " + Math.ceil((KID_SWITCH.cool - now) / 1000) + " 秒再试", "oops");
    return;
  }
  var layer = document.getElementById("kidSwitch");
  if (!layer) return;
  KID_SWITCH.fails = 0;
  layer.hidden = false;
  kidSwitchMsg("");
  var pin = document.getElementById("ksPin");
  if (pin) pin.value = "";
  if (!hasParentPin()) {
    kidSwitchStep("setup");
    return;
  }
  kidSwitchStep("pin");
  if (pin) {
    setTimeout(function () {
      try { pin.focus(); } catch (e) {/* 有的 WebView 不给聚焦，不致命 */}
    }, 60);
  }
}

function kidSwitchClose() {
  var layer = document.getElementById("kidSwitch");
  if (layer) layer.hidden = true;
  KID_SWITCH.step = "";
  var pin = document.getElementById("ksPin");
  if (pin) pin.value = "";
  kidSwitchMsg("");
}

/* 真正换人：清掉「谁在玩」，整页重载回到选孩子页。
   本地存档按孩子前缀保留，重载只换身份不删数据。 */
function kidSwitchDo() {
  kidSwitchClose();
  if (typeof acctFlush === "function") {
    try { acctFlush(); } catch (e) {/* 推不上去也不挡切换，下次继续推 */}
  }
  acctChildMemSet("", "");
  try { sessionStorage.removeItem(ACCT_APPLIED_KEY); } catch (e) {/* 清不掉也不影响 */}
  toast("切换中…", "good");
  setTimeout(function () {
    try { location.reload(); } catch (e) { location.href = location.href; }
  }, 260);
}

function kidSwitchNext() {
  if (KID_SWITCH.step === "setup") {
    location.href = "parent.html";
    return;
  }
  if (KID_SWITCH.step === "confirm") {
    kidSwitchDo();
    return;
  }
  var inp = document.getElementById("ksPin");
  var pin = inp ? String(inp.value || "").trim() : "";
  if (!isValidPin(pin)) {
    kidSwitchMsg("密码是 4-8 位数字", false);
    if (inp) inp.focus();
    return;
  }
  if (!verifyParentPin(pin)) {
    KID_SWITCH.fails += 1;
    if (KID_SWITCH.fails >= 5) {
      KID_SWITCH.cool = Date.now() + 60 * 1000;
      KID_SWITCH.fails = 0;
      kidSwitchClose();
      toast("密码连错 5 次，等 1 分钟再试", "oops");
      return;
    }
    kidSwitchMsg("密码不对，再想想（还能试 " + (5 - KID_SWITCH.fails) + " 次）", false);
    if (inp) { inp.value = ""; inp.focus(); }
    return;
  }
  kidSwitchMsg("");
  kidSwitchStep("confirm");
}

(function kidSwitchBoot() {
  var chip = document.getElementById("kidChip");
  if (!chip) return;               // 家长页没有这个胶囊
  chip.addEventListener("click", kidSwitchOpen);
  var cancel = document.getElementById("ksCancel");
  if (cancel) cancel.addEventListener("click", kidSwitchClose);
  var ok = document.getElementById("ksOk");
  if (ok) ok.addEventListener("click", kidSwitchNext);
  var pin = document.getElementById("ksPin");
  if (pin) pin.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.keyCode === 13) {
      e.preventDefault();
      kidSwitchNext();
    }
  });
  var layer = document.getElementById("kidSwitch");
  if (layer) layer.addEventListener("click", function (e) {
    if (e.target === layer) kidSwitchClose();
  });
  kidChipPaint();
})();
