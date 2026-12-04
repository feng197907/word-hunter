/* ---------- 记忆曲线：间隔复习与到期词 ----------
 * 借鉴 liuxiaoyan-action 的 memory_center.gd（到期词 / 独立回忆次数 / 跨天数 / 未来排期），
 * 但做两个针对 word-hunter 的改造：
 *
 * 1) 不新开存储键。所有字段寄生在图鉴记录 state.caught[key] 上（原有 times/lastRound/misses/skips）。
 *    好处很实际：caught 已经跟着 CAUGHT_KEY 按教材分册存、已经在 game.js 和 parent.js 的
 *    save() 白名单里、已经被账号同步打包。新开一个键就得在这 5 个地方各补一遍，
 *    漏一处就是「家长页存一下，复习计划全没了」。
 *
 * 2) 只做「排期 + 复习轮」，不碰任何战斗数值。
 *    到期词进的是一个独立的复习轮（复用错词特训的队列机制），
 *    不改 need / questions / enemyMax / 星星结算 —— 练词量和收益完全不变。
 *
 * 新增字段（全部可选，老存档懒迁移，见 memEnsure）：
 *   box      记忆等级 0-4（Leitner 盒子）。答对升一级，答错归零。
 *   due      下次到期日 "YYYY-M-D"（与 todayKey() 同格式，不补零）
 *   recall   独立回忆次数：不靠提示、不靠看答案，自己拼对的次数
 *   days     跨天数：这个词从第一次遇到算起跨了几天。和 recall 分开记，
 *            家长能看出「练了很多次但都挤在同一天」和「隔了好几天还记得」的区别，
 *            后者才是真的记住了
 *   lastDate 上次练这个词的日期，用来保证「同一天不重复排进队列」
 */

/* 盒子 → 间隔天数。刻意比标准 Anki 短：
 * 小学生一周只练几天，1/2/4/7/14 天正好覆盖「明天—周末—下周末」，
 * 拉到 30 天的词孩子早忘了，复习也没有「我居然还记得」的成就感。
 * box 4（14 天）算毕业，之后仍会到期，只是频率很低，等于长期保温。 */
var MEM_BOXES = [1, 2, 4, 7, 14];
var MEM_BOX_MAX = MEM_BOXES.length - 1;

/* 一轮复习最多几个词。
 * 原固定 10，低于默认每日目标 12：每天学 12 个新词、只复习 10 个，净积压 2 个/天，
 * 十天就是 20 个 —— 越积越不想点，复习计划会比孩子的耐心先崩。
 * 现在跟随家长设的每日目标（dailyGoal），下限 10（不低于原体验）、上限 20（不给孩子爬不完的山）。 */
var MEM_REVIEW_MIN = 10;
var MEM_REVIEW_CAP = 20;
function memReviewMax() {
  var goal = (typeof SCORE === "object" && SCORE && SCORE.dailyGoal) ? SCORE.dailyGoal : 12;
  var n = Math.round(goal);
  if (n < MEM_REVIEW_MIN) n = MEM_REVIEW_MIN;
  if (n > MEM_REVIEW_CAP) n = MEM_REVIEW_CAP;
  return n;
}

/* 排期显示天数：今天 + 未来 6 天 */
var MEM_SCHED_DAYS = 7;

/* ---------- 日期工具 ----------
 * 存档里的日期是 todayKey() 格式（2026-12-3，不补零），不能直接 new Date(str)：
 * iOS Safari 对非 ISO 字符串会返回 Invalid Date。这里手工拆。 */
function memParseKey(k) {
  var p = String(k || "").split("-");
  if (p.length !== 3) return null;
  var y = parseInt(p[0], 10);
  var m = parseInt(p[1], 10);
  var d = parseInt(p[2], 10);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}
