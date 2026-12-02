/* 战斗角色美术：内联 SVG 手绘卡通角色，离线可用（微信老 WebView 也支持）。
 * 每个角色分层，用 class 让 CSS 切换姿势/表情：
 *   .art-arm 挥动、.art-eye-joy / .art-eye-hurt / .art-eye-angry 表情、.art-blush 腮红。
 * 统一 viewBox 0 0 120 120，画在 fighter-sprite 里，尺寸由 CSS 控制。 */
var BATTLE_ART = {};

/* 通用零件 */
function artShadow() {
  return '<ellipse class="art-shadow" cx="60" cy="112" rx="34" ry="7" fill="rgba(20,28,50,.22)"/>';
}
function artEye(x, y, r) {
  return '<g class="art-eye"><circle cx="' + x + '" cy="' + y + '" r="' + (r || 5) + '" fill="#20243a"/>' +
    '<circle cx="' + (x - 1.6) + '" cy="' + (y - 1.8) + '" r="' + ((r || 5) * 0.38) + '" fill="#fff"/></g>';
}
function artCheek(x, y) {
  return '<ellipse class="art-cheek" cx="' + x + '" cy="' + y + '" rx="6" ry="3.5" fill="#ff8fa3" opacity=".55"/>';
}
function artMouth(cx, cy) {
  return '<path class="art-mouth art-mouth-normal" d="M' + (cx - 6) + ' ' + cy + ' Q' + cx + ' ' + (cy + 7) + ' ' + (cx + 6) + ' ' + cy + '" fill="none" stroke="#20243a" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path class="art-mouth art-mouth-hurt" d="M' + (cx - 6) + ' ' + (cy + 4) + ' Q' + cx + ' ' + (cy - 3) + ' ' + (cx + 6) + ' ' + (cy + 4) + '" fill="none" stroke="#20243a" stroke-width="2.4" stroke-linecap="round"/>';
}
function artSparkle(x, y, c) {
  return '<path class="art-spark" d="M' + x + ' ' + (y - 7) + ' L' + (x + 2) + ' ' + (y - 2) + ' L' + (x + 7) + ' ' + y + ' L' + (x + 2) + ' ' + (y + 2) + ' L' + x + ' ' + (y + 7) + ' L' + (x - 2) + ' ' + (y + 2) + ' L' + (x - 7) + ' ' + y + ' L' + (x - 2) + ' ' + (y - 2) + ' Z" fill="' + (c || "#ffd45e") + '"/>';
}
function wrap(inner) {
  return '<svg class="art-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + artShadow() + inner + '</svg>';
}

/* 狐狸猎手：橙白狐狸 + 绿色猎装 + 弓 */
function artHero() {
  return wrap(
    '<g class="art-body">' +
      '<path d="M42 96 L38 66 Q38 56 48 54 L72 54 Q82 56 82 66 L78 96 Z" fill="#2f9e6f" stroke="#1d6b4a" stroke-width="2.4"/>' +
      '<path d="M46 62 L60 78 L74 62" fill="none" stroke="#eaf7ef" stroke-width="3" opacity=".9"/>' +
      '<path d="M50 94 L50 74 M70 94 L70 74" stroke="#1d6b4a" stroke-width="2" opacity=".5"/>' +
      '<circle cx="60" cy="70" r="4.5" fill="#ffd45e" stroke="#c8902a" stroke-width="1.6"/>' +
      '<path d="M44 60 L36 78 L50 72 Z" fill="#237a56"/>' +
      '<g class="art-arm art-arm-front"><path d="M76 62 Q90 66 94 78" fill="none" stroke="#2f9e6f" stroke-width="8" stroke-linecap="round"/><circle cx="94" cy="80" r="5" fill="#f7c9a3"/></g>' +
      '<g class="art-arm art-arm-back"><path d="M44 62 Q32 68 30 80" fill="none" stroke="#237a56" stroke-width="8" stroke-linecap="round"/></g>' +
      '<path class="art-weapon" d="M96 46 Q108 70 96 96" fill="none" stroke="#8b5e34" stroke-width="4" stroke-linecap="round"/>' +
      '<path class="art-weapon-string" d="M96 46 L96 96" stroke="#f3e6cf" stroke-width="1.4"/>' +
    '</g>' +
    '<g class="art-head">' +
      '<path d="M34 30 L30 8 L50 22 Z" fill="#f07a2d" stroke="#c85b18" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M86 30 L90 8 L70 22 Z" fill="#f07a2d" stroke="#c85b18" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M36 26 Q60 14 84 26 L86 50 Q84 72 60 76 Q36 72 34 50 Z" fill="#f5893d" stroke="#c85b18" stroke-width="2.4"/>' +
      '<path d="M40 50 Q44 72 60 76 Q52 64 50 52 Z" fill="#fff4e8"/>' +
      '<path d="M80 50 Q76 72 60 76 Q68 64 70 52 Z" fill="#fff4e8"/>' +
      '<path d="M48 54 Q60 50 72 54 L66 64 Q60 68 54 64 Z" fill="#fff6ed"/>' +
      '<path d="M57 60 L63 60 L60 64 Z" fill="#20243a"/>' +
      artEye(48, 44, 5.4) + artEye(72, 44, 5.4) +
      artCheek(40, 56) + artCheek(80, 56) +
      artMouth(60, 66) +
    '</g>' + artSparkle(24, 40, "#ffe08a")
  );
}

