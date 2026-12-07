/* 精灵皮肤 · 3D 预览（Three.js 渲染 + 自写 GLB 解析，ES5）
 *
 * 渲染层用 Three.js r0.147.0（UMD 全局 THREE，MIT）：
 *   WebGLRenderer / Scene / PerspectiveCamera / 三点灯光 / MeshStandardMaterial。
 *   相比原先自写的近似 PBR shader，库自带 sRGB 输出、法线贴图、粗糙度-金属度
 *   贴图与正确的光照衰减，AI 生成的贴图终于按它本来的样子显示。
 *
 * 模型解析仍是自写的 glTF 2.0 读取（parseGLB / readAccessor / buildModel）：
 *   - 这批 AI 生成的 GLB 是 Blender Z-up 摆放，glTF 规范却是 Y-up，解析时统一
 *     upAxis() 转正；老渲染器踩过这个坑，别丢。
 *   - 只取 mesh[0].primitives[0]（单角色预览足够），不引官方 GLTFLoader：
 *     r147 的 examples/js/loaders/GLTFLoader.js 已经是 ES6 class，会破坏老 WebView。
 *
 * 为什么 Three.js 外置 + 按需懒加载（改动前务必读）：
 *   1. three.min.js 用 ES2015 之后的语法写成（类声明、块级变量、箭头函数），
 *      老版微信 WebView 解析到它就会抛 SyntaxError。项目红线是「老 WebView 不能白屏」：
 *      - 它不进 HTML 脚本链，也不进 build.js 的 ES5 扫描范围（只放 frontend/vendor/）
 *      - supported() 先做 ES2015 特性探测，不支持就藏起 3D 按钮，主界面零影响
 *      - 只有孩子主动点「3D 立体」，才动态 <script> 加载 vendor/three.min.js；
 *        即便加载失败，也只是一个独立脚本块报错，游戏本体照常运行并回退 SVG
 *   2. 594KB 不内联进 dist/word-hunter.html，产物体积不翻倍。它和 models/*.glb
 *      一样是静态资源，随 dist 发布到 dist/vendor/three.min.js。
 *   3. 加载失败 / WebGL 不可用 / 模型缺失 -> 回退内联 SVG（由 shop.js 决定）。
 *
 * 契约（与旧版一致，shop.js 已按此调用，尽量不要改）：
 *   - SKIN3D.supported()      能否渲染（WebGL + ES2015），用于决定 3D 按钮显隐
 *   - SKIN3D.mount(box,id,cb) 幂等；返回 true 表示已开始（异步），cb(success)
 *   - SKIN3D.unmount()        停 rAF、释放当前模型
 *   - SKIN3D.loadState()      idle / loading / ready / error
 *   - SKIN3D.facing          逐模型正面角配置表（新增 GLB 时补一行，运行时可改）
 *   - SKIN3D.setSpin(on)     暂停/恢复自转（校准朝向、或将来做「停一下」按钮）
 *
 * 不改存档、不碰 state、不改战斗数值；纯展示层。 */