function memKeyOf(date) {
  return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
}
function memToday() {
  return typeof todayKey === "function" ? todayKey() : memKeyOf(new Date());
}
function memAddDays(key, n) {
  var d = memParseKey(key);
  if (!d) d = new Date();
  d.setDate(d.getDate() + n);
  return memKeyOf(d);
}
/* 距今天几天：负数 = 已逾期，0 = 今天，正数 = 未来 */
function memDaysFromToday(key) {
  var d = memParseKey(key);
  if (!d) return 9999;
  var t = memParseKey(memToday());
  if (!t) return 9999;
  /* 用 UTC 正午对齐再取整，避开夏令时切换导致的 23/25 小时天 */
  var a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  var b = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  return Math.round((a - b) / 86400000);
}
/* 「已经过去多少天」：和上面方向相反，今天=0、昨天=1、未来=负数夹到 0。
   跨天数/逾期天数都用这个，避免又一次把符号写反（memDaysFromToday 的正数是未来，
   直接拿去当「过去几天」会得到负数，被 clamp 成 0 —— 这个 bug 在验收里出现过一次）。 */
function memDaysSince(key) {
  var n = -memDaysFromToday(key);
  return n > 0 ? n : 0;
}

/* 宽松查词：图鉴 key 是小写，词库里可能有 New York 这种大写词。
 * game.js 里有个 findWordIndexLoose 干同样的事，但它在 game.js，
 * 家长页不加载 game.js —— 这里自带一份，两个页面都能用。 */
function memFindWord(key) {
  var k = String(key || "");
  var i;
  if (typeof WORDS !== "undefined") {
    for (i = 0; i < WORDS.length; i += 1) {
      if (WORDS[i] && WORDS[i].en === k) return i;
    }
    for (i = 0; i < WORDS.length; i += 1) {
      if (WORDS[i] && String(WORDS[i].en).toLowerCase() === k.toLowerCase()) return i;
    }
  }
  return -1;
}

/* ---------- 老存档懒迁移 ----------
 * 已有存档的 caught 记录没有 box/due。第一次读到它时按 times 补一个合理起点：
 * 练过 3 次以上的算「记得住」，直接进 box 3（7 天后）；
 * 还欠着错的立刻到期（今天），让新机制第一天就有东西可复习。
 * 只在内存里补，不主动遍历写盘 —— 下次 save() 自然落盘。 */
function memEnsure(rec) {
  if (!rec || typeof rec !== "object") return rec;
  if (rec.due) return rec;
  var today = memToday();
  var t = rec.times || 0;
  var misses = rec.misses || 0;
  var box = t === 0 ? 0 : t === 1 ? 1 : t === 2 ? 2 : 3;
  if (box > MEM_BOX_MAX) box = MEM_BOX_MAX;
  rec.box = box;
  rec.recall = t;
  /* 老存档没有首次遇到日期，按上次练习日（没有就今天）起算。
     已有 firstDate 的（家长只重置了复习计划）要把 days 重算一遍而不是清零 ——
     跨天数是客观事实，重置排期不该把「这个词认识多久了」也抹掉。 */
  if (!rec.firstDate) rec.firstDate = rec.lastDate || today;
  rec.days = memDaysSince(rec.firstDate);
  if (misses > 0) {
    /* 欠着错的词今天就该复习，不等间隔 */
    rec.due = memToday();
  } else {
    rec.due = memAddDays(rec.lastDate || memToday(), MEM_BOXES[box]);
  }
  return rec;
}

/* 取（必要时补齐）某个词的图鉴记录 */
function memRec(key) {
  if (!key) return null;
  var rec = state.caught[key];
  if (!rec) {
    rec = { times: 0, lastRound: -20, misses: 0 };
    state.caught[key] = rec;
  }
  return memEnsure(rec);
}

/* ---------- 记账：练完一题调一次 ----------
 * correct      这题答对了吗
 * independent  是「独立回忆」吗：没看提示、没被摆出答案，自己拼/选出来的
 *
 * 只有独立回忆才升盒。看提示答对只维持当前等级不升不降，
 * 答错直接归零重排 —— 这是间隔复习有效的前提，否则「抄答案也能毕业」。
 * 这条约束和第 91 项（防刷分：提示不领奖）是同一个方向。 */
