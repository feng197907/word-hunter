#!/usr/bin/env python3
"""单词猎手 · 账号与存档服务

一个账号一份进度。密码在浏览器里先算一次 SHA-256 摘要再发上来（服务器拿不到
原始密码），服务器再用 PBKDF2-HMAC-SHA256 加盐存起来。登录换 token，token 只
存摘要，存档按账号存。

故意做得极小：只用标准库，不连数据库，方便在自己服务器上长期跑。

接口（挂在 /word-hunter/api/ 下，nginx 反代到本服务）：
    POST /auth/register {"u":..,"p":<sha256hex>}  -> {"ok":true,"token":..,"user":..}
    POST /auth/login    {"u":..,"p":<sha256hex>}  -> {"ok":true,"token":..,"user":..}
    POST /auth/logout   {"token":..}              -> {"ok":true}
    GET  /account?token=..                        -> {"ok":true,"user":..}
    GET  /save?token=..                           -> {"ok":true,"at":..,"data":{..}} | {"ok":true,"empty":true}
    POST /save          {"token":..,"at":..,"data":{..}} -> {"ok":true,"at":..}
    GET  /health                                  -> {"ok":true}
"""

import hashlib
import hmac
import json
import os
import re
import secrets
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

DATA_DIR = os.environ.get("WH_ACCT_DIR", "/var/lib/word-hunter-account")
PORT = int(os.environ.get("WH_ACCT_PORT", "8791"))
BIND = os.environ.get("WH_ACCT_BIND", "127.0.0.1")

USERS_DIR = os.path.join(DATA_DIR, "users")
SAVES_DIR = os.path.join(DATA_DIR, "saves")
TOKENS_FILE = os.path.join(DATA_DIR, "tokens.json")

MAX_BODY = 256 * 1024          # 满进度存档约 40KB，留足余量
USER_RE = re.compile(r"^[A-Za-z0-9_]{3,20}$")
DIGEST_RE = re.compile(r"^[a-f0-9]{64}$")     # 浏览器传来的密码摘要
TOKEN_RE = re.compile(r"^[a-f0-9]{48}$")

TOKEN_TTL = 12 * 3600          # 登录态 12 小时（前端关掉标签页也会自己清掉）
PBKDF2_ROUNDS = 200000

RATE_WINDOW = 60
RATE_MAX = 150                 # 单 IP 每分钟请求上限
AUTH_RATE_MAX = 20             # 登录/注册单独收紧
LOGIN_MAX_FAIL = 5             # 同一账号连续失败次数
LOGIN_LOCK_SEC = 120

_lock = threading.Lock()
_hits = {}                     # ip -> [timestamp, ...]
_auth_hits = {}                # ip -> [timestamp, ...]
_fails = {}                    # uname -> [count, locked_until]
_tokens = None                 # {token_sha256: {"u":.., "exp":..}} 懒加载


# ---------- 限流与锁定 ----------

def _rate(table, ip, limit):
    now = time.time()
    with _lock:
        arr = [t for t in (table.get(ip) or []) if now - t < RATE_WINDOW]
        if len(arr) >= limit:
            table[ip] = arr
            return False
        arr.append(now)
        table[ip] = arr
        if len(table) > 2000:
            for k in [k for k, v in table.items() if not v or now - v[-1] > 600]:
                table.pop(k, None)
        return True


def rate_ok(ip):
    return _rate(_hits, ip, RATE_MAX)


def auth_rate_ok(ip):
    return _rate(_auth_hits, ip, AUTH_RATE_MAX)


def locked_for(uname):
    now = time.time()
    with _lock:
        rec = _fails.get(uname)
        if not rec:
            return 0
        if rec[1] > now:
            return int(rec[1] - now) + 1
        return 0


def note_fail(uname):
    now = time.time()
    with _lock:
        rec = _fails.get(uname) or [0, 0]
        rec[0] += 1
        if rec[0] >= LOGIN_MAX_FAIL:
            rec = [0, now + LOGIN_LOCK_SEC]
        _fails[uname] = rec
        if len(_fails) > 2000:
            for k in [k for k, v in _fails.items() if v[1] and v[1] < now - 3600]:
                _fails.pop(k, None)


