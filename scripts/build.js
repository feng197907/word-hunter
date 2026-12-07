/* 把多文件源码打包成可分享的单文件 HTML（零依赖）。
 * 两个产物：
 *   index.html  + 全部 js   -> dist/word-hunter.html（孩子端，可直接发微信）
 *   parent.html + 家长页 js -> dist/parent.html（独立家长管理页，跟孩子端同源同存档） */
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var css = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");

/* memory.js 紧跟 store.js：它是数据层模块（记忆等级/到期日寄生在 caught 记录上），
   不依赖 game.js 的运行时状态，只依赖 store.js 的 WORDS 和 todayKey 约定。
   家长页也要加载它 —— 家长页需要读「有多少词到期、记住了多少」做统计。 */
var ORDER_GAME = ["polyfills", "data", "store", "memory", "account", "push", "sprites", "game", "battle", "battle-art", "shop", "skin3d", "reading", "motion", "ui", "app"];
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
  var file = path.join(root, "js", name + ".js");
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
  var html = fs.readFileSync(path.join(root, page.src), "utf8");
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