function memNote(key, correct, independent) {
  if (!key) return null;
  var rec = memRec(key);
  if (!rec) return null;
  var today = memToday();
  /* 首次遇到日期：只记一次，之后不再改。跨天数 = 今天 - 首次日期。 */
  if (!rec.firstDate) rec.firstDate = today;
  rec.days = memDaysSince(rec.firstDate);
  rec.lastDate = today;
  if (correct) {
    if (independent) {
      rec.recall = (rec.recall || 0) + 1;
      rec.box = Math.min(MEM_BOX_MAX, (rec.box || 0) + 1);
    }
  } else {
    rec.box = 0;
    /* 独立回忆次数清零重数：memory_center 也是这么做的，
     * 「连续答对 N 次」比「历史累计 N 次」更能说明记住了。
     * days 不清 —— 跨天数是客观事实，答错了不代表这个词昨天才遇到。 */
    rec.recall = 0;
  }
  rec.due = memAddDays(today, MEM_BOXES[rec.box || 0]);
  return rec;
}

/* 到期判定：due 在今天或更早，且今天还没练过。
 * 「今天练过就排除」是必须的 —— memNote 已经把 due 推到未来了，
 * 但看提示答对的那种（不升盒）due 可能还是今天，不排除就会在同一轮里死循环。 */
function memIsDue(rec, today) {
  if (!rec || !rec.due) return false;
  if (rec.lastDate === today) return false;
  return memDaysFromToday(rec.due) <= 0;
}

/* ---------- 到期词清单 ----------
 * 排序：逾期最久的先来 → 盒子最低的先来 → 字典序兜底（保证同输入同输出，便于验收） */
function memDueList(limit) {
  var out = [];
  var today = memToday();
  for (var key in state.caught) {
    if (!state.caught.hasOwnProperty(key)) continue;
    var rec = memEnsure(state.caught[key]);
    if (!rec || !memIsDue(rec, today)) continue;
    var idx = memFindWord(key);
    if (idx < 0) continue; // 词已被家长从词库删掉，排上来也没法练
    out.push({
      en: key,
      show: WORDS[idx].en,
      idx: idx,
      zh: WORDS[idx].zh,
      emoji: WORDS[idx].emoji,
      box: rec.box || 0,
      recall: rec.recall || 0,
      days: rec.days || 0,
      overdue: -memDaysFromToday(rec.due) // >0 表示逾期天数
    });
  }
  out.sort(function (a, b) {
    if (b.overdue !== a.overdue) return b.overdue - a.overdue;
    if (a.box !== b.box) return a.box - b.box;
    if (a.recall !== b.recall) return a.recall - b.recall;
    return a.en < b.en ? -1 : a.en > b.en ? 1 : 0;
  });
  return limit ? out.slice(0, limit) : out;
}

/* ---------- 未来 N 天排期 ----------
 * 返回 [{ key, label, n }]，index 0 是今天。逾期的词一律并进「今天」。
 * 只统计还在词库里的词，删掉的不占格子。 */
function memSchedule(days) {
  var n = days || MEM_SCHED_DAYS;
  var today = memToday();
  var out = [];
  var i;
  for (i = 0; i < n; i += 1) {
    out.push({
      key: memAddDays(today, i),
      offset: i,
      label: memDayLabel(i),
      n: 0
    });
  }
  for (var key in state.caught) {
    if (!state.caught.hasOwnProperty(key)) continue;
    var rec = memEnsure(state.caught[key]);
    if (!rec || !rec.due) continue;
    if (memFindWord(key) < 0) continue;
    if (rec.lastDate === today) continue; // 今天练过的不再排
    var d = memDaysFromToday(rec.due);
    if (d < 0) d = 0; // 逾期并进今天
    if (d >= n) continue;
    out[d].n += 1;
  }
  return out;
}

/* 排期格子的表头：今天 / 明天 / 周三 … */
function memDayLabel(offset) {
  if (offset === 0) return "今天";
  if (offset === 1) return "明天";
  var d = memParseKey(memAddDays(memToday(), offset));
  if (!d) return "";
  var wk = ["日", "一", "二", "三", "四", "五", "六"];
  return "周" + wk[d.getDay()];
}

/* ---------- 统计（家长页要用） ---------- */
function memDueCount() {
  return memDueList(0).length;
}
/* 已毕业的词（box 到顶）占已收服词的比例，家长一眼看出「记住了多少」 */
function memMasteredCount() {
  var n = 0;
  for (var key in state.caught) {
    if (!state.caught.hasOwnProperty(key)) continue;
    var rec = state.caught[key];
    if (!rec || !(rec.times > 0)) continue;
    if ((rec.box || 0) >= MEM_BOX_MAX) n += 1;
  }
  return n;
}

