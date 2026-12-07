#!/usr/bin/env node
/* 设计令牌检查器。
 *
 * 为什么需要它：word-hunter-UI规格.md 在 2026-12-03 定过一套令牌（字号 6 档、
 * 圆角 3 档、阴影 3 档），也落地过 v2。但之后每加一版视觉覆盖层（第三到第九版），
 * 都会顺手写死一批 px 和 hex —— 现在实际使用率约 1%（19 次令牌引用 / 549 处写死）。
 * 文档能定义规则，但守不住规则；守规则需要构建时失败。
 *
 * 做法：样式表里只允许 :root 块出现字面值，其余一律必须引用变量。
 * 存量不清零 —— 首次运行生成基线，之后只许下降不许上升。这样不必一次清完
 * 549 处，但新增代码从一开始就不许违规。
 *
 * 用法：
 *   node scripts/lint-design.js            检查，超基线则 exit 1
 *   node scripts/lint-design.js --baseline 用当前值重建基线（仅首次或确认清理后）
 *   node scripts/lint-design.js --fix      打印逐条替换建议，不改文件
 */
"use strict";

var fs = require("fs");
var path = require("path");

var ROOT = path.resolve(__dirname, "..");
var CSS_PATH = path.join(ROOT, "frontend", "css", "style.css");
var BASELINE_PATH = path.join(ROOT, ".design-baseline.json");

/* 阶梯之外的字号与圆角。和 DESIGN.md §3.2 / §6.1 一一对应。 */
var FS_OK = [13, 15, 17, 20, 26, 34];
var R_OK = [10, 14, 20, 999];

/* 字号收敛方向：新的值只是为了把旧值改成"最近的一档"，不是新开档位。 */
function fsTarget(n) {
  if (n <= 12) return 13;
  if (n <= 15) return 15;
  if (n <= 18) return 17;
  if (n <= 22) return 20;
  if (n <= 30) return 26;
  if (n <= 40) return 34;
  return null; /* 40 以上走 --fs-display 的 clamp，不能简单替换 */
}
function rTarget(n) {
  if (n <= 11) return 10;
  if (n <= 16) return 14;
  return 20;
}

/* 去掉注释，否则注释里的说明文字（"#F2F5EE 底 + 34px 网格"）会被当成违规。
   保留字符位置，让行号仍然对得上 —— 用等长空格替换，不改变长度。 */
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, function (m) {
    return m.replace(/[^\n]/g, " ");
  });
}

