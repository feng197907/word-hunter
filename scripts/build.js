/* 把多文件源码打包成可分享的单文件 HTML（零依赖） */
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..");
var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
var css = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");

var order = ["polyfills", "data", "store", "game", "ui", "app"];
var js = order.map(function (name) {
  return fs.readFileSync(path.join(root, "js", name + ".js"), "utf8");
}).join("\n");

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