/* ---------- 复习轮 ----------
 * 复用错词特训的队列机制（state.drillMode + drillQueue），只用 drillKind 区分来源，
 * 这样出题、跳过、结算那一整套逻辑不用抄第二份。 */
function startMemReview() {
  var list = memDueList(memReviewMax());
  if (!list.length) {
    toast("今天没有该复习的词，都记牢啦 ✨", "good");
    return;
  }
  /* 复习轮和今日任务不能同时跑，两套队列会抢同一道题 */
  if (state.taskMode) {
    state.taskMode = false;
    state.taskQueue = [];
  }
  if (state.mode === "reading") {
    state.mode = "word";
    try {
      localStorage.setItem(MODE_KEY, "word");
    } catch (e) {/* 忽略 */}
  }
  var keys = [];
  for (var i = 0; i < list.length; i += 1) keys.push(list[i].en);
  state.drillMode = true;
  state.drillKind = "memory";
  state.drillQueue = shuffle(keys);
  state.drillTotal = keys.length;
  state.drillDone = 0;
  state.skipWarmup = true;
  state.round = 0;
  state.combo = 0;
  save();
  newRound();
  /* 复习入口在「复习」页，题目渲染在练习页的答题卡上 —— 必须把人带过去 */
  if (window.whShowTab) window.whShowTab("practice");
  var rest = memDueCount() - keys.length;
  toast(rest > 0
    ? "📅 到期复习：先练这 " + keys.length + " 个，还有 " + rest + " 个排在后面"
    : "📅 到期复习：这 " + keys.length + " 个词该温一遍了", "good");
}

/* 复习轮完成奖励。和错词特训的 DRILL_BONUS 同量级但略高：
 * 到期词是「隔了几天还记得」，比当场改错更难，值得多给一点。 */
var MEM_REVIEW_BONUS = 4;

/* ---------- UI ----------
 * 判空保护：家长页也会加载这个文件，但没有这些 DOM，直接 return 不报错。 */
