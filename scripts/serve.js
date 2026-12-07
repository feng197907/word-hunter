/* 零依赖本地开发服务器：npm run dev
 * 静态资源从 frontend/ 提供（前后端分离），/api/* 代理到本地 Python 账号服务。
 * 这样 dev 看到的就是源码本身，改完刷新即生效，不用先 build。 */
var http = require("http");
var fs = require("fs");
var path = require("path");

var root = path.join(__dirname, "..", "frontend");
var port = process.env.PORT || 8080;
var acctPort = process.env.WH_ACCT_DEV_PORT || 8791;
var types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".glb": "model/gltf-binary"
};

/* /api/* 转给本地账号服务；不代理时前端只能拿到静态 404 */
function proxyAccount(req, res) {
  var upstream = http.request({
    host: "127.0.0.1",
    port: acctPort,
    method: req.method,
    path: req.url.replace(/^\/api/, ""),
    headers: {
      "Content-Type": req.headers["content-type"] || "application/json",
      "Content-Length": req.headers["content-length"] || 0
    }
  }, function (up) {
    res.writeHead(up.statusCode || 502, up.headers);
    up.pipe(res);
  });
  upstream.on("error", function () {
    res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "本地账号服务没启动，请先运行 npm run accounts" }));
  });
  req.pipe(upstream);
}

http.createServer(function (req, res) {
  var urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath.indexOf("/api/") === 0) {
    proxyAccount(req, res);
    return;
  }
  if (urlPath === "/") urlPath = "/index.html";
  var file = path.join(root, urlPath);
  if (file.indexOf(root) !== 0) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }
  fs.readFile(file, function (err, data) {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found: " + urlPath);
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(data);
  });
}).listen(port, function () {
  console.log("Word Hunter dev server running at http://localhost:" + port);
});
