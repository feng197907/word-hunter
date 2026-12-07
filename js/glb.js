/* 精灵皮肤 · 真 3D 模型预览（原生 WebGL2 + 自写 GLB 解析 + PBR，ES5，零依赖）
 *
 * 与旧的 skin3d.js（程序化几何体）不同：这里加载 AI 生成、带 PBR 贴图的
 * GLB 模型（models/<id>.glb），用自写的 glTF 2.0 解析器读出网格与贴图，
 * 再用 WebGL2 做一次近似的 PBR 光照（baseColor + normal + MR 三图）。
 * 画质接近 2D 插画，能 360° 转着看细节。
 *
 * 为什么不用 Three.js：项目契约是「零外链、ES5、单文件/随包分发」，
 * three.min.js 经典版 +600KB 且 r160 起只发 ES Module。这里全手写。
 *
 * 模型外置：models/*.glb 与 HTML 同目录，运行时 fetch 按需加载并缓存。
 * 加载中 / 失败 / WebGL2 不可用 -> 回退到原来的内联 SVG（由 shop.js 决定）。
 *
 * 契约（与 SKIN3D 一致，shop.js 已按此调用）：
 *   - SKIN3D.supported()          返回能否渲染（WebGL2）
 *   - SKIN3D.mount(box, id)       幂等；返回 boolean 表示是否已开始渲染
 *   - SKIN3D.unmount()            停 rAF、释放 GL 资源
 *   - SKIN3D.loadState()          返回当前加载状态，供 shop.js 显示提示
 */