function renderMemory() {
  var box = document.getElementById("memPanel");
  if (!box) return;
  var due = memDueList(0);
  var sched = memSchedule(MEM_SCHED_DAYS);
  var sub = document.getElementById("memCount");
  if (sub) {
    var cap = memReviewMax();
    if (!due.length) {
      sub.textContent = "没有到期的词";
    } else if (due.length > cap) {
      /* 到期量超过一轮能吃下的量：把「总共欠多少 / 今天先练多少」都说清楚，
       * 孩子看到的是「今天有事做且有终点」，不是「永远还不完的债」。 */
      sub.textContent = "有 " + due.length + " 个词到期 · 今天先练 " + cap + " 个";
    } else {
      sub.textContent = due[0].overdue > 0 ? "有 " + due.length + " 个词到期了" : "今天有 " + due.length + " 个词要复习";
    }
  }
  box.innerHTML = "";

  /* 排期条：未来 7 天各有多少词到期，让孩子看见「复习是有节奏的，不是随时会被考」 */
  var peak = 1;
  var i;
  for (i = 0; i < sched.length; i += 1) if (sched[i].n > peak) peak = sched[i].n;
  var schedBox = document.createElement("div");
  schedBox.className = "mem-sched";
  schedBox.setAttribute("role", "list");
  for (i = 0; i < sched.length; i += 1) {
    var col = document.createElement("div");
    col.className = "mem-scol" + (i === 0 ? " now" : "");
    col.setAttribute("role", "listitem");
    var bar = document.createElement("span");
    bar.className = "mem-bar";
    var h = sched[i].n ? Math.max(12, Math.round(sched[i].n / peak * 100)) : 4;
    bar.style.height = h + "%";
    var num = document.createElement("b");
    num.className = "mem-num";
    num.textContent = sched[i].n ? String(sched[i].n) : "";
    var lab = document.createElement("small");
    lab.textContent = sched[i].label;
    var track = document.createElement("span");
    track.className = "mem-track";
    track.appendChild(num);
    track.appendChild(bar);
    col.appendChild(track);
    col.appendChild(lab);
    col.title = sched[i].label + "有 " + sched[i].n + " 个词到期";
    schedBox.appendChild(col);
  }
  box.appendChild(schedBox);

  /* 到期词列表 */
  var list = due.slice(0, memReviewMax());
  if (!list.length) {
    var empty = document.createElement("div");
    empty.className = "wrong-empty";
    empty.textContent = "答对的词会自动排进复习计划：明天、后天、四天后、一周后各温一遍，记住了就升一级，间隔越拉越长。";
    box.appendChild(empty);
  } else {
    var ul = document.createElement("div");
    ul.className = "mem-list";
    list.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "mem-row";
      var face = document.createElement("span");
      face.className = "wr-face";
      face.innerHTML = spriteHtml(item.en, item.emoji);
      var word = document.createElement("span");
      word.className = "wr-word";
      var en = document.createElement("b");
      en.textContent = item.show || item.en;
      word.appendChild(en);
      if (item.zh) {
        var zh = document.createElement("i");
        zh.textContent = item.zh;
        word.appendChild(zh);
      }
      /* 盒子等级：用点阵显示记忆强度，孩子看得懂「亮了几个格」 */
      var lv = document.createElement("span");
      lv.className = "mem-lv";
      for (var d = 0; d < MEM_BOX_MAX; d += 1) {
        var dot = document.createElement("i");
        if (d < item.box) dot.className = "on";
        lv.appendChild(dot);
      }
      lv.title = "记忆等级 " + item.box + " / " + MEM_BOX_MAX
        + " · 独立回忆 " + item.recall + " 次"
        + (item.days ? " · 认识 " + item.days + " 天了" : "");
      var tag = document.createElement("span");
      tag.className = "mem-due" + (item.overdue > 0 ? " late" : "");
      tag.textContent = item.overdue > 1
        ? "逾期 " + item.overdue + " 天"
        : item.overdue === 1 ? "昨天到期" : "今天到期";
      var play = document.createElement("button");
      play.className = "wr-play";
      play.type = "button";
      play.textContent = "🔊";
      play.title = "听一听 " + (item.show || item.en);
      play.addEventListener("click", function (w) {
        return function () { speak(w); };
      }(item.show || item.en));
      row.appendChild(face);
      row.appendChild(word);
      row.appendChild(lv);
      row.appendChild(tag);
      row.appendChild(play);
      ul.appendChild(row);
    });
    box.appendChild(ul);
    if (due.length > list.length) {
      var more = document.createElement("div");
      more.className = "wr-tip mem-more";
      more.textContent = "另有 " + (due.length - list.length) + " 个到期词排在后面，练完这一轮明天接着来";
      box.appendChild(more);
    }
  }

  /* 底部按钮 */
  var foot = document.createElement("div");
  foot.className = "wr-foot";
  if (state.drillMode && state.drillKind === "memory") {
    var tip = document.createElement("span");
    tip.className = "wr-tip";
    tip.textContent = "复习进行中 · 还剩 " + state.drillQueue.length + " 个";
    var quit = document.createElement("button");
    quit.className = "tiny-btn";
    quit.type = "button";
    quit.textContent = "⏸️ 退出复习";
    quit.addEventListener("click", exitDrill);
    foot.appendChild(tip);
    foot.appendChild(quit);
  } else if (list.length) {
    var go = document.createElement("button");
    go.className = "tiny-btn mem-go";
    go.type = "button";
    go.disabled = !!state.drillMode;
    go.textContent = "📅 复习这 " + list.length + " 个";
    if (state.drillMode) go.title = "错词特训进行中，练完再复习";
    go.addEventListener("click", startMemReview);
    foot.appendChild(go);
  }
  if (foot.childNodes.length) box.appendChild(foot);

  /* 到期数变了，顶部 banner 的按钮文案也得跟着变（「先复习 8 个」→「先复习 5 个」）。
     挂在 renderMemory 里，等于跟着错词榜一起在每次作答后刷新，不用再改 5 处调用点。
     家长页没有这个函数，靠 typeof 挡掉。 */
  if (typeof renderTaskBanner === "function") renderTaskBanner();
}
