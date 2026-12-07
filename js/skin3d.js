/* 精灵皮肤 · 轻量 3D 预览（原生 WebGL，ES5，零依赖）
 *
 * 为什么不引 Three.js：单文件产物现在 862KB（gzip 240KB），three.min.js 单是
 * 经典版就要 +600KB，翻一倍；而且 r160 起官方只发 ES Module，塞不进本项目
 * 「全部内联成一个经典 script」的构建管线。这里用一个只做「一颗会转的宝石」
 * 的极简渲染器：约 6KB，支持拖拽旋转 + 一盏方向光 + 高光，够看皮肤配色，
 * 不支持 WebGL 的 WebView 自动回退到原来的内联 SVG（见 shop.js 的调用点）。
 *
 * 契约（改动前先读）：
 *   - SKIN3D.mount(box, id) 幂等：重复调用只换颜色，不重复建 canvas
 *   - SKIN3D.unmount() 停掉 rAF，关掉皮肤层时必须调，否则空转耗电
 *   - 只画一个物体、不建场景图、不用矩阵库 —— 手写 4x4 旋转就够
 *   - 不写 localStorage、不碰 state、不改存档；纯展示层
 */
var SKIN3D = (function () {
  var gl = null, canvas = null, box = null;
  var prog = null, buf = null, idx = null;
  var aPos = -1, aNormal = -1, uMVP = -1, uColor = -1, uLight = -1;
  var raf = 0, ry = 0.62, rx = -0.28, dragging = false, lastX = 0, lastY = 0;
  var spin = true, currentId = "", alive = false;

  /* 二十面体：12 顶点 20 面。比球少一半面数，低端安卓 WebView 也稳。
     顶点先归一化到单位半径，光照法线直接取面法线（flat shading，棱角分明）。 */
  var PHI = (1 + Math.sqrt(5)) / 2;
  var V = [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
  ];
  var F = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];

  function norm(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function cross(a, b) {
    return norm([
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ]);
  }
  function geometry() {
    var nv = [], idxs = [];
    for (var i = 0; i < V.length; i += 1) {
      var v = norm(V[i]);
      nv.push(v);
    }
    for (var f = 0; f < F.length; f += 1) {
      var a = nv[F[f][0]], b = nv[F[f][1]], c = nv[F[f][2]];
      var n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]],
                    [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
      var base = nv.length;
      /* flat shading 要每个面独占顶点，否则法线会被平均掉、棱角变圆 */
      nv.push({ p: a, n: n }, { p: b, n: n }, { p: c, n: n });
      idxs.push(base, base + 1, base + 2);
    }
    return { v: nv, i: idxs };
  }

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function buildProgram() {
    var vs = shader(gl.VERTEX_SHADER,
      "attribute vec3 aPos;" +
      "attribute vec3 aNormal;" +
      "uniform mat4 uMVP;" +
      "varying vec3 vN;" +
      "void main(){ vN = aNormal; gl_Position = uMVP * vec4(aPos,1.0); }");
    var fs = shader(gl.FRAGMENT_SHADER,
      "precision mediump float;" +
      "varying vec3 vN;" +
      "uniform vec3 uColor;" +
      "uniform vec3 uLight;" +
      "void main(){" +
      "  float d = max(dot(normalize(vN), normalize(uLight)), 0.0);" +
      "  float spec = pow(d, 18.0) * 0.35;" +
      "  vec3 c = uColor * (0.46 + 0.54 * d) + vec3(spec);" +
      "  gl_FragColor = vec4(c, 1.0);" +
      "}");
    if (!vs || !fs) return false;
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    prog = p;
    aPos = gl.getAttribLocation(p, "aPos");
    aNormal = gl.getAttribLocation(p, "aNormal");
    uMVP = gl.getUniformLocation(p, "uMVP");
    uColor = gl.getUniformLocation(p, "uColor");
    uLight = gl.getUniformLocation(p, "uLight");
    return true;
  }

  /* 只做两件事：绕 Y 轴自转 + 绕 X 轴微倾。手写矩阵比引 gl-matrix 省 30KB。
     列主序，与 WebGL 的 uniformMatrix4fv 一致。 */
  function mvp(aspect) {
    var cy = Math.cos(ry), sy = Math.sin(ry);
    var cx = Math.cos(rx), sx = Math.sin(rx);
    var f = 1 / Math.tan(0.55), near = 0.1, far = 100;
    var nf = 1 / (near - far);
    var persp = [
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ];
    var rotY = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
    var rotX = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
    var view = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -3.4, 1];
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
    return mul(mul(persp, view), mul(rotY, rotX));
  }

  function hex2rgb(hex) {
    var h = String(hex || "#9ADBB0").replace("#", "");
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0x9ADBB0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function colorOf(id) {
    /* 优先用 battle-art 已定义的角色主色，没有就退回精灵系统的稳定配色 */
    if (typeof BATTLE_ART !== "undefined") {
      var h = BATTLE_ART.heroColor ? BATTLE_ART.heroColor(id) : null;
      if (h) return hex2rgb(h);
    }
    if (typeof SPRITES !== "undefined" && SPRITES.paletteOf) {
      return hex2rgb(SPRITES.paletteOf(id || "fox").body);
    }
    return hex2rgb("#9ADBB0");
  }

  function frame() {
    if (!alive) return;
    if (spin && !dragging) ry += 0.012;
    var w = canvas.width, h = canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(uMVP, false, new Float32Array(mvp(w / h)));
    gl.uniform3fv(uColor, new Float32Array(colorOf(currentId)));
    gl.uniform3f(uLight, -0.35, 0.82, 0.72);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(aNormal);
    gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
    gl.drawElements(gl.TRIANGLES, 60, gl.UNSIGNED_SHORT, 0);
    raf = requestAnimationFrame(frame);
  }

  function onDown(e) {
    dragging = true;
    var t = e.touches ? e.touches[0] : e;
    lastX = t.clientX;
    lastY = t.clientY;
    if (e.preventDefault) e.preventDefault();
  }
  function onMove(e) {
    if (!dragging) return;
    var t = e.touches ? e.touches[0] : e;
    ry += (t.clientX - lastX) * 0.012;
    rx += (t.clientY - lastY) * 0.008;
    if (rx > 0.85) rx = 0.85;
    if (rx < -0.85) rx = -0.85;
    lastX = t.clientX;
    lastY = t.clientY;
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
    var s = Math.min(box.clientWidth, box.clientHeight) || 116;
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

      var g = geometry(), data = [];
      for (var i = 0; i < g.v.length; i += 1) {
        var o = g.v[i];
        if (o.p) data.push(o.p[0], o.p[1], o.p[2], o.n[0], o.n[1], o.n[2]);
        else data.push(o[0], o[1], o[2], 0, 1, 0);
      }
      buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      idx = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.STATIC_DRAW);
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
    currentId = id || currentId;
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
