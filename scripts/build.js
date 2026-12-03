/* 把多文件源码打包成可分享的单文件 HTML（零依赖）。
 * 两个产物：
 *   index.html  + 全部 js   -> dist/word-hunter.html（孩子端，可直接发微信）
 *   parent.html + 家长页 js -> dist/parent.html（独立家长管理页，跟孩子端同源同存档） */
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var css = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");

var ORDER_GAME = ["polyfills", "data", "store", "account", "push", "sprites", "game", "battle", "battle-art", "shop", "reading", "ui", "app"];
var ORDER_PARENT = ["polyfills", "data", "store", "account", "push", "parent"];
var PAGES = [
  { src: "index.html", out: "word-hunter.html", order: ORDER_GAME },
  { src: "parent.html", out: "parent.html", order: ORDER_PARENT }
];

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
  var distFile = path.join(distDir, page.out);
  fs.writeFileSync(distFile, html, "utf8");
  console.log("  " + distFile);
});

// 同步更新工作区根目录的单文件，保持旧分享方式可用（家长页是独立文件，不跟单文件走）
var rootFile = path.join(root, "..", "word-hunter.html");
fs.copyFileSync(path.join(distDir, "word-hunter.html"), rootFile);

console.log("Build done:");
console.log("  " + rootFile);
