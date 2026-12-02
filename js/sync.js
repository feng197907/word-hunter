/* 云同步：整份存档自动同步到自己的服务器。
   换浏览器 / 换设备时只要打开同一条"同步链接"（地址栏带 ?s=码），
   打开即接管，不用再手动导出、粘贴存档码。 */

var SYNC_KEY = "wordHunter_sync_v1";
var SYNC_CODE_RE = /^[a-z0-9]{8,24}$/;
var SYNC = { code: "", at: 0, lastOk: 0, lastErr: "", on: true };
var SYNC_TIMER = 0;
var SYNC_RUNNING = false;
var SYNC_READY = false;
var SYNC_BOOTED = false;   // boot 之前一律不碰网络，避免启动时的保存把时间戳刷成"本地最新"
var SYNC_PULLING = false;
var SYNC_DIRTY = false;

/* localStorage 在隐私模式 / 部分 WebView 里会直接抛错，先探一下 */
function syncStorageOk() {
  try {
    localStorage.setItem("__wh_probe__", "1");
    localStorage.removeItem("__wh_probe__");
    return true;
  } catch (e) {
    return false;
  }
}

function syncLoad() {
  try {
    var raw = localStorage.getItem(SYNC_KEY);
    if (!raw) return;
    var d = JSON.parse(raw);
    if (!d || _typeof(d) !== "object") return;
    if (typeof d.code === "string" && SYNC_CODE_RE.test(d.code)) SYNC.code = d.code;
    if (typeof d.at === "number") SYNC.at = d.at;
    if (typeof d.lastOk === "number") SYNC.lastOk = d.lastOk;
    if (d.on === false) SYNC.on = false;
  } catch (e) {/* 坏数据当没有 */}
}

function syncSave() {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify({ code: SYNC.code, at: SYNC.at, lastOk: SYNC.lastOk, on: SYNC.on }));
  } catch (e) {/* 存不了就算了，不影响游戏 */}
}

/* file:// 双击打开时没有同源后端，直接不启用，避免每次保存都请求失败 */
function syncHttp() {
  return location.protocol === "http:" || location.protocol === "https:";
}

function syncUrl() {
  try {
    return new URL("api/sync", location.href).toString();
  } catch (e) {
    return "api/sync";
  }
}

function syncMakeCode() {
  var abc = "0123456789abcdefghijklmnopqrstuvwxyz";
  var s = "";
  for (var i = 0; i < 12; i += 1) s += abc.charAt(Math.floor(Math.random() * abc.length));
  return s;
}

/* 整份快照：localStorage 里所有 wordHunter_ 开头的键（同步元信息本身除外） */
function syncCollect() {
  var data = {};
  try {
    for (var i = 0; i < localStorage.length; i += 1) {
      var k = localStorage.key(i);
      if (!k || k.indexOf("wordHunter_") !== 0 || k === SYNC_KEY) continue;
      data[k] = localStorage.getItem(k);
    }
  } catch (e) {/* 读不到就当空 */}
  return data;
}

function syncXhr(method, url, body, ok, fail) {
  var settled = false;
  function finish(fn, arg) {
    if (settled) return;
    settled = true;
    fn(arg);
  }
  try {
    var x = new XMLHttpRequest();
    x.open(method, url, true);
    x.timeout = 9000;
    if (body) x.setRequestHeader("Content-Type", "application/json");
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      if (x.status >= 200 && x.status < 300) finish(ok, x.responseText);
      else finish(fail, "服务返回 " + x.status);
    };
    x.ontimeout = function () {
      finish(fail, "连接超时");
    };
    x.onerror = function () {
      finish(fail, "网络不通");
    };
    x.send(body || null);
  } catch (e) {
    finish(fail, "发不出去");
  }
}

/* 拉远端；远端比本地新就整份覆盖并刷新，否则把本地推上去 */
function syncPull(cb) {
  if (!SYNC.code) {
    if (cb) cb();
    return;
  }
  SYNC_PULLING = true;
  function done() {
    SYNC_PULLING = false;
    if (SYNC_DIRTY) {
      SYNC_DIRTY = false;
      syncTouch();
    }
    if (cb) cb();
  }
  var url = syncUrl() + "?code=" + encodeURIComponent(SYNC.code) + "&t=" + Date.now();
  syncXhr("GET", url, null, function (txt) {
    var res = null;
    try {
      res = JSON.parse(txt);
    } catch (e) {}
    // 只认明确的失败；老版本接口直接吐快照、没有 ok 字段，也要能读
    if (!res || res.ok === false) {
      SYNC.lastErr = "拉取失败";
      syncPaint();
      done();
      return;
    }
    if (res.empty || !res.data) {
      // 云端还没有这份存档：把本机的推上去（没有进度就不会推）
      SYNC_PULLING = false;
      syncPush();
      done();
      return;
    }
    if ((res.at || 0) > SYNC.at + 1500) {
      // 云端更新：整份接管，syncApply 内部会刷新页面
      syncApply(res);
      return;
    }
    SYNC_PULLING = false;
    syncPush();
    done();
  }, function (msg) {
    SYNC.lastErr = msg;
    syncPaint();
    done();
  });
}