/* 史莱姆：绿色果冻 body + 高光 + 苔藓 */
function artSlime() {
  return wrap(
    '<g class="art-body">' +
      '<path class="art-bounce" d="M26 96 Q20 70 32 52 Q44 34 60 34 Q76 34 88 52 Q100 70 94 96 Z" fill="#5fc86a" stroke="#2f8f42" stroke-width="2.6"/>' +
      '<path d="M32 84 Q30 58 52 44 Q40 60 42 86 Z" fill="#a9eeb0" opacity=".75"/>' +
      '<path d="M30 42 Q34 32 44 30 L40 38 Q46 30 56 30 Q44 38 44 46 Z" fill="#3a9d50"/>' +
      '<ellipse cx="60" cy="96" rx="34" ry="8" fill="#2f8f42" opacity=".35"/>' +
    '</g>' +
    artEye(48, 66, 6) + artEye(72, 66, 6) +
    artCheek(38, 78) + artCheek(82, 78) + artMouth(60, 80)
  );
}

/* 蜗牛：壳 + 软体 + 触角 */
function artSnail() {
  return wrap(
    '<g class="art-body">' +
      '<path d="M28 96 Q26 74 46 72 L82 72 Q96 74 94 96 Z" fill="#9cd7c4" stroke="#4f9c86" stroke-width="2.4"/>' +
      '<circle cx="58" cy="60" r="30" fill="#d9a85c" stroke="#9a6d2f" stroke-width="2.6"/>' +
      '<path d="M58 60 Q58 36 82 42 Q66 48 74 68 Q60 78 44 68 Q52 54 58 60 Z" fill="none" stroke="#9a6d2f" stroke-width="3"/>' +
      '<circle cx="58" cy="60" r="8" fill="#b8843f"/>' +
      '<path d="M84 74 L84 52 M92 74 L92 50" stroke="#4f9c86" stroke-width="3.4" stroke-linecap="round"/>' +
      '<circle cx="84" cy="50" r="4.4" fill="#fff"/><circle cx="92" cy="48" r="4.4" fill="#fff"/>' +
      '<circle cx="84" cy="50" r="2" fill="#20243a"/><circle cx="92" cy="48" r="2" fill="#20243a"/>' +
      artCheek(78, 84) + artMouth(86, 88) +
    '</g>'
  );
}

/* 蘑菇：伞盖 + 斑点 + 菌柄 */
function artMushroom() {
  return wrap(
    '<g class="art-body">' +
      '<path d="M46 96 L46 62 Q60 56 74 62 L74 96 Z" fill="#f3e6cf" stroke="#b99d78" stroke-width="2.4"/>' +
      '<path class="art-cap" d="M22 62 Q26 20 60 20 Q94 20 98 62 Q60 70 22 62 Z" fill="#d96a72" stroke="#9c3f48" stroke-width="2.6"/>' +
      '<circle cx="44" cy="42" r="7" fill="#fff1e6"/><circle cx="72" cy="36" r="9" fill="#fff1e6"/><circle cx="60" cy="54" r="5" fill="#fff1e6"/>' +
      artEye(52, 76, 5.4) + artEye(68, 76, 5.4) + artCheek(44, 86) + artCheek(78, 86) + artMouth(60, 88) +
    '</g>'
  );
}

