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
var ACCT = {
  token: "", user: "", at: 0,
  lastOk: 0, lastErr: "",
  booted: false,     // 认证通过之前不推存档，避免把账号里的进度刷成空
  pulling: false,
  running: false,
  dirty: false,
  pending: false,
  mode: "login"
};
var ACCT_TIMER = 0;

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
    ACCT.booted = true;
    acctSetBusy(false);
    acctHideGate();
    acctPaint();
    toast(isReg ? "账号建好了，进度从这里开始记" : "欢迎回来，" + ACCT.user, "good");
    acctPull();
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
  acctShowGate("login");
  toast("已退出账号，进度留在账号里", "good");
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
    var raw = res && res.data && res.data[STORAGE_KEY];
    if (!raw) return 0;
    return Number(JSON.parse(raw).savedAt) || 0;
  } catch (e) {
    return 0;
  }
}

function acctCollect() {
  var data = {};
  try {
    for (var i = 0; i < localStorage.length; i += 1) {
      var k = localStorage.key(i);
      if (!k || k.indexOf("wordHunter_") !== 0) continue;
      if (k === ACCT_BACKUP_KEY) continue;
      data[k] = localStorage.getItem(k);
    }
  } catch (e) {/* 读不到就当空 */}
  return data;
}

function acctPull(cb) {
  if (!ACCT.token) {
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
  var url = acctUrl("save") + "?token=" + encodeURIComponent(ACCT.token) + "&t=" + Date.now();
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
    if (backup[STORAGE_KEY]) localStorage.setItem(ACCT_BACKUP_KEY, JSON.stringify(backup));
  } catch (e) {/* 留不了底也继续，别卡住登录 */}
  try {
    for (var k in res.data) {
      if (!Object.prototype.hasOwnProperty.call(res.data, k)) continue;
      localStorage.setItem(k, res.data[k]);
    }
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
  if (!ACCT.booted || !ACCT.token) return;
  if (ACCT.running) {
    ACCT.pending = true;
    return;
  }
  var data = acctCollect();
  // 一条进度都没有时不推：新设备刚登录就把账号里的存档抹成空
  if (!data[STORAGE_KEY]) return;
  ACCT.running = true;
  var at = Date.now();
  var body = JSON.stringify({ token: ACCT.token, at: at, data: data });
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
  if (!ACCT_TIMER || !ACCT.token || !ACCT.booted) return;
  clearTimeout(ACCT_TIMER);
  ACCT_TIMER = 0;
  var data = acctCollect();
  if (!data[STORAGE_KEY]) return;
  var body = JSON.stringify({ token: ACCT.token, at: Date.now(), data: data });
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
}

function acctShowGate(mode) {
  ACCT.mode = mode === "register" ? "register" : "login";
  var gate = document.getElementById("acctGate");
  if (!gate) return;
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
    acctShowGate("login");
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
    ACCT.booted = true;
    acctHideGate();
    acctPaint();
    acctPull();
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