/* 把远端快照整个写回本地，然后刷新页面让内存状态重建 */
function syncApply(res) {
  try {
    for (var k in res.data) {
      if (!Object.prototype.hasOwnProperty.call(res.data, k)) continue;
      localStorage.setItem(k, res.data[k]);
    }
    SYNC.at = res.at || 0;
    SYNC.lastOk = Date.now();
    SYNC.lastErr = "";
    syncSave();
  } catch (e) {
    SYNC.lastErr = "本机存储写不进去";
    syncPaint();
    return;
  }
  // 刷新后 load() 会读到刚写进去的存档
  try {
    location.reload();
  } catch (e) {}
}

function syncPush(manual) {
  if (!SYNC_READY || !SYNC.on || !SYNC.code) return;
  if (SYNC_RUNNING) {
    // 正在推的时候又存了一次，等这次结束再补一遍
    SYNC.pending = true;
    return;
  }
  var data = syncCollect();
  // 一条进度都没有时不推，否则新浏览器一打开就把别人的存档抹成空
  if (!data[STORAGE_KEY]) return;
  SYNC_RUNNING = true;
  var at = Date.now();
  var body = JSON.stringify({ code: SYNC.code, at: at, data: data });
  function finish(ok, msg) {
    SYNC_RUNNING = false;
    if (ok) {
      SYNC.at = at;
      SYNC.lastOk = at;
      SYNC.lastErr = "";
    } else {
      SYNC.lastErr = msg;
    }
    syncSave();
    syncPaint();
    if (ok && manual) toast("已同步到云端", "good");
    if (!ok && manual) toast("同步失败：" + msg, "oops");
    if (SYNC.pending) {
      SYNC.pending = false;
      setTimeout(function () {
        syncPush();
      }, 600);
    }
  }
  syncXhr("POST", syncUrl(), body, function () {
    finish(true, "");
  }, function (msg) {
    finish(false, msg);
  });
}

/* 存档一变就排一次推送，2.5 秒内的连续保存合并成一次。
   at 在这里就更新成本机最后改动时间：即使推送失败（离线），下次和云端比对时
   也不会被一份更旧的存档盖掉。 */
function syncTouch() {
  if (!syncHttp() || !SYNC.on) return;
  // 还没启动完 / 正在拉远端：先记下"有改动"，等这轮结束再推
  if (!SYNC_BOOTED || SYNC_PULLING) {
    SYNC_DIRTY = true;
    return;
  }
  if (!SYNC.code) syncEnsureCode();
  if (!SYNC.code) return;
  SYNC.at = Date.now();
  syncSave();
  if (SYNC_TIMER) clearTimeout(SYNC_TIMER);
  SYNC_TIMER = setTimeout(function () {
    SYNC_TIMER = 0;
    syncPush();
  }, 2500);
}

function syncEnsureCode() {
  if (SYNC.code) return SYNC.code;
  SYNC.code = syncMakeCode();
  syncSave();
  syncWriteUrl();
  return SYNC.code;
}

/* 把 ?s=码 补进地址栏，家长复制这条链接到别的浏览器就能接管 */
function syncWriteUrl() {
  if (!SYNC.code || !window.history || !history.replaceState) return;
  try {
    var u = new URL(location.href);
    if (u.searchParams.get("s") === SYNC.code) return;
    u.searchParams.set("s", SYNC.code);
    history.replaceState(null, "", u.toString());
  } catch (e) {/* 某些壳里 replaceState 会抛，忽略 */}
}

