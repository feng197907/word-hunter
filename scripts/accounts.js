/* 本地账号服务：npm run accounts
 * 数据放在项目 .acct-data/，和线上账号完全隔离，测试不会碰到真实用户。
 */
var path = require("path");
var spawn = require("child_process").spawn;

var root = path.join(__dirname, "..");
var env = Object.assign({}, process.env, {
  WH_ACCT_DIR: path.join(root, ".acct-data"),
  WH_ACCT_PORT: process.env.WH_ACCT_DEV_PORT || "8791"
});

var win = process.platform === "win32";
var child = spawn(win ? "py" : "python3",
  (win ? ["-3"] : []).concat([path.join(root, "server", "account_server.py")]),
  { cwd: root, env: env, stdio: "inherit" });

child.on("exit", function (code) {
  process.exit(code || 0);
});
