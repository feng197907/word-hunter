/* 战斗角色美术：内联 SVG 手绘卡通角色，离线可用（微信老 WebView 也支持）。
 *
 * 立体语言的六条规矩（改任何角色都照这个来）：
 *   1. 填充用渐变，不用纯色——radial 做球体，linear 做布料。
 *   2. 描边分两档：外轮廓 3.2，内结构 1.6-1.8。一样粗就"平"。
 *   3. 右上角打一条边缘光（rim 渐变），把角色从背景里"拔"出来。
 *   4. 底部压一条 AO（环境遮蔽），接住落地阴影。
 *   5. 眼睛 = 径向渐变眼白底 + 主高光 + 副高光，别用纯黑点。
 *   6. 背后一层同色光晕，让剪影在暗色主题上也分得开。
 *
 * class 契约（CSS 动画靠它，不能改名）：
 *   .art-svg / .art-body / .art-head / .art-arm / .art-arm-front / .art-arm-back
 *   .art-weapon / .art-eye / .art-mouth / .art-mouth-normal / .art-mouth-hurt
 *   .art-cheek / .art-spark / .art-shadow / .art-bounce / .art-float
 *   .art-wing / .art-flame / .art-flame-in
 *
 * 所有渐变 id 必须全局唯一：同一页面可能同时出现同一角色的两份图
 * （战斗中 + 换装预览），id 撞了渐变会串。用 aid() 递增生成。
 */
var BATTLE_ART = {};

/* ---------- 底层工具 ---------- */
var _artUid = 0;
function aid(p) { _artUid++; return p + _artUid; }

/* 线性渐变：stops = [[offset, color], [offset, color, opacity]] */
function lg(id, stops, x1, y1, x2, y2) {
  var s = "";
  for (var i = 0; i < stops.length; i++) {
    var t = stops[i];
    s += '<stop offset="' + t[0] + '" stop-color="' + t[1] + '"' +
      (t[2] === undefined ? "" : ' stop-opacity="' + t[2] + '"') + "/>";
  }
  return '<linearGradient id="' + id + '" x1="' + (x1 === undefined ? 0 : x1) +
    '" y1="' + (y1 === undefined ? 0 : y1) + '" x2="' + (x2 === undefined ? 1 : x2) +
    '" y2="' + (y2 === undefined ? 1 : y2) + '">' + s + "</linearGradient>";
}

/* 径向渐变 */
function rg(id, stops, cx, cy, r) {
  var s = "";
  for (var i = 0; i < stops.length; i++) {
    var t = stops[i];
    s += '<stop offset="' + t[0] + '" stop-color="' + t[1] + '"' +
      (t[2] === undefined ? "" : ' stop-opacity="' + t[2] + '"') + "/>";
  }
  return '<radialGradient id="' + id + '" cx="' + (cx === undefined ? 0.5 : cx) +
    '" cy="' + (cy === undefined ? 0.5 : cy) + '" r="' + (r === undefined ? 0.5 : r) +
    '">' + s + "</radialGradient>";
}

function blurFilter(id, sd) {
  return '<filter id="' + id + '" x="-25%" y="-25%" width="150%" height="150%">' +
    '<feGaussianBlur stdDeviation="' + sd + '"/></filter>';
}

/* 三个通用渐变：边缘光 / 光晕 / 落地阴影。所有角色共用同一套参数，保证风格一致 */
function rimGrad(id) {
  return lg(id, [[0.44, "#FFF3D6", 0], [0.82, "#FFF0C8", 0.72], [1, "#FFFDF2", 0.94]], 0.15, 0, 1, 0.85);
}
function haloGrad(id, color, op) {
  return rg(id, [[0, color, op === undefined ? 0.26 : op], [1, color, 0]], 0.5, 0.5, 0.5);
}
function shGrad(id) {
  return rg(id, [[0, "#0E1424", 0.52], [0.6, "#0E1424", 0.22], [1, "#0E1424", 0]], 0.5, 0.5, 0.5);
}
function eyeGrad(id, a, b) {
  return rg(id, [[0, a || "#4A3A62"], [0.6, b || "#231A38"], [1, "#0C0816"]], 0.38, 0.32, 0.78);
}

/* 眼睛：渐变底 + 主高光 + 副高光，外面套 .art-eye 供表情动画缩放 */
function eye(x, y, r, ids) {
  return '<g class="art-eye">' +
    '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + +(r * 1.06).toFixed(1) +
    '" fill="url(#' + ids.eye + ')"/>' +
    '<circle cx="' + +(x - r * 0.34).toFixed(1) + '" cy="' + +(y - r * 0.42).toFixed(1) +
    '" r="' + +(r * 0.4).toFixed(1) + '" fill="#fff"/>' +
    '<circle cx="' + +(x + r * 0.3).toFixed(1) + '" cy="' + +(y + r * 0.46).toFixed(1) +
    '" r="' + +(r * 0.18).toFixed(1) + '" fill="#fff" opacity=".72"/>' +
    "</g>";
}
function cheek(x, y) {
  return '<ellipse class="art-cheek" cx="' + x + '" cy="' + y +
    '" rx="6.4" ry="3.6" fill="#FF7E96" opacity=".42"/>';
}
/* 双份嘴型：CSS 靠 .mood-hurt 在两者间切换 */
function mouth(cx, cy) {
  return '<path class="art-mouth art-mouth-normal" d="M' + (cx - 5.5) + " " + cy +
    " Q" + cx + " " + (cy + 5) + " " + (cx + 5.5) + " " + cy +
    '" fill="none" stroke="#2A2030" stroke-width="2" stroke-linecap="round"/>' +
    '<path class="art-mouth art-mouth-hurt" d="M' + (cx - 5.5) + " " + (cy + 3.5) +
    " Q" + cx + " " + (cy - 2.5) + " " + (cx + 5.5) + " " + (cy + 3.5) +
    '" fill="none" stroke="#2A2030" stroke-width="2" stroke-linecap="round"/>';
}
function spark(x, y, c) {
  return '<path class="art-spark" d="M' + x + " " + (y - 7) + " L" + (x + 2) + " " + (y - 2) +
    " L" + (x + 7) + " " + y + " L" + (x + 2) + " " + (y + 2) + " L" + x + " " + (y + 7) +
    " L" + (x - 2) + " " + (y + 2) + " L" + (x - 7) + " " + y + " L" + (x - 2) + " " + (y - 2) +
    ' Z" fill="' + (c || "#FFD45E") + '"/>';
}
/* 落地阴影：径向渐变软边。cy=104 紧贴脚底（角色脚底在 y≈98），
 * 之前画在 110 会掉到脚底下 10 来个像素，看起来像人浮着。
 * rx 由 CSS 在受击时缩放。 */
function shadowEl(id) {
  return '<ellipse class="art-shadow" cx="60" cy="104" rx="33" ry="6.4" fill="url(#' + id + ')"/>';
}
function artSvg(defs, body) {
  return '<svg class="art-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    (defs ? "<defs>" + defs + "</defs>" : "") + body + "</svg>";
}

/* ============================================================
 * 主角 5 套皮肤：共用骨架（.art-body / .art-arm-front / .art-arm-back /
 * .art-head / .art-weapon），只换头、配色、武器。挥砍与表情动画全皮肤通用。
 * id 对应 js/shop.js 的皮肤列表；别和敌人 key（slime / owl）撞名。
 * ============================================================ */

