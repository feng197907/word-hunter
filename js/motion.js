/* Apple 流体交互层 · 行为部分（ES5，老微信 WebView 也要能跑）
 *
 * 三件事：
 *  1) 让 iOS 上的按下态生效。Safari 只有页面里存在 touchstart 监听时才给 :active，
 *     否则孩子按下去到松手，按钮一点变化都没有——这是"点了没反应"的来源之一。
 *  2) 弹层打开时加 is-open（触发生长动画），把点击位置写进 transform-origin，
 *     让弹窗从手指点的那个位置长出来，而不是凭空出现在屏幕中央。
 *  3) 触屏上的确认类弹层可下拉关闭：1:1 跟手、向上是橡皮筋、松手看速度决定去留。
 *     位移由手指直接写 transform，不排队等动画——这是"可打断"的前提。
 */
(function () {
  var doc = document;
  var MOBILE_Q = "(max-width: 640px)";

  /* 1) 一次空监听，换来 iOS 的 :active */
  try {
    doc.addEventListener("touchstart", function () {}, { passive: true });
  } catch (e) {
    doc.addEventListener("touchstart", function () {}, false);
  }

  var REDUCE = false;
  try {
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    REDUCE = !!mq.matches;
    if (mq.addEventListener) mq.addEventListener("change", function (ev) { REDUCE = !!ev.matches; });
    else if (mq.addListener) mq.addListener(function (ev) { REDUCE = !!ev.matches; });
  } catch (e) { }

  function isMobile() {
    try { return window.matchMedia(MOBILE_Q).matches; } catch (e) { return window.innerWidth <= 640; }
  }

  /* 点击位置：换算到卡片自己的坐标系，再去写 transform-origin。
     400ms 之前的老点击不算——否则弹窗会从一个莫名其妙的方向长出来。 */
  var tap = { x: 0, y: 0, t: 0 };
  doc.addEventListener("click", function (e) {
    tap.x = e.clientX || 0;
    tap.y = e.clientY || 0;
    tap.t = Date.now();
  }, true);

  function setOrigin(card) {
    if (!card || isMobile()) return;
    if (!tap.t || Date.now() - tap.t > 400) return;
    var r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var inside = tap.x >= r.left && tap.x <= r.right && tap.y >= r.top && tap.y <= r.bottom;
    if (!inside) {
      /* 触发点在卡片外面（比如顶栏的「切换」胶囊）：从卡片上沿中央长出来。
         直接钳到边缘会变成"从左上角弹开"，比不做还怪 */
      card.style.setProperty("--ox", "50%");
      card.style.setProperty("--oy", "0%");
      return;
    }
    card.style.setProperty("--ox", (tap.x - r.left) + "px");
    card.style.setProperty("--oy", (tap.y - r.top) + "px");
  }

  /* 手指落在表单 / 按钮上时不接管手势，否则点输入框会变成拖抽屉 */
  var CONTROL = { INPUT: 1, TEXTAREA: 1, SELECT: 1, BUTTON: 1, A: 1, LABEL: 1, OPTION: 1 };
  function inControl(node, stop) {
    var n = node;
    while (n && n !== stop) {
      if (CONTROL[n.tagName]) return true;
      if (n.getAttribute && n.getAttribute("role") === "button") return true;
      n = n.parentNode;
    }
    return false;
  }

  function bindDrag(layer, card, dismissSel) {
    var startY = 0, lastY = 0, lastT = 0, dy = 0, active = false, vy = 0;

    function onStart(e) {
      if (REDUCE || !isMobile()) return;
      if (!e.touches || e.touches.length !== 1) return;
      if (inControl(e.target, card)) return;
      if (card.scrollTop > 0) return;            // 内容已经滚下去了，先把滚动还给内容
      var t = e.touches[0];
      active = true;
      dy = 0;
      startY = lastY = t.clientY;
      lastT = Date.now();
      vy = 0;
      card.classList.add("is-dragging");
      card.classList.add("sheet-settled");       // 停掉入场动画，之后的位移归手指
    }

    function onMove(e) {
      if (!active) return;
      var t = e.touches[0];
      var raw = t.clientY - startY;
      var now = Date.now();
      if (now > lastT) {
        vy = (t.clientY - lastY) / (now - lastT);  // px/ms，松手时的瞬时速度
        lastY = t.clientY;
        lastT = now;
      }
      if (raw < 0) {
        /* 向上是橡皮筋：越拉越沉、最多 28px。硬顶住会让人以为卡死，
           按比例衰减才像"有边界的弹性" */
        dy = -Math.min(28, Math.pow(-raw, 0.72) * 2.4);
      } else {
        dy = raw;
      }
      card.style.transform = "translate3d(0," + dy + "px,0)";
      var h = card.offsetHeight || 1;
      layer.style.setProperty("--scrim", String(Math.max(0.12, 1 - Math.max(dy, 0) / h)));
      if (raw > 6 && e.cancelable) e.preventDefault();
    }

    function settleBack() {
      card.style.transition = "transform 520ms " + readSpring(card);
      card.style.transform = "translate3d(0,0,0)";
      layer.style.setProperty("--scrim", "1");
      setTimeout(function () {
        card.style.transition = "";
        card.style.transform = "";
      }, 560);
    }

    function onEnd() {
      if (!active) return;
      active = false;
      card.classList.remove("is-dragging");
      var h = card.offsetHeight || 1;
      var fling = vy > 0.55;                      // 快速下甩：距离不够也认，跟手才算流畅
      if (dy > h * 0.28 || fling) {
        card.style.transition = "transform 240ms cubic-bezier(.32,.72,0,1)";
        card.style.transform = "translate3d(0," + (h + 48) + "px,0)";
        layer.style.setProperty("--scrim", "0");
        setTimeout(function () {
          card.style.transition = "";
          card.style.transform = "";
          close();
        }, 200);
        return;
      }
      settleBack();
    }

    function close() {
      var btn = dismissSel ? doc.querySelector(dismissSel) : null;
      if (btn) { btn.click(); return; }
      layer.hidden = true;
    }

    card.addEventListener("touchstart", onStart, { passive: true });
    card.addEventListener("touchmove", onMove, { passive: false });
    card.addEventListener("touchend", onEnd);
    card.addEventListener("touchcancel", onEnd);
  }

  /* 从 CSS 里取回弹簧曲线，取不到就用等效的贝塞尔——不把曲线写死在 JS 里，
     否则 CSS 与 JS 两套手感会对不上 */
  function readSpring(card) {
    try {
      var v = getComputedStyle(card).getPropertyValue("--spring-sheet");
      v = v && v.trim();
      if (v) return v;
    } catch (e) { }
    return "cubic-bezier(.2,1.12,.35,1)";
  }

  var LAYERS = [
    { sel: "#moreSheet", card: ".more-card", dismiss: "#moreClose", drag: true },
    { sel: "#kidSwitch", card: ".acct-card", dismiss: "#ksCancel", drag: true },
    { sel: "#childDel", card: ".acct-card", dismiss: "#childDelCancel", drag: true },
    { sel: "#childRename", card: ".acct-card", dismiss: "#childRenameCancel", drag: true },
    { sel: "#wordModal", card: ".modal-box", dismiss: "#closeModal" },
    { sel: "#sentenceModal", card: ".modal-box", dismiss: "#closeSentenceModal" },
    { sel: "#battleResult", card: ".result-card" },
    { sel: "#battleRest", card: ".result-card" },
    { sel: "#dailyDone", card: ".daily-card" },
    { sel: "#acctGate", card: ".acct-card" },
    { sel: "#childGate", card: ".acct-card" }
  ];

  function onOpen(layer, card) {
    layer.classList.add("is-open");
    card.classList.remove("is-dragging");
    card.classList.remove("sheet-settled");
    card.style.transition = "";
    card.style.transform = "";
    layer.style.setProperty("--scrim", "1");
    setOrigin(card);
  }

  function onClose(layer, card) {
    layer.classList.remove("is-open");
    card.classList.remove("is-dragging");
    card.classList.remove("sheet-settled");
    card.style.transition = "";
    card.style.transform = "";
    layer.style.setProperty("--scrim", "1");
  }

  function watch(item) {
    var layer = doc.querySelector(item.sel);
    if (!layer) return;
    var card = layer.querySelector(item.card);
    if (!card) return;
    if (item.drag) bindDrag(layer, card, item.dismiss);
    var wasOpen = !layer.hidden;
    if (wasOpen) onOpen(layer, card);
    if (!window.MutationObserver) return;
    new MutationObserver(function () {
      var open = !layer.hidden;
      if (open === wasOpen) return;
      wasOpen = open;
      if (open) onOpen(layer, card);
      else onClose(layer, card);
    }).observe(layer, { attributes: true, attributeFilter: ["hidden"] });
  }

  for (var i = 0; i < LAYERS.length; i += 1) watch(LAYERS[i]);

  /* Esc 关最上面那层：桌面端用键盘的人会下意识按它 */
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.keyCode !== 27) return;
    for (var j = LAYERS.length - 1; j >= 0; j -= 1) {
      var layer = doc.querySelector(LAYERS[j].sel);
      if (!layer || layer.hidden) continue;
      var btn = LAYERS[j].dismiss ? doc.querySelector(LAYERS[j].dismiss) : null;
      if (btn) btn.click();
      else layer.hidden = true;
      if (e.preventDefault) e.preventDefault();
      return;
    }
  });
})();
