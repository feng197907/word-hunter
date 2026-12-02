/* 把多文件源码打包成可分享的单文件 HTML（零依赖） */
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
var css = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");

var order = ["polyfills", "data", "store", "account", "push", "game", "reading", "ui", "app"];
var sources = {};
var problems = [];
var es6Patterns = [
  { re: /\b(const|let)\b/, label: "const/let" },
  { re: /=>/, label: "箭头函数" },
  { re: /`/, label: "模板字符串" }
];

order.forEach(function (name) {
  var file = path.join(root, "js", name + ".js");
  var text = fs.readFileSync(file, "utf8");
  sources[name] = text;
  text.split(/\r?\n/).forEach(function (line, i) {
    es6Patterns.forEach(function (p) {
      if (p.re.test(line)) problems.push(name + ".js:" + (i + 1) + "  " + p.label);
    });
  });
});

if (problems.length) {
  console.error("源码必须保持 ES5，否则微信老 WebView 会白屏：");
  problems.forEach(function (p) { console.error("  " + p); });
  process.exit(1);
}

var js = order.map(function (name) { return sources[name]; }).join("\n");

html = html.replace(
  '<link rel="stylesheet" href="css/style.css">',
  "<style>\n" + css + "\n</style>"
);
html = html.replace(/^[ \t]*<script src="js\/[^"]+"><\/script>\r?\n/gm, "");
html = html.replace("</body>", "<script>\n" + js + "\n</script>\n</body>");

var distDir = path.join(root, "dist");
if (!fs.existsSync(distDir)) fs.mkdirSync(distDir, { recursive: true });
var distFile = path.join(distDir, "word-hunter.html");
fs.writeFileSync(distFile, html, "utf8");

// 同步更新工作区根目录的单文件，保持旧分享方式可用
var rootFile = path.join(root, "..", "word-hunter.html");
fs.writeFileSync(rootFile, html, "utf8");

console.log("Build done:");
console.log("  " + distFile);
console.log("  " + rootFile);
