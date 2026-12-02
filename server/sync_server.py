#!/usr/bin/env python3
"""单词猎手 · 存档同步服务

一个同步码对应一份完整存档快照（localStorage 里所有 wordHunter_* 键）。
故意做得极小：只用标准库，不连数据库，方便在自己服务器上长期跑。

接口（挂在 /word-hunter/api/ 下，nginx 反代到本服务）：
    GET  /sync?code=xxxxxxxxxxxx        -> {"ok":true,"at":..,"data":{...}} 或 {"ok":true,"empty":true}
    POST /sync  {"code":..,"at":..,"data":{..}}  -> {"ok":true}
    GET  /health                        -> {"ok":true}
"""

import json
import os
import re
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

DATA_DIR = os.environ.get("WH_SYNC_DIR", "/var/lib/word-hunter-sync")
PORT = int(os.environ.get("WH_SYNC_PORT", "8791"))
BIND = os.environ.get("WH_SYNC_BIND", "127.0.0.1")

MAX_BODY = 256 * 1024          # 满进度快照约 40KB，留足余量
CODE_RE = re.compile(r"^[a-z0-9]{8,24}$")
RATE_WINDOW = 60
RATE_MAX = 150                 # 单 IP 每分钟请求上限

_lock = threading.Lock()
_hits = {}                     # ip -> [timestamp, ...]


def rate_ok(ip):
    now = time.time()
    with _lock:
        arr = _hits.get(ip) or []
        arr = [t for t in arr if now - t < RATE_WINDOW]
        if len(arr) >= RATE_MAX:
            _hits[ip] = arr
            return False
        arr.append(now)
        _hits[ip] = arr
        # 顺手清掉长期不活动的 IP，避免 dict 无限长
        if len(_hits) > 2000:
            for k in [k for k, v in _hits.items() if not v or now - v[-1] > 600]:
                _hits.pop(k, None)
        return True


def snapshot_path(code):
    return os.path.join(DATA_DIR, code + ".json")


def read_snapshot(code):
    p = snapshot_path(code)
    if not os.path.exists(p):
        return None
    with open(p, "rb") as f:
        return f.read()


def write_snapshot(code, raw):
    """先写临时文件再原子替换：并发读写时不会读到半截 JSON。"""
    os.makedirs(DATA_DIR, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=DATA_DIR, prefix=".tmp-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, snapshot_path(code))
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


class Handler(BaseHTTPRequestHandler):
    server_version = "wh-sync/1.0"
    sys_version = ""

    def log_message(self, fmt, *args):
        sys.stderr.write("%s %s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), fmt % args))

    # ---------- 工具 ----------
    def _json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _client_ip(self):
        fwd = self.headers.get("X-Real-IP") or ""
        if not fwd:
            fwd = (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
        return fwd or self.client_address[0]

    def _guard(self):
        if not rate_ok(self._client_ip()):
            self._json({"ok": False, "msg": "too many requests"}, 429)
            return False
        return True

    # ---------- 路由 ----------
    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        if path == "/health":
            self._json({"ok": True, "ts": int(time.time())})
            return

        if path != "/sync":
            self._json({"ok": False, "msg": "not found"}, 404)
            return

        if not self._guard():
            return

        code = (parse_qs(parsed.query).get("code") or [""])[0].lower()
        if not CODE_RE.match(code):
            self._json({"ok": False, "msg": "bad code"}, 400)
            return

        try:
            raw = read_snapshot(code)
        except OSError as e:
            self._json({"ok": False, "msg": "read failed"}, 500)
            sys.stderr.write("read %s: %s\n" % (code, e))
            return

        if raw is None:
            self._json({"ok": True, "empty": True})
            return

        # 统一包一层 ok，前端就不用区分"快照"和"错误"两种形状
        try:
            snap = json.loads(raw.decode("utf-8"))
            body = json.dumps({"ok": True, "at": snap.get("at", 0), "data": snap.get("data", {})},
                              ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        except (ValueError, UnicodeDecodeError, AttributeError) as e:
            self._json({"ok": False, "msg": "corrupt snapshot"}, 500)
            sys.stderr.write("corrupt %s: %s\n" % (code, e))
            return

        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        if path != "/sync":
            self._json({"ok": False, "msg": "not found"}, 404)
            return
        if not self._guard():
            return

        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0:
            self._json({"ok": False, "msg": "empty body"}, 400)
            return
        if length > MAX_BODY:
            self._json({"ok": False, "msg": "snapshot too large"}, 413)
            return

        raw = self.rfile.read(length)
        try:
            obj = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            self._json({"ok": False, "msg": "bad json"}, 400)
            return

        code = str(obj.get("code") or "").lower()
        data = obj.get("data")
        at = obj.get("at")
        if not CODE_RE.match(code):
            self._json({"ok": False, "msg": "bad code"}, 400)
            return
        if not isinstance(data, dict) or not isinstance(at, (int, float)):
            self._json({"ok": False, "msg": "bad snapshot"}, 400)
            return
        if not data.get("wordHunter_v1"):
            # 没有任何进度的空档拒绝写入，防止误把别人的存档抹掉
            self._json({"ok": False, "msg": "refuse empty snapshot"}, 409)
            return

        payload = json.dumps({"at": int(at), "data": data}, ensure_ascii=False,
                             separators=(",", ":")).encode("utf-8")
        if len(payload) > MAX_BODY:
            self._json({"ok": False, "msg": "snapshot too large"}, 413)
            return

        try:
            write_snapshot(code, payload)
        except OSError as e:
            self._json({"ok": False, "msg": "write failed"}, 500)
            sys.stderr.write("write %s: %s\n" % (code, e))
            return

        self._json({"ok": True, "at": int(at)})


def main():
    os.makedirs(DATA_DIR, exist_ok=True)
    httpd = ThreadingHTTPServer((BIND, PORT), Handler)
    sys.stderr.write("word-hunter sync listening on %s:%d, data_dir=%s\n" % (BIND, PORT, DATA_DIR))
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
