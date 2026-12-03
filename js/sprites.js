/* 参数化精灵：图鉴与答题区共用同一套小精灵形象。
 *
 * 为什么是参数化而不是逐词手绘：
 * 当前教材 134 个词、八册合计近千词，逐词手绘不可维护。这里用
 * 「12 套身体骨架 × 8 套调色板 × 3 种眼睛 × 2 种斑点」做确定性映射，
 * 按单词 en 的 FNV-1a 哈希取模，不用 Math.random ——
 * 同一个词在任何设备、任何时间都得到同一只，孩子才能靠形象记住词。
 *
 * 规格（与 battle-art.js 同源）：
 *   画布 viewBox 0 0 120 120；图形占 88%，四周留 7；描边 3，圆头圆角；
 *   光源统一左上 45°（高光在左上，阴影椭圆在底部 y=106）。
 */
var SPRITES = (function () {
  var PALETTES = [
    { body: "#9ADBB0", shade: "#4F9C6D", accent: "#F6A94A", belly: "#F3FBF5" },
    { body: "#8FC7F0", shade: "#3F7FB5", accent: "#F2C14E", belly: "#F2F9FF" },
    { body: "#F4A3A0", shade: "#C05B58", accent: "#F6C25E", belly: "#FFF3F2" },
    { body: "#F7CF74", shade: "#C08A2E", accent: "#E98B5B", belly: "#FFF9EC" },
    { body: "#B9A7F0", shade: "#6E5CB5", accent: "#F2C14E", belly: "#F6F3FF" },
    { body: "#7FD6CE", shade: "#3E8E88", accent: "#F2A65A", belly: "#F0FDFB" },
    { body: "#F3B6CE", shade: "#BE6589", accent: "#F4C95D", belly: "#FFF4F8" },
    { body: "#A8CE7E", shade: "#5F8F3E", accent: "#E8A33D", belly: "#F7FBEF" }
  ];

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = (h * 16777619) >>> 0;
    }
    /* FNV 的低位分布很差，直接取模会让某些骨架扎堆（实测星星形状过密）。
       这里补两轮扰动，再取模就均匀了。 */
    h = (h ^ (h >>> 13)) >>> 0;
    h = (h * 1274126177) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return h;
  }

  /* 骨架权重：孩子认的是"生物"，纯几何形状（星星/水晶）只做点缀。
     权重和为 100，保证 12 套骨架都能出现，但不让几何形占掉图鉴。 */
  var BODY_WEIGHT = [12, 12, 12, 12, 10, 10, 9, 8, 5, 4, 4, 2];

  function pickBody(h) {
    var pct = h % 100;
    var acc = 0;
    for (var i = 0; i < BODY_WEIGHT.length; i += 1) {
      acc += BODY_WEIGHT[i];
      if (pct < acc) return i;
    }
    return 0;
  }

  /* 每套骨架的五官锚点：眼睛高度、眼距、脸颊半径。
     统一位置会把脸画到星星的尖角或蘑菇伞盖外面，所以按骨架单独给。 */
  var FACE = [
    { y: 58, gap: 12 }, { y: 60, gap: 12 }, { y: 58, gap: 12 }, { y: 58, gap: 13 },
    { y: 60, gap: 11 }, { y: 58, gap: 11 }, { y: 60, gap: 10 }, { y: 52, gap: 9 },
    { y: 57, gap: 10 }, { y: 52, gap: 9 }, { y: 46, gap: 9 }, { y: 58, gap: 12 }
  ];

  function eyes(p, mode, f) {
    var d = p.shade;
    var cx1 = 60 - f.gap;
    var cx2 = 60 + f.gap;
    if (mode === 2) {
      return '<path d="M' + (cx1 - 6) + ' ' + f.y + ' q6 6 12 0" fill="none" stroke="' + d + '" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M' + (cx2 - 6) + ' ' + f.y + ' q6 6 12 0" fill="none" stroke="' + d + '" stroke-width="3.4" stroke-linecap="round"/>';
    }
    var ry = mode === 1 ? 7 : 5.6;
    return '<ellipse cx="' + cx1 + '" cy="' + f.y + '" rx="4.6" ry="' + ry + '" fill="' + d + '"/>' +
      '<ellipse cx="' + cx2 + '" cy="' + f.y + '" rx="4.6" ry="' + ry + '" fill="' + d + '"/>' +
      '<circle cx="' + (cx1 + 1.4) + '" cy="' + (f.y - 2) + '" r="1.7" fill="#fff"/>' +
      '<circle cx="' + (cx2 + 1.4) + '" cy="' + (f.y - 2) + '" r="1.7" fill="#fff"/>';
  }

  function mouth(p, kind, f) {
    var d = p.shade;
    var y = f.y + 13;
    if (kind === 1) {
      return '<path d="M55 ' + y + ' q5 6 10 0 q-5 3 -10 0" fill="' + d + '" stroke="' + d + '" stroke-width="2" stroke-linejoin="round"/>';
    }
    if (kind === 2) {
      return '<circle cx="60" cy="' + (y + 2) + '" r="3.4" fill="' + d + '"/>';
    }
    return '<path d="M53 ' + y + ' q7 8 14 0" fill="none" stroke="' + d + '" stroke-width="3" stroke-linecap="round"/>';
  }

  function cheeks(p, f) {
    var y = f.y + 11;
    return '<circle cx="' + (60 - f.gap - 8) + '" cy="' + y + '" r="4.6" fill="' + p.accent + '" opacity=".45"/>' +
      '<circle cx="' + (60 + f.gap + 8) + '" cy="' + y + '" r="4.6" fill="' + p.accent + '" opacity=".45"/>';
  }

  function spots(p, on) {
    if (!on) return "";
    return '<circle cx="42" cy="80" r="3.2" fill="' + p.shade + '" opacity=".28"/>' +
      '<circle cx="78" cy="78" r="2.4" fill="' + p.shade + '" opacity=".28"/>' +
      '<circle cx="66" cy="86" r="2.8" fill="' + p.shade + '" opacity=".22"/>';
  }

  function body(fill, d, extras) {
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + fill + '" stroke-width="8" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="' + fill + '" stroke="' + extras + '" stroke-width="3" stroke-linejoin="round"/>';
  }

  /* 12 套骨架。每套只画身体，五官统一由 eyes/mouth/cheeks 叠加，
     保证同一"家族"里所有精灵的五官位置一致。 */
  var BODIES = [
    function (p) {
      /* 果冻型：加一对小触角，避免和熊/幽灵在 44px 下撞脸 */
      return '<path d="M46 30 q-4 -12 2 -16" fill="none" stroke="' + p.shade + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M74 30 q4 -12 -2 -16" fill="none" stroke="' + p.shade + '" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="48" cy="12" r="4" fill="' + p.accent + '" stroke="' + p.shade + '" stroke-width="2.4"/>' +
        '<circle cx="72" cy="12" r="4" fill="' + p.accent + '" stroke="' + p.shade + '" stroke-width="2.4"/>' +
        body(p.body, "M60 24 C83 24 97 41 97 62 C97 86 81 97 60 97 C39 97 23 86 23 62 C23 41 37 24 60 24 Z", p.shade);
    },
    function (p) {
      return '<ellipse cx="43" cy="24" rx="8" ry="15" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<ellipse cx="77" cy="24" rx="8" ry="15" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        body(p.body, "M60 32 C80 32 92 48 92 66 C92 86 78 98 60 98 C42 98 28 86 28 66 C28 48 40 32 60 32 Z", p.shade);
    },
    function (p) {
      return '<path d="M30 40 L34 20 L50 34 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M90 40 L86 20 L70 34 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M92 84 q14 4 12 -12" fill="none" stroke="' + p.shade + '" stroke-width="4" stroke-linecap="round"/>' +
        body(p.body, "M60 30 C80 30 94 46 94 64 C94 85 79 98 60 98 C41 98 26 85 26 64 C26 46 40 30 60 30 Z", p.shade);
    },
    function (p) {
      return '<circle cx="34" cy="34" r="11" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<circle cx="86" cy="34" r="11" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        body(p.body, "M60 28 C84 28 98 46 98 66 C98 87 82 99 60 99 C38 99 22 87 22 66 C22 46 36 28 60 28 Z", p.shade);
    },
    function (p) {
      return '<ellipse cx="60" cy="66" rx="30" ry="32" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<path d="M34 62 q14 -10 22 4 q-12 12 -22 -4 Z" fill="' + p.belly + '" stroke="' + p.shade + '" stroke-width="2.6"/>' +
        '<path d="M62 64 q18 -6 26 6 q-14 10 -26 -6 Z" fill="' + p.accent + '" stroke="' + p.shade + '" stroke-width="2.6" opacity=".9"/>' +
        '<path d="M86 60 l14 -6 l-2 12 Z" fill="' + p.accent + '" stroke="' + p.shade + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M52 44 q8 -14 16 -2" fill="none" stroke="' + p.shade + '" stroke-width="3" stroke-linecap="round"/>';
    },
    function (p) {
      return '<path d="M28 60 q0 -32 32 -32 q30 0 30 32 q0 30 -30 34 q-32 4 -32 -34 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<path d="M88 58 l18 -16 l0 34 Z" fill="' + p.accent + '" stroke="' + p.shade + '" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M44 40 q10 8 4 18" fill="none" stroke="' + p.belly + '" stroke-width="4" stroke-linecap="round" opacity=".7"/>';
    },
    function (p) {
      return '<ellipse cx="60" cy="66" rx="31" ry="28" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<ellipse cx="40" cy="46" rx="12" ry="16" fill="' + p.belly + '" stroke="' + p.shade + '" stroke-width="2.4" opacity=".85"/>' +
        '<ellipse cx="80" cy="46" rx="12" ry="16" fill="' + p.belly + '" stroke="' + p.shade + '" stroke-width="2.4" opacity=".85"/>' +
        '<path d="M52 34 q-4 -12 -12 -15" fill="none" stroke="' + p.shade + '" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M68 34 q4 -12 12 -15" fill="none" stroke="' + p.shade + '" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="39" cy="18" r="3.6" fill="' + p.accent + '"/>' +
        '<circle cx="81" cy="18" r="3.6" fill="' + p.accent + '"/>';
    },
    function (p) {
      return '<path d="M38 66 q-2 -30 22 -30 q24 0 22 30 q-2 24 -22 24 q-20 0 -22 -24 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<path d="M60 36 q-20 -4 -26 -18 q18 0 26 12" fill="' + p.accent + '" stroke="' + p.shade + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M60 36 q20 -4 26 -18 q-18 0 -26 12" fill="' + p.belly + '" stroke="' + p.shade + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M36 88 l48 0 l-6 14 l-36 0 Z" fill="' + p.accent + '" stroke="' + p.shade + '" stroke-width="2.8" stroke-linejoin="round"/>';
    },
    function (p) {
      return '<path d="M60 20 l11 22 l24 3 l-18 17 l5 24 l-22 -12 l-22 12 l5 -24 l-18 -17 l24 -3 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3" stroke-linejoin="round"/>';
    },
    function (p) {
      return '<path d="M60 18 l26 22 l-8 44 l-36 0 l-8 -44 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M60 18 l0 66" stroke="' + p.belly + '" stroke-width="3" opacity=".65"/>' +
        '<path d="M34 40 l26 6 l26 -6" fill="none" stroke="' + p.belly + '" stroke-width="3" opacity=".55"/>';
    },
    function (p) {
      return '<path d="M22 52 q0 -26 38 -26 q38 0 38 26 q0 10 -10 12 l-56 0 q-10 -2 -10 -12 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<path d="M40 64 l40 0 l-4 32 q-16 6 -32 0 Z" fill="' + p.belly + '" stroke="' + p.shade + '" stroke-width="3"/>' +
        '<circle cx="40" cy="44" r="4.4" fill="' + p.belly + '" opacity=".9"/>' +
        '<circle cx="70" cy="36" r="3.2" fill="' + p.belly + '" opacity=".9"/>' +
        '<circle cx="84" cy="48" r="3.6" fill="' + p.belly + '" opacity=".9"/>';
    },
    function (p) {
      return '<path d="M28 62 q0 -34 32 -34 q32 0 32 34 l0 26 q-8 -8 -16 0 q-8 8 -16 0 q-8 -8 -16 0 q-8 8 -16 0 Z" fill="' + p.body + '" stroke="' + p.shade + '" stroke-width="3" stroke-linejoin="round"/>';
    }
  ];

  var cache = {};

  function svg(word) {
    var key = String(word || "").toLowerCase();
    if (cache[key]) return cache[key];
    var h = hash(key || "word");
    var b = pickBody(h);
    var p = PALETTES[Math.floor(h / 100) % PALETTES.length];
    var eyeMode = Math.floor(h / 800) % 3;
    var mouthMode = Math.floor(h / 2400) % 3;
    var hasSpots = Math.floor(h / 7200) % 2 === 1;
    var f = FACE[b];
    var inner = BODIES[b](p) + spots(p, hasSpots) + eyes(p, eyeMode, f) + mouth(p, mouthMode, f) + cheeks(p, f);
    var out = '<svg class="sprite-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="60" cy="106" rx="30" ry="6" fill="' + p.shade + '" opacity=".16"/>' +
      inner +
      '</svg>';
    cache[key] = out;
    return out;
  }

  return { svg: svg, paletteOf: function (w) { return PALETTES[Math.floor(hash(String(w).toLowerCase()) / 100) % PALETTES.length]; } };
})();