/* 幽灵：飘浮布幔 + 墨水瓶帽子 */
function artGhost() {
  return wrap(
    '<g class="art-body art-float">' +
      '<path d="M32 96 Q26 88 34 80 Q26 56 40 38 Q60 22 80 38 Q94 56 86 80 Q94 88 88 96 Q80 88 72 96 Q64 88 56 96 Q46 88 32 96 Z" fill="#e8e4ff" stroke="#8e86c9" stroke-width="2.6"/>' +
      '<path d="M50 30 Q60 20 70 30 L74 40 Q60 34 46 40 Z" fill="#3b4a8c"/>' +
      '<rect x="52" y="26" width="16" height="10" rx="3" fill="#26315e"/>' +
      '<path d="M68 28 L78 18" stroke="#26315e" stroke-width="3" stroke-linecap="round"/>' +
      artEye(50, 58, 6.4) + artEye(70, 58, 6.4) + artCheek(40, 70) + artCheek(80, 70) + artMouth(60, 74) +
    '</g>'
  );
}

/* 稻草人：草帽 + 麻袋头 + 十字支架 */
function artScarecrow() {
  return wrap(
    '<g class="art-body">' +
      '<path d="M60 44 L60 96 M28 66 L92 66" stroke="#8b5e34" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M40 96 L36 72 Q60 62 84 72 L80 96 Z" fill="#c98a3e" stroke="#8b5e34" stroke-width="2.4"/>' +
      '<path d="M34 30 Q60 22 86 30 L82 38 Q60 32 38 38 Z" fill="#e0b45e" stroke="#9a6d2f" stroke-width="2.2"/>' +
      '<rect x="48" y="14" width="24" height="18" rx="6" fill="#e8c477" stroke="#9a6d2f" stroke-width="2.2"/>' +
      '<path d="M32 34 L88 34" stroke="#9a6d2f" stroke-width="3"/>' +
      '<path d="M28 66 L18 52 M28 66 L18 78 M92 66 L102 52 M92 66 L102 78" stroke="#e0b45e" stroke-width="3" stroke-linecap="round"/>' +
      artEye(52, 26, 4.6) + artEye(68, 26, 4.6) + artMouth(60, 34) +
    '</g>'
  );
}

/* 果冻双胞胎：两坨连体果冻 */
function artJelly() {
  return wrap(
    '<g class="art-body art-bounce">' +
      '<path d="M22 96 Q16 68 34 56 Q50 48 60 62 Q70 48 86 56 Q104 68 98 96 Z" fill="#f07ea8" stroke="#c14b7c" stroke-width="2.6"/>' +
      '<path d="M30 82 Q28 62 42 56 Q34 70 36 84 Z" fill="#ffc0d8" opacity=".8"/>' +
      '<path d="M60 62 L60 96" stroke="#c14b7c" stroke-width="2" opacity=".6"/>' +
      '<circle cx="34" cy="44" r="5" fill="#ffd45e"/><circle cx="86" cy="42" r="4" fill="#ffd45e"/>' +
    '</g>' +
    artEye(42, 74, 5.4) + artEye(78, 74, 5.4) + artCheek(32, 86) + artCheek(88, 86) + artMouth(60, 86)
  );
}

/* 猫头鹰：圆身 + 大眼 + 翅膀 */
function artOwl() {
  return wrap(
    '<g class="art-body">' +
      '<path d="M34 96 Q28 64 44 46 Q60 32 76 46 Q92 64 86 96 Z" fill="#8a7bb8" stroke="#5a4a8c" stroke-width="2.6"/>' +
      '<path d="M42 68 Q48 84 60 90 Q72 84 78 68 Z" fill="#c9bde8"/>' +
      '<g class="art-arm"><path d="M34 62 Q24 74 30 88" fill="none" stroke="#6d5d9c" stroke-width="8" stroke-linecap="round"/></g>' +
      '<g class="art-arm"><path d="M86 62 Q96 74 90 88" fill="none" stroke="#6d5d9c" stroke-width="8" stroke-linecap="round"/></g>' +
      '<path d="M44 40 L38 24 L54 34 Z" fill="#6d5d9c"/><path d="M76 40 L82 24 L66 34 Z" fill="#6d5d9c"/>' +
      '<circle cx="48" cy="54" r="12" fill="#fff"/><circle cx="72" cy="54" r="12" fill="#fff"/>' +
      '<circle cx="48" cy="54" r="5.4" fill="#20243a"/><circle cx="72" cy="54" r="5.4" fill="#20243a"/>' +
      '<circle cx="46.4" cy="52" r="1.9" fill="#fff"/><circle cx="70.4" cy="52" r="1.9" fill="#fff"/>' +
      '<path d="M60 60 L55 68 L65 68 Z" fill="#ffb347" stroke="#d98b2b" stroke-width="1.4"/>' +
      artMouth(60, 76) +
    '</g>'
  );
}