def note_ok(uname):
    with _lock:
        _fails.pop(uname, None)


# ---------- 存盘 ----------

def _atomic_write(path, raw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix=".tmp-")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def _read_json(path):
    try:
        with open(path, "rb") as f:
            return json.loads(f.read().decode("utf-8"))
    except FileNotFoundError:
        return None
    except (ValueError, UnicodeDecodeError):
        return None


def _write_json(path, obj):
    _atomic_write(path, json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))


def user_id(uname):
    """用户名不直接做文件名：统一取小写后的摘要前 32 位，避免大小写/特殊字符踩坑。"""
    return hashlib.sha256(uname.lower().encode("utf-8")).hexdigest()[:32]


def user_path(uname):
    return os.path.join(USERS_DIR, user_id(uname) + ".json")


def save_path(uname):
    return os.path.join(SAVES_DIR, user_id(uname) + ".json")


def load_user(uname):
    return _read_json(user_path(uname))


def hash_pwd(digest, salt_hex):
    return hashlib.pbkdf2_hmac("sha256", digest.encode("ascii"), bytes.fromhex(salt_hex),
                               PBKDF2_ROUNDS).hex()


# ---------- token ----------

def _tokens_load():
    global _tokens
    if _tokens is None:
        obj = _read_json(TOKENS_FILE)
        _tokens = obj if isinstance(obj, dict) else {}
    return _tokens


def _tokens_save():
    now = time.time()
    with _lock:
        t = _tokens or {}
        for k in [k for k, v in t.items() if not isinstance(v, dict) or v.get("exp", 0) < now]:
            t.pop(k, None)
    try:
        _write_json(TOKENS_FILE, t)
    except OSError as e:
        sys.stderr.write("tokens save failed: %s\n" % e)


def token_hash(token):
    return hashlib.sha256(token.encode("ascii")).hexdigest()


def issue_token(uname):
    token = secrets.token_hex(24)
    with _lock:
        _tokens_load()[token_hash(token)] = {"u": uname, "exp": time.time() + TOKEN_TTL}
    _tokens_save()
    return token


def resolve_token(token):
    if not token or not TOKEN_RE.match(token):
        return None
    t = _tokens_load().get(token_hash(token))
    if not t or t.get("exp", 0) < time.time():
        return None
    return t.get("u") or None


def drop_token(token):
    if not token or not TOKEN_RE.match(token):
        return
    with _lock:
        _tokens_load().pop(token_hash(token), None)
    _tokens_save()


# ---------- HTTP ----------