function syncUrlCode() {
  var code = "";
  try {
    var u = new URL(location.href);
    code = u.searchParams.get("s") || "";
  } catch (e) {}
  if (!code) {
    var m = /[?&#]s=([a-z0-9]{8,24})/i.exec(location.href);
    if (m) code = m[1].toLowerCase();
  }
  return SYNC_CODE_RE.test(code) ? code : "";
}

function syncShareLink() {
  var base = location.href;
  if (!SYNC.code) return base;
  try {
    var u = new URL(base);
    u.searchParams.set("s", SYNC.code);
    return u.toString();
  } catch (e) {
    return base;
  }
}

function syncAgo(ts) {
  if (!ts) return "还没同步过";
  var d = Math.floor((Date.now() - ts) / 1000);
  if (d < 20) return "刚刚同步";
  if (d < 60) return d + " 秒前同步";
  if (d < 3600) return Math.floor(d / 60) + " 分钟前同步";
  if (d < 86400) return Math.floor(d / 3600) + " 小时前同步";
  return Math.floor(d / 86400) + " 天前同步";
}

/* 面板里的状态文字 */
function syncStatusText() {
  if (!syncHttp()) return "本地文件打开，云同步不可用（用网址打开才生效）";
  if (!SYNC.on) return "已暂停自动同步";
  if (!SYNC.code) return "还没有同步码，做题后自动生成";
  if (SYNC.lastErr) return "上次没成：" + SYNC.lastErr + "（会自动重试）";
  return "已开启 · " + syncAgo(SYNC.lastOk || SYNC.at);
}

/* 清空本机数据、改用另一条同步码接管 */
function syncAdopt(code) {
  var c = String(code || "").trim().toLowerCase();
  if (!SYNC_CODE_RE.test(c)) {
    toast("同步码是 8-24 位小写字母或数字", "oops");
    return false;
  }
  SYNC.code = c;
  SYNC.at = 0;
  SYNC.on = true;
  syncSave();
  syncWriteUrl();
  syncPull(function () {
    if (!SYNC.lastErr) toast("正在同步…", "good");
  });
  return true;
}

/* 首次进入：URL 带码 → 拉；本地有码 → 拉；都没有 → 造一个等着 */
function syncBoot() {
  if (!syncHttp() || !syncStorageOk()) return;
  syncLoad();
  var hasLocal = false;
  try {
    hasLocal = !!localStorage.getItem(STORAGE_KEY);
  } catch (e) {/* 读不到当没有 */}
  var fromUrl = syncUrlCode();
  if (fromUrl) {
    SYNC.code = fromUrl;
    syncSave();
  } else if (!SYNC.code) {
    // 生成码并补进地址栏；真有进度了才推，避免空档覆盖别人的存档
    syncEnsureCode();
  } else {
    // 本地已有码但地址栏没有：补回去，家长复制地址栏就是在复制同步链接
    syncWriteUrl();
  }
  SYNC_BOOTED = true;
  SYNC_READY = true;
  // 本机用过或这次是从同步链接进来的，才值得去云端比一次
  if (SYNC.code && (fromUrl || hasLocal)) syncPull();
  if (SYNC_DIRTY) {
    SYNC_DIRTY = false;
    syncTouch();
  }
}

/* 页面隐藏时把待推送的保存立刻发出去，别等 2.5 秒 */
function syncFlush() {
  if (SYNC_TIMER) {
    clearTimeout(SYNC_TIMER);
    SYNC_TIMER = 0;
    syncPush();
  }
}

/* 面板上的状态渲染，ui.js 里调用 */
function syncPaint() {
  var el = document.getElementById("syncStatus");
  if (el) el.textContent = syncStatusText();
  var codeEl = document.getElementById("syncCode");
  if (codeEl) codeEl.textContent = SYNC.code || "—";
  var linkEl = document.getElementById("syncLink");
  if (linkEl) linkEl.value = SYNC.code ? syncShareLink() : "";
  var sw = document.getElementById("syncToggle");
  if (sw) sw.textContent = SYNC.on ? "暂停同步" : "恢复同步";
}

/* 存档散落在多个键上（进度、词库、句型、任务、积分、奖品、家长设置…），
   逐个函数挂太容易漏，这里直接监听所有写入：只要是 wordHunter_ 开头的键变了
   就排一次同步。挂不上（个别老 WebView 不让改 localStorage 方法）也不影响游戏，
   孩子进度仍由 save() 里那次显式调用兜住。 */
(function () {
  try {
    if (!window.localStorage || !localStorage.setItem) return;
    var raw = localStorage.setItem;
    if (raw.__whWrapped) return;
    var wrapped = function (k, v) {
      raw.call(localStorage, k, v);
      try {
        if (String(k).indexOf("wordHunter_") === 0 && k !== SYNC_KEY && typeof syncTouch === "function") syncTouch();
      } catch (e) {/* 忽略 */}
    };
    wrapped.__whWrapped = true;
    localStorage.setItem = wrapped;
  } catch (e) {/* 不支持就算了 */}
})();
