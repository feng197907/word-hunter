/* 精灵皮肤 · 完整 3D 角色预览（原生 WebGL，ES5，零依赖）
 *
 * 从「一颗会转的宝石」升级为程序化生成的低多边形角色：共享球体/圆锥/圆柱
 * 三种网格，每个皮肤由二十多个带独立颜色、缩放、旋转的部件拼成 —— 狐狸的
 * 尖耳与大尾、兔子的长耳、熊猫的黑眼圈、史莱姆的头盔、猫头鹰的大眼与喙、
 * 柴犬的卷尾、企鹅的披风与矛、老虎的王字与金甲，都能转着看细节。
 *
 * 为什么不引 Three.js：单文件产物 880KB（gzip 247KB），three.min.js 经典版
 * 单是就 +600KB 翻一倍；且 r160 起官方只发 ES Module，塞不进本项目「全部
 * 内联成一个经典 script」的构建管线。这里全部手写，约 15KB。
 *
 * 契约（改动前先读）：
 *   - SKIN3D.mount(box, id) 幂等：重复调用只换角色，不重复建 canvas/program
 *   - SKIN3D.unmount() 停掉 rAF，关掉皮肤层时必须调，否则空转耗电
 *   - 不写 localStorage、不碰 state、不改存档；纯展示层
 *   - WebGL 不可用时 shop.js 自动回退到原来的内联 SVG
 */