class Handler(BaseHTTPRequestHandler):
    server_version = "wh-account/1.0"
    sys_version = ""

    def log_message(self, fmt, *args):
        sys.stderr.write("%s %s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), fmt % args))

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

    def _body(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0:
            return None, "empty body", 400
        if length > MAX_BODY:
            return None, "too large", 413
        raw = self.rfile.read(length)
        try:
            obj = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            return None, "bad json", 400
        if not isinstance(obj, dict):
            return None, "bad json", 400
        return obj, None, 200

    # ---- 路由 ----
    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        qs = parse_qs(parsed.query)

        if path == "/health":
            self._json({"ok": True, "ts": int(time.time())})
            return

        if path not in ("/account", "/save"):
            self._json({"ok": False, "msg": "not found"}, 404)
            return

        if not rate_ok(self._client_ip()):
            self._json({"ok": False, "msg": "too many requests"}, 429)
            return

        uname = resolve_token((qs.get("token") or [""])[0])
        if not uname:
            self._json({"ok": False, "msg": "unauthorized"}, 401)
            return

        if path == "/account":
            self._json({"ok": True, "user": uname})
            return

        snap = _read_json(save_path(uname))
        if not isinstance(snap, dict) or not isinstance(snap.get("data"), dict):
            self._json({"ok": True, "empty": True})
            return
        self._json({"ok": True, "at": snap.get("at", 0), "data": snap["data"]})

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        if path not in ("/auth/register", "/auth/login", "/auth/logout", "/save"):
            self._json({"ok": False, "msg": "not found"}, 404)
            return

        ip = self._client_ip()
        if path == "/auth/logout":
            if not rate_ok(ip):
                self._json({"ok": False, "msg": "too many requests"}, 429)
                return
        else:
            if not auth_rate_ok(ip):
                self._json({"ok": False, "msg": "too many requests"}, 429)
                return

        obj, err, code = self._body()
        if err:
            self._json({"ok": False, "msg": err}, code)
            return

        if path == "/auth/register":
            self._register(obj)
        elif path == "/auth/login":
            self._login(obj)
        elif path == "/auth/logout":
            drop_token(str(obj.get("token") or ""))
            self._json({"ok": True})
        else:
            self._save(obj)

    def _creds(self, obj):
        uname = str(obj.get("u") or "").strip()
        digest = str(obj.get("p") or "").strip().lower()
        if not USER_RE.match(uname):
            return None, None, "账号用 3-20 位字母、数字或下划线"
        if not DIGEST_RE.match(digest):
            return None, None, "密码摘要格式不对"
        return uname, digest, None

    def _register(self, obj):
        uname, digest, msg = self._creds(obj)
        if msg:
            self._json({"ok": False, "msg": msg}, 400)
            return
        if load_user(uname):
            self._json({"ok": False, "msg": "这个账号已经有人用了"}, 409)
            return
        salt = secrets.token_hex(16)
        rec = {
            "u": uname,
            "salt": salt,
            "h": hash_pwd(digest, salt),
            "created": int(time.time()),
        }
        try:
            _write_json(user_path(uname), rec)
        except OSError as e:
            sys.stderr.write("register write failed: %s\n" % e)
            self._json({"ok": False, "msg": "写入失败"}, 500)
            return
        note_ok(uname)
        self._json({"ok": True, "token": issue_token(uname), "user": uname})

    def _login(self, obj):
        uname, digest, msg = self._creds(obj)
        if msg:
            self._json({"ok": False, "msg": msg}, 400)
            return

        wait = locked_for(uname)
        if wait:
            self._json({"ok": False, "msg": "密码错太多次，%d 秒后再试" % wait}, 429)
            return

        rec = load_user(uname)
        # 账号不存在也走一遍哈希，别让响应时间泄露"这个账号有没有"
        salt = (rec or {}).get("salt") or "00" * 16
        got = hash_pwd(digest, salt)
        if not rec or not hmac.compare_digest(got, str(rec.get("h") or "")):
            note_fail(uname)
            self._json({"ok": False, "msg": "账号或密码不对"}, 401)
            return

        note_ok(uname)
        self._json({"ok": True, "token": issue_token(uname), "user": rec.get("u") or uname})

    def _save(self, obj):
        uname = resolve_token(str(obj.get("token") or ""))
        if not uname:
            self._json({"ok": False, "msg": "unauthorized"}, 401)
            return
        data = obj.get("data")
        at = obj.get("at")
        if not isinstance(data, dict) or not isinstance(at, (int, float)):
            self._json({"ok": False, "msg": "bad snapshot"}, 400)
            return
        if not data.get("wordHunter_v1"):
            # 没有任何进度的空档拒绝写入，防止把账号里的进度抹成空
            self._json({"ok": False, "msg": "refuse empty snapshot"}, 409)
            return
        payload = {"at": int(at), "data": data}
        try:
            _write_json(save_path(uname), payload)
        except OSError as e:
            sys.stderr.write("save write failed: %s\n" % e)
            self._json({"ok": False, "msg": "write failed"}, 500)
            return
        self._json({"ok": True, "at": int(at)})


def main():
    for d in (DATA_DIR, USERS_DIR, SAVES_DIR):
        os.makedirs(d, exist_ok=True)
    _tokens_load()
    httpd = ThreadingHTTPServer((BIND, PORT), Handler)
    sys.stderr.write("word-hunter account listening on %s:%d, data_dir=%s\n" % (BIND, PORT, DATA_DIR))
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