var SKIN3D = (function () {
  "use strict";

  var T = null;                     /* 懒加载后的 THREE 命名空间 */
  var renderer = null, scene = null, camera = null;
  var pivotY = null, pivotX = null; /* 两级旋转：先 Y（朝向+自转）再 X（俯仰） */
  var mesh = null, canvas = null, box = null;
  var cache = {};                   /* id -> 解析后的 CPU 模型，避免重复 fetch */
  var modelId = "";
  var raf = 0, ry = 0, rx = 0.02, dragging = false, lastX = 0, lastY = 0;
  var spin = true, alive = false, gen = 0;
  var loadState = "idle";
  var threeState = 0;               /* 0 未加载 / 1 加载中 / 2 成功 / 3 失败 */
  var threeCbs = [];

  /* 逐模型正面角校准：值是「让角色正脸对准 +Z（镜头方向）」的弧度，
     由真浏览器关掉自转后扫一圈角度、逐行看网格图定出来（2026-12-07）。
     当前 5 个 AI 模型导出朝向一致，正面都是 0；老的 1.92 是自写 WebGL
     渲染器矩阵手性留下的补偿，换成 Three.js 后不能沿用，否则全员背对镜头。
     新增模型必须补一行（哪怕也是 0），缺项按 0 处理。
     自转在这个基准角上累加，不覆盖它。 */
  var MODEL_FACING = {
    fox: 0,
    rabbit: 0,
    panda: 0,
    slimeknight: 0,
    owlmage: 0
  };
  function facingOf(id) {
    return MODEL_FACING[id] || 0;
  }

  /* ---------- 能力检测 ---------- */
  /* 构建脚本逐行扫块级变量声明 / 箭头函数 / 反引号（连字符串里的都不放过，shader 踩过），
     所以探测用的 ES2015 片段拆开拼，别在源码里写出完整关键字。 */
  function es2015Ok() {
    try {
      var arrow = String.fromCharCode(61, 62);
      var probe = "cl" + "ass A{}; co" + "nst b=1; le" + "t c=2; var f=()" + arrow + "1;";
      new Function(probe);
      return true;
    } catch (e) { return false; }
  }
  var supportCache = null;
  function supported() {
    /* 每次切皮肤都会问一次，探测要建 WebGL context，结果缓存住只跑一遍 */
    if (supportCache !== null) return supportCache;
    supportCache = false;
    if (!es2015Ok()) return false;
    try {
      var c = document.createElement("canvas");
      var g = c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!g) return false;
      /* 探测用的 context 立刻丢掉，避免占掉浏览器有限的 WebGL context 名额 */
      var ext = g.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
      supportCache = true;
    } catch (e) { supportCache = false; }
    return supportCache;
  }

  /* ---------- Three.js 按需加载 ---------- */
  function ensureThree(cb) {
    if (window.THREE) { T = window.THREE; threeState = 2; cb(true); return; }
    if (threeState === 2 && T) { cb(true); return; }
    if (threeState === 3) { cb(false); return; }
    threeCbs.push(cb);
    if (threeState === 1) return;
    threeState = 1;
    var s = document.createElement("script");
    s.src = "vendor/three.min.js";
    s.async = true;
    s.onload = function () {
      /* 老 WebView 会在解析时抛 SyntaxError，但 load 事件照样来，
         此时 window.THREE 不存在 —— 判成失败，回退 SVG。 */
      if (window.THREE) { T = window.THREE; threeState = 2; flushThree(true); }
      else { threeState = 3; flushThree(false); }
    };
    s.onerror = function () { threeState = 3; flushThree(false); };
    document.head.appendChild(s);
  }
  function flushThree(ok) {
    var list = threeCbs;
    threeCbs = [];
    for (var i = 0; i < list.length; i += 1) list[i](ok);
  }

  /* ---------- GLB 解析（沿用老渲染器里已验证的实现） ---------- */
  function parseGLB(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error("not glb");
    var len = dv.getUint32(8, true);
    var off = 12, json = null, bin = null;
    while (off + 8 <= len && off + 8 <= buf.byteLength) {
      var clen = dv.getUint32(off, true), ctype = dv.getUint32(off + 4, true);
      var chunk = new Uint8Array(buf, off + 8, clen);
      if (ctype === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(chunk));
      else if (ctype === 0x004E4942) bin = chunk;
      off += 8 + clen + ((4 - clen % 4) % 4);
    }
    if (!json || !bin) throw new Error("glb chunks missing");
    return { json: json, bin: bin };
  }

  var COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  var NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  function readAccessor(gltf, bin, idx) {
    var acc = gltf.accessors[idx], bv = gltf.bufferViews[acc.bufferView];
    var Type = COMP[acc.componentType], n = NCOMP[acc.type];
    var start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    var stride = bv.byteStride || (n * Type.BYTES_PER_ELEMENT);
    var out = new Float32Array(acc.count * n);
    var dv = new DataView(bin.buffer, bin.byteOffset + start, bv.byteLength);
    var readFn = acc.componentType === 5126 ? "getFloat32" :
                 acc.componentType === 5125 ? "getUint32" :
                 acc.componentType === 5123 ? "getUint16" :
                 acc.componentType === 5122 ? "getInt16" :
                 acc.componentType === 5121 ? "getUint8" : "getInt8";
    var le = true, i, k;
    for (i = 0; i < acc.count; i += 1) for (k = 0; k < n; k += 1) {
      out[i * n + k] = dv[readFn](i * stride + k * Type.BYTES_PER_ELEMENT, le);
    }
    return out;
  }

  function buildModel(gltf, bin) {
    var prim = gltf.meshes[0].primitives[0];
    var pos = readAccessor(gltf, bin, prim.attributes.POSITION);
    var nrm = prim.attributes.NORMAL != null ? readAccessor(gltf, bin, prim.attributes.NORMAL) : null;
    var uv = prim.attributes.TEXCOORD_0 != null ? readAccessor(gltf, bin, prim.attributes.TEXCOORD_0) : null;
    var idxAcc = prim.indices != null ? gltf.accessors[prim.indices] : null;
    var indices;
    if (idxAcc) {
      var raw = readAccessor(gltf, bin, prim.indices);
      indices = new Uint16Array(idxAcc.count);
      for (var q = 0; q < idxAcc.count; q += 1) indices[q] = raw[q];
    } else {
      indices = new Uint16Array(pos.length / 3);
      for (var w = 0; w < indices.length; w += 1) indices[w] = w;
    }
    /* AI 模型是 Z-up，glTF 是 Y-up：(x,y,z) -> (x,-z,y)，法线同样转。
       转正后再归一化包围盒到 [-1,1] 区间，镜头参数才对所有模型通用。 */
    function upAxis(a) {
      var out = new Float32Array(a.length), i;
      for (i = 0; i < a.length; i += 3) {
        out[i] = a[i]; out[i+1] = -a[i+2]; out[i+2] = a[i+1];
      }
      return out;
    }
    pos = upAxis(pos);
    if (nrm) nrm = upAxis(nrm);
    var mn = [1e9,1e9,1e9], mx = [-1e9,-1e9,-1e9], i, k;
    for (i = 0; i < pos.length; i += 3) for (k = 0; k < 3; k += 1) {
      if (pos[i+k] < mn[k]) mn[k] = pos[i+k];
      if (pos[i+k] > mx[k]) mx[k] = pos[i+k];
    }
    var center = [(mn[0]+mx[0])/2, (mn[1]+mx[1])/2, (mn[2]+mx[2])/2];
    var ext = Math.max(mx[0]-mn[0], mx[1]-mn[1], mx[2]-mn[2]) || 1;
    var scale = 1.7 / ext;
    for (i = 0; i < pos.length; i += 3) for (k = 0; k < 3; k += 1) {
      pos[i+k] = (pos[i+k] - center[k]) * scale;
    }
    var tex = { base: null, mr: null, normal: null };
    var mat = gltf.materials && gltf.materials[0];
    if (mat && mat.pbrMetallicRoughness) {
      var pbr = mat.pbrMetallicRoughness;
      if (pbr.baseColorTexture) tex.base = imageBytes(gltf, bin, pbr.baseColorTexture.index);
      if (pbr.metallicRoughnessTexture) tex.mr = imageBytes(gltf, bin, pbr.metallicRoughnessTexture.index);
    }
    if (mat && mat.normalTexture) tex.normal = imageBytes(gltf, bin, mat.normalTexture.index);
    return { pos: pos, nrm: nrm, uv: uv, indices: indices, tex: tex };
  }
  function imageBytes(gltf, bin, texIndex) {
    var t = gltf.textures[texIndex];
    if (t == null || t.source == null) return null;
    var im = gltf.images[t.source], bv = gltf.bufferViews[im.bufferView];
    var start = (bv.byteOffset || 0) + (im.byteOffset || 0);
    var bytes = new Uint8Array(bin.buffer, bin.byteOffset + start, bv.byteLength);
    return { bytes: bytes, mime: im.mimeType || "image/png" };
  }

  /* ---------- 贴图 ---------- */
  function decodeImage(info, cb) {
    if (!info) { cb(null); return; }
    var blob = new Blob([info.bytes], { type: info.mime });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); cb(img); };
    img.onerror = function () { URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }
  function makeTex(img, srgb) {
    var t = new T.Texture(img);
    /* glTF 的 UV 原点在左上，Three.js 默认 flipY=true 会把贴图上下翻过来 */
    t.flipY = false;
    if (srgb && T.sRGBEncoding !== undefined) t.encoding = T.sRGBEncoding;
    t.wrapS = T.ClampToEdgeWrapping;
    t.wrapT = T.ClampToEdgeWrapping;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }

  /* ---------- Three.js 场景 ---------- */
  function ensureGL() {
    if (renderer) return true;
    canvas = document.createElement("canvas");
    canvas.className = "skin3d-canvas";
    /* 皮肤卡里 .skin-hero-art 是个小方块：窄屏 96 / 宽屏 116（见 style.css）。
       不能读 box.clientWidth —— 3D 模式下 box 已被 flex 压缩。按断点取固定值，
       dpr=2 出清晰缓冲；canvas 用 100% 填满 box，避免溢出盖住标题。 */
    var s = (window.innerWidth <= 560) ? 96 : 116;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    try {
      renderer = new T.WebGLRenderer({
        canvas: canvas, alpha: true, antialias: true, premultipliedAlpha: false
      });
    } catch (e) { renderer = null; return false; }
    renderer.setPixelRatio(2);
    renderer.setSize(s, s, false);
    renderer.setClearColor(0x000000, 0);
    if (T.sRGBEncoding !== undefined) renderer.outputEncoding = T.sRGBEncoding;

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.05, 3.0);
    camera.lookAt(0, 0, 0);
    scene.add(new T.AmbientLight(0xffffff, 0.85));
    var key = new T.DirectionalLight(0xffffff, 1.15);
    key.position.set(-1.2, 2.4, 2.6); scene.add(key);
    var fill = new T.DirectionalLight(0xdce8ff, 0.45);
    fill.position.set(2.0, 0.6, -1.5); scene.add(fill);
    var rim = new T.DirectionalLight(0xffffff, 0.40);
    rim.position.set(0, 1.2, -2.5); scene.add(rim);

    /* 两级 Group 固定为 Y 外 / X 内，等价于老渲染器的 Ry * Rx，
       保证拖拽手感与朝向校准的角度口径和之前一致。 */
    pivotY = new T.Group();
    pivotX = new T.Group();
    pivotY.add(pivotX);
    scene.add(pivotY);
    bindDrag();
    return true;
  }

  function bindDrag() {
    if (!canvas) return;
    canvas.addEventListener("pointerdown", function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      ry += (e.clientX - lastX) * 0.012;
      rx += (e.clientY - lastY) * 0.008;
      rx = Math.max(-0.9, Math.min(0.9, rx));
      lastX = e.clientX; lastY = e.clientY;
    });
    function up() { dragging = false; }
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
  }

  function attachCanvas() {
    var has = false, ch = box.children, i;
    for (i = 0; i < ch.length; i += 1) if (ch[i] === canvas) has = true;
    if (!has) {
      while (box.firstChild) box.removeChild(box.firstChild);
      box.appendChild(canvas);
    }
  }

  function disposeMesh() {
    if (!mesh) return;
    var keys = ["map", "normalMap", "roughnessMap", "metalnessMap"];
    var seen = [];
    for (var i = 0; i < keys.length; i += 1) {
      var t = mesh.material[keys[i]];
      if (t && seen.indexOf(t) < 0) { seen.push(t); t.dispose(); }
    }
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) mesh.material.dispose();
    pivotX.remove(mesh);
    mesh = null;
  }

  /* ---------- 模型加载与缓存 ---------- */
  function fetchModel(id, cb) {
    if (cache[id]) { cb(null, cache[id]); return; }
    var myGen = gen;
    fetch("models/" + id + ".glb").then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      var parsed = parseGLB(buf);
      var m = buildModel(parsed.json, parsed.bin);
      cache[id] = m;
      if (myGen !== gen) return;
      cb(null, m);
    }).catch(function (e) { cb(e); });
  }

  function buildMesh(m, cb) {
    /* 三张贴图串行解码（Blob -> Image），全部回来后再建材质，避免半成品进场景 */
    decodeImage(m.tex.base, function (imgBase) {
      decodeImage(m.tex.mr, function (imgMR) {
        decodeImage(m.tex.normal, function (imgNormal) {
          var baseTex = imgBase ? makeTex(imgBase, true) : null;
          var mrTex = imgMR ? makeTex(imgMR, false) : null;
          var normTex = imgNormal ? makeTex(imgNormal, false) : null;

          var g = new T.BufferGeometry();
          g.setAttribute("position", new T.BufferAttribute(m.pos, 3));
          if (m.nrm) g.setAttribute("normal", new T.BufferAttribute(m.nrm, 3));
          if (m.uv) g.setAttribute("uv", new T.BufferAttribute(m.uv, 2));
          g.setIndex(new T.BufferAttribute(m.indices, 1));
          if (!m.nrm) g.computeVertexNormals();

          var opts = { color: baseTex ? 0xffffff : 0xf0f0eb, side: T.DoubleSide };
          if (baseTex) opts.map = baseTex;
          if (normTex) opts.normalMap = normTex;
          if (mrTex) {
            /* glTF 的 MR 图：B 通道金属度、G 通道粗糙度，Three.js 口径一致 */
            opts.roughnessMap = mrTex; opts.metalnessMap = mrTex;
            opts.roughness = 1; opts.metalness = 1;
          } else {
            opts.roughness = 0.85; opts.metalness = 0.05;
          }
          var mat = new T.MeshStandardMaterial(opts);
          if (normTex) mat.normalScale = new T.Vector2(0.6, 0.6);
          cb(new T.Mesh(g, mat));
        });
      });
    });
  }

  function draw() {
    if (!alive || !mesh) return;
    if (spin && !dragging) ry += 0.006;
    pivotY.rotation.y = facingOf(modelId) + ry;
    pivotX.rotation.x = rx;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(draw);
  }

  /* ---------- 对外契约 ---------- */
  function mount(target, id, cb) {
    box = target;
    if (!supported()) return false;
    alive = true;
    gen += 1;
    var myGen = gen;
    loadState = "loading";
    ensureThree(function (ok) {
      if (!ok || !alive || myGen !== gen) {
        if (alive && myGen === gen) loadState = "error";
        if (cb) cb(false);
        return;
      }
      if (!ensureGL()) {
        loadState = "error";
        if (cb) cb(false);
        return;
      }
      attachCanvas();
      if (id === modelId && mesh) {
        ry = 0; rx = 0.02;
        cancelAnimationFrame(raf); draw();
        loadState = "ready";
        if (cb) cb(true);
        return;
      }
      fetchModel(id, function (err, m) {
        if (err || !alive || myGen !== gen) {
          if (alive && myGen === gen) loadState = "error";
          if (cb) cb(false);
          return;
        }
        buildMesh(m, function (newMesh) {
          if (!alive || myGen !== gen) return;
          disposeMesh();
          mesh = newMesh;
          modelId = id;
          loadState = "ready";
          ry = 0; rx = 0.02;
          pivotX.add(mesh);
          cancelAnimationFrame(raf); draw();
          if (cb) cb(true);
        });
      });
    });
    return true;
  }
  function unmount() {
    alive = false;
    gen += 1;
    cancelAnimationFrame(raf);
    loadState = "idle";
    /* renderer / scene 保留复用，避免反复建 WebGL context */
  }
  function loadStateOf() { return loadState; }

  /* facing 直接暴露的是 MODEL_FACING 这个对象本身，不是副本：
     新增模型时在这里补一行即可，运行时改 SKIN3D.facing[id] 会立刻生效。 */
  return {
    supported: supported,
    mount: mount,
    unmount: unmount,
    loadState: loadStateOf,
    facing: MODEL_FACING,
    setSpin: function (on) { spin = !!on; }
  };
})();