/* :root 块的范围。CSS 里 :root 不会嵌套，找下一个 } 就够。 */
function rootRanges(src) {
  var out = [];
  var re = /:root\s*\{/g;
  var m;
  while ((m = re.exec(src))) {
    var start = m.index;
    var depth = 1;
    var i = m.index + m[0].length;
    while (i < src.length && depth > 0) {
      if (src.charAt(i) === "{") depth += 1;
      if (src.charAt(i) === "}") depth -= 1;
      i += 1;
    }
    out.push([start, i]);
  }
  return out;
}

function inRanges(idx, ranges) {
  for (var i = 0; i < ranges.length; i += 1) {
    if (idx >= ranges[i][0] && idx < ranges[i][1]) return true;
  }
  return false;
}

function lineOf(src, idx) {
  var n = 1;
  for (var i = 0; i < idx && i < src.length; i += 1) {
    if (src.charAt(i) === "\n") n += 1;
  }
  return n;
}

function scan(src) {
  var css = stripComments(src);
  var roots = rootRanges(css);
  var out = {
    hex: [],
    rgb: [],
    fontSize: [],
    radius: [],
    bang: [],
    badFs: [],
    badR: []
  };

  /* 1) 字面色值。:root 里的变量定义允许。 */
  var reHex = /#[0-9a-fA-F]{3,8}\b/g;
  var m;
  while ((m = reHex.exec(css))) {
    if (inRanges(m.index, roots)) continue;
    out.hex.push({ line: lineOf(css, m.index), text: m[0] });
  }
  var reRgb = /\brgba?\s*\(/g;
  while ((m = reRgb.exec(css))) {
    if (inRanges(m.index, roots)) continue;
    var close = css.indexOf(")", m.index);
    out.rgb.push({
      line: lineOf(css, m.index),
      text: css.slice(m.index, close + 1)
    });
  }

  /* 2) 写死字号 */
  var reFs = /font-size\s*:\s*([0-9.]+)px/g;
  while ((m = reFs.exec(css))) {
    if (inRanges(m.index, roots)) continue;
    var v = parseFloat(m[1]);
    out.fontSize.push({ line: lineOf(css, m.index), value: v });
    if (FS_OK.indexOf(v) === -1) out.badFs.push({ line: lineOf(css, m.index), value: v });
    if (reFs.lastIndex === m.index) reFs.lastIndex += 1;
  }

  /* 3) 写死圆角（50% 是圆形，不是档位问题，跳过） */
  var reR = /border-radius\s*:\s*([0-9.]+)px/g;
  while ((m = reR.exec(css))) {
    if (inRanges(m.index, roots)) continue;
    var rv = parseFloat(m[1]);
    out.radius.push({ line: lineOf(css, m.index), value: rv });
    if (R_OK.indexOf(rv) === -1) out.badR.push({ line: lineOf(css, m.index), value: rv });
  }

  /* 4) !important。三类豁免都有正当理由，其余视为优先级失控：
     a) [hidden] 兜底 —— 类选择器里的 display:flex 会盖掉浏览器默认的 [hidden]
     b) 动效降级 —— prefers-reduced-motion 块内必须用 !important 才能压住动画
     c) display:none 兜底 —— 同 a                                                    */
  var reBang = /!important/g;
  while ((m = reBang.exec(css))) {
    var lineStart = css.lastIndexOf("\n", m.index) + 1;
    var lineText = css.slice(lineStart, css.indexOf("\n", m.index));
    if (/\[hidden\]/.test(lineText)) continue;
    if (/animation|transition|scroll-behavior|display\s*:\s*none/.test(lineText)) continue;
    out.bang.push({ line: lineOf(css, m.index), text: lineText.trim() });
  }

  return out;
}

function uniqValues(list) {
  var seen = {};
  var out = [];
  list.forEach(function (x) {
    var k = String(x.value);
    if (seen[k]) return;
    seen[k] = true;
    out.push(x.value);
  });
  return out.sort(function (a, b) { return a - b; });
}

function main() {
  var argv = process.argv.slice(2);
  var wantBaseline = argv.indexOf("--baseline") !== -1;
  var wantFix = argv.indexOf("--fix") !== -1;

  if (!fs.existsSync(CSS_PATH)) {
    console.error("找不到 " + CSS_PATH);
    process.exit(2);
  }
  var src = fs.readFileSync(CSS_PATH, "utf8");
  var r = scan(src);

  var now = {
    hex: r.hex.length,
    rgb: r.rgb.length,
    fontSize: r.fontSize.length,
    radius: r.radius.length,
    bang: r.bang.length,
    /* 阶梯外的值单独计数：只靠总数查不出「把 13px 改成 23px」这种等量替换 */
    badFs: r.badFs.length,
    badR: r.badR.length
  };

  console.log("");
  console.log("设计令牌检查  ·  frontend/css/style.css");
  console.log("-".repeat(58));

  var badFs = uniqValues(r.badFs);
  var badR = uniqValues(r.badR);

  if (wantFix) {
    console.log("替换建议（不改文件，自行按需应用）：\n");
    var fsSeen = {};
    r.fontSize.forEach(function (x) {
      var t = fsTarget(x.value);
      if (FS_OK.indexOf(x.value) !== -1) return;
      var k = "fs" + x.value;
      if (fsSeen[k]) return;
      fsSeen[k] = true;
      if (t === null) {
        /* 40px 以上多为题面单词或结算大字，统一走 clamp 的 display 档，
           但先人工确认它到底是不是"主视觉" —— 有些可能只是某处拍脑袋写大的 */
        console.log("  font-size: " + x.value + "px  →  var(--fs-display)  （先确认是主视觉大字）");
        return;
      }
      console.log("  font-size: " + x.value + "px  →  var(--fs-" + t + ")");
    });
    var rSeen = {};
    r.radius.forEach(function (x) {
      if (R_OK.indexOf(x.value) !== -1) return;
      var t = rTarget(x.value);
      var k = "r" + x.value;
      if (rSeen[k]) return;
      rSeen[k] = true;
      var name = t === 999 ? "--r-pill" : (t === 10 ? "--r-sm" : (t === 14 ? "--r-md" : "--r-lg"));
      console.log("  border-radius: " + x.value + "px  →  var(" + name + ")");
    });
    console.log("");
    console.log("  色值 " + now.hex + " 处、" + now.rgb + " 处 rgba 需按 DESIGN.md §2 逐个归族，不提供批量建议。");
    console.log("");
    return;
  }

  if (wantBaseline) {
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(now, null, 2) + "\n", "utf8");
    console.log("已写入基线 .design-baseline.json");
    console.log(JSON.stringify(now, null, 2));
    console.log("");
    return;
  }

  if (!fs.existsSync(BASELINE_PATH)) {
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(now, null, 2) + "\n", "utf8");
    console.log("首次运行，已按当前状态建立基线：");
    console.log(JSON.stringify(now, null, 2));
    console.log("");
    console.log("之后新增的写死值会让这个命令失败。清理一部分后跑 --baseline 收紧。");
    console.log("");
    return;
  }

  var base = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  var labels = {
    hex: "写死色值 #hex",
    rgb: "写死 rgba()",
    fontSize: "写死 font-size",
    radius: "写死 border-radius",
    bang: "!important",
    badFs: "阶梯外字号",
    badR: "阶梯外圆角"
  };
  var grew = [];
  var shrank = 0;

  Object.keys(labels).forEach(function (k) {
    var b = base[k] || 0;
    var c = now[k];
    var mark = c > b ? "↑" : (c < b ? "↓" : "·");
    if (c > b) grew.push(k);
    if (c < b) shrank += b - c;
    var pad = "　".repeat(Math.max(0, 7 - labels[k].length));
    console.log("  " + labels[k] + pad + String(c).padStart(4) + "   基线 " + String(b).padStart(4) + "  " + mark);
  });

  console.log("-".repeat(58));
  if (badFs.length) {
    console.log("  ⚠ 阶梯外字号：" + badFs.join(" / ") + " px（只允许 " + FS_OK.join(" / ") + "）");
  }
  if (badR.length) {
    console.log("  ⚠ 阶梯外圆角：" + badR.join(" / ") + " px（只允许 " + R_OK.join(" / ") + "）");
  }

  if (grew.length) {
    console.log("");
    console.log("✗ 失败：以下指标超过基线 —— " + grew.map(function (k) { return labels[k]; }).join("、"));
    console.log("  新增代码请引用 :root 里的变量，不要写字面值。");
    console.log("  确实需要新档位时，先改 DESIGN.md 再改 :root，然后跑 --baseline。");
    console.log("");
    process.exit(1);
  }

  console.log("");
  console.log("✓ 通过" + (shrank ? "（存量已下降 " + shrank + " 处，可以跑 --baseline 收紧基线）" : "（存量未变）"));
  console.log("");
}

main();
