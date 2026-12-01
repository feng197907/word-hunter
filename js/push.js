/* 每日成绩报告与微信推送：纯前端，走推送服务的 GET 接口 */

function pad2(n) {
  return n < 10 ? "0" + n : "" + n;
}

// 家长勾选了哪些题型计入每日目标
function dailyScopeText() {
  var parts = [];
  if (SCORE.dailyWord) parts.push("单词");
  if (SCORE.dailySentence) parts.push("句子");
  if (SCORE.dailyReading !== false) parts.push("阅读");
  if (!parts.length) return "还没选计入题型";
  if (parts.length === 1) return "只计" + parts[0];
  return parts.join("、") + "都计入";
}

// 错得最多的几个词，家长最关心的其实是这个
function topMissWords(n) {
  var list = [];
  var key;
  for (key in state.caught) {
    if (!Object.prototype.hasOwnProperty.call(state.caught, key)) continue;
    var rec = state.caught[key];
    if (rec && rec.misses > 0) list.push({ en: key, misses: rec.misses });
  }
  list.sort(function (a, b) {
    return b.misses - a.misses;
  });
  return list.slice(0, n || 3);
}

// 完成仪式和微信消息共用同一份成绩，保证孩子看到的和发出去的完全一致
function buildDailyReport() {
  var d = new Date();
  var lines = [];
  var items = taskItems();
  var taskNum = items.length;
  var taskDoneNum = taskDoneCount();
  var taskOk = taskNum > 0 && taskDoneNum >= taskNum;
  lines.push("日期：" + (d.getMonth() + 1) + "月" + d.getDate() + "日 " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()));
  lines.push("教材：" + (TEXTBOOKS[state.book] ? TEXTBOOKS[state.book].label : state.book));
  lines.push("");
  lines.push("今日练习：单词 " + state.dailyWords + " 个 · 句子 " + state.dailySentences + " 句" + (state.dailyRead ? " · 阅读 " + state.dailyRead + " 题" : ""));
  if (taskNum) {
    var wc = 0;
    var sc = 0;
    for (var t = 0; t < items.length; t += 1) {
      if (items[t].kind === "sentence") sc += 1;else wc += 1;
    }
    lines.push("今日任务：" + taskDoneNum + " / " + taskNum + " 题（" + wc + " 词 · " + sc + " 句）" + (taskOk ? " · 全部完成 ✅" : ""));
  } else {
    lines.push("目标进度：" + state.dailyCount + " / " + SCORE.dailyGoal + "（" + dailyScopeText() + "）");
  }
  lines.push("获得星星：+" + state.dailyStars + " ⭐（累计 " + state.stars + "）");
  lines.push("最高连击：" + state.dailyBest + " 连");
  if (state.dailyNew > 0) lines.push("新收服精灵：" + state.dailyNew + " 只");
  var miss = topMissWords(3);
  if (miss.length) {
    var parts = [];
    for (var i = 0; i < miss.length; i += 1) parts.push(miss[i].en + "（错 " + miss[i].misses + " 次）");
    lines.push("要多练：" + parts.join("、"));
  }
  lines.push("");
  lines.push(taskOk ? "—— 单词猎手 · 今日任务全部完成 ——" : "—— 单词猎手 · 孩子已完成今日目标 ——");
  return {
    title: taskOk ? "🎯 单词猎手 · 今日任务完成" : "🎯 单词猎手 · 今日目标达成",
    text: lines.join("\n")
  };
}

// 推送地址：两种通道都是 GET，方便用图片请求绕过跨域限制
function pushTargetUrl(title, text, override) {
  var cfg = override || PUSH;
  var key = String(cfg && cfg.key ? cfg.key : "").replace(/\s+/g, "");
  if (!key) return "";
  if (cfg.channel === "pushplus") {
    return "https://www.pushplus.plus/send?token=" + encodeURIComponent(key) + "&title=" + encodeURIComponent(title) + "&content=" + encodeURIComponent(text) + "&template=txt";
  }
  return "https://sctapi.ftqq.com/" + encodeURIComponent(key) + ".send?title=" + encodeURIComponent(title) + "&desp=" + encodeURIComponent(text);
}

// 跨域发 GET：优先 fetch(no-cors)，老 WebView 退回图片请求。
// 两种情况都读不到响应内容，所以只报"请求已发出"，是否送达请在微信里确认。
function sendPush(title, text, done, override) {
  var url = pushTargetUrl(title, text, override);
  if (!url) {
    if (done) done(false, "还没填推送密钥");
    return;
  }
  var settled = false;
  function finish(ok, info) {
    if (settled) return;
    settled = true;
    if (done) done(ok, info);
  }
  try {
    if (window.fetch) {
      window.fetch(url, { mode: "no-cors", cache: "no-store" }).then(function () {
        finish(true, "请求已发出");
      })["catch"](function () {
        finish(false, "网络不通，检查手机网络后重试");
      });
      setTimeout(function () {
        finish(true, "请求已发出");
      }, 6000);
      return;
    }
  } catch (e) {
    // 落到图片兜底
  }
  var img = new Image();
  img.onload = function () {
    finish(true, "请求已发出");
  };
  img.onerror = function () {
    finish(true, "请求已发出");
  };
  img.src = url;
  setTimeout(function () {
    finish(true, "请求已发出");
  }, 5000);
}

// 复制成绩：微信里没有剪贴板 API 就退回 textarea + execCommand
function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
    // 继续用兜底方案
  }
  try {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    var ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return !!ok;
  } catch (e) {
    return false;
  }
}