/* 单词巨龙 Boss：绿龙 + 角 + 翅膀 + 火焰 */
function artDragon() {
  return wrap(
    '<g class="art-body">' +
      '<g class="art-wing"><path d="M40 58 Q14 38 18 70 Q10 78 24 84 Q22 94 42 88 Z" fill="#3f9d5c" stroke="#236c3a" stroke-width="2.2"/></g>' +
      '<g class="art-wing"><path d="M80 58 Q106 38 102 70 Q110 78 96 84 Q98 94 78 88 Z" fill="#3f9d5c" stroke="#236c3a" stroke-width="2.2"/></g>' +
      '<path d="M36 98 Q26 68 44 50 Q60 38 76 50 Q94 68 84 98 Z" fill="#4caf64" stroke="#236c3a" stroke-width="2.8"/>' +
      '<path d="M46 94 Q42 70 58 56 Q50 74 54 94 Z" fill="#8ed89f" opacity=".8"/>' +
      '<path d="M44 46 L34 24 L56 38 Z" fill="#e8c477" stroke="#a97f35" stroke-width="2"/>' +
      '<path d="M76 46 L86 24 L64 38 Z" fill="#e8c477" stroke="#a97f35" stroke-width="2"/>' +
      '<path d="M48 54 Q60 48 72 54 L74 72 Q60 82 46 72 Z" fill="#57bd70"/>' +
      '<path d="M50 66 L70 66 L60 74 Z" fill="#fff4e8"/>' +
      artEye(52, 58, 5.4) + artEye(68, 58, 5.4) +
      '<path class="art-flame" d="M76 68 Q86 62 84 74 Q92 70 88 82 Q84 90 76 84 Q70 78 76 68 Z" fill="#ff9f43"/>' +
      '<path class="art-flame-in" d="M79 72 Q84 70 82 78 Q86 76 83 82 Q79 85 77 80 Q76 75 79 72 Z" fill="#ffd45e"/>' +
    '</g>'
  );
}

/* 复仇怪：紫色小怪兽 */
function artRevenge() {
  return wrap(
    '<g class="art-body art-bounce">' +
      '<path d="M28 96 Q22 66 42 52 Q60 42 78 52 Q98 66 92 96 Z" fill="#8d6ad1" stroke="#5c3e99" stroke-width="2.6"/>' +
      '<path d="M40 52 L32 34 L52 46 Z" fill="#6f4fae"/><path d="M80 52 L88 34 L68 46 Z" fill="#6f4fae"/>' +
      '<path d="M44 84 Q60 76 76 84" fill="none" stroke="#5c3e99" stroke-width="3"/>' +
      artEye(48, 68, 6) + artEye(72, 68, 6) +
      '<path class="art-mouth art-mouth-normal" d="M48 82 Q60 92 72 82 Z" fill="#20243a"/>' +
      '<path class="art-mouth art-mouth-hurt" d="M50 86 Q60 78 70 86" fill="none" stroke="#20243a" stroke-width="2.4"/>' +
    '</g>' + artSparkle(96, 36, "#ff8fa3")
  );
}

BATTLE_ART.hero = artHero();
BATTLE_ART.enemies = {
  slime: artSlime(), snail: artSnail(), mushroom: artMushroom(), ghost: artGhost(),
  scarecrow: artScarecrow(), jelly: artJelly(), owl: artOwl(), dragon: artDragon(), revenge: artRevenge()
};
BATTLE_ART.keys = ["slime", "snail", "mushroom", "ghost", "scarecrow", "jelly", "owl", "dragon", "revenge"];

/* 背景场景：SVG data-uri，画在 .battle-scenery 层。
 * 分三层：远景剪影、中景物件、近景地面纹理；配色跟随主题变量。 */