var SKIN3D = (function () {
  var gl = null, canvas = null, box = null;
  var prog = null, uMVP = null, uNorm = null, uColor = null, uLight = null;
  var geom = {};                 /* s / c / y 三种网格各自的 VBO 与顶点数 */
  var raf = 0, ry = 0.20, rx = -0.06, dragging = false, lastX = 0, lastY = 0;
  var spin = true, currentId = "", parts = [], alive = false;

  var WHITE = [0.97, 0.97, 0.94], BLACK = [0.13, 0.13, 0.16];
  var GOLD = [0.96, 0.78, 0.32], RED = [0.86, 0.28, 0.26];
  var STEEL = [0.70, 0.75, 0.80];

  /* ---------- 向量 / 颜色 ---------- */
  function norm(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    if (l < 1e-8) return [0, 1, 0];
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function hex2rgb(hex) {
    var h = String(hex || "#9ADBB0").replace("#", "");
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0x9ADBB0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function colorOf(id) {
    if (typeof BATTLE_ART !== "undefined") {
      var h = BATTLE_ART.heroColor ? BATTLE_ART.heroColor(id) : null;
      if (h) return hex2rgb(h);
    }
    if (typeof SPRITES !== "undefined" && SPRITES.paletteOf) {
      return hex2rgb(SPRITES.paletteOf(id || "fox").body);
    }
    return hex2rgb("#9ADBB0");
  }

  /* ---------- 几何体 ----------
     圆润部件（球）用平滑法线：每个顶点取球面法线，表面连续、不再像积木切面。
     棱角部件（锥/柱：耳朵、武器、喙）保留 flat，保留该有的折面。 */
  function flat(pos, idx) {
    var data = [];
    for (var t = 0; t < idx.length; t += 3) {
      var a = pos[idx[t]], b = pos[idx[t + 1]], c = pos[idx[t + 2]];
      var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      var v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      var n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
      data.push(a[0], a[1], a[2], n[0], n[1], n[2],
                b[0], b[1], b[2], n[0], n[1], n[2],
                c[0], c[1], c[2], n[0], n[1], n[2]);
    }
    return data;
  }
  /* 平滑法线：单位球上位置就是法线。索引保留，顶点按 idx 顺序展开。 */
  function smooth(pos, idx) {
    var data = [];
    for (var i = 0; i < idx.length; i += 1) {
      var p = pos[idx[i]];
      var n = norm(p);
      data.push(p[0], p[1], p[2], n[0], n[1], n[2]);
    }
    return data;
  }
  function sphere(nu, nv) {
    var pos = [], idx = [];
    for (var j = 0; j <= nv; j += 1) {
      var phi = j / nv * Math.PI;
      for (var i = 0; i <= nu; i += 1) {
        var th = i / nu * Math.PI * 2;
        pos.push([Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)]);
      }
    }
    for (var b = 0; b < nv; b += 1) {
      for (var a = 0; a < nu; a += 1) {
        var p = b * (nu + 1) + a, q = p + 1, r = p + nu + 1, s = r + 1;
        idx.push(p, r, q, q, r, s);
      }
    }
    return smooth(pos, idx);
  }
  function cone(n) {
    var pos = [], idx = [];
    for (var i = 0; i <= n; i += 1) {
      var th = i / n * Math.PI * 2;
      pos.push([Math.cos(th), 0, Math.sin(th)]);
    }
    var apex = pos.length; pos.push([0, 1, 0]);
    var base = pos.length; pos.push([0, 0, 0]);
    for (var k = 0; k < n; k += 1) {
      idx.push(k, apex, k + 1);
      idx.push(base, k + 1, k);
    }
    return flat(pos, idx);
  }
  function cylinder(n) {
    var pos = [], idx = [];
    for (var i = 0; i <= n; i += 1) {
      var th = i / n * Math.PI * 2, x = Math.cos(th), z = Math.sin(th);
      pos.push([x, 0, z], [x, 1, z]);
    }
    for (var k = 0; k < n; k += 1) {
      var a = k * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    var top = pos.length; pos.push([0, 1, 0]);
    for (var m = 0; m < n; m += 1) idx.push(top, (m + 1) * 2 + 1, m * 2 + 1);
    return flat(pos, idx);
  }

  /* ---------- 4x4 矩阵（列主序，与 WebGL 一致） ---------- */
  function ident() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c += 1) {
      for (var r = 0; r < 4; r += 1) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] +
                       a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function matT(x, y, z) { var m = ident(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function matS(x, y, z) { var m = ident(); m[0] = x; m[5] = y; m[10] = z; return m; }
  function matRX(a) { var m = ident(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function matRY(a) { var m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
  function matRZ(a) { var m = ident(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  function mat3(m) { return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]; }

  /* ---------- 角色配置 ----------
     每个部件：g=网格(p球/c锥/y柱)，p=位置，s=缩放，c=颜色，r=三轴旋转（可选）
     坐标：Y 上、Z 朝观察者。部件顺序无关，深度测试负责遮挡。 */
  function makeParts(id) {
    var main = colorOf(id);
    var C = {
      main: main,
      light: mix(main, WHITE, 0.48),
      pale: mix(main, WHITE, 0.72),
      dark: mix(main, BLACK, 0.52),
      white: WHITE, black: BLACK, gold: GOLD, red: RED, steel: STEEL
    };
    var out = [];
    /* 接触阴影：角色脚下一片压扁的深色椭球，让角色「站在地上」而不是浮着。
       放在所有部件之前先画，深度测试会让它被脚遮住一部分。 */
    add("s", 0, -0.72, 0.02, 0.40, 0.045, 0.22, mix(BLACK, C.main, 0.25));
    function add(g, x, y, z, sx, sy, sz, col, rx, ry, rz) {
      out.push({ g: g, p: [x, y, z], s: [sx, sy, sz], c: col,
                 r: (rx || ry || rz) ? [rx || 0, ry || 0, rz || 0] : null });
    }

    if (id === "slimeknight") {
      /* 史莱姆骑士：水滴身体 + 金属头盔，没有手脚 */
      add("s", 0, -0.14, 0, 0.62, 0.62, 0.56, C.main);
      add("s", 0, -0.34, 0.30, 0.42, 0.34, 0.18, C.light);
      add("s", 0, 0.40, 0, 0.44, 0.30, 0.44, C.steel);
      add("s", 0, 0.30, 0.33, 0.37, 0.20, 0.14, C.dark);
      add("s", -0.17, 0.36, 0.45, 0.10, 0.11, 0.05, C.white);
      add("s", 0.17, 0.36, 0.45, 0.10, 0.11, 0.05, C.white);
      add("s", -0.17, 0.36, 0.49, 0.05, 0.06, 0.03, C.black);
      add("s", 0.17, 0.36, 0.49, 0.05, 0.06, 0.03, C.black);
      add("s", -0.19, 0.385, 0.515, 0.016, 0.020, 0.010, C.white);
      add("s", 0.15, 0.385, 0.515, 0.016, 0.020, 0.010, C.white);
      add("s", 0, 0.60, 0, 0.10, 0.16, 0.10, C.gold);
      add("y", 0.64, -0.05, 0.10, 0.34, 0.52, 0.07, C.steel, 0, 0, -0.18);
      add("s", 0.64, 0.22, 0.10, 0.26, 0.30, 0.08, C.steel, 0, 0, -0.18);
      return out;
    }

    if (id === "owlmage") {
      /* 猫头鹰法师：身体与头连成一团，大眼 + 金喙 + 翅 + 法杖 */
      add("s", 0, -0.12, 0, 0.50, 0.58, 0.44, C.main);
      add("s", 0, -0.16, 0.34, 0.36, 0.42, 0.16, C.pale);
      add("s", 0, 0.56, 0, 0.50, 0.44, 0.44, C.main);
      add("s", -0.21, 0.60, 0.36, 0.18, 0.19, 0.08, C.white);
      add("s", 0.21, 0.60, 0.36, 0.18, 0.19, 0.08, C.white);
      add("s", -0.21, 0.60, 0.43, 0.09, 0.10, 0.04, C.black);
      add("s", 0.21, 0.60, 0.43, 0.09, 0.10, 0.04, C.black);
      add("s", -0.235, 0.645, 0.466, 0.026, 0.030, 0.012, C.white);
      add("s", 0.185, 0.645, 0.466, 0.026, 0.030, 0.012, C.white);
      add("c", 0, 0.44, 0.44, 0.12, 0.22, 0.12, C.gold, Math.PI / 2, 0, 0);
      add("c", -0.32, 0.92, -0.02, 0.12, 0.24, 0.12, C.dark, 0, 0, 0.20);
      add("c", 0.32, 0.92, -0.02, 0.12, 0.24, 0.12, C.dark, 0, 0, -0.20);
      add("s", -0.52, -0.16, 0.06, 0.12, 0.34, 0.20, C.dark, 0, 0, 0.16);
      add("s", 0.52, -0.16, 0.06, 0.12, 0.34, 0.20, C.dark, 0, 0, -0.16);
      add("y", 0.62, -0.05, 0.10, 0.035, 1.00, 0.035, C.gold, 0, 0, -0.10);
      add("s", 0.52, 0.50, 0.10, 0.14, 0.14, 0.14, C.white);
      add("s", 0.23, -0.62, 0.10, 0.16, 0.11, 0.20, C.dark);
      add("s", -0.23, -0.62, 0.10, 0.16, 0.11, 0.20, C.dark);
      return out;
    }

    /* 通用人形底子：其余六个皮肤共用 */
    var isPanda = id === "panda";
    var isPenguin = id === "penguin";
    var bodyCol = isPanda || isPenguin ? C.black : C.main;
    add("s", 0, -0.08, 0, 0.50, 0.58, 0.42, bodyCol);
    add("s", 0, -0.14, 0.32, 0.36, 0.42, 0.15, isPanda ? C.white : C.light);
    if (isPenguin) {
      add("s", 0, -0.12, -0.24, 0.54, 0.58, 0.16, C.red);       /* 红披风 */
      add("c", 0, 0.54, 0.42, 0.13, 0.24, 0.13, C.gold, Math.PI / 2, 0, 0);
    }
    add("s", 0, 0.62, 0, 0.44, 0.42, 0.42, isPanda || isPenguin ? C.white : C.main);
    add("s", 0, 0.53, 0.36, 0.25, 0.19, 0.18, isPanda || isPenguin ? C.white : C.light);
    if (!isPenguin) add("s", 0, 0.58, 0.52, 0.085, 0.065, 0.06, C.black);
    add("s", -0.18, 0.72, 0.38, 0.11, 0.13, 0.04, C.white);
    add("s", 0.18, 0.72, 0.38, 0.11, 0.13, 0.04, C.white);
    add("s", -0.18, 0.72, 0.415, 0.055, 0.075, 0.035, C.black);
    add("s", 0.18, 0.72, 0.415, 0.055, 0.075, 0.035, C.black);
    /* 眼神光：左上方一点小白点，角色立刻有神；小到不遮住眼睛 */
    add("s", -0.20, 0.755, 0.447, 0.018, 0.022, 0.012, C.white);
    add("s", 0.16, 0.755, 0.447, 0.018, 0.022, 0.012, C.white);
    add("s", -0.54, -0.02, 0.06, 0.14, 0.20, 0.14, bodyCol);
    add("s", 0.54, -0.02, 0.06, 0.14, 0.20, 0.14, bodyCol);
    add("s", -0.23, -0.58, 0.10, 0.18, 0.13, 0.23, C.dark);
    add("s", 0.23, -0.58, 0.10, 0.18, 0.13, 0.23, C.dark);

    if (id === "fox") {
      /* 狐狸猎手：尖耳外撇、三节大尾、弓 */
      add("c", -0.26, 0.92, -0.02, 0.17, 0.34, 0.15, C.main, 0, 0, 0.22);
      add("c", 0.26, 0.92, -0.02, 0.17, 0.34, 0.15, C.main, 0, 0, -0.22);
      add("c", -0.26, 0.94, 0.10, 0.08, 0.20, 0.07, C.pale, 0, 0, 0.22);
      add("c", 0.26, 0.94, 0.10, 0.08, 0.20, 0.07, C.pale, 0, 0, -0.22);
      add("s", -0.34, 0.52, 0.32, 0.15, 0.10, 0.08, C.pale);
      add("s", 0.34, 0.52, 0.32, 0.15, 0.10, 0.08, C.pale);
      add("s", 0, -0.30, -0.46, 0.24, 0.24, 0.36, C.main);
      add("s", 0, -0.14, -0.72, 0.21, 0.21, 0.33, C.light);
      add("s", 0, 0.04, -0.92, 0.15, 0.15, 0.23, C.white);
      add("y", -0.66, 0.06, 0.06, 0.03, 0.86, 0.03, C.dark, 0, 0, 0.14);
      add("s", -0.59, 0.48, 0.06, 0.24, 0.05, 0.06, C.dark, 0, 0, 0.14);
    } else if (id === "rabbit") {
      /* 兔子法师：长耳、白圆尾、星辉法杖 */
      add("s", -0.20, 1.02, 0.02, 0.11, 0.44, 0.11, C.main, 0, 0, 0.12);
      add("s", 0.20, 1.02, 0.02, 0.11, 0.44, 0.11, C.main, 0, 0, -0.12);
      add("s", -0.20, 1.02, 0.11, 0.05, 0.34, 0.04, C.pale, 0, 0, 0.12);
      add("s", 0.20, 1.02, 0.11, 0.05, 0.34, 0.04, C.pale, 0, 0, -0.12);
      add("s", 0, -0.34, -0.44, 0.17, 0.17, 0.17, C.white);
      add("y", 0.64, -0.04, 0.08, 0.035, 1.05, 0.035, C.gold, 0, 0, -0.10);
      add("s", 0.54, 0.54, 0.08, 0.15, 0.15, 0.15, C.white);
      add("s", 0.54, 0.54, 0.08, 0.07, 0.07, 0.17, C.gold);
    } else if (id === "panda") {
      /* 熊猫武士：黑圆耳 + 黑眼圈 + 红头巾 + 长剑 */
      add("s", -0.34, 0.96, -0.02, 0.17, 0.17, 0.14, C.black);
      add("s", 0.34, 0.96, -0.02, 0.17, 0.17, 0.14, C.black);
      add("s", -0.18, 0.72, 0.41, 0.14, 0.16, 0.04, C.black);
      add("s", 0.18, 0.72, 0.41, 0.14, 0.16, 0.04, C.black);
      add("s", -0.18, 0.72, 0.45, 0.05, 0.06, 0.03, C.white);
      add("s", 0.18, 0.72, 0.45, 0.05, 0.06, 0.03, C.white);
      add("s", 0, 0.96, 0.10, 0.46, 0.10, 0.44, C.red);
      add("s", -0.30, 1.00, 0.02, 0.10, 0.22, 0.08, C.red, 0, 0, 0.30);
      add("y", -0.64, -0.02, 0.10, 0.035, 0.26, 0.035, C.black, 0, 0, 0.12);
      add("s", -0.64, 0.22, 0.10, 0.06, 0.14, 0.03, C.gold, 0, 0, 0.12);
      add("y", -0.64, 0.56, 0.10, 0.035, 0.72, 0.09, C.steel, 0, 0, 0.12);
    } else if (id === "shiba") {
      /* 柴犬剑客：尖耳、卷尾、木刀 */
      add("c", -0.28, 0.92, 0, 0.16, 0.30, 0.14, C.main, 0, 0, 0.20);
      add("c", 0.28, 0.92, 0, 0.16, 0.30, 0.14, C.main, 0, 0, -0.20);
      add("c", -0.28, 0.94, 0.09, 0.07, 0.17, 0.06, C.pale, 0, 0, 0.20);
      add("c", 0.28, 0.94, 0.09, 0.07, 0.17, 0.06, C.pale, 0, 0, -0.20);
      add("s", -0.32, 0.52, 0.32, 0.14, 0.10, 0.08, C.pale);
      add("s", 0.32, 0.52, 0.32, 0.14, 0.10, 0.08, C.pale);
      add("s", 0, -0.24, -0.44, 0.20, 0.20, 0.22, C.main);
      add("s", 0.16, -0.10, -0.56, 0.18, 0.18, 0.18, C.pale);
      add("s", 0.20, 0.06, -0.46, 0.15, 0.15, 0.15, C.main);
      add("y", 0.66, -0.02, 0.10, 0.05, 0.80, 0.11, C.dark, 0, 0, -0.30);
      add("s", 0.66, 0.30, 0.10, 0.10, 0.14, 0.06, C.gold, 0, 0, -0.30);
    } else if (id === "penguin") {
      /* 企鹅勇士：橙喙、扁翅、冰晶矛 */
      add("s", -0.56, -0.14, 0.06, 0.10, 0.32, 0.18, C.black, 0, 0, 0.16);
      add("s", 0.56, -0.14, 0.06, 0.10, 0.32, 0.18, C.black, 0, 0, -0.16);
      add("s", 0, 0.98, -0.02, 0.44, 0.08, 0.42, C.red);
      add("y", 0.66, -0.04, 0.10, 0.035, 1.08, 0.035, C.steel, 0, 0, -0.12);
      add("c", 0.60, 0.62, 0.10, 0.10, 0.28, 0.10, C.white, 0, 0, -0.12);
    } else if (id === "tiger") {
      /* 猛虎将军：圆耳、王字、金甲、大刀 */
      add("s", -0.34, 0.94, -0.02, 0.16, 0.16, 0.13, C.main);
      add("s", 0.34, 0.94, -0.02, 0.16, 0.16, 0.13, C.main);
      add("s", -0.34, 0.94, 0.09, 0.07, 0.07, 0.04, C.pale);
      add("s", 0.34, 0.94, 0.09, 0.07, 0.07, 0.04, C.pale);
      add("s", 0, 0.90, 0.40, 0.26, 0.035, 0.03, C.black);
      add("s", 0, 1.00, 0.38, 0.18, 0.035, 0.03, C.black);
      add("s", -0.13, 0.83, 0.39, 0.035, 0.11, 0.03, C.black);
      add("s", 0.13, 0.83, 0.39, 0.035, 0.11, 0.03, C.black);
      add("s", 0, -0.06, 0.32, 0.40, 0.34, 0.10, C.gold);
      add("s", -0.54, 0.02, 0.04, 0.18, 0.16, 0.16, C.gold);
      add("s", 0.54, 0.02, 0.04, 0.18, 0.16, 0.16, C.gold);
      add("s", -0.34, 0.52, 0.32, 0.14, 0.10, 0.08, C.white);
      add("s", 0.34, 0.52, 0.32, 0.14, 0.10, 0.08, C.white);
      add("s", 0, -0.28, -0.44, 0.20, 0.20, 0.34, C.main);
      add("s", 0, -0.12, -0.68, 0.16, 0.16, 0.22, C.dark);
      add("y", 0.68, -0.04, 0.10, 0.05, 0.30, 0.05, C.dark, 0, 0, -0.24);
      add("s", 0.60, 0.44, 0.10, 0.28, 0.30, 0.06, C.steel, 0, 0, -0.24);
    }
    return out;
  }

  /* ---------- shader ---------- */
  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
    return s;
  }
  function buildProgram() {
    var vs = shader(gl.VERTEX_SHADER,
      "attribute vec3 aPos; attribute vec3 aNormal;" +
      "uniform mat4 uMVP; uniform mat3 uNorm;" +
      "varying vec3 vN;" +
      "void main(){ vN = uNorm * aNormal; gl_Position = uMVP * vec4(aPos,1.0); }");
    var fs = shader(gl.FRAGMENT_SHADER,
      "precision mediump float; varying vec3 vN;" +
      "uniform vec3 uColor; uniform vec3 uLight;" +
      "void main(){" +
      "  vec3 n = normalize(vN);" +
      "  float d = max(dot(n, normalize(uLight)), 0.0);" +
      "  float spec = pow(d, 26.0) * 0.30;" +
      /* 边缘光：视线近似 +Z，法线越侧向越亮，勾出一圈轮廓，暗色皮肤不再糊成一团 */
      "  float rim = pow(1.0 - abs(n.z), 3.0) * 0.30;" +
      "  vec3 c = uColor * (0.76 + 0.24 * d) + vec3(spec + rim);" +
      "  gl_FragColor = vec4(c, 1.0);" +
      "}");
    if (!vs || !fs) return false;
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    prog = p;
    uMVP = gl.getUniformLocation(p, "uMVP");
    uNorm = gl.getUniformLocation(p, "uNorm");
    uColor = gl.getUniformLocation(p, "uColor");
    uLight = gl.getUniformLocation(p, "uLight");
    /* 属性位置 0 是合法值，不能用 !location 判断 —— 必须和 -1 比 */
    if (gl.getAttribLocation(p, "aPos") < 0 || gl.getAttribLocation(p, "aNormal") < 0) return false;
    return true;
  }

  function uploadGeom() {
    var shapes = { s: sphere(16, 12), c: cone(12), y: cylinder(12) };
    for (var k in shapes) {
      if (!shapes.hasOwnProperty(k)) continue;
      var arr = shapes[k];
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      geom[k] = { buf: b, count: arr.length / 6 };
    }
  }

  function viewProj(aspect) {
    var f = 1 / Math.tan(0.60), near = 0.1, far = 100;
    var nf = 1 / (near - far);
    var persp = [
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ];
    return mul(persp, matT(0, -0.06, -3.15));
  }

  function frame() {
    if (!alive) return;
    if (spin && !dragging) ry += 0.006;
    var w = canvas.width, h = canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniform3f(uLight, -0.38, 0.84, 0.70);
    var VP = viewProj(w / h);
    var gRot = mul(matRY(ry), matRX(rx));
    var aPos = gl.getAttribLocation(prog, "aPos");
    var aNormal = gl.getAttribLocation(prog, "aNormal");
    for (var i = 0; i < parts.length; i += 1) {
      var pt = parts[i];
      var R = pt.r ? mul(mul(matRZ(pt.r[2]), matRY(pt.r[1])), matRX(pt.r[0])) : ident();
      var M = mul(gRot, mul(matT(pt.p[0], pt.p[1], pt.p[2]),
                            mul(R, matS(pt.s[0], pt.s[1], pt.s[2]))));
      var NM = mat3(mul(gRot, mul(R, matS(1 / pt.s[0], 1 / pt.s[1], 1 / pt.s[2]))));
      gl.uniformMatrix4fv(uMVP, false, new Float32Array(mul(VP, M)));
      gl.uniformMatrix3fv(uNorm, false, new Float32Array(NM));
      gl.uniform3fv(uColor, new Float32Array(pt.c));
      var g = geom[pt.g];
      gl.bindBuffer(gl.ARRAY_BUFFER, g.buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 24, 12);
      gl.drawArrays(gl.TRIANGLES, 0, g.count);
    }
    raf = requestAnimationFrame(frame);
  }

  function onDown(e) {
    dragging = true;
    var t = e.touches ? e.touches[0] : e;
    lastX = t.clientX; lastY = t.clientY;
    if (e.preventDefault) e.preventDefault();
  }
  function onMove(e) {
    if (!dragging) return;
    var t = e.touches ? e.touches[0] : e;
    ry += (t.clientX - lastX) * 0.012;
    rx += (t.clientY - lastY) * 0.008;
    if (rx > 0.85) rx = 0.85;
    if (rx < -0.85) rx = -0.85;
    lastX = t.clientX; lastY = t.clientY;
    if (e.preventDefault) e.preventDefault();
  }
  function onUp() { dragging = false; }

  function supported() {
    if (!document.createElement) return false;
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext &&
        (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }

  function fit() {
    if (!canvas || !box) return;
    var s = Math.min(box.clientWidth, box.clientHeight) || 160;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(s * dpr);
    canvas.height = Math.round(s * dpr);
    canvas.style.width = s + "px";
    canvas.style.height = s + "px";
  }

  function mount(target, id) {
    if (!target) return false;
    if (!gl) {
      try {
        canvas = document.createElement("canvas");
        gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      } catch (e) { gl = null; }
      if (!gl || !buildProgram()) { gl = null; return false; }
      uploadGeom();
      gl.enable(gl.DEPTH_TEST);
      canvas.className = "skin3d-canvas";
      canvas.setAttribute("aria-hidden", "true");
      canvas.addEventListener("mousedown", onDown);
      canvas.addEventListener("touchstart", onDown, { passive: false });
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      canvas.addEventListener("touchmove", onMove, { passive: false });
      canvas.addEventListener("touchend", onUp);
      window.addEventListener("resize", fit);
    }
    if (box !== target) {
      box = target;
      box.innerHTML = "";
      box.appendChild(canvas);
      fit();
    }
    /* 换皮肤时回到约定的初始视角：否则上一个角色转过的角度会带过来，
       孩子点开新皮肤第一眼看到的是侧面甚至背面 */
    if (id !== currentId) {
      currentId = id || "fox";
      parts = makeParts(currentId);
      ry = 0.20; rx = -0.06;
    }
    if (!alive) { alive = true; raf = requestAnimationFrame(frame); }
    return true;
  }

  function unmount() {
    alive = false;
    if (raf && window.cancelAnimationFrame) cancelAnimationFrame(raf);
    raf = 0;
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    box = null;
  }

  return { supported: supported, mount: mount, unmount: unmount };
})();