var SKIN3D = (function () {
  "use strict";

  var gl = null, canvas = null, box = null;
  var prog = null, u = {};                 /* uniform locations */
  var model = null;                        /* 当前已上传的 GPU 模型 */
  var modelId = "";
  var cache = {};                          /* id -> 解析后的 CPU 模型，避免重复 fetch */
  var raf = 0, ry = 1.92, rx = 0.02, dragging = false, lastX = 0, lastY = 0;
  var spin = true, alive = false, gen = 0; /* gen 防止异步加载回来时角色已切换 */
  var loadState = "idle";                  /* idle/loading/ready/error */

  /* ---------- WebGL2 检测 ---------- */
  function supported() {
    if (gl) return true;
    try {
      var c = document.createElement("canvas");
      var g = c.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false });
      return !!g;
    } catch (e) { return false; }
  }

  /* ---------- 矩阵（列主序，与 GLSL 一致） ---------- */
  function mIdent() { return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; }
  function mMul(a, b) {
    var o = new Array(16), i, j, k;
    for (i = 0; i < 4; i += 1) for (j = 0; j < 4; j += 1) {
      var s = 0;
      for (k = 0; k < 4; k += 1) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
    return o;
  }
  function mPersp(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return [f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0];
  }
  function mLookAt(eye, center, up) {
    var z = norm3([eye[0]-center[0], eye[1]-center[1], eye[2]-center[2]]);
    var x = norm3(cross3(up, z));
    var y = cross3(z, x);
    return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0,
            -dot3(x,eye), -dot3(y,eye), -dot3(z,eye), 1];
  }
  function mRotX(a) { var c=Math.cos(a),s=Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; }
  function mRotY(a) { var c=Math.cos(a),s=Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; }
  function mScale(x,y,z) { return [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]; }
  function norm3(v){var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
  function cross3(a,b){return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];}
  function dot3(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}

  /* ---------- GLB 解析 ---------- */
  function parseGLB(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error("not glb"); /* 'glTF' */
    var len = dv.getUint32(8, true);
    var off = 12, json = null, bin = null;
    while (off + 8 <= len && off + 8 <= buf.byteLength) {
      var clen = dv.getUint32(off, true), ctype = dv.getUint32(off + 4, true);
      var chunk = new Uint8Array(buf, off + 8, clen);
      if (ctype === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(chunk)); /* JSON */
      else if (ctype === 0x004E4942) bin = chunk;                                    /* BIN\0 */
      off += 8 + clen + ((4 - clen % 4) % 4);
    }
    if (!json || !bin) throw new Error("glb chunks missing");
    return { json: json, bin: bin };
  }

  var COMP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  var NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  /* 读一个 accessor：按 bufferView 的 byteStride 处理交错数据 */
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

  /* 把 glTF 解析成 CPU 模型：展开索引、归一化包围盒到 [-1,1]、记录贴图 mime/字节。
     贴图解码放到 GPU 上传阶段（用 Blob + createImageBitmap 或 Image）。 */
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
    /* AI 生成的模型是 Z-up（Blender 默认），glTF 约定是 Y-up。
       把 (x,y,z) -> (x,z,-y) 转成 Y-up，否则角色会横躺在屏幕上（看到头顶）。
       法线同样要转。之后再算包围盒中心与缩放。 */
    function upAxis(a) {
      var out = new Float32Array(a.length), i;
      for (i = 0; i < a.length; i += 3) {
        /* AI 模型的「上」是 -Z，取反让它站正 */
        out[i] = a[i]; out[i+1] = -a[i+2]; out[i+2] = a[i+1];
      }
      return out;
    }
    pos = upAxis(pos);
    if (nrm) nrm = upAxis(nrm);
    /* 包围盒 -> 中心与缩放 */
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
    /* 材质贴图：glTF 的 pbrMetallicRoughness 里 baseColorTexture / metallicRoughnessTexture / normalTexture */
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

  /* ---------- Shader（近似 PBR：方向光 + 环境项 + 法线贴图） ---------- */
  var VS =
    "#version 300 es\n" +
    "in vec3 aPos; in vec3 aNrm; in vec2 aUV;" +
    "uniform mat4 uMVP; uniform mat4 uModel;" +
    "out vec3 vN; out vec3 vWorld; out vec2 vUV;" +
    "void main(){" +
    "  vec4 w = uModel * vec4(aPos,1.0);" +
    "  vWorld = w.xyz; vN = normalize(mat3(uModel) * aNrm); vUV = aUV;" +
    "  gl_Position = uMVP * vec4(aPos,1.0);" +
    "}";
  var FS =
    "#version 300 es\n" +
    "precision highp float;" +
    "in vec3 vN; in vec3 vWorld; in vec2 vUV;" +
    "uniform sampler2D uBase; uniform sampler2D uMR; uniform sampler2D uNormal;" +
    "uniform int uHasNormal; uniform vec3 uEye;" +
    "out vec4 frag;" +
    "void main(){" +
    "  vec3 L = normalize(vec3(-0.35,0.82,0.72));" +
    "  vec3 base = texture(uBase, vUV).rgb;" +
    "  vec3 N = normalize(vN);" +
    "  if(uHasNormal==1){ vec3 t=texture(uNormal,vUV).rgb*2.0-1.0; N=normalize(N + t*0.55); }" +
    "  vec3 V = normalize(uEye - vWorld);" +
    "  vec3 H = normalize(L + V);" +
    "  float diff = max(dot(N, L),0.0);" +
    "  float spec = pow(max(dot(N,H),0.0), 34.0) * 0.32;" +
    "  float amb = 0.62;" +
    "  vec3 c = base*(amb + 0.38*diff) + vec3(spec);" +
    "  float rim = pow(1.0 - max(dot(N,V),0.0), 3.0)*0.20;" +
    "  c += vec3(rim);" +
    "  frag = vec4(c,1.0);" +
    "}";

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
    return s;
  }
  function buildProgram() {
    var vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    prog = p;
    u.aPos = gl.getAttribLocation(p, "aPos");
    u.aNrm = gl.getAttribLocation(p, "aNrm");
    u.aUV = gl.getAttribLocation(p, "aUV");
    u.mvp = gl.getUniformLocation(p, "uMVP");
    u.model = gl.getUniformLocation(p, "uModel");
    u.base = gl.getUniformLocation(p, "uBase");
    u.mr = gl.getUniformLocation(p, "uMR");
    u.normal = gl.getUniformLocation(p, "uNormal");
    u.hasNormal = gl.getUniformLocation(p, "uHasNormal");
    u.eye = gl.getUniformLocation(p, "uEye");
    return true;
  }

  /* ---------- 贴图上传 ---------- */
  function makeTexture(img, unit) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  /* 用 Image + objectURL 解码 glTF 贴图字节（同步路径靠 image.onload，异步） */
  function decodeImage(info, cb) {
    if (!info) { cb(null); return; }
    var blob = new Blob([info.bytes], { type: info.mime });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); cb(img); };
    img.onerror = function () { URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }

  /* ---------- GPU 上传 ---------- */
  function uploadModel(m, cb) {
    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    function attrib(loc, data, size) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    attrib(u.aPos, m.pos, 3);
    attrib(u.aNrm, m.nrm || new Float32Array(m.pos.length), 3);
    attrib(u.aUV, m.uv || new Float32Array(m.pos.length / 3 * 2), 2);
    var ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    var need = [m.tex.base, m.tex.normal];
    var got = [null, null], done = 0;
    function finish() {
      var baseTex = got[0] ? makeTexture(got[0], 0) : null;
      var normTex = got[1] ? makeTexture(got[1], 2) : null;
      if (!baseTex) { /* 没贴图就用白色 1x1 纹理 */
        baseTex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, baseTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
          new Uint8Array([240, 240, 235, 255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      }
      cb({ vao: vao, count: m.indices.length, baseTex: baseTex, normTex: normTex, hasNormal: !!normTex });
    }
    if (!need[0]) { finish(); return; }
    decodeImage(need[0], function (img0) {
      got[0] = img0; done += 1;
      if (need[1]) decodeImage(need[1], function (img1) { got[1] = img1; finish(); });
      else finish();
    });
  }

  function ensureGL() {
    if (gl) return true;
    canvas = document.createElement("canvas");
    canvas.className = "skin3d-canvas";
    /* 皮肤卡里 .skin-hero-art 是个小头像方块：宽屏 116px、窄屏 96px（见 style.css）。
       不能读 box.clientWidth —— 3D 模式下 box 已被 flex 压缩。按断点取固定值，
       dpr=2 出清晰缓冲；canvas 用 100% 填满 box，避免溢出盖住标题。 */
    var s = (window.innerWidth <= 560) ? 96 : 116;
    canvas.width = s * 2; canvas.height = s * 2;
    canvas.style.width = "100%"; canvas.style.height = "100%";
    gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false });
    if (!gl) return false;
    if (!buildProgram()) { gl = null; return false; }
    /* 清掉「加载中」占位，只保留 canvas */
    while (box.firstChild) box.removeChild(box.firstChild);
    box.appendChild(canvas);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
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

  /* ---------- 加载与缓存 ---------- */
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
      if (myGen !== gen) return;          /* 角色已切换，丢弃这次结果 */
      cb(null, m);
    }).catch(function (e) { cb(e); });
  }

  function draw() {
    if (!alive || !model) return;
    if (spin && !dragging) ry += 0.006;
    var s = canvas.width;
    gl.viewport(0, 0, s, s);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var proj = mPersp(Math.PI / 5, 1, 0.1, 100);
    var view = mLookAt([0, 0.05, 3.0], [0, 0, 0], [0, 1, 0]);
    var rot = mMul(mRotY(ry), mRotX(rx));
    var modelM = mMul(rot, mScale(1, 1, 1));
    var mvp = mMul(proj, mMul(view, modelM));
    gl.useProgram(prog);
    gl.bindVertexArray(model.vao);
    gl.uniformMatrix4fv(u.mvp, false, new Float32Array(mvp));
    gl.uniformMatrix4fv(u.model, false, new Float32Array(modelM));
    gl.uniform3f(u.eye, 0, 0.05, 3.0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, model.baseTex); gl.uniform1i(u.base, 0);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, model.normTex || model.baseTex); gl.uniform1i(u.normal, 2);
    gl.uniform1i(u.hasNormal, model.hasNormal ? 1 : 0);
    gl.drawElements(gl.TRIANGLES, model.count, gl.UNSIGNED_SHORT, 0);
    raf = requestAnimationFrame(draw);
  }

  /* ---------- 对外契约 ---------- */
  function mount(target, id, cb) {
    box = target;
    if (!supported() || !ensureGL()) return false;
    /* 若 box 被 shop.js 重设成占位（切皮肤时），把已有的 canvas 放回去 */
    var hasCanvas = false, ch = box.children, ci;
    for (ci = 0; ci < ch.length; ci += 1) if (ch[ci] === canvas) hasCanvas = true;
    if (!hasCanvas) { while (box.firstChild) box.removeChild(box.firstChild); box.appendChild(canvas); }
    alive = true;
    gen += 1;
    var myGen = gen;
    if (id === modelId && model) { cancelAnimationFrame(raf); draw(); if (cb) cb(true); return true; }
    loadState = "loading";
    fetchModel(id, function (err, m) {
      if (err || myGen !== gen || !alive) { loadState = "error"; if (cb) cb(false); return; }
      uploadModel(m, function (gpu) {
        if (myGen !== gen || !alive) return;
        if (model) { /* 释放旧模型 */
          gl.deleteVertexArray(model.vao);
          if (model.baseTex) gl.deleteTexture(model.baseTex);
          if (model.normTex) gl.deleteTexture(model.normTex);
        }
        model = gpu; modelId = id; loadState = "ready";
        ry = 1.92; rx = 0.02;
        cancelAnimationFrame(raf); draw();
        if (cb) cb(true);
      });
    });
    return true;
  }
  function unmount() {
    alive = false; gen += 1;
    cancelAnimationFrame(raf);
    /* 不清 canvas / gl：再次 mount 复用，避免反复建 context */
  }
  function loadStateOf() { return loadState; }

  return {
    supported: supported,
    mount: mount,
    unmount: unmount,
    loadState: loadStateOf
  };
})();