/* 狐狸猎手：橙白狐狸 + 绿猎装 + 弓（默认皮肤） */
function artHeroFox() {
  var d = {
    fur: aid("fur"), furD: aid("furD"), cream: aid("cream"), cloth: aid("cloth"),
    wood: aid("wood"), eye: aid("eye"), sh: aid("sh"), rim: aid("rim"), halo: aid("halo")
  };
  var INK = "#8A3A12", INK_S = "#12573A";
  var defs =
    lg(d.fur, [[0, "#FFC089"], [0.55, "#F5893D"], [1, "#C35E19"]]) +
    lg(d.furD, [[0, "#E9731F"], [1, "#9E4A10"]]) +
    lg(d.cream, [[0, "#FFFCF6"], [1, "#F0DCC0"]], 0, 0, 0, 1) +
    lg(d.cloth, [[0, "#4FC48A"], [0.5, "#2F9E6F"], [1, "#1A6B49"]]) +
    lg(d.wood, [[0, "#B07C48"], [1, "#6E4523"]]) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#A8E8B8");
  var body =
    '<ellipse cx="60" cy="62" rx="48" ry="52" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    /* 后臂：外深内亮双道描边做体积 */
    '<g class="art-arm art-arm-back">' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="#1E7A52" stroke-width="6.2" stroke-linecap="round"/>' +
    "</g>" +
    /* 躯干 */
    '<g class="art-body">' +
      '<path d="M46 96 L42 70 Q42 56 52 54 L68 54 Q78 56 78 70 L74 96 Z" fill="url(#' + d.cloth + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M52 58 L60 72 L68 58" fill="none" stroke="#EAF7EF" stroke-width="2.6" stroke-linecap="round" opacity=".92"/>' +
      '<rect x="43" y="85" width="34" height="7" rx="3.5" fill="#12573A"/>' +
      '<circle cx="60" cy="88.5" r="3.6" fill="#FFD45E" stroke="#B98A22" stroke-width="1.4"/>' +
      '<path d="M46 93 L74 93 L74 96 L46 96 Z" fill="#0E4630" opacity=".38"/>' +
      '<path d="M78 56 L78 70 L74 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3" stroke-linejoin="round"/>' +
    "</g>" +
    /* 前臂 + 拉弓手 */
    '<g class="art-arm art-arm-front">' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="#35B37C" stroke-width="6.2" stroke-linecap="round"/>' +
      '<circle cx="96" cy="82" r="5.4" fill="#F7C9A3" stroke="#C08A5E" stroke-width="1.8"/>' +
    "</g>" +
    /* 弓 */
    '<g class="art-weapon">' +
      '<path d="M96 44 Q111 68 96 95" fill="none" stroke="' + INK + '" stroke-width="6.2" stroke-linecap="round" opacity=".5"/>' +
      '<path d="M96 44 Q111 68 96 95" fill="none" stroke="url(#' + d.wood + ')" stroke-width="3.8" stroke-linecap="round"/>' +
      '<path d="M96 44 L96 95" stroke="#F3E6CF" stroke-width="1.5" opacity=".9"/>' +
    "</g>" +
    /* 头 */
    '<g class="art-head">' +
      '<path d="M36 32 L29 9 L52 23 Z" fill="url(#' + d.furD + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M84 32 L91 9 L68 23 Z" fill="url(#' + d.furD + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M39.5 30 L35.5 18 L47 25 Z" fill="#FFB89A" opacity=".9"/>' +
      '<path d="M80.5 30 L84.5 18 L73 25 Z" fill="#FFB89A" opacity=".9"/>' +
      /* 头形带颊毛尖，剪影才像狐狸不像狗 */
      '<path d="M34 27 Q60 12 86 27 L88 48 L95 54 L87 59 Q86 74 60 78 Q34 74 33 59 L25 54 L32 48 Z" fill="url(#' + d.fur + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      /* 白颊收窄，留出橙色边 */
      '<path d="M40 51 Q42 71 60 77 Q51 63 49 53 Z" fill="url(#' + d.cream + ')"/>' +
      '<path d="M80 51 Q78 71 60 77 Q69 63 71 53 Z" fill="url(#' + d.cream + ')"/>' +
      /* 口鼻缩小 */
      '<path d="M50 56 Q60 52 70 56 L66 66 Q60 70 54 66 Z" fill="#FFF6ED" stroke="#E2C9AC" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M57 59.5 L63 59.5 L60 63.5 Z" fill="#2A2030"/>' +
      eye(48, 44, 5.4, d) + eye(72, 44, 5.4, d) +
      '<path d="M42.6 39 Q48 35.6 53.4 39" fill="none" stroke="#B8520F" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>' +
      '<path d="M66.6 39 Q72 35.6 77.4 39" fill="none" stroke="#B8520F" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>' +
      cheek(39, 57) + cheek(81, 57) +
      '<path d="M55.5 70 Q60 74 64.5 70" fill="none" stroke="#2A2030" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M86 27 L88 48 L95 54 L87 59 Q86 74 60 78" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M50 75 Q60 80 70 75" fill="none" stroke="#8A3A12" stroke-width="1.8" opacity=".28"/>' +
    "</g>" +
    spark(20, 40, "#FFE08A");
  return artSvg(defs, body);
}

/* 兔子法师：奶油兔 + 紫袍 + 尖帽 + 星辉法杖 */
function artHeroRabbit() {
  var d = {
    coat: aid("rcoat"), cloth: aid("rcloth"), hat: aid("rhat"), wood: aid("rwood"),
    eye: aid("reye"), sh: aid("rsh"), rim: aid("rrim"), halo: aid("rhalo")
  };
  var INK = "#B99674", INK_S = "#3E2878";
  var defs =
    lg(d.coat, [[0, "#FFFDF8"], [0.6, "#FBF1E0"], [1, "#E4D0B2"]], 0.1, 0, 0.9, 1) +
    lg(d.cloth, [[0, "#A98CEF"], [0.5, "#7B5CD6"], [1, "#4B2F94"]]) +
    lg(d.hat, [[0, "#8E73DE"], [1, "#4A2F96"]]) +
    lg(d.wood, [[0, "#B07C48"], [1, "#6E4523"]]) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#C9B6FF");
  var body =
    '<ellipse cx="60" cy="62" rx="47" ry="52" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-arm art-arm-back">' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="#6847BE" stroke-width="6.2" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-body">' +
      '<path d="M46 96 L42 70 Q42 56 52 54 L68 54 Q78 56 78 70 L74 96 Z" fill="url(#' + d.cloth + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M52 58 L60 72 L68 58" fill="none" stroke="#EFE7FF" stroke-width="2.6" stroke-linecap="round" opacity=".95"/>' +
      '<path d="M46 93 L74 93 L74 96 L46 96 Z" fill="#2C1660" opacity=".4"/>' +
      '<path d="M78 56 L78 70 L74 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-arm art-arm-front">' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="#8A6BE0" stroke-width="6.2" stroke-linecap="round"/>' +
      '<circle cx="96" cy="82" r="5.4" fill="#FBE3C8" stroke="#C9A07A" stroke-width="1.8"/>' +
    "</g>" +
    '<g class="art-weapon">' +
      '<path d="M96 46 Q110 70 96 96" fill="none" stroke="' + INK_S + '" stroke-width="6" stroke-linecap="round" opacity=".45"/>' +
      '<path d="M96 46 Q110 70 96 96" fill="none" stroke="url(#' + d.wood + ')" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="98" cy="42" r="7" fill="#FFE06A" stroke="#FFFDF0" stroke-width="1.8"/>' +
      '<circle cx="98" cy="42" r="3" fill="#FFFDF0" opacity=".85"/>' +
    "</g>" +
    '<g class="art-head">' +
      /* 长耳：外描边 + 内粉 */
      '<ellipse cx="49" cy="22" rx="8.8" ry="20" fill="url(#' + d.coat + ')" stroke="' + INK + '" stroke-width="3" transform="rotate(-9 49 22)"/>' +
      '<ellipse cx="49" cy="22" rx="4.2" ry="12.6" fill="#FFC2D1" transform="rotate(-9 49 22)"/>' +
      '<ellipse cx="73" cy="22" rx="8.8" ry="20" fill="url(#' + d.coat + ')" stroke="' + INK + '" stroke-width="3" transform="rotate(9 73 22)"/>' +
      '<ellipse cx="73" cy="22" rx="4.2" ry="12.6" fill="#FFC2D1" transform="rotate(9 73 22)"/>' +
      '<ellipse cx="60" cy="54" rx="25" ry="23" fill="url(#' + d.coat + ')" stroke="' + INK + '" stroke-width="3.2"/>' +
      eye(50, 50, 5.2, d) + eye(70, 50, 5.2, d) +
      cheek(41, 60) + cheek(79, 60) +
      '<ellipse cx="60" cy="58" rx="3.4" ry="2.8" fill="#FF9BB0"/>' +
      mouth(60, 64) +
      /* 尖帽 */
      '<path d="M36 34 L60 10 L84 34 Z" fill="url(#' + d.hat + ')" stroke="' + INK_S + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="60" cy="35" rx="26.5" ry="5" fill="url(#' + d.hat + ')" stroke="' + INK_S + '" stroke-width="2.2"/>' +
      '<path d="M84 34 L60 10" fill="none" stroke="url(#' + d.rim + ')" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="11" r="3.4" fill="#FFE06A"/>' +
      '<path d="M48 74 Q60 79 72 74" fill="none" stroke="#B99674" stroke-width="1.6" opacity=".3"/>' +
    "</g>" +
    spark(22, 46, "#C9B6FF");
  return artSvg(defs, body);
}

/* 熊猫武士：红甲 + 长剑 + 头巾 */
function artHeroPanda() {
  var d = {
    fur: aid("pfur"), armor: aid("parm"), eye: aid("peye"), sh: aid("psh"),
    rim: aid("prim"), halo: aid("phal"), blade: aid("pbl"),
  };
  var INK = "#2A2A3A", INK_S = "#7A1A10";
  var defs =
    lg(d.fur, [[0, "#FFFDF9"], [0.55, "#FBF4E6"], [1, "#DCD0BA"]], 0.1, 0, 0.9, 1) +
    lg(d.armor, [[0, "#EE6A54"], [0.5, "#C8402F"], [1, "#8B2115"]]) +
    lg(d.blade, [[0, "#FFFFFF"], [0.45, "#DFE7F2"], [1, "#9EAEC4"]], 0.1, 0, 0.9, 1) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#FFC9A0");
  var body =
    '<ellipse cx="60" cy="62" rx="47" ry="52" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-arm art-arm-back">' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="#A82C1E" stroke-width="6.2" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-body">' +
      '<path d="M46 96 L42 70 Q42 56 52 54 L68 54 Q78 56 78 70 L74 96 Z" fill="url(#' + d.armor + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      /* 甲片分片 */
      '<path d="M44 74 L76 74 M45 84 L75 84" stroke="' + INK_S + '" stroke-width="1.6" opacity=".55"/>' +
      '<path d="M52 58 L60 72 L68 58" fill="none" stroke="#FFE6C9" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>' +
      '<circle cx="60" cy="67" r="3.4" fill="#FFD45E" stroke="#B98A22" stroke-width="1.4"/>' +
      '<path d="M46 93 L74 93 L74 96 L46 96 Z" fill="#5E120C" opacity=".42"/>' +
      '<path d="M78 56 L78 70 L74 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-arm art-arm-front">' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="#D2492F" stroke-width="6.2" stroke-linecap="round"/>' +
      '<circle cx="96" cy="82" r="5.4" fill="#F7C9A3" stroke="#C08A5E" stroke-width="1.8"/>' +
    "</g>" +
    '<g class="art-weapon">' +
      '<path d="M93 92 L97 48 L100 37 L103 48 L107 92 Z" fill="url(#' + d.blade + ')" stroke="#7C8CA4" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M100 40 L100 90" stroke="#FFFFFF" stroke-width="1.4" opacity=".75"/>' +
      '<path d="M88 84 L112 84" stroke="#FFD45E" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M100 92 L100 103" stroke="#7A4A24" stroke-width="5.5" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-head">' +
      '<circle cx="41" cy="27" r="11.5" fill="' + INK + '"/>' +
      '<circle cx="79" cy="27" r="11.5" fill="' + INK + '"/>' +
      '<ellipse cx="60" cy="52" rx="26" ry="24" fill="url(#' + d.fur + ')" stroke="#C9B99E" stroke-width="3.2"/>' +
      /* 黑眼圈：压扁倾斜，比正圆更像熊猫 */
      '<ellipse cx="47" cy="50" rx="8.6" ry="9.6" fill="' + INK + '" transform="rotate(-14 47 50)"/>' +
      '<ellipse cx="73" cy="50" rx="8.6" ry="9.6" fill="' + INK + '" transform="rotate(14 73 50)"/>' +
      eye(48, 50, 4.6, d) + eye(72, 50, 4.6, d) +
      '<ellipse cx="60" cy="60" rx="4.6" ry="3.4" fill="' + INK + '"/>' +
      cheek(39, 62) + cheek(81, 62) +
      mouth(60, 66) +
      /* 头巾 */
      '<path d="M34 33 Q60 24 86 33 L86 40 Q60 31 34 40 Z" fill="#E14B52" stroke="#A82D33" stroke-width="1.8"/>' +
      '<path d="M86 35 L101 26 L96 45 Z" fill="#E14B52" stroke="#A82D33" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M84 26 Q84 44 72 56" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3"/>' +
      '<path d="M48 72 Q60 77 72 72" fill="none" stroke="#9A8A70" stroke-width="1.6" opacity=".28"/>' +
    "</g>" +
    spark(96, 52, "#FFD45E");
  return artSvg(defs, body);
}

/* 史莱姆骑士：绿果冻 body + 铁盔 + 小剑 */
function artHeroSlimeKnight() {
  var d = {
    b: aid("skb"), helm: aid("skh"), eye: aid("ske"), sh: aid("sks"),
    rim: aid("skr"), halo: aid("skl"), blade: aid("skbl"),
  };
  var INK = "#237A48", INK_S = "#4A5A72";
  var defs =
    rg(d.b, [[0, "#C4F8D2"], [0.42, "#5ECF8B"], [0.78, "#3EAF6C"], [1, "#26804E"]], 0.36, 0.26, 0.86) +
    lg(d.helm, [[0, "#EFF5FC"], [0.5, "#CFDAE7"], [1, "#8E9EB4"]], 0.1, 0, 0.9, 1) +
    lg(d.blade, [[0, "#FFFFFF"], [1, "#C3D0E0"]], 0.1, 0, 0.9, 1) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#BFF5D4");
  var body =
    '<ellipse cx="60" cy="64" rx="46" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body art-bounce">' +
      '<path d="M30 100 Q24 70 36 54 Q46 42 60 42 Q74 42 84 54 Q96 70 90 100 Z" fill="url(#' + d.b + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<ellipse cx="44" cy="70" rx="11" ry="7" fill="#fff" opacity=".5" transform="rotate(-22 44 70)"/>' +
      '<circle cx="36" cy="86" r="3.6" fill="#fff" opacity=".32"/>' +
      '<ellipse cx="60" cy="97" rx="28" ry="6" fill="#1C6B40" opacity=".3"/>' +
      '<path d="M90 56 Q96 70 90 100" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-arm art-arm-front">' +
      '<path d="M84 79 Q94 73 100 81" fill="none" stroke="' + INK + '" stroke-width="9.4" stroke-linecap="round"/>' +
      '<path d="M84 79 Q94 73 100 81" fill="none" stroke="#4FBF7C" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="101" cy="83" r="4.8" fill="#5ECF8B" stroke="' + INK + '" stroke-width="2"/>' +
    "</g>" +
    '<g class="art-arm art-arm-back">' +
      '<path d="M36 79 Q26 75 22 85" fill="none" stroke="' + INK + '" stroke-width="9.4" stroke-linecap="round"/>' +
      '<path d="M36 79 Q26 75 22 85" fill="none" stroke="#3FA96C" stroke-width="6" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-weapon">' +
      '<path d="M93 92 L97 50 L100 40 L103 50 L107 92 Z" fill="url(#' + d.blade + ')" stroke="#7C8CA4" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M88 85 L112 85" stroke="#FFD45E" stroke-width="4.6" stroke-linecap="round"/>' +
      '<path d="M100 93 L100 103" stroke="#7A4A24" stroke-width="5" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-head">' +
      /* 铁盔：盔顶 + 护鼻 + 红缨 */
      '<path d="M36 60 Q60 34 84 60 Q86 66 84 68 Q60 58 36 68 Q34 66 36 60 Z" fill="url(#' + d.helm + ')" stroke="' + INK_S + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M56 34 L60 26 L64 34 Z" fill="#E14B52" stroke="#A82D33" stroke-width="1.6"/>' +
      '<path d="M60 26 Q66 20 72 24" fill="none" stroke="#E14B52" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M56 52 L64 52 L63 74 L57 74 Z" fill="url(#' + d.helm + ')" stroke="' + INK_S + '" stroke-width="2"/>' +
      '<path d="M84 60 Q86 66 84 68" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3"/>' +
      eye(48, 72, 5.6, d) + eye(72, 72, 5.6, d) +
      cheek(38, 84) + cheek(82, 84) +
      mouth(60, 86) +
    "</g>" +
    spark(26, 50, "#BFF5D4");
  return artSvg(defs, body);
}

/* 猫头鹰法师：羽冠 + 尖顶帽 + 星尘法杖 */
function artHeroOwlMage() {
  var d = {
    feather: aid("of"), belly: aid("ob"), robe: aid("or2"), hat: aid("oh2"),
    eye: aid("oe"), sh: aid("os"), rim: aid("orim"), halo: aid("ohal"), wood: aid("ow")
  };
  var INK = "#6B4A24", INK_S = "#1E2E52";
  var defs =
    rg(d.feather, [[0, "#F5D6A0"], [0.5, "#D8B07A"], [1, "#9A6F3F"]], 0.36, 0.28, 0.85) +
    lg(d.belly, [[0, "#FFF6E2"], [1, "#E3C79C"]], 0, 0, 0, 1) +
    lg(d.robe, [[0, "#5E7FBF"], [0.5, "#3F5A8F"], [1, "#22314F"]]) +
    lg(d.hat, [[0, "#6B5A9E"], [1, "#2F2650"]]) +
    lg(d.wood, [[0, "#B08A5A"], [1, "#6B4A2A"]]) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#9FD8FF");
  var body =
    '<ellipse cx="60" cy="62" rx="47" ry="52" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-arm art-arm-back">' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="#2E4370" stroke-width="6.2" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-body">' +
      '<path d="M46 96 L42 70 Q42 56 52 54 L68 54 Q78 56 78 70 L74 96 Z" fill="url(#' + d.robe + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M52 58 L60 72 L68 58" fill="none" stroke="#CFE4FF" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M46 93 L74 93 L74 96 L46 96 Z" fill="#0E1A30" opacity=".42"/>' +
      '<path d="M78 56 L78 70 L74 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-arm art-arm-front">' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="#4A6BA8" stroke-width="6.2" stroke-linecap="round"/>' +
      '<circle cx="96" cy="82" r="5.4" fill="#E8C89A" stroke="#B98A5E" stroke-width="1.8"/>' +
    "</g>" +
    '<g class="art-weapon">' +
      '<path d="M96 46 Q110 70 96 96" fill="none" stroke="' + INK_S + '" stroke-width="6" stroke-linecap="round" opacity=".45"/>' +
      '<path d="M96 46 Q110 70 96 96" fill="none" stroke="url(#' + d.wood + ')" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="98" cy="42" r="7.4" fill="#8FE9FF" stroke="#EAFCFF" stroke-width="1.8"/>' +
      '<circle cx="98" cy="42" r="3" fill="#FFFDF0" opacity=".9"/>' +
    "</g>" +
    '<g class="art-head">' +
      /* 羽冠：三根尖羽 */
      '<path d="M42 56 L42 38 L58 47 Z" fill="url(#' + d.feather + ')" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="M78 56 L78 38 L62 47 Z" fill="url(#' + d.feather + ')" stroke="' + INK + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<ellipse cx="60" cy="60" rx="23" ry="20" fill="url(#' + d.feather + ')" stroke="' + INK + '" stroke-width="3"/>' +
      /* 面盘（大眼白圈） */
      '<circle cx="50" cy="58" r="9.8" fill="url(#' + d.belly + ')" stroke="#B08A5A" stroke-width="1.8"/>' +
      '<circle cx="70" cy="58" r="9.8" fill="url(#' + d.belly + ')" stroke="#B08A5A" stroke-width="1.8"/>' +
      eye(50, 58, 5, d) + eye(70, 58, 5, d) +
      '<path d="M60 64 L67 73 L53 73 Z" fill="#FFB347" stroke="#C97A1E" stroke-width="1.8" stroke-linejoin="round"/>' +
      /* 尖顶帽 */
      '<path d="M34 42 L60 6 L86 42 Z" fill="url(#' + d.hat + ')" stroke="#241C42" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="60" cy="43" rx="30" ry="5.6" fill="url(#' + d.hat + ')" stroke="#241C42" stroke-width="2.2"/>' +
      '<path d="M86 42 L60 6" fill="none" stroke="url(#' + d.rim + ')" stroke-width="2.8" stroke-linejoin="round"/>' +
    "</g>" +
    spark(22, 44, "#8FE9FF");
  return artSvg(defs, body);
}

/* ============================================================
 * 主角新增 3 套（柴犬 / 企鹅 / 猛虎）：与上面 5 套同一家族。
 * 骨架、描边档位、rim/AO/光晕、eye()/cheek()/mouth()/spark() 全沿用，
 * 只换头形、配色和武器。class 契约一致，挥砍与受击动画直接继承。
 * ============================================================ */

/* 柴犬剑客：赤棕柴犬 + 藏蓝剑道服 + 木刀，卷尾巴是剪影记忆点 */
function artHeroShiba() {
  var d = {
    fur: aid("shf"), cream: aid("shc"), cloth: aid("shcl"), wood: aid("shw"),
    eye: aid("she"), sh: aid("shs"), rim: aid("shr"), halo: aid("shl")
  };
  var INK = "#9A4E1E", INK_S = "#1E3457";
  var defs =
    rg(d.fur, [[0, "#FFC98C"], [0.5, "#E68A3C"], [1, "#A9541E"]], 0.36, 0.26, 0.86) +
    lg(d.cream, [[0, "#FFFBF2"], [1, "#EFDBC0"]], 0, 0, 0, 1) +
    lg(d.cloth, [[0, "#5B7BB5"], [0.5, "#33528A"], [1, "#1A2C50"]]) +
    lg(d.wood, [[0, "#F0D9A8"], [0.6, "#C9A264"], [1, "#8A6234"]]) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#FFD9A0");
  var body =
    '<ellipse cx="60" cy="62" rx="47" ry="52" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    /* 卷尾巴：放在身后层，剪影才认得出柴犬 */
    '<g class="art-arm art-arm-back">' +
      '<path d="M38 82 Q18 80 19 63 Q20 51 31 53 Q41 55 36 65" fill="none" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M38 82 Q18 80 19 63 Q20 51 31 53 Q41 55 36 65" fill="none" stroke="url(#' + d.fur + ')" stroke-width="8" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-body">' +
      '<path d="M46 96 L42 70 Q42 56 52 54 L68 54 Q78 56 78 70 L74 96 Z" fill="url(#' + d.cloth + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M52 58 L60 74 L68 58" fill="none" stroke="#E6EEFF" stroke-width="2.6" stroke-linecap="round" opacity=".92"/>' +
      '<rect x="43" y="85" width="34" height="7" rx="3.5" fill="#162846"/>' +
      '<circle cx="60" cy="88.5" r="3.6" fill="#FFD45E" stroke="#B98A22" stroke-width="1.4"/>' +
      '<path d="M46 93 L74 93 L74 96 L46 96 Z" fill="#0C1A34" opacity=".38"/>' +
      '<path d="M78 56 L78 70 L74 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-arm art-arm-front">' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="#3E5F9C" stroke-width="6.2" stroke-linecap="round"/>' +
      '<circle cx="96" cy="82" r="5.4" fill="#FFD9B0" stroke="#C08A5E" stroke-width="1.8"/>' +
    "</g>" +
    '<g class="art-weapon">' +
      /* 木刀：宽刃 + 护手 + 柄 */
      '<path d="M92 46 Q98 42 101 48 L106 82 Q100 88 94 84 Z" fill="url(#' + d.wood + ')" stroke="#6E4523" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M91 84 L107 84" stroke="#C9A264" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M99 86 L99 99" stroke="#6E4523" stroke-width="5.4" stroke-linecap="round"/>' +
      '<path d="M96 50 L100 80" fill="none" stroke="#FFF6E0" stroke-width="1.6" opacity=".7"/>' +
    "</g>" +
    '<g class="art-head">' +
      /* 三角立耳 */
      '<path d="M36 34 L28 10 L53 25 Z" fill="url(#' + d.fur + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M84 34 L92 10 L67 25 Z" fill="url(#' + d.fur + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M38 32 L34 21 L46 26 Z" fill="#FFB89A" opacity=".9"/>' +
      '<path d="M82 32 L86 21 L74 26 Z" fill="#FFB89A" opacity=".9"/>' +
      '<path d="M34 29 Q60 14 86 29 L88 48 L86 60 Q60 76 34 60 L32 48 Z" fill="url(#' + d.fur + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      /* 奶油色面颊与口鼻 */
      '<path d="M36 52 Q40 70 60 75 Q48 62 46 52 Z" fill="url(#' + d.cream + ')"/>' +
      '<path d="M84 52 Q80 70 60 75 Q72 62 74 52 Z" fill="url(#' + d.cream + ')"/>' +
      '<path d="M50 56 Q60 52 70 56 L66 66 Q60 70 54 66 Z" fill="url(#' + d.cream + ')" stroke="#E2C9AC" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M57 59.5 L63 59.5 L60 63.5 Z" fill="#2A2030"/>' +
      eye(48, 44, 5.4, d) + eye(72, 44, 5.4, d) +
      cheek(39, 57) + cheek(81, 57) +
      mouth(60, 69) +
      '<path d="M86 29 L88 48 L86 60 Q60 76 34 60" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
    "</g>" +
    spark(22, 40, "#FFE08A");
  return artSvg(defs, body);
}

/* 企鹅勇士：黑白圆胖身 + 红披风 + 橙喙 + 冰晶矛 */
function artHeroPenguin() {
  var d = {
    body: aid("pgb"), belly: aid("pgbel"), cape: aid("pgc"), ice: aid("pgi"),
    eye: aid("pge"), sh: aid("pgs"), rim: aid("pgr"), halo: aid("pgl")
  };
  var INK = "#16324A", INK_S = "#8E2B2B";
  var defs =
    rg(d.body, [[0, "#5A7188"], [0.45, "#2C4258"], [1, "#12263A"]], 0.36, 0.26, 0.86) +
    lg(d.belly, [[0, "#FFFFFF"], [0.6, "#F4F9FC"], [1, "#D8E6EE"]], 0, 0, 0, 1) +
    lg(d.cape, [[0, "#FF7A6A"], [0.5, "#E0453F"], [1, "#9E2028"]]) +
    lg(d.ice, [[0, "#EAFDFF"], [0.5, "#8FE4F7"], [1, "#3FA5C8"]]) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#BFEFFF");
  var body =
    '<ellipse cx="60" cy="63" rx="47" ry="51" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    /* 红披风：身后大块，圆胖剪影外扩 */
    '<g class="art-arm art-arm-back">' +
      '<path d="M42 50 Q24 54 20 88 Q34 96 46 92 Q40 74 50 60 Z" fill="url(#' + d.cape + ')" stroke="' + INK_S + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M78 50 Q96 54 100 88 Q86 96 74 92 Q80 74 70 60 Z" fill="url(#' + d.cape + ')" stroke="' + INK_S + '" stroke-width="3" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-body art-bounce">' +
      /* 圆胖身体 */
      '<path d="M60 40 Q86 40 90 74 Q92 96 60 98 Q28 96 30 74 Q34 40 60 40 Z" fill="url(#' + d.body + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      /* 白肚皮 */
      '<ellipse cx="60" cy="74" rx="21" ry="22" fill="url(#' + d.belly + ')" opacity=".97"/>' +
      '<ellipse cx="60" cy="96" rx="25" ry="5.5" fill="#0C1C2E" opacity=".32"/>' +
      '<path d="M88 56 Q92 74 88 94" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
      /* 橙脚 */
      '<path d="M40 96 Q32 102 44 103 L56 103 Q52 97 48 96 Z" fill="#F5A323" stroke="#B96A10" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M80 96 Q88 102 76 103 L64 103 Q68 97 72 96 Z" fill="#F5A323" stroke="#B96A10" stroke-width="1.8" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-arm art-arm-front">' +
      '<path d="M78 68 Q90 70 96 80" fill="none" stroke="' + INK + '" stroke-width="9.4" stroke-linecap="round"/>' +
      '<path d="M78 68 Q90 70 96 80" fill="none" stroke="#334C64" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="97" cy="82" r="4.8" fill="#3A536C" stroke="' + INK + '" stroke-width="2"/>' +
    "</g>" +
    '<g class="art-weapon">' +
      /* 冰晶矛：菱形矛头 + 木杆 */
      '<path d="M100 34 L108 48 L100 66 L92 48 Z" fill="url(#' + d.ice + ')" stroke="#3E9CC4" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M100 34 L100 66" fill="none" stroke="#EAFDFF" stroke-width="1.6" opacity=".85"/>' +
      '<path d="M100 64 L100 96" stroke="#7A4A24" stroke-width="4.6" stroke-linecap="round"/>' +
      '<path d="M95 60 L105 60" stroke="#C9D8E4" stroke-width="3.4" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-head">' +
      '<ellipse cx="60" cy="52" rx="24" ry="22" fill="url(#' + d.body + ')" stroke="' + INK + '" stroke-width="3.2"/>' +
      /* 白面盘 */
      '<ellipse cx="60" cy="56" rx="18" ry="16" fill="url(#' + d.belly + ')"/>' +
      eye(50, 49, 4.8, d) + eye(70, 49, 4.8, d) +
      /* 橙喙 */
      '<path d="M54 58 Q60 55 66 58 L63 65 Q60 68 57 65 Z" fill="#F5A323" stroke="#B96A10" stroke-width="1.8" stroke-linejoin="round"/>' +
      cheek(40, 60) + cheek(80, 60) +
      '<path d="M80 42 Q84 52 80 62" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3"/>' +
    "</g>" +
    spark(24, 44, "#BFEFFF");
  return artSvg(defs, body);
}

/* 猛虎将军：橙黑虎 + 金甲 + 将星大刀，额上王字是剪影记忆点 */
function artHeroTiger() {
  var d = {
    fur: aid("tgf"), cream: aid("tgc"), armor: aid("tga"), blade: aid("tgb"),
    eye: aid("tge"), sh: aid("tgs"), rim: aid("tgr"), halo: aid("tgl")
  };
  var INK = "#8A4210", INK_S = "#7A5A12";
  var defs =
    rg(d.fur, [[0, "#FFDE92"], [0.45, "#F5A62E"], [0.8, "#D47818"], [1, "#9C4E0C"]], 0.36, 0.26, 0.86) +
    lg(d.cream, [[0, "#FFFCF4"], [1, "#F0E0C4"]], 0, 0, 0, 1) +
    lg(d.armor, [[0, "#FFE58C"], [0.5, "#D9A62E"], [1, "#8C5E0C"]]) +
    lg(d.blade, [[0, "#FFFFFF"], [0.5, "#D8E4F2"], [1, "#8E9EB4"]]) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#FFE9A0");
  var body =
    '<ellipse cx="60" cy="62" rx="48" ry="52" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-arm art-arm-back">' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M46 64 Q34 68 30 82" fill="none" stroke="#C99A24" stroke-width="6.2" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-body">' +
      '<path d="M46 96 L42 70 Q42 56 52 54 L68 54 Q78 56 78 70 L74 96 Z" fill="url(#' + d.armor + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      /* 甲片横纹 */
      '<path d="M44 76 L76 76 M44 84 L76 84" fill="none" stroke="#8C5E0C" stroke-width="1.6" opacity=".7"/>' +
      '<path d="M52 58 L60 73 L68 58" fill="none" stroke="#FFF3C8" stroke-width="2.6" stroke-linecap="round" opacity=".92"/>' +
      '<circle cx="60" cy="88" r="5" fill="#E14B52" stroke="#8C2418" stroke-width="1.6"/>' +
      '<path d="M46 93 L74 93 L74 96 L46 96 Z" fill="#5C3E08" opacity=".4"/>' +
      '<path d="M78 56 L78 70 L74 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-arm art-arm-front">' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="' + INK_S + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M74 64 Q90 66 95 80" fill="none" stroke="#E8B832" stroke-width="6.2" stroke-linecap="round"/>' +
      '<circle cx="96" cy="82" r="5.4" fill="#FFD9A0" stroke="#C08A5E" stroke-width="1.8"/>' +
    "</g>" +
    '<g class="art-weapon">' +
      /* 将星大刀：宽弧刀身 + 铜护手 */
      '<path d="M93 82 Q90 50 100 30 Q104 46 106 60 Q108 76 102 84 Z" fill="url(#' + d.blade + ')" stroke="#7C8CA4" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M98 36 Q101 58 101 78" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity=".9"/>' +
      '<path d="M88 82 L108 82" stroke="#D9A62E" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M99 84 L99 98" stroke="#7A4A24" stroke-width="5.4" stroke-linecap="round"/>' +
    "</g>" +
    '<g class="art-head">' +
      /* 圆虎耳 */
      '<circle cx="38" cy="30" r="11" fill="url(#' + d.fur + ')" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="82" cy="30" r="11" fill="url(#' + d.fur + ')" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="38" cy="30" r="5.4" fill="#FFB89A" opacity=".9"/>' +
      '<circle cx="82" cy="30" r="5.4" fill="#FFB89A" opacity=".9"/>' +
      '<path d="M34 32 Q60 14 86 32 L88 48 L86 60 Q60 76 34 60 L32 48 Z" fill="url(#' + d.fur + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      /* 黑虎纹 + 额上王字 */
      '<path d="M42 34 L47 42 M60 30 L60 40 M78 34 L73 42" fill="none" stroke="#3A2418" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M53 34 L67 34 M60 34 L60 41 M53 41 L67 41" fill="none" stroke="#3A2418" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M34 50 L43 52 M86 50 L77 52" fill="none" stroke="#3A2418" stroke-width="3" stroke-linecap="round"/>' +
      /* 白颊与口鼻 */
      '<path d="M36 54 Q40 70 60 75 Q48 62 46 54 Z" fill="url(#' + d.cream + ')"/>' +
      '<path d="M84 54 Q80 70 60 75 Q72 62 74 54 Z" fill="url(#' + d.cream + ')"/>' +
      '<path d="M51 57 Q60 53 69 57 L66 66 Q60 70 54 66 Z" fill="url(#' + d.cream + ')" stroke="#D8BE98" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M57 60 L63 60 L60 64 Z" fill="#2A2030"/>' +
      eye(48, 45, 5.4, d) + eye(72, 45, 5.4, d) +
      cheek(39, 58) + cheek(81, 58) +
      mouth(60, 70) +
      '<path d="M86 32 L88 48 L86 60 Q60 76 34 60" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
    "</g>" +
    spark(22, 40, "#FFE9A0");
  return artSvg(defs, body);
}

/* ============================================================
 * 敌人 9 种：同样是渐变 + 双档描边 + 边缘光 + AO + 光晕
 * ============================================================ */

/* 史莱姆：绿色果冻 body + 主体高光 + 叶子 */
function artSlime() {
  var d = {
    b: aid("sb"), leaf: aid("sl"), eye: aid("se"), sh: aid("ss"),
    rim: aid("sr"), halo: aid("sh2")
  };
  var INK = "#1D6B33";
  var defs =
    rg(d.b, [[0, "#D2FBD8"], [0.4, "#63CE74"], [0.78, "#41AE55"], [1, "#26803C"]], 0.36, 0.26, 0.86) +
    lg(d.leaf, [[0, "#9CE888"], [1, "#3C9B45"]]) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#A8F0B4");
  var body =
    '<ellipse cx="60" cy="64" rx="46" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body art-bounce">' +
      '<path d="M28 100 Q20 74 34 56 Q46 40 60 40 Q74 40 86 56 Q100 74 92 100 Z" fill="url(#' + d.b + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<ellipse cx="43" cy="61" rx="12" ry="8" fill="#fff" opacity=".52" transform="rotate(-24 43 61)"/>' +
      '<circle cx="35" cy="76" r="4" fill="#fff" opacity=".34"/>' +
      '<ellipse cx="60" cy="97" rx="29" ry="6.4" fill="#1D6B33" opacity=".3"/>' +
      '<path d="M86 56 Q100 74 92 100" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
    "</g>" +
    '<g class="art-body">' +
      '<path d="M32 47 Q30 32 44 26 Q50 38 42 48 Z" fill="url(#' + d.leaf + ')" stroke="#2A7A38" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M36 46 Q37 37 43 30" fill="none" stroke="#2A7A38" stroke-width="1.4" opacity=".6"/>' +
    "</g>" +
    eye(49, 68, 6, d) + eye(71, 68, 6, d) +
    cheek(37, 80) + cheek(83, 80) +
    '<path d="M52 83 Q60 92 68 83" fill="#14261B" stroke="#14261B" stroke-width="1" stroke-linejoin="round"/>' +
    '<path d="M56 85 Q60 90 64 85 Z" fill="#FF8FA3"/>';
  return artSvg(defs, body);
}

/* 蜗牛：金棕壳 + 螺旋 + 软体 + 触角 */
function artSnail() {
  var d = {
    shell: aid("ns"), jelly: aid("nj"), eye: aid("ne"), sh: aid("nsh"),
    rim: aid("nr"), halo: aid("nh")
  };
  var INK = "#8A5C22", INK_S = "#3F8071";
  var defs =
    rg(d.shell, [[0, "#F6D89A"], [0.45, "#D9A85C"], [0.8, "#B4832F"], [1, "#8A5C22"]], 0.34, 0.28, 0.84) +
    lg(d.jelly, [[0, "#D8F5EA"], [1, "#6FB8A0"]], 0.1, 0, 0.9, 1) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#F0D9A0");
  var body =
    '<ellipse cx="60" cy="66" rx="44" ry="48" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body">' +
      /* 软体底盘 */
      '<path d="M26 100 Q22 78 44 74 L76 74 Q94 76 96 100 Z" fill="url(#' + d.jelly + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M28 96 Q50 90 94 96" fill="none" stroke="#3F8071" stroke-width="2" opacity=".35"/>' +
      /* 壳：球体渐变 + 内阴影 */
      '<circle cx="56" cy="62" r="30" fill="url(#' + d.shell + ')" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M56 62 Q56 40 76 45 Q62 51 70 68 Q58 76 44 68 Q50 56 56 62 Z" fill="none" stroke="#7E5420" stroke-width="2.8" opacity=".8"/>' +
      '<path d="M56 62 Q56 52 65 54" fill="none" stroke="#7E5420" stroke-width="2" opacity=".6"/>' +
      '<ellipse cx="44" cy="48" rx="8" ry="5.5" fill="#FFF3D2" opacity=".5" transform="rotate(-30 44 48)"/>' +
      '<path d="M86 62 Q86 88 56 92" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3"/>' +
      /* 触角 */
      '<path d="M84 76 L84 52 M92 76 L92 50" stroke="' + INK_S + '" stroke-width="4.4" stroke-linecap="round"/>' +
      '<circle cx="84" cy="50" r="5.2" fill="#FFFDF6" stroke="' + INK_S + '" stroke-width="1.8"/>' +
      '<circle cx="92" cy="48" r="5.2" fill="#FFFDF6" stroke="' + INK_S + '" stroke-width="1.8"/>' +
      eye(84, 50, 2.6, d) + eye(92, 48, 2.6, d) +
      cheek(78, 86) + cheek(98, 84) +
      '<path d="M83 88 Q86 91 89 88" fill="none" stroke="' + INK_S + '" stroke-width="1.8" stroke-linecap="round"/>' +
    "</g>";
  return artSvg(defs, body);
}

/* 蘑菇：红伞 + 白点 + 米色菌柄 */
function artMushroom() {
  var d = {
    cap: aid("mc"), stem: aid("ms"), eye: aid("me"), sh: aid("msh"),
    rim: aid("mr"), halo: aid("mh")
  };
  var INK = "#8E333C", INK_S = "#A89070";
  var defs =
    rg(d.cap, [[0, "#F8A8AE"], [0.42, "#E0707A"], [0.8, "#B84E58"], [1, "#8E333C"]], 0.34, 0.2, 0.9) +
    lg(d.stem, [[0, "#FFFBF0"], [0.6, "#F3E6CF"], [1, "#D4BE9C"]], 0.1, 0, 0.9, 1) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#FFC4C8");
  var body =
    '<ellipse cx="60" cy="64" rx="46" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body">' +
      '<path d="M46 100 L46 64 Q60 58 74 64 L74 100 Z" fill="url(#' + d.stem + ')" stroke="' + INK_S + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M74 64 L74 100" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="60" cy="99" rx="24" ry="5" fill="#9A7A52" opacity=".26"/>' +
      /* 伞盖 */
      '<path class="art-cap" d="M20 64 Q24 18 60 18 Q96 18 100 64 Q60 73 20 64 Z" fill="url(#' + d.cap + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M26 58 Q60 46 94 58" fill="none" stroke="#FFDDE0" stroke-width="3" opacity=".5"/>' +
      '<ellipse cx="44" cy="43" rx="7.4" ry="6" fill="#FFF6F0" transform="rotate(-12 44 43)"/>' +
      '<ellipse cx="74" cy="37" rx="9.2" ry="7" fill="#FFF6F0" transform="rotate(8 74 37)"/>' +
      '<ellipse cx="61" cy="55" rx="5" ry="4" fill="#FFF6F0" opacity=".95"/>' +
      '<path d="M96 62 Q60 70 24 62" fill="none" stroke="' + INK + '" stroke-width="2" opacity=".3"/>' +
      eye(52, 80, 5.4, d) + eye(68, 80, 5.4, d) +
      cheek(43, 90) + cheek(77, 90) +
      mouth(60, 90) +
    "</g>";
  return artSvg(defs, body);
}

/* 幽灵：飘浮布幔 + 墨水瓶帽 */
function artGhost() {
  var d = {
    veil: aid("gv"), eye: aid("ge"), sh: aid("gs"), rim: aid("gr"), halo: aid("gh")
  };
  var INK = "#5E5498", INK_S = "#26315E";
  var defs =
    lg(d.veil, [[0, "#FFFFFF"], [0.5, "#EFEBFF"], [1, "#B9B2E4"]], 0.08, 0, 0.92, 1) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#C8C0FF");
  var body =
    '<ellipse cx="60" cy="62" rx="46" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body art-float">' +
      '<path d="M32 96 Q26 88 34 80 Q26 56 40 38 Q60 22 80 38 Q94 56 86 80 Q94 88 88 96 Q80 88 72 96 Q64 88 56 96 Q46 88 32 96 Z" fill="url(#' + d.veil + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M40 44 Q60 30 78 46" fill="none" stroke="#FFFFFF" stroke-width="3.4" opacity=".7"/>' +
      '<path d="M86 80 Q94 88 88 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3"/>' +
      /* 墨水瓶帽 */
      '<path d="M50 30 Q60 20 70 30 L74 40 Q60 34 46 40 Z" fill="#3B4A8C" stroke="' + INK_S + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="52" y="26" width="16" height="10" rx="3" fill="#26315E"/>' +
      '<path d="M68 28 L78 18" stroke="#26315E" stroke-width="3.4" stroke-linecap="round"/>' +
      eye(50, 58, 6.4, d) + eye(70, 58, 6.4, d) +
      cheek(40, 70) + cheek(80, 70) +
      mouth(60, 74) +
    "</g>";
  return artSvg(defs, body);
}

/* 稻草人：草帽 + 麻袋头 + 十字支架 + 稻草手 */
function artScarecrow() {
  var d = {
    sack: aid("cs"), straw: aid("cst"), body: aid("cb"), eye: aid("ce"),
    sh: aid("csh"), rim: aid("cr"), halo: aid("ch")
  };
  var INK = "#8B5E34", INK_S = "#9A6D2F";
  var defs =
    rg(d.sack, [[0, "#F5DCA8"], [0.5, "#E8C477"], [1, "#B8964E"]], 0.36, 0.3, 0.85) +
    lg(d.straw, [[0, "#F0CE86"], [1, "#C49A48"]], 0, 0, 0, 1) +
    lg(d.body, [[0, "#D9A055"], [1, "#A0742E"]], 0.1, 0, 0.9, 1) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#FFD9A0");
  var body =
    '<ellipse cx="60" cy="62" rx="45" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body">' +
      /* 十字支架 */
      '<path d="M60 44 L60 96 M28 66 L92 66" stroke="' + INK + '" stroke-width="5.4" stroke-linecap="round"/>' +
      '<path d="M60 44 L60 96" stroke="#B07C48" stroke-width="2.4" opacity=".55"/>' +
      /* 麻布衣 */
      '<path d="M40 96 L36 72 Q60 62 84 72 L80 96 Z" fill="url(#' + d.body + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M46 76 L46 94 M60 74 L60 94 M74 76 L74 94" stroke="' + INK + '" stroke-width="1.4" opacity=".3"/>' +
      '<path d="M80 72 L80 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3"/>' +
      /* 稻草手 */
      '<path d="M28 66 L17 51 M28 66 L17 79 M92 66 L103 51 M92 66 L103 79" stroke="' + INK_S + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M17 51 L13 45 M17 79 L13 85 M103 51 L107 45 M103 79 L107 85" stroke="' + INK_S + '" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>' +
      /* 麻袋头 */
      '<rect x="47" y="13" width="26" height="20" rx="6" fill="url(#' + d.sack + ')" stroke="' + INK_S + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M47 22 L73 22" stroke="' + INK_S + '" stroke-width="1.6" opacity=".4"/>' +
      eye(53, 26, 4.4, d) + eye(67, 26, 4.4, d) +
      '<path d="M54 33 Q60 38 66 33" fill="none" stroke="#5A3E1E" stroke-width="1.8" stroke-linecap="round"/>' +
      /* 草帽：帽檐压在最上层 */
      '<path d="M34 14 L46 4 L74 4 L86 14 Z" fill="url(#' + d.straw + ')" stroke="' + INK_S + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M30 14 Q60 7 90 14 Q60 20 30 14 Z" fill="url(#' + d.straw + ')" stroke="' + INK_S + '" stroke-width="2.2"/>' +
      '<path d="M60 8 L60 16" stroke="' + INK_S + '" stroke-width="1.6" opacity=".5"/>' +
      '<path d="M86 14 Q60 20 34 14" fill="none" stroke="url(#' + d.rim + ')" stroke-width="2.6"/>' +
    "</g>";
  return artSvg(defs, body);
}

/* 果冻双胞胎：两坨连体果冻 + 头顶小星 */
function artJelly() {
  var d = {
    b: aid("jb"), eye: aid("je"), sh: aid("js"), rim: aid("jr"), halo: aid("jh")
  };
  var INK = "#A63A66";
  var defs =
    rg(d.b, [[0, "#FFD0E2"], [0.4, "#F580AA"], [0.78, "#D8567F"], [1, "#A63A66"]], 0.36, 0.26, 0.86) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#FFC0D8");
  var body =
    '<ellipse cx="60" cy="64" rx="47" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body art-bounce">' +
      '<path d="M22 100 Q16 70 34 57 Q50 48 60 63 Q70 48 86 57 Q104 70 98 100 Z" fill="url(#' + d.b + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M30 84 Q28 64 42 57 Q34 72 36 86 Z" fill="#fff" opacity=".46"/>' +
      '<circle cx="52" cy="66" r="3.4" fill="#fff" opacity=".3"/>' +
      '<path d="M60 63 L60 100" stroke="' + INK + '" stroke-width="2" opacity=".45"/>' +
      '<ellipse cx="60" cy="97" rx="30" ry="6" fill="#8E2A52" opacity=".28"/>' +
      '<path d="M86 57 Q104 70 98 100" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="41" r="4.6" fill="#FFD45E" stroke="#C9A02E" stroke-width="1.4"/>' +
      '<circle cx="88" cy="39" r="3.6" fill="#FFD45E" stroke="#C9A02E" stroke-width="1.2"/>' +
    "</g>" +
    eye(42, 74, 5.4, d) + eye(78, 74, 5.4, d) +
    cheek(30, 86) + cheek(90, 86) +
    mouth(60, 86);
  return artSvg(defs, body);
}

/* 猫头鹰：紫羽圆身 + 大眼 + 翅膀 + 耳羽 */
function artOwl() {
  var d = {
    b: aid("ob2"), belly: aid("obe2"), eye: aid("oe2"), sh: aid("os2"),
    rim: aid("orim2"), halo: aid("ohal2")
  };
  var INK = "#3A2E63";
  var defs =
    rg(d.b, [[0, "#E0D6FA"], [0.42, "#A392DE"], [0.78, "#7C68BE"], [1, "#54428E"]], 0.36, 0.26, 0.85) +
    lg(d.belly, [[0, "#FBF7FF"], [1, "#CABCEA"]], 0, 0, 0, 1) +
    eyeGrad(d.eye) + shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#C8B8FF");
  var body =
    '<ellipse cx="60" cy="64" rx="46" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body">' +
      '<path d="M34 97 Q27 64 44 46 Q60 32 76 46 Q93 64 86 97 Z" fill="url(#' + d.b + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M42 70 Q48 86 60 92 Q72 86 78 70 Z" fill="url(#' + d.belly + ')" opacity=".92"/>' +
      '<path d="M46 74 Q52 84 60 88 M74 74 Q68 84 60 88" fill="none" stroke="#B7A6D8" stroke-width="1.4" opacity=".6"/>' +
      /* 双翅：外深内亮 */
      '<g class="art-arm">' +
        '<path d="M34 62 Q23 74 30 89" fill="none" stroke="' + INK + '" stroke-width="9.4" stroke-linecap="round"/>' +
        '<path d="M34 62 Q23 74 30 89" fill="none" stroke="#6D5D9C" stroke-width="6" stroke-linecap="round"/>' +
      "</g>" +
      '<g class="art-arm">' +
        '<path d="M86 62 Q97 74 90 89" fill="none" stroke="' + INK + '" stroke-width="9.4" stroke-linecap="round"/>' +
        '<path d="M86 62 Q97 74 90 89" fill="none" stroke="#7D6CAE" stroke-width="6" stroke-linecap="round"/>' +
      "</g>" +
      /* 耳羽 */
      '<path d="M44 41 L37 23 L55 34 Z" fill="#6D5D9C" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M76 41 L83 23 L65 34 Z" fill="#6D5D9C" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      /* 面盘 */
      '<circle cx="48" cy="54" r="12.4" fill="#FFFDF6" stroke="#B7A6D8" stroke-width="2"/>' +
      '<circle cx="72" cy="54" r="12.4" fill="#FFFDF6" stroke="#B7A6D8" stroke-width="2"/>' +
      '<path d="M60 61 L54.5 70 L65.5 70 Z" fill="#FFB347" stroke="#D98B2B" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M86 46 Q93 64 86 97" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
    "</g>" +
    eye(48, 54, 5.4, d) + eye(72, 54, 5.4, d) +
    '<path d="M56 78 Q60 83 64 78" fill="none" stroke="#2A2030" stroke-width="2" stroke-linecap="round"/>';
  return artSvg(defs, body);
}

/* 单词巨龙 Boss：绿龙 + 渐变角 + 翅膀 + 火焰 */
function artDragon() {
  var d = {
    b: aid("db"), belly: aid("dbe"), horn: aid("dho"), wing: aid("dw"),
    eye: aid("de"), sh: aid("ds"), rim: aid("dr"), halo: aid("dh")
  };
  var INK = "#1A5A30";
  var defs =
    rg(d.b, [[0, "#A6F0B2"], [0.42, "#4CBB64"], [0.78, "#2E9450"], [1, "#1D6A3C"]], 0.36, 0.26, 0.86) +
    lg(d.belly, [[0, "#E4FBD8"], [1, "#8FD79A"]], 0, 0, 0, 1) +
    lg(d.horn, [[0, "#FFF6D8"], [0.5, "#F0D08A"], [1, "#B8862E"]], 0.1, 0, 0.9, 1) +
    lg(d.wing, [[0, "#6AC47C"], [1, "#24733F"]], 0.1, 0, 0.9, 1) +
    eyeGrad(d.eye, "#7A5636", "#2A1A10") +
    shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#9CF0AC", 0.3);
  var body =
    '<ellipse cx="60" cy="62" rx="50" ry="52" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-wing">' +
      '<path d="M40 56 Q12 34 16 70 Q7 80 24 86 Q21 97 44 90 Z" fill="url(#' + d.wing + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M35 60 Q22 52 20 68" fill="none" stroke="#1E6B3A" stroke-width="1.8" opacity=".55"/>' +
      '<path d="M80 56 Q108 34 104 70 Q113 80 96 86 Q99 97 76 90 Z" fill="url(#' + d.wing + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M85 60 Q98 52 100 68" fill="none" stroke="#1E6B3A" stroke-width="1.8" opacity=".55"/>' +
    "</g>" +
    '<g class="art-body">' +
      '<path d="M36 99 Q26 68 44 50 Q60 38 76 50 Q94 68 84 99 Z" fill="url(#' + d.b + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M46 96 Q43 72 57 57 Q50 76 54 96 Z" fill="#fff" opacity=".24"/>' +
      /* 角 */
      '<path d="M44 46 L33 22 L56 37 Z" fill="url(#' + d.horn + ')" stroke="#8E6420" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M76 46 L87 22 L64 37 Z" fill="url(#' + d.horn + ')" stroke="#8E6420" stroke-width="2.6" stroke-linejoin="round"/>' +
      /* 口鼻鼓包 */
      '<path d="M47 55 Q60 48 73 55 L75 73 Q60 84 45 73 Z" fill="url(#' + d.belly + ')" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M50 68 L70 68 L60 76 Z" fill="#FFF4E8" stroke="#D9C4A0" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M76 50 Q94 68 84 99" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2" stroke-linejoin="round"/>' +
    "</g>" +
    eye(52, 59, 5.6, d) + eye(68, 59, 5.6, d) +
    cheek(44, 66) + cheek(76, 66) +
    '<path class="art-flame" d="M78 66 Q90 58 87 72 Q97 68 92 82 Q87 92 78 85 Q69 78 78 66 Z" fill="#FF9F43" opacity=".95"/>' +
    '<path class="art-flame-in" d="M81 71 Q87 68 84 77 Q89 75 85 82 Q80 86 78 80 Q76 74 81 71 Z" fill="#FFD45E"/>';
  return artSvg(defs, body);
}

/* 复仇怪：紫色小怪兽 + 角 + 咧嘴 */
function artRevenge() {
  var d = {
    b: aid("vb"), eye: aid("ve"), sh: aid("vs"), rim: aid("vr"), halo: aid("vh")
  };
  var INK = "#4A2B8A";
  var defs =
    rg(d.b, [[0, "#C8AEF8"], [0.42, "#8D6AD1"], [0.78, "#6A48AE"], [1, "#43287E"]], 0.36, 0.26, 0.85) +
    eyeGrad(d.eye, "#6A4A8E", "#2A1A44") +
    shGrad(d.sh) + rimGrad(d.rim) + haloGrad(d.halo, "#C8A8FF");
  var body =
    '<ellipse cx="60" cy="64" rx="47" ry="50" fill="url(#' + d.halo + ')"/>' +
    shadowEl(d.sh) +
    '<g class="art-body art-bounce">' +
      '<path d="M28 96 Q22 66 42 52 Q60 42 78 52 Q98 66 92 96 Z" fill="url(#' + d.b + ')" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M40 52 L30 32 L54 46 Z" fill="#6F4FAE" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M80 52 L90 32 L66 46 Z" fill="#6F4FAE" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="42" cy="66" rx="9" ry="6" fill="#fff" opacity=".34" transform="rotate(-24 42 66)"/>' +
      '<path d="M44 84 Q60 76 76 84" fill="none" stroke="' + INK + '" stroke-width="2.6" opacity=".55"/>' +
      '<ellipse cx="60" cy="94" rx="28" ry="5.6" fill="#3E2372" opacity=".28"/>' +
      '<path d="M92 60 Q98 80 92 96" fill="none" stroke="url(#' + d.rim + ')" stroke-width="3.2"/>' +
    "</g>" +
    eye(48, 68, 6, d) + eye(72, 68, 6, d) +
    '<path class="art-mouth art-mouth-normal" d="M48 82 Q60 92 72 82 Z" fill="#1E1030"/>' +
    '<path class="art-mouth art-mouth-hurt" d="M50 86 Q60 78 70 86" fill="none" stroke="#1E1030" stroke-width="2.4"/>' +
    spark(96, 36, "#FF8FA3");
  return artSvg(defs, body);
}

/* ============================================================
 * 背景：9 套主题，每套在同一个 SVG 里画 5 层
 *   L1 远景（模糊、低饱和）→ L2 天空物（云/星/雾）→ L3 中景剪影（有体量）
 *   → L4 近景（较清晰，压住画面下沿）→ L5 暗角
 * 合成单层是为了不改 HTML 结构：battle.js 只往 .battle-scenery 写一个
 * background-image，CSS 一行不用动。
 * 注意 viewBox 900x300 配 preserveAspectRatio="none"，
 * 横向会被压到战场宽度（手机约 358px），所以形状要画得宽、疏。
 * ============================================================ */
/* 背景是单层 SVG，铺满 .battle-scenery（background-size:100% 100%）。
 *
 * 宽高比这一条踩过坑：内容按 900×300（3:1）画，但战场在手机上是
 * 390×260 ≈ 1.5:1，等于横向被压缩一半。后果是所有圆形都变成竖椭圆，
 * 月亮会变成一颗蛋。
 * 不要在内容外面套 scale(1,2) —— 那会把圆拉得更扁，方向反了。
 * 正确做法是把圆形写成 ellipse，rx 取 r×2、ry 取 r，让压缩后正好还原：
 *   显示 rx = rx_svg × 0.433，显示 ry = ry_svg × 0.867
 *   要相等 → ry_svg = rx_svg × 0.5
 * 所以「r=30 的圆」写成 rx=60 / ry=30。下面的月亮、糖球、光球都按这个来。
 * 半径很小的（星星 r≤3、风车轴 r=6）不值得补偿，变形看不出来。
 */
function sceneSvg(defs, layers) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="none">' +
    "<defs>" + defs + "</defs>" + layers + "</svg>";
}
function vignette(id, color, op) {
  return rg(id, [[0, color, 0], [0.58, color, 0], [1, color, op]], 0.5, 0.44, 0.76);
}

/* 远处书架那一排书脊，用循环拼，省得手写二十几个 rect */
var BOOK_SPINES = (function () {
  var colors = ["#8E6A3E", "#C9A268", "#6E4E2C", "#B08A50", "#7A5630"];
  var out = "";
  for (var i = 0; i < 14; i++) {
    var x = (358 + i * 13.6).toFixed(1);
    var d = i % 3;
    out += '<rect x="' + x + '" y="' + (200 + d * 2) + '" width="10" height="' + (16 - d * 2) + '" fill="' + colors[i % 5] + '" opacity=".9"/>';
    out += '<rect x="' + x + '" y="' + (222 + d * 2) + '" width="10" height="' + (12 - d * 2) + '" fill="' + colors[(i + 2) % 5] + '" opacity=".9"/>';
  }
  return out;
})();

var SCENERY = {
  /* 森林：远树线 + 厚云 + 两侧大树框景 + 近景草丛 */
  forest: sceneSvg(
    lg("f_ff", [[0, "#B7D6BE"], [1, "#CBE0CC"]], 0, 0, 0, 1) +
    lg("f_fm", [[0, "#6FB77A"], [0.55, "#4E9C63"], [1, "#3E8A56"]], 0, 0, 0, 1) +
    lg("f_ft", [[0, "#8C6A3E"], [1, "#5E4426"]]) +
    lg("f_fg", [[0, "#3F8A4E"], [1, "#1E4E2C"]], 0, 0, 0, 1) +
    blurFilter("f_bl", 2.4) + blurFilter("f_bg", 5) + vignette("f_vig", "#08160E", 0.34),
    /* L1 远景树线 */
    '<g filter="url(#f_bl)" opacity=".55" fill="url(#f_ff)">' +
      '<path d="M0 205 Q70 168 140 200 Q210 162 280 198 Q350 170 420 202 Q490 166 560 200 Q630 172 700 202 Q770 168 840 200 Q872 188 900 196 L900 300 L0 300 Z"/>' +
      '<path d="M110 200 l13 -40 l13 40Z"/><path d="M150 202 l11 -32 l11 32Z"/>' +
      '<path d="M600 200 l14 -42 l14 42Z"/><path d="M642 202 l11 -34 l11 34Z"/>' +
      '<path d="M330 202 l12 -36 l12 36Z"/>' +
    "</g>" +
    /* L2 云：多椭圆叠成云形，不是两个白圆 */
    '<g fill="#FFFFFF" opacity=".92">' +
      '<ellipse cx="176" cy="66" rx="44" ry="21"/><ellipse cx="212" cy="54" rx="32" ry="23"/>' +
      '<ellipse cx="146" cy="58" rx="26" ry="17"/><ellipse cx="196" cy="74" rx="30" ry="14"/>' +
    "</g>" +
    '<g fill="#FFFFFF" opacity=".78">' +
      '<ellipse cx="700" cy="52" rx="34" ry="17"/><ellipse cx="728" cy="42" rx="24" ry="18"/>' +
      '<ellipse cx="676" cy="46" rx="19" ry="13"/>' +
    "</g>" +
    '<g fill="#FFFFFF" opacity=".58">' +
      '<ellipse cx="446" cy="34" rx="22" ry="11"/><ellipse cx="464" cy="28" rx="15" ry="11"/>' +
    "</g>" +
    /* L3 中景大树：只在两侧做框景，中间留空给人物 */
    '<g opacity=".94">' +
      '<rect x="30" y="186" width="11" height="66" rx="5" fill="url(#f_ft)"/>' +
      '<path d="M35 140 q-46 8 -46 38 q0 22 46 22 q46 0 46 -22 q0 -30 -46 -38Z" fill="url(#f_fm)"/>' +
      '<ellipse cx="14" cy="160" rx="24" ry="15" fill="#A8E2A2" opacity=".48"/>' +
      '<ellipse cx="54" cy="190" rx="26" ry="11" fill="#2C6B3E" opacity=".4"/>' +
      '<path d="M35 154 q-30 8 -30 28 q0 14 30 14 q30 0 30 -14 q0 -20 -30 -28Z" fill="#7FC98A" opacity=".4"/>' +
      '<rect x="858" y="190" width="10" height="62" rx="5" fill="url(#f_ft)"/>' +
      '<path d="M863 148 q-42 8 -42 36 q0 20 42 20 q42 0 42 -20 q0 -28 -42 -36Z" fill="url(#f_fm)"/>' +
      '<ellipse cx="845" cy="166" rx="22" ry="14" fill="#A8E2A2" opacity=".46"/>' +
      '<ellipse cx="880" cy="192" rx="24" ry="10" fill="#2C6B3E" opacity=".38"/>' +
      '<path d="M863 161 q-27 8 -27 25 q0 13 27 13 q27 0 27 -13 q0 -17 -27 -25Z" fill="#7FC98A" opacity=".38"/>' +
    "</g>" +
    /* L4 近景草丛：压住下沿，接住地面 */
    '<g filter="url(#f_bg)" opacity=".9" fill="url(#f_fg)">' +
      '<ellipse cx="24" cy="266" rx="150" ry="58"/>' +
      '<ellipse cx="884" cy="266" rx="160" ry="62"/>' +
      '<path d="M0 244 q40 -26 78 -6 q-20 -30 12 -40 q-6 34 30 46 Z"/>' +
      '<path d="M900 240 q-44 -26 -82 -4 q22 -30 -10 -42 q4 34 -30 46 Z"/>' +
    "</g>" +
    '<rect x="0" y="0" width="900" height="252" fill="url(#f_vig)"/>'
  ),

  /* 露水草原：青绿 + 水珠 + 宽草叶 + 低雾 */
  dew: sceneSvg(
    lg("d_ff", [[0, "#A8DCCE"], [1, "#C4E8DA"]], 0, 0, 0, 1) +
    lg("d_fm", [[0, "#5FBFA8"], [1, "#2F8F7C"]], 0, 0, 0, 1) +
    lg("d_fg", [[0, "#2C8A74"], [1, "#14604F"]], 0, 0, 0, 1) +
    blurFilter("d_bl", 2.4) + blurFilter("d_bg", 5) + vignette("d_vig", "#04160F", 0.32),
    '<g filter="url(#d_bl)" opacity=".5" fill="url(#d_ff)">' +
      '<path d="M0 200 Q100 164 200 196 Q300 166 400 198 Q500 168 600 196 Q700 166 800 198 Q860 184 900 192 L900 300 L0 300 Z"/>' +
      '<path d="M240 200 l16 -44 l16 44Z"/><path d="M660 200 l18 -50 l18 50Z"/>' +
    "</g>" +
    '<g fill="#FFFFFF" opacity=".7">' +
      '<ellipse cx="250" cy="50" rx="38" ry="18"/><ellipse cx="282" cy="40" rx="27" ry="19"/>' +
      '<ellipse cx="222" cy="44" rx="21" ry="14"/>' +
    "</g>" +
    '<g fill="#FFFFFF" opacity=".5"><ellipse cx="660" cy="64" rx="30" ry="14"/><ellipse cx="684" cy="56" rx="21" ry="15"/></g>' +
    /* 低雾带 */
    '<g fill="#DFFBF2" opacity=".38">' +
      '<ellipse cx="200" cy="216" rx="180" ry="18"/><ellipse cx="700" cy="224" rx="200" ry="16"/>' +
    "</g>" +
    /* 中景宽草叶：加宽，浅白天空下才立得住 */
    '<g opacity=".92" fill="url(#d_fm)">' +
      '<path d="M22 250 q-48 -78 -4 -124 q-14 60 32 124 Z"/>' +
      '<path d="M96 250 q16 -56 62 -84 q-26 50 -8 84 Z" opacity=".8"/>' +
      '<path d="M878 250 q48 -78 4 -124 q14 60 -32 124 Z"/>' +
      '<path d="M804 250 q-16 -56 -62 -84 q26 50 8 84 Z" opacity=".8"/>' +
    "</g>" +
    /* 水珠 */
    '<g fill="#EAFDFF" opacity=".85">' +
      '<circle cx="150" cy="150" r="7"/><circle cx="196" cy="182" r="5"/>' +
      '<circle cx="752" cy="142" r="6"/><circle cx="700" cy="176" r="4.4"/>' +
    "</g>" +
    '<g filter="url(#d_bg)" opacity=".9" fill="url(#d_fg)">' +
      '<ellipse cx="20" cy="268" rx="150" ry="56"/><ellipse cx="888" cy="268" rx="156" ry="58"/>' +
    "</g>" +
    '<rect x="0" y="0" width="900" height="252" fill="url(#d_vig)"/>'
  ),

  /* 雾谷：紫雾 + 藤蔓 + 石柱剪影 */
  mist: sceneSvg(
    lg("s_ff", [[0, "#C9C4E8"], [1, "#DAD6F0"]], 0, 0, 0, 1) +
    lg("s_fm", [[0, "#7A72BC"], [1, "#4A427E"]], 0, 0, 0, 1) +
    lg("s_fg", [[0, "#4A4276"], [1, "#2A2450"]], 0, 0, 0, 1) +
    blurFilter("s_bl", 3) + blurFilter("s_bg", 6) + blurFilter("s_fog", 8) +
    vignette("s_vig", "#0C0820", 0.36),
    '<g filter="url(#s_bl)" opacity=".45" fill="url(#s_ff)">' +
      '<path d="M0 196 Q120 158 240 194 Q360 160 480 196 Q600 162 720 194 Q810 170 900 190 L900 300 L0 300 Z"/>' +
    "</g>" +
    /* 石柱群：加宽到 84 单位，柱身有垛口和断口 */
    '<g opacity=".92" fill="url(#s_fm)">' +
      '<path d="M60 250 L60 148 L84 148 L84 134 L104 134 L104 148 L144 148 L144 250 Z"/>' +
      '<path d="M84 134 L104 112 L124 134 Z"/>' +
      '<path d="M756 250 L756 154 L780 154 L780 140 L800 140 L800 154 L840 154 L840 250 Z"/>' +
      '<path d="M780 140 L800 118 L820 140 Z"/>' +
      '<path d="M412 250 L412 184 L430 184 L430 172 L452 172 L452 250 Z" opacity=".82"/>' +
      '<path d="M540 250 L540 194 L556 194 L556 184 L580 184 L580 250 Z" opacity=".74"/>' +
    "</g>" +
    /* 雾带：横穿中景，遮住石柱下半 */
    '<g filter="url(#s_fog)" fill="#F2EFFF">' +
      '<ellipse cx="180" cy="222" rx="200" ry="20" opacity=".55"/>' +
      '<ellipse cx="640" cy="212" rx="230" ry="18" opacity=".48"/>' +
      '<ellipse cx="430" cy="240" rx="260" ry="22" opacity=".42"/>' +
    "</g>" +
    /* 藤蔓 */
    '<g stroke="#7F76B8" stroke-width="3" fill="none" opacity=".55">' +
      '<path d="M150 0 q14 40 -6 78 q-18 34 4 66"/><path d="M760 0 q-14 44 6 82 q16 32 -4 62"/>' +
    "</g>" +
    '<g filter="url(#s_bg)" opacity=".92" fill="url(#s_fg)">' +
      '<ellipse cx="18" cy="270" rx="148" ry="54"/><ellipse cx="890" cy="270" rx="154" ry="56"/>' +
    "</g>" +
    '<rect x="0" y="0" width="900" height="252" fill="url(#s_vig)"/>'
  ),

  /* 书卷：棕褐 + 拱形书架 + 飘落书页 + 烛火 */
  book: sceneSvg(
    lg("b_ff", [[0, "#D8C29A"], [1, "#E6D6B4"]], 0, 0, 0, 1) +
    lg("b_fm", [[0, "#96703E"], [1, "#523618"]], 0, 0, 0, 1) +
    lg("b_fg", [[0, "#5E4026"], [1, "#33200F"]], 0, 0, 0, 1) +
    blurFilter("b_bl", 2.6) + blurFilter("b_bg", 5) + vignette("b_vig", "#180C04", 0.38),
    '<g filter="url(#b_bl)" opacity=".45" fill="url(#b_ff)">' +
      '<path d="M0 198 L150 118 L300 198 L300 300 L0 300 Z"/>' +
      '<path d="M600 198 L750 118 L900 198 L900 300 L600 300 Z"/>' +
    "</g>" +
    /* 拱形书架：加宽到 108 单位，书脊重排填满 */
    '<g fill="url(#b_fm)" opacity=".94">' +
      '<path d="M44 250 L44 130 Q44 94 98 94 Q152 94 152 130 L152 250 Z"/>' +
      '<path d="M748 250 L748 130 Q748 94 802 94 Q856 94 856 130 L856 250 Z"/>' +
      '<rect x="44" y="94" width="108" height="16" rx="5"/>' +
      '<rect x="748" y="94" width="108" height="16" rx="5"/>' +
      /* 远处书架：两层隔板 + 一排书脊，比一个实心方块像书架 */
      '<rect x="352" y="196" width="196" height="54" fill="url(#b_fm)" opacity=".42"/>' +
      '<path d="M352 218 L548 218 M352 236 L548 236" stroke="#4A3016" stroke-width="3" opacity=".45"/>' +
      BOOK_SPINES +
    "</g>" +
    /* 书脊：一排深浅竖条 */
    '<g opacity=".9">' +
      '<rect x="56" y="146" width="13" height="100" fill="#8E6A3E"/><rect x="72" y="154" width="12" height="92" fill="#C9A268"/>' +
      '<rect x="87" y="142" width="14" height="104" fill="#6E4E2C"/><rect x="104" y="152" width="12" height="94" fill="#B08A50"/>' +
      '<rect x="119" y="148" width="14" height="98" fill="#7A5630"/>' +
      '<rect x="760" y="146" width="13" height="100" fill="#8E6A3E"/><rect x="776" y="154" width="12" height="92" fill="#C9A268"/>' +
      '<rect x="791" y="142" width="14" height="104" fill="#6E4E2C"/><rect x="808" y="152" width="12" height="94" fill="#B08A50"/>' +
      '<rect x="823" y="148" width="14" height="98" fill="#7A5630"/>' +
    "</g>" +
    /* 飘落书页 */
    '<g fill="#FFF8E8" opacity=".8">' +
      '<path d="M250 122 q22 -8 34 6 q-20 4 -34 -6 Z"/>' +
      '<path d="M640 96 q20 -8 30 4 q-18 4 -30 -4 Z"/>' +
      '<path d="M470 140 q18 -6 26 4 q-16 4 -26 -4 Z" opacity=".6"/>' +
    "</g>" +
    /* 烛火 */
    '<g fill="#FFD45E" opacity=".85"><ellipse cx="300" cy="196" rx="5" ry="9"/><ellipse cx="602" cy="188" rx="4.4" ry="8"/></g>' +
    '<g filter="url(#b_bg)" opacity=".9" fill="url(#b_fg)">' +
      '<ellipse cx="16" cy="268" rx="146" ry="56"/><ellipse cx="888" cy="268" rx="152" ry="58"/>' +
    "</g>" +
    '<rect x="0" y="0" width="900" height="252" fill="url(#b_vig)"/>'
  ),

  /* 风车山：黄绿 + 大风车 + 风线 + 远丘 */
  wind: sceneSvg(
    lg("w_ff", [[0, "#CBDCA2"], [1, "#DEE8BE"]], 0, 0, 0, 1) +
    lg("w_fm", [[0, "#93B45E"], [1, "#5E8438"]], 0, 0, 0, 1) +
    lg("w_fg", [[0, "#4E7A2E"], [1, "#2A4A18"]], 0, 0, 0, 1) +
    blurFilter("w_bl", 2.6) + blurFilter("w_bg", 5) + vignette("w_vig", "#101C06", 0.34),
    '<g filter="url(#w_bl)" opacity=".5" fill="url(#w_ff)">' +
      '<path d="M0 196 Q110 150 220 192 Q330 152 440 194 Q550 154 660 192 Q770 154 880 194 L900 196 L900 300 L0 300 Z"/>' +
    "</g>" +
    '<g fill="#FFFFFF" opacity=".85">' +
      '<ellipse cx="220" cy="54" rx="40" ry="19"/><ellipse cx="252" cy="44" rx="28" ry="20"/>' +
      '<ellipse cx="192" cy="48" rx="22" ry="14"/>' +
    "</g>" +
    '<g fill="#FFFFFF" opacity=".6"><ellipse cx="660" cy="40" rx="30" ry="14"/><ellipse cx="684" cy="32" rx="21" ry="15"/></g>' +
    /* 中景大风车：塔身加宽到 92 单位，叶片四片 */
    '<g opacity=".95">' +
      '<path d="M704 250 L734 130 L766 130 L796 250 Z" fill="url(#w_fm)"/>' +
      '<path d="M734 130 L750 104 L766 130 Z" fill="#5E4426"/>' +
      '<g transform="translate(750 142)" fill="#F2E4C4" stroke="#6E4E2C" stroke-width="3" stroke-linejoin="round">' +
        '<path d="M0 0 L-8 -62 L8 -62 Z"/><path d="M0 0 L62 -8 L62 8 Z"/>' +
        '<path d="M0 0 L8 62 L-8 62 Z"/><path d="M0 0 L-62 8 L-62 -8 Z"/>' +
      "</g>" +
      '<circle cx="750" cy="142" r="6" fill="#6E4E2C"/>' +
      /* 远处小风车 */
      '<path d="M136 250 L156 172 L176 250 Z" fill="#527E38" opacity=".85"/>' +
      '<path d="M146 172 L156 156 L166 172 Z" fill="#523618" opacity=".85"/>' +
    "</g>" +
    /* 风线 */
    '<g stroke="#FFFFFF" stroke-width="3" fill="none" opacity=".55">' +
      '<path d="M280 86 q44 -18 88 0"/><path d="M520 118 q44 -18 88 0"/>' +
      '<path d="M340 44 q34 -14 68 0"/>' +
    "</g>" +
    '<g filter="url(#w_bg)" opacity=".9" fill="url(#w_fg)">' +
      '<ellipse cx="22" cy="266" rx="150" ry="56"/><ellipse cx="886" cy="266" rx="156" ry="58"/>' +
    "</g>" +
    '<rect x="0" y="0" width="900" height="252" fill="url(#w_vig)"/>'
  ),

  /* 糖果镇：粉紫 + 糖果柱 + 糖霜云 + 圆糖 */
  candy: sceneSvg(
    lg("c_ff", [[0, "#F2C6DE"], [1, "#F8DCEA"]], 0, 0, 0, 1) +
    lg("c_fm", [[0, "#DC6EA6"], [1, "#9C3A6E"]], 0, 0, 0, 1) +
    lg("c_fg", [[0, "#A84A7C"], [1, "#6E2852"]], 0, 0, 0, 1) +
    blurFilter("c_bl", 2.6) + blurFilter("c_bg", 5) + vignette("c_vig", "#2A0818", 0.3),
    '<g filter="url(#c_bl)" opacity=".5" fill="url(#c_ff)">' +
      '<path d="M0 200 Q110 162 220 196 Q330 164 440 198 Q550 166 660 196 Q770 166 880 198 L900 200 L900 300 L0 300 Z"/>' +
    "</g>" +
    /* 糖霜云：厚重多椭圆 */
    '<g fill="#FFFFFF" opacity=".92">' +
      '<ellipse cx="190" cy="62" rx="46" ry="22"/><ellipse cx="226" cy="50" rx="33" ry="24"/>' +
      '<ellipse cx="160" cy="54" rx="27" ry="18"/><ellipse cx="206" cy="72" rx="31" ry="15"/>' +
    "</g>" +
    '<g fill="#FFFFFF" opacity=".78">' +
      '<ellipse cx="690" cy="52" rx="36" ry="18"/><ellipse cx="718" cy="42" rx="25" ry="19"/>' +
    "</g>" +
    /* 中景糖果柱：原来 36 单位宽，压到手机只有 15px，等于看不见。
       加宽到 84 单位（约 36px），并把粉色加深一档 */
    '<g opacity=".95">' +
      '<path d="M56 250 L56 150 Q56 118 98 118 Q140 118 140 150 L140 250 Z" fill="url(#c_fm)"/>' +
      '<path d="M56 168 L140 190 M56 198 L140 220 M56 228 L140 246" stroke="#FFE3F0" stroke-width="6" opacity=".62"/>' +
      '<ellipse cx="98" cy="110" rx="32" ry="16" fill="#FFD45E" stroke="#C9A02E" stroke-width="3"/>' +
      '<path d="M760 250 L760 156 Q760 126 800 126 Q840 126 840 156 L840 250 Z" fill="url(#c_fm)"/>' +
      '<path d="M760 174 L840 196 M760 204 L840 226 M760 232 L840 248" stroke="#FFE3F0" stroke-width="6" opacity=".62"/>' +
      '<ellipse cx="800" cy="118" rx="32" ry="16" fill="#9BE7C4" stroke="#4FA882" stroke-width="3"/>' +
      /* 中间一摊糖球，替代原来的小拱（拱形实心填充像门洞） */
      '<ellipse cx="416" cy="240" rx="34" ry="17" fill="url(#c_fm)" opacity=".62"/>' +
      '<ellipse cx="452" cy="246" rx="42" ry="21" fill="url(#c_fm)" opacity=".62"/>' +
      '<ellipse cx="486" cy="238" rx="30" ry="15" fill="url(#c_fm)" opacity=".58"/>' +
      '<ellipse cx="434" cy="226" rx="20" ry="10" fill="#FFD45E" opacity=".75"/>' +
    "</g>" +
    '<g fill="#FF8FA3" opacity=".8"><circle cx="180" cy="132" r="9"/><circle cx="740" cy="122" r="8"/><circle cx="330" cy="98" r="7"/></g>' +
    '<g fill="#FFD45E" opacity=".85"><circle cx="620" cy="140" r="8"/><circle cx="250" cy="112" r="6"/></g>' +
    '<g filter="url(#c_bg)" opacity=".9" fill="url(#c_fg)">' +
      '<ellipse cx="20" cy="268" rx="148" ry="56"/><ellipse cx="888" cy="268" rx="154" ry="58"/>' +
    "</g>" +
    '<rect x="0" y="0" width="900" height="252" fill="url(#c_vig)"/>'
  ),

  /* 月夜城堡：远山 + 有垛口的城堡群 + 窗光 + 月相 */
  moon: sceneSvg(
    lg("m_far", [[0, "#4A5A8E"], [1, "#6574A8"]], 0, 0, 0, 1) +
    lg("m_cast", [[0, "#2B3660"], [1, "#151C36"]], 0, 0, 0, 1) +
    rg("m_glow", [[0, "#FFF6D2", 0.3], [0.45, "#FFF6D2", 0.1], [1, "#FFF6D2", 0]], 0.5, 0.5, 0.5) +
    blurFilter("m_bl", 2.2) + vignette("m_vig", "#050A1C", 0.4),
    '<g filter="url(#m_bl)" opacity=".5" fill="url(#m_far)">' +
      '<path d="M0 202 Q90 166 180 198 Q270 168 360 200 Q450 170 540 200 Q630 168 720 198 Q810 172 900 200 L900 300 L0 300 Z"/>' +
    "</g>" +
    /* 城堡：左右塔群 + 中央门楼 + 连接城墙，有垛口和尖顶才像建筑 */
    '<g fill="url(#m_cast)" opacity=".92">' +
      '<path d="M58 250 L58 158 L74 158 L74 142 L90 142 L90 158 L106 158 L106 118 L122 118 L122 158 L138 158 L138 250 Z"/>' +
      '<path d="M104 118 L114 96 L124 118 Z"/>' +
      '<path d="M762 250 L762 152 L778 152 L778 136 L794 136 L794 152 L810 152 L810 112 L826 112 L826 152 L842 152 L842 250 Z"/>' +
      '<path d="M808 112 L818 90 L828 112 Z"/>' +
      '<path d="M372 250 L372 186 L388 186 L388 172 L404 172 L404 186 L496 186 L496 172 L512 172 L512 186 L528 186 L528 250 Z" opacity=".82"/>' +
      '<path d="M392 250 L392 208 Q450 176 508 208 L508 250 Z" fill="#0E1428" opacity=".6"/>' +
      '<path d="M138 232 L372 232 L372 250 L138 250 Z" opacity=".8"/>' +
      '<path d="M528 232 L762 232 L762 250 L528 250 Z" opacity=".8"/>' +
    "</g>" +
    /* 窗光 */
    '<g fill="#FFE8A8" opacity=".52">' +
      '<rect x="82" y="176" width="7" height="11" rx="2"/><rect x="78" y="200" width="7" height="11" rx="2"/>' +
      '<rect x="786" y="170" width="7" height="11" rx="2"/><rect x="790" y="196" width="7" height="11" rx="2"/>' +
      '<rect x="442" y="206" width="8" height="14" rx="3"/>' +
    "</g>" +
    '<g fill="#C9D6FF" opacity=".85">' +
      '<circle cx="186" cy="52" r="2.2"/><circle cx="262" cy="88" r="1.7"/><circle cx="540" cy="44" r="2.4"/>' +
      '<circle cx="620" cy="78" r="1.8"/><circle cx="690" cy="40" r="2.2"/><circle cx="352" cy="102" r="1.6"/>' +
      '<circle cx="878" cy="58" r="2.2"/><circle cx="40" cy="74" r="1.8"/>' +
    "</g>" +
    /* 满月：用 ellipse 预补偿横向压缩（rx=2×ry），显示出来才是正圆。
       原来用「亮圆 + 深圆偏移」做月牙，天空色一变就露出脏边，像颗蛋。 */
    '<ellipse cx="742" cy="58" rx="76" ry="58" fill="url(#m_glow)"/>' +
    '<ellipse cx="742" cy="58" rx="60" ry="30" fill="#FFFBE4" opacity=".96"/>' +
    '<ellipse cx="734" cy="52" rx="42" ry="20" fill="#FFFFFF" opacity=".3"/>' +
    '<ellipse cx="742" cy="58" rx="60" ry="30" fill="none" stroke="#FFF6D2" stroke-width="2.4" opacity=".45"/>' +
    '<rect x="0" y="0" width="900" height="252" fill="url(#m_vig)"/>'
  ),

  /* Boss 遗迹：塔楼 + 破口城墙 + 中央门洞 + 余烬 */
  boss: sceneSvg(
    lg("x_far", [[0, "#5C2E4E"], [1, "#8A4A62"]], 0, 0, 0, 1) +
    lg("x_ruin", [[0, "#3B1D38"], [1, "#200F26"]], 0, 0, 0, 1) +
    blurFilter("x_bl", 2) + vignette("x_vig", "#100410", 0.42),
    '<g filter="url(#x_bl)" opacity=".48" fill="url(#x_far)">' +
      '<path d="M0 204 Q110 166 220 200 Q330 170 440 202 Q550 172 660 200 Q770 174 880 202 L900 204 L900 300 L0 300 Z"/>' +
    "</g>" +
    '<g fill="url(#x_ruin)" opacity=".94">' +
      '<path d="M56 250 L56 150 L72 150 L72 134 L88 134 L88 150 L104 150 L104 112 L120 112 L120 150 L136 150 L136 250 Z"/>' +
      '<path d="M102 112 L112 88 L122 112 Z"/>' +
      '<path d="M764 250 L764 146 L780 146 L780 130 L796 130 L796 146 L812 146 L812 108 L828 108 L828 146 L844 146 L844 250 Z"/>' +
      '<path d="M806 108 L816 84 L826 108 Z"/>' +
      '<path d="M356 250 L356 182 L372 182 L372 168 L388 168 L388 182 L512 182 L512 168 L528 168 L528 182 L544 182 L544 250 Z" opacity=".88"/>' +
      '<path d="M386 250 L386 206 Q450 172 514 206 L514 250 Z" fill="#1A0C1E" opacity=".65"/>' +
      /* 断墙：缺口错落，不是一条直线 */
      '<path d="M136 226 L200 226 L200 250 L136 250 Z" opacity=".84"/>' +
      '<path d="M214 236 L290 236 L290 250 L214 250 Z" opacity=".8"/>' +
      '<path d="M610 234 L700 234 L700 250 L610 250 Z" opacity=".82"/>' +
      '<path d="M714 224 L764 224 L764 250 L714 250 Z" opacity=".86"/>' +
    "</g>" +
    '<g fill="#FF9F43" opacity=".62">' +
      '<rect x="80" y="168" width="7" height="10" rx="2"/><rect x="84" y="192" width="7" height="10" rx="2"/>' +
      '<rect x="788" y="164" width="7" height="10" rx="2"/><rect x="792" y="190" width="7" height="10" rx="2"/>' +
    "</g>" +
    '<g fill="#FFB067" opacity=".8">' +
      '<path d="M250 96 q7 -20 3 -32 q14 13 8 32 Z"/>' +
      '<path d="M646 86 q6 -18 3 -28 q12 11 7 28 Z"/>' +
    "</g>" +
    '<path d="M336 62 l3.4 8.6 l8.6 3.4 l-8.6 3.4 l-3.4 8.6 l-3.4 -8.6 l-8.6 -3.4 l8.6 -3.4 Z" fill="#FFD45E" opacity=".75"/>' +
    '<rect x="0" y="0" width="900" height="252" fill="url(#x_vig)"/>'
  ),

  /* 复仇竞技场：赤红远山 + 断裂石柱环 + 余火 */
  revenge: sceneSvg(
    lg("v_far", [[0, "#C98A6E"], [1, "#E0A88C"]], 0, 0, 0, 1) +
    lg("v_ruin", [[0, "#7A4436"], [1, "#4A241C"]], 0, 0, 0, 1) +
    blurFilter("v_bl", 2.4) + vignette("v_vig", "#200808", 0.38),
    '<g filter="url(#v_bl)" opacity=".45" fill="url(#v_far)">' +
      '<path d="M0 198 Q110 160 220 194 Q330 162 440 196 Q550 164 660 194 Q770 164 880 196 L900 198 L900 300 L0 300 Z"/>' +
    "</g>" +
    /* 环形断裂石柱 */
    '<g fill="url(#v_ruin)" opacity=".9">' +
      '<path d="M70 250 L70 162 L88 162 L88 148 L104 148 L104 162 L122 162 L122 250 Z"/>' +
      '<path d="M786 250 L786 170 L804 170 L804 156 L820 156 L820 170 L838 170 L838 250 Z"/>' +
      '<path d="M200 250 L200 206 L214 206 L214 196 L232 196 L232 250 Z" opacity=".7"/>' +
      '<path d="M676 250 L676 212 L690 212 L690 202 L708 202 L708 250 Z" opacity=".7"/>' +
      '<path d="M392 250 L392 208 L450 188 L508 208 L508 250 Z" fill="#3E1C14" opacity=".55"/>' +
    "</g>" +
    '<g fill="#FF8E5A" opacity=".75">' +
      '<path d="M150 118 q7 -20 3 -32 q14 13 8 32 Z"/>' +
      '<path d="M742 104 q6 -18 3 -28 q12 11 7 28 Z"/>' +
    "</g>" +
    '<g fill="#FFD45E" opacity=".8">' +
      '<path d="M300 76 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z"/>' +
      '<circle cx="600" cy="92" r="3"/><circle cx="470" cy="58" r="2.4"/>' +
    "</g>" +
    '<rect x="0" y="0" width="900" height="252" fill="url(#v_vig)"/>'
  )
};


/* ============================================================
 * 导出：皮肤表、敌人表、背景表
 * ============================================================ */
var HERO_ART = {
  fox: artHeroFox(),
  rabbit: artHeroRabbit(),
  panda: artHeroPanda(),
  slimeknight: artHeroSlimeKnight(),
  owlmage: artHeroOwlMage(),
  shiba: artHeroShiba(),
  penguin: artHeroPenguin(),
  tiger: artHeroTiger()
};

BATTLE_ART.hero = HERO_ART.fox;
BATTLE_ART.heroes = HERO_ART;
/* 主角按装备的皮肤取图；id 不认识就退回狐狸，永远不返回空 */
BATTLE_ART.heroSvg = function (id) {
  return HERO_ART[id] || HERO_ART.fox;
};
/* 皮肤主色：战斗美术规格 §7.1 已确认的色值，3D 预览从这儿取，
   免得同一个皮肤在 SVG 和 3D 里是两种颜色。 */
var HERO_COLOR = {
  fox: "#F5893D", rabbit: "#7B5CD6", panda: "#C8402F",
  slimeknight: "#5ECF8B", owlmage: "#3F5A8F", shiba: "#D98A45",
  penguin: "#3F6E9E", tiger: "#E09B35"
};
BATTLE_ART.heroColor = function (id) {
  return HERO_COLOR[id] || HERO_COLOR.fox;
};
BATTLE_ART.enemies = {
  slime: artSlime(), snail: artSnail(), mushroom: artMushroom(), ghost: artGhost(),
  scarecrow: artScarecrow(), jelly: artJelly(), owl: artOwl(), dragon: artDragon(), revenge: artRevenge()
};
BATTLE_ART.keys = ["slime", "snail", "mushroom", "ghost", "scarecrow", "jelly", "owl", "dragon", "revenge"];
BATTLE_ART.scenery = SCENERY;

BATTLE_ART.enemyKey = function (index) {
  return BATTLE_ART.keys[(index - 1) % 8];
};
BATTLE_ART.svg = function (kind) {
  if (kind === "hero") return BATTLE_ART.hero;
  return BATTLE_ART.enemies[kind] || BATTLE_ART.enemies.slime;
};