BATTLE_ART.scenery = {
  forest:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".5" fill="#7fb96a"><path d="M0 180 Q60 120 120 180 Q180 130 240 180 L240 300 L0 300Z"/><path d="M660 180 Q720 120 780 180 Q840 130 900 180 L900 300 L660 300Z"/></g>' +
    '<g fill="#4d9c58" opacity=".75"><path d="M60 200 l14 -54 l14 54Z"/><path d="M104 200 l18 -70 l18 70Z"/><path d="M770 200 l16 -62 l16 62Z"/><path d="M820 200 l20 -78 l20 78Z"/></g>' +
    '<g stroke="#3f8a4a" stroke-width="4" opacity=".6"><path d="M150 226 q0 -28 14 -38 q-14 -10 -14 -38"/><path d="M742 226 q0 -28 14 -38 q-14 -10 -14 -38"/></g>' +
    '<g fill="#fff" opacity=".85"><circle cx="180" cy="60" r="28"/><circle cx="212" cy="52" r="20"/><circle cx="690" cy="46" r="24"/><circle cx="720" cy="56" r="17"/></g>' +
    '</svg>',
  dew:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".45" fill="#6fbfae"><path d="M0 190 Q90 150 180 190 L180 300 L0 300Z"/><path d="M720 190 Q810 150 900 190 L900 300 L720 300Z"/></g>' +
    '<g fill="#3f9c8c" opacity=".7"><path d="M120 230 q10 -40 26 -46 q-6 28 4 46Z"/><path d="M760 230 q-10 -40 -26 -46 q6 28 -4 46Z"/></g>' +
    '<g fill="#bdefff" opacity=".9"><circle cx="200" cy="80" r="7"/><circle cx="244" cy="120" r="5"/><circle cx="660" cy="70" r="6"/><circle cx="706" cy="110" r="4"/></g>' +
    '<g fill="#fff" opacity=".8"><circle cx="300" cy="54" r="24"/><circle cx="330" cy="46" r="18"/></g>' +
    '</svg>',
  mist:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".4" fill="#a9a6d8"><path d="M0 170 Q120 120 240 170 L240 300 L0 300Z"/><path d="M660 170 Q780 120 900 170 L900 300 L660 300Z"/></g>' +
    '<g fill="#fff" opacity=".55"><ellipse cx="180" cy="150" rx="120" ry="26"/><ellipse cx="720" cy="120" rx="140" ry="30"/><ellipse cx="450" cy="200" rx="180" ry="22"/></g>' +
    '<g fill="#f6a6c0" opacity=".8"><circle cx="250" cy="216" r="7"/><circle cx="270" cy="226" r="6"/><circle cx="640" cy="210" r="8"/></g>' +
    '</svg>',
  book:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".5" fill="#b08d5c"><path d="M0 200 L120 120 L240 200 L240 300 L0 300Z"/><path d="M660 200 L780 120 L900 200 L900 300 L660 300Z"/></g>' +
    '<g fill="#8d6c43" opacity=".8"><rect x="150" y="196" width="16" height="60" rx="4"/><rect x="734" y="196" width="16" height="60" rx="4"/></g>' +
    '<g fill="#6d4f2f" opacity=".7"><rect x="130" y="140" width="56" height="58" rx="4"/><rect x="714" y="150" width="56" height="48" rx="4"/></g>' +
    '<g fill="#ffd88a" opacity=".9"><path d="M212 210 q8 -18 4 -30 q14 12 8 30Z"/><path d="M688 210 q8 -18 4 -30 q14 12 8 30Z"/></g>' +
    '</svg>',
  wind:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".4" fill="#7fb96a"><path d="M0 190 Q90 150 180 190 L180 300 L0 300Z"/><path d="M720 190 Q810 150 900 190 L900 300 L720 300Z"/></g>' +
    '<g transform="translate(150 90)" fill="#e8c477" stroke="#9a6d2f" stroke-width="3" opacity=".85"><circle cx="0" cy="0" r="9"/><path d="M0 0 L0 -60 L40 -44 L0 -30Z"/><path d="M0 0 L52 -22 L60 14 L22 18Z"/><path d="M0 0 L-46 -24 L-54 12 L-18 18Z"/><path d="M0 0 L-4 58 L34 44 L4 28Z"/></g>' +
    '<g stroke="#fff" stroke-width="3" opacity=".6" fill="none"><path d="M300 80 q40 -18 80 0"/><path d="M520 110 q40 -18 80 0"/><path d="M700 70 q30 -14 60 0"/></g>' +
    '</svg>',
  candy:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".5" fill="#e4a3c7"><path d="M0 190 Q90 150 180 190 L180 300 L0 300Z"/><path d="M720 190 Q810 150 900 190 L900 300 L720 300Z"/></g>' +
    '<g fill="#fff" opacity=".7"><circle cx="200" cy="70" r="22"/><circle cx="232" cy="58" r="16"/><circle cx="680" cy="66" r="20"/></g>' +
    '<g opacity=".85"><circle cx="130" cy="210" r="14" fill="#ff8fa3"/><circle cx="160" cy="222" r="11" fill="#ffd45e"/><circle cx="760" cy="208" r="13" fill="#9be7c4"/><circle cx="790" cy="222" r="10" fill="#ff8fa3"/></g>' +
    '<g stroke="#c14b7c" stroke-width="3" opacity=".6" fill="none"><path d="M280 130 q20 -20 40 0 q20 20 40 0"/><path d="M540 150 q20 -20 40 0 q20 20 40 0"/></g>' +
    '</svg>',
  moon:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".55" fill="#2b3a63"><path d="M0 180 Q120 110 240 180 L240 300 L0 300Z"/><path d="M660 180 Q780 110 900 180 L900 300 L660 300Z"/></g>' +
    '<circle cx="720" cy="70" r="34" fill="#fff4c2" opacity=".9"/><circle cx="732" cy="60" r="30" fill="#2b3a63" opacity=".9"/>' +
    '<g fill="#fff" opacity=".9"><circle cx="120" cy="50" r="2.4"/><circle cx="180" cy="90" r="2"/><circle cx="300" cy="40" r="2.6"/><circle cx="420" cy="70" r="2"/><circle cx="520" cy="36" r="2.4"/><circle cx="600" cy="96" r="2"/><circle cx="820" cy="40" r="2.6"/></g>' +
    '<g fill="#43527f" opacity=".8"><path d="M100 216 l12 -46 l12 46Z"/><path d="M780 216 l12 -46 l12 46Z"/></g>' +
    '</svg>',
  boss:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".55" fill="#482845"><path d="M0 190 Q120 120 240 190 L240 300 L0 300Z"/><path d="M660 190 Q780 120 900 190 L900 300 L660 300Z"/></g>' +
    '<g fill="#2a1830" opacity=".85"><path d="M100 200 L112 120 L124 200Z"/><path d="M780 200 L792 120 L804 200Z"/><rect x="88" y="196" width="48" height="70" rx="4"/><rect x="768" y="196" width="48" height="70" rx="4"/></g>' +
    '<g fill="#ff9f43" opacity=".9"><path d="M180 90 q8 -20 4 -34 q16 14 10 34Z"/><path d="M700 100 q8 -20 4 -34 q16 14 10 34Z"/></g>' +
    '<g fill="#ffd45e" opacity=".95"><path d="M300 60 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4Z"/><path d="M560 90 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3Z"/><circle cx="440" cy="50" r="3"/></g>' +
    '</svg>',
  revenge:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" preserveAspectRatio="xMidYMax slice">' +
    '<g opacity=".4" fill="#d99779"><path d="M0 190 Q90 150 180 190 L180 300 L0 300Z"/><path d="M720 190 Q810 150 900 190 L900 300 L720 300Z"/></g>' +
    '<g fill="#ff8fa3" opacity=".8"><path d="M200 70 l5 12 l12 5 l-12 5 l-5 12 l-5 -12 l-12 -5 l12 -5Z"/><path d="M680 90 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4Z"/></g>' +
    '<g stroke="#c14b7c" stroke-width="3" opacity=".6" fill="none"><path d="M120 130 l20 -18 l20 18"/><path d="M740 140 l20 -18 l20 18"/></g>' +
    '</svg>'
};

BATTLE_ART.enemyKey = function (index) {
  return BATTLE_ART.keys[(index - 1) % 8];
};
BATTLE_ART.svg = function (kind) {
  if (kind === "hero") return BATTLE_ART.hero;
  return BATTLE_ART.enemies[kind] || BATTLE_ART.enemies.slime;
};
