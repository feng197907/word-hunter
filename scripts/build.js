/* 把 frontend/ 下的多文件源码打包成 HTML 产物（零依赖）。
 * 目录结构（前后端分离）：
 *   frontend/   前端源码（HTML/CSS/JS/models/vendor），开发时由 serve.js 直接提供
 *   server/     后端账号与存档服务（部署路径 /opt/word-hunter/server/account_server.py，勿动）
 *   dist/       兼容产物：单文件 HTML + models + vendor 静态资源，可独立部署
 *
 * 两个 HTML 产物：
 *   frontend/index.html  + 全部 js -> dist/word-hunter.html（孩子端）
 *   frontend/parent.html + 家长页 js -> dist/parent.html（家长管理页，同源同存档）
 * 3D 模型不内联：复制到 dist/models/，页面用 models/*.glb 按需加载。
 * Three.js 也不内联：复制 frontend/vendor/ 到 dist/vendor/，页面点「3D 立体」时
 * 才动态 <script> 加载。两者都是 ES2015+ 或二进制资源，不能进 ES5 主脚本链。
 *
 * ES5 扫描只覆盖 frontend/js/*.js：vendor/ 里的 three.min.js 是第三方压缩产物，
 * 语法由上游决定（class/const/let），它在外置脚本块里执行，失败也不影响游戏本体。 */
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var front = path.join(root, "frontend");
var css = fs.readFileSync(path.join(front, "css", "style.css"), "utf8");

/* memory.js 紧跟 store.js：它是数据层模块（记忆等级/到期日寄生在 caught 记录上），
   不依赖 game.js 的运行时状态，只依赖 store.js 的 WORDS 和 todayKey 约定。
   家长页也要加载它 —— 家长页需要读「有多少词到期、记住了多少」做统计。 */
var ORDER_GAME = ["polyfills", "data", "store", "memory", "account", "push", "sprites", "game", "battle", "battle-art", "shop", "glb", "reading", "motion", "ui", "app"];
var ORDER_PARENT = ["polyfills", "data", "store", "memory", "account", "push", "parent"];
var PAGES = [
  { src: "index.html", out: "word-hunter.html", order: ORDER_GAME },
  { src: "parent.html", out: "parent.html", order: ORDER_PARENT }
];
/* 游戏页在产物里的文件名。家长页「切换孩子」要跳回游戏页，源码里写 index.html、
   dist 里得是 word-hunter.html，所以构建时按这个名字重写，见下面 PP_GAME_PAGE。 */
var GAME_OUT = PAGES[0].out;

var es6Patterns = [
  { re: /\b(const|let)\b/, label: "const/let" },
  { re: /=>/, label: "箭头函数" },
  { re: /`/, label: "模板字符串" }
];

var sources = {};
var problems = [];
function loadModule(name) {
  if (sources[name]) return sources[name];
  var file = path.join(front, "js", name + ".js");
  var text = fs.readFileSync(file, "utf8");
  sources[name] = text;
  text.split(/\r?\n/).forEach(function (line, i) {
    es6Patterns.forEach(function (p) {
      if (p.re.test(line)) problems.push(name + ".js:" + (i + 1) + "  " + p.label);
    });
  });
  return text;
}

PAGES.forEach(function (page) {
  page.order.forEach(loadModule);
});

if (problems.length) {
  console.error("源码必须保持 ES5，否则微信老 WebView 会白屏：");
  problems.forEach(function (p) { console.error("  " + p); });
  process.exit(1);
}

var distDir = path.join(root, "dist");
if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });

PAGES.forEach(function (page) {
  var html = fs.readFileSync(path.join(front, page.src), "utf8");
  var js = page.order.map(function (name) { return sources[name]; }).join("\n");
  html = html.replace(
    '<link rel="stylesheet" href="css/style.css">',
    "<style>\n" + css + "\n</style>"
  );
  html = html.replace(/^[ \t]*<script src="js\/[^"]+"><\/script>\r?\n/gm, "");
  html = html.replace("</body>", "<script>\n" + js + "\n</script>\n</body>");
  /* 家长页里跳回游戏页的文件名按产物名重写：源码 index.html -> dist word-hunter.html。
     必须在脚本内联之后做，否则 js 还没进 html、替换不到。游戏页没有这个常量，改写不动。 */
  html = html.replace(/var PP_GAME_PAGE = "[^"]*";/g, 'var PP_GAME_PAGE = "' + GAME_OUT + '";');
  var distFile = path.join(distDir, page.out);
  fs.writeFileSync(distFile, html, "utf8");
  console.log("  " + distFile);
});

/* 3D 模型随产物一起发布：HTML 用 fetch("models/<id>.glb") 加载，
   dist 独立部署时也要有这份静态资源。只复制 .glb，不复制源码。 */
function copyModels(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return;
  if (!fs.existsSync(dstDir)) fs.mkdirSync(dstDir, { recursive: true });
  fs.readdirSync(srcDir).forEach(function (name) {
    if (/\.glb$/i.test(name)) {
      fs.copyFileSync(path.join(srcDir, name), path.join(dstDir, name));
    }
  });
}
copyModels(path.join(front, "models"), path.join(distDir, "models"));

/* Three.js 运行时也随产物发布：glb.js 在点「3D 立体」时才动态加载
   vendor/three.min.js。缺了它 3D 会静默回退 SVG（不致命但难查），
   所以构建阶段直接失败，免得上到线上才发现静态资源漏传。 */
function copyVendor(srcDir, dstDir) {
  if (!fs.existsSync(dstDir)) fs.mkdirSync(dstDir, { recursive: true });
  fs.readdirSync(srcDir).forEach(function (name) {
    if (/\.js$/i.test(name)) {
      fs.copyFileSync(path.join(srcDir, name), path.join(dstDir, name));
    }
  });
}
var vendorSrc = path.join(front, "vendor");
if (!fs.existsSync(vendorSrc)) {
  console.error("缺 frontend/vendor/，Three.js 运行时没落地");
  process.exit(1);
}
copyVendor(vendorSrc, path.join(distDir, "vendor"));
if (!fs.existsSync(path.join(distDir, "vendor", "three.min.js"))) {
  console.error("dist/vendor/three.min.js 没生成，3D 预览会全部回退 SVG");
  process.exit(1);
}

// 一道保险：家长页必须指到 dist 里真实存在的游戏页文件名，否则线上点「切换孩子」就是 404
var parentOut = fs.readFileSync(path.join(distDir, "parent.html"), "utf8");
var wantPage = 'var PP_GAME_PAGE = "' + GAME_OUT + '";';
if (parentOut.indexOf(wantPage) < 0) {
  console.error("家长页的游戏页文件名没改成 " + GAME_OUT + "，请检查 js/parent.js 里的 PP_GAME_PAGE 是否被改过");
  process.exit(1);
}
if (!fs.existsSync(path.join(distDir, GAME_OUT))) {
  console.error("dist 里缺游戏页 " + GAME_OUT);
  process.exit(1);
}

// 同步更新工作区根目录的单文件，保持旧分享方式可用（家长页是独立文件，不跟单文件走）
var rootFile = path.join(root, "..", "word-hunter.html");
fs.copyFileSync(path.join(distDir, "word-hunter.html"), rootFile);

console.log("Build done:");
console.log("  " + rootFile);
