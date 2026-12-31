#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
若叶手记 · 本地写作台（Local Editor）
=====================================
一个零依赖的本地小工具：在浏览器里写 Markdown、管理文章、上传配图，
保存后直接写回 site/assets/js/posts.js，并可一键 git commit + push。

用法：
    python tools/editor/server.py            # 默认 http://127.0.0.1:8787
    python tools/editor/server.py --port 9000 --no-browser

依赖：Python 3.9+（仅标准库）、Node.js（用于安全地读取/校验 posts.js）
"""
import argparse
import base64
import json
import mimetypes
import os
import re
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

EDITOR_DIR = Path(__file__).resolve().parent
ROOT = EDITOR_DIR.parents[1]            # 工作区根目录（site/ 的上一级）
SITE = ROOT / "site"
POSTS_JS = SITE / "assets" / "js" / "posts.js"
CONFIG_JS = SITE / "assets" / "js" / "config.js"
UPLOAD_DIR = SITE / "assets" / "img" / "uploads"
COVERS_DIR = SITE / "assets" / "img" / "covers"
BACKUP_DIR = EDITOR_DIR / ".backups"
MAX_BACKUPS = 30
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"}

MAX_BODY = 30 * 1024 * 1024            # 30 MB
MAX_UPLOAD = 20 * 1024 * 1024
ALLOWED_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

_write_lock = threading.Lock()


# --------------------------------------------------------------------------
# Node 桥：读取 posts.js / config.js（避免自己写 JS 解析器）
# --------------------------------------------------------------------------
def node_eval(js_file: Path, expr: str, timeout: int = 25):
    if not js_file.exists():
        raise RuntimeError(f"找不到文件：{js_file}")
    code = (
        "global.window = {};"
        "try { require(process.argv[1]); } catch (e) { console.error(e.message); process.exit(2); }"
        "process.stdout.write(JSON.stringify(" + expr + "));"
    )
    r = subprocess.run(
        ["node", "-e", code, str(js_file)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
        cwd=str(ROOT),
    )
    if r.returncode != 0:
        raise RuntimeError((r.stderr or r.stdout or "node 执行失败").strip()[:800])
    out = r.stdout.strip()
    return json.loads(out) if out else None


def load_posts():
    posts = node_eval(POSTS_JS, "window.BLOG_POSTS")
    return posts if isinstance(posts, list) else []


def load_config():
    cfg = node_eval(CONFIG_JS, "window.BLOG_CONFIG")
    return cfg if isinstance(cfg, dict) else {}


# --------------------------------------------------------------------------
# 序列化 posts.js（保持可读：body 用模板字符串，其余用 JSON 字面量）
# --------------------------------------------------------------------------
def js_str(s) -> str:
    return json.dumps("" if s is None else str(s), ensure_ascii=False)


def js_tpl(s) -> str:
    s = "" if s is None else str(s)
    s = s.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")
    return "`" + s + "`"


def serialize_posts(posts) -> str:
    ordered = sorted(posts, key=lambda p: str(p.get("date", "")), reverse=True)
    lines = [
        "/* =========================================================",
        "   posts.js — 文章数据（Markdown 原文）",
        "   由「若叶手记 · 本地写作台」自动生成 / 更新，也可以手动编辑。",
        "   字段：slug / title / excerpt / date / category / tags / cover /",
        "        pinned / math / draft / likes / updated / body",
        "   ========================================================= */",
        "window.BLOG_POSTS = [",
    ]
    for p in ordered:
        lines.append("  {")
        lines.append("    slug: %s," % js_str(p.get("slug", "")))
        lines.append("    title: %s," % js_str(p.get("title", "")))
        lines.append("    excerpt: %s," % js_str(p.get("excerpt", "")))
        lines.append("    date: %s," % js_str(p.get("date", "")))
        lines.append("    category: %s," % js_str(p.get("category", "")))
        tags = p.get("tags") or []
        lines.append("    tags: [" + ", ".join(js_str(t) for t in tags) + "],")
        if p.get("cover"):
            lines.append("    cover: %s," % js_str(p["cover"]))
        for flag in ("pinned", "math", "draft"):
            if p.get(flag):
                lines.append("    %s: true," % flag)
        try:
            likes = int(p.get("likes") or 0)
        except Exception:
            likes = 0
        if likes:
            lines.append("    likes: %d," % likes)
        if p.get("updated"):
            lines.append("    updated: %s," % js_str(p["updated"]))
        lines.append("    body: " + js_tpl(p.get("body", "")) + ",")
        lines.append("  },")
    lines.append("];")
    lines.append("")
    return "\n".join(lines)


def _prune_backups():
    try:
        files = sorted(BACKUP_DIR.glob("posts-*.js"))
        for f in files[:-MAX_BACKUPS]:
            f.unlink(missing_ok=True)
    except Exception:
        pass


def _save_backup(content):
    """把旧的 posts.js 存一份带时间戳的备份，方便误操作后找回。"""
    if content is None:
        return None
    try:
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        name = "posts-%s.js" % datetime.now().strftime("%Y%m%d-%H%M%S")
        target = BACKUP_DIR / name
        n = 2
        while target.exists():
            target = BACKUP_DIR / ("posts-%s-%d.js" % (datetime.now().strftime("%Y%m%d-%H%M%S"), n))
            n += 1
        target.write_text(content, encoding="utf-8", newline="\n")
        _prune_backups()
        return target.name
    except Exception:
        return None


def write_posts(posts):
    """写回 posts.js：先备份，写后立刻用 Node 重新加载校验，失败则回滚。"""
    with _write_lock:
        old = POSTS_JS.read_text(encoding="utf-8") if POSTS_JS.exists() else None
        if old is not None:
            _save_backup(old)
        content = serialize_posts(posts)
        tmp = POSTS_JS.with_suffix(".js.tmp")
        tmp.write_text(content, encoding="utf-8", newline="\n")
        os.replace(tmp, POSTS_JS)
        try:
            check = node_eval(POSTS_JS, "window.BLOG_POSTS.length")
            if not isinstance(check, int):
                raise RuntimeError("posts.js 校验失败")
        except Exception as exc:
            if old is not None:
                POSTS_JS.write_text(old, encoding="utf-8", newline="\n")
            raise RuntimeError("写入后校验失败，已回滚：" + str(exc))


# --------------------------------------------------------------------------
# 校验
# --------------------------------------------------------------------------
def validate_post(raw, cfg):
    if not isinstance(raw, dict):
        raise ValueError("文章数据格式不正确")
    p = {}
    p["title"] = str(raw.get("title") or "").strip()
    if not p["title"]:
        raise ValueError("标题不能为空")
    p["slug"] = str(raw.get("slug") or "").strip().lower()
    if not SLUG_RE.match(p["slug"]):
        raise ValueError("slug 只能是小写字母、数字和短横线，且以字母或数字开头")
    p["excerpt"] = str(raw.get("excerpt") or "").strip()
    p["date"] = str(raw.get("date") or "").strip()
    if not DATE_RE.match(p["date"]):
        raise ValueError("日期格式应为 YYYY-MM-DD")
    p["category"] = str(raw.get("category") or "").strip()
    valid_cats = set()
    for g in cfg.get("categories", []):
        valid_cats.add(g.get("key"))
        for c in g.get("children", []) or []:
            valid_cats.add(c.get("key"))
    if p["category"] not in valid_cats:
        raise ValueError("分类不存在：%s" % p["category"])
    tags = raw.get("tags") or []
    if isinstance(tags, str):
        tags = [t.strip() for t in re.split(r"[,，、]", tags) if t.strip()]
    p["tags"] = []
    for t in tags:
        t = str(t).strip()
        if t and t not in p["tags"]:
            p["tags"].append(t)
    p["body"] = str(raw.get("body") or "")
    p["cover"] = str(raw.get("cover") or "").strip()
    if p["cover"]:
        if p["cover"].startswith(("http://", "https://", "data:")):
            raise ValueError("封面请使用站内相对路径，例如 assets/img/xxx.webp")
        p["cover"] = p["cover"].lstrip("/")
    p["pinned"] = bool(raw.get("pinned"))
    p["math"] = bool(raw.get("math"))
    p["draft"] = bool(raw.get("draft"))
    try:
        p["likes"] = max(0, int(raw.get("likes") or 0))
    except Exception:
        p["likes"] = 0
    updated = str(raw.get("updated") or "").strip()
    if updated and DATE_RE.match(updated):
        p["updated"] = updated
    return p


# --------------------------------------------------------------------------
# Git
# --------------------------------------------------------------------------
def run_git(args, timeout=60):
    return subprocess.run(
        ["git"] + args,
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
    )


def git_info():
    try:
        r = run_git(["rev-parse", "--is-inside-work-tree"])
    except Exception as exc:
        return {"isRepo": False, "error": str(exc)}
    if r.returncode != 0 or r.stdout.strip() != "true":
        return {"isRepo": False}
    branch = run_git(["rev-parse", "--abbrev-ref", "HEAD"]).stdout.strip()
    lines = [l for l in run_git(["status", "--porcelain"]).stdout.splitlines() if l.strip()]
    remote = run_git(["remote", "get-url", "origin"]).stdout.strip()
    last = run_git(["log", "-1", "--pretty=%h %s (%cr)"]).stdout.strip()
    # 是否有上游分支；ahead = 本地领先上游（或远程）的提交数
    up = run_git(["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"])
    has_upstream = up.returncode == 0 and bool(up.stdout.strip())
    ahead = 0
    if has_upstream:
        cnt = run_git(["rev-list", "--count", "@{u}..HEAD"]).stdout.strip()
        ahead = int(cnt) if cnt.isdigit() else 0
    elif remote:
        cnt = run_git(["rev-list", "--count", "HEAD"]).stdout.strip()
        ahead = int(cnt) if cnt.isdigit() else 0
    web_url, repo = _remote_web_url(remote)
    return {
        "isRepo": True,
        "branch": branch or "—",
        "changes": len(lines),
        "files": [l[:120] for l in lines[:30]],
        "remote": remote,
        "webUrl": web_url,
        "repo": repo,
        "hasUpstream": has_upstream,
        "ahead": ahead,
        "lastCommit": last,
    }


def _remote_web_url(remote):
    """从 git remote（ssh / https）推导 GitHub 网页地址与 user/repo。"""
    remote = (remote or "").strip()
    if not remote:
        return "", ""
    m = re.match(r"^(?:https?://|ssh://git@|git@)(?:www\.)?github\.com[:/]+([^/]+)/([^/]+?)(?:\.git)?/?$", remote)
    if not m:
        return "", ""
    repo = "%s/%s" % (m.group(1), m.group(2))
    return "https://github.com/" + repo, repo


def _alt_remote_url(remote):
    """ssh ↔ https 互相兜底：SSH 被墙/超时时用 HTTPS，反之亦然。"""
    remote = (remote or "").strip()
    web, _ = _remote_web_url(remote)
    if not web:
        return ""
    if remote.startswith(("http://", "https://")):
        return "git@github.com:%s.git" % web.replace("https://github.com/", "")
    return web + ".git"


def git_publish(message):
    info = git_info()
    if not info.get("isRepo"):
        return {"ok": False, "error": "当前目录还不是 Git 仓库，请先按提示初始化并关联 GitHub 远程。"}
    if not info.get("remote"):
        return {"ok": False, "error": "还没有配置远程仓库 origin。请先执行：git remote add origin git@github.com:usedchang/blog.git"}
    message = (message or "").strip() or ("content: 更新文章（%s）" % datetime.now().strftime("%Y-%m-%d %H:%M"))
    branch = info.get("branch") or "main"
    try:
        run_git(["add", "-A"])
        staged = [l for l in run_git(["diff", "--cached", "--name-only"]).stdout.splitlines() if l.strip()]
        log = ""
        if staged:
            commit = run_git(["commit", "-m", message])
            log = (commit.stdout + "\n" + commit.stderr).strip()
            if commit.returncode != 0:
                hint = ""
                if "Please tell me who you are" in log or "unable to auto-detect email" in log:
                    hint = "\n提示：先配置 git 身份：git config --global user.name \"你的名字\" 与 git config --global user.email \"你的邮箱\""
                return {"ok": False, "error": "git commit 失败" + hint, "log": log}
        else:
            # 没有新的文件改动：如果本地还有未推送的提交，也允许直接推送
            if not info.get("ahead"):
                return {"ok": False, "error": "没有需要提交或推送的改动（工作区是干净的）。"}
            log = "没有新的文件改动，直接推送本地待推送的提交…"

        if info.get("hasUpstream"):
            push = run_git(["push"], timeout=180)
        else:
            push = run_git(["push", "-u", "origin", branch], timeout=180)
        plog = (push.stdout + "\n" + push.stderr).strip()
        log = (log + "\n" + plog).strip()
        if push.returncode != 0:
            # 主通道失败（常见于 SSH 端口被重置）：自动换另一种协议再试一次
            alt = _alt_remote_url(info.get("remote"))
            if alt:
                log = (log + "\n[!] 首次推送失败，改用备用地址重试：" + alt).strip()
                retry = run_git(["push", alt, "%s:refs/heads/%s" % (branch, branch)], timeout=180)
                rlog = ((retry.stdout or "") + "\n" + (retry.stderr or "")).strip()
                log = (log + "\n" + rlog).strip()
                if retry.returncode == 0:
                    push = retry
                    log = (log + "\n✓ 已通过备用地址（HTTPS）推送成功").strip()
                else:
                    return {
                        "ok": False,
                        "error": "已在本地提交，但 push 失败：SSH 与 HTTPS 都没推上去，请检查网络 / 凭据后重试。",
                        "log": log,
                    }
            else:
                return {"ok": False, "error": "已在本地提交，但 push 失败：请检查 SSH key、远程仓库、分支与网络。", "log": log}

        # 备选发布源：把 site/ 同步到 gh-pages（失败只记日志，不影响 main 推送）
        try:
            gh = run_git(["subtree", "push", "--prefix", "site", "origin", "gh-pages"], timeout=180)
            if gh.returncode != 0:
                alt = _alt_remote_url(info.get("remote"))
                if alt:
                    gh = run_git(["subtree", "push", "--prefix", "site", alt, "gh-pages"], timeout=180)
            if gh.returncode == 0:
                log = (log + "\ngh-pages 分支已同步（备选发布源已更新）").strip()
            else:
                tail = ((gh.stdout or "") + "\n" + (gh.stderr or "")).strip()[-300:]
                log = (log + "\n[!] gh-pages 同步失败（不影响线上，Vercel / Actions 走 main），可手动执行 git subtree push --prefix site origin gh-pages\n" + tail).strip()
        except subprocess.TimeoutExpired:
            log = (log + "\n[!] gh-pages 同步超时（不影响线上）").strip()
        except Exception as exc:
            log = (log + "\n[!] gh-pages 同步异常（不影响线上）：" + str(exc)).strip()
        return {"ok": True, "log": log, "staged": staged, "pushed": True}
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": "git 操作超时，请检查网络后重试。"}
    except Exception as exc:
        return {"ok": False, "error": str(exc)}


# --------------------------------------------------------------------------
# 图片上传
# --------------------------------------------------------------------------
def save_upload(filename, data_url):
    m = re.match(r"^data:([\w.+/-]+);base64,(.+)$", data_url or "", re.S)
    if not m:
        raise ValueError("图片数据格式不正确")
    raw = base64.b64decode(m.group(2))
    if len(raw) > MAX_UPLOAD:
        raise ValueError("图片超过 20MB，请压缩后再上传")
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        # 根据 MIME 推断
        guess = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif"}
        ext = guess.get(m.group(1), ".png")
    stem = Path(filename or "image").stem.lower()
    stem = re.sub(r"[^a-z0-9]+", "-", stem).strip("-")[:40] or ("img-" + datetime.now().strftime("%Y%m%d-%H%M%S"))
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    target = UPLOAD_DIR / (stem + ext)
    n = 2
    while target.exists():
        target = UPLOAD_DIR / ("%s-%d%s" % (stem, n, ext))
        n += 1
    target.write_bytes(raw)
    return "assets/img/uploads/" + target.name


# --------------------------------------------------------------------------
# HTTP 服务
# --------------------------------------------------------------------------
class EditorHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    # Windows 上 SO_REUSEADDR 允许多个进程绑同一端口，会导致端口占用检测失效；
    # 这里在 Windows 关闭它，保证端口冲突时能自动顺延到下一个端口。
    allow_reuse_address = os.name != "nt"


class Handler(BaseHTTPRequestHandler):
    server_version = "WakabaEditor/1.0"

    def log_message(self, fmt, *args):
        # 安静一点：只打印错误与 API 写操作
        if len(args) > 1 and str(args[1]).startswith(("5", "4")):
            sys.stderr.write("[editor] %s\n" % (fmt % args))

    # ---------- helpers ----------
    def _send(self, code, body=b"", ctype="application/json; charset=utf-8", extra=None):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        if extra:
            for k, v in extra.items():
                self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, obj, code=200):
        self._send(code, json.dumps(obj, ensure_ascii=False))

    def _read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        if length > MAX_BODY:
            raise ValueError("请求体过大")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _serve_file(self, path: Path, base: Path):
        try:
            target = path.resolve()
            if not str(target).startswith(str(base.resolve())):
                self._send(403, "Forbidden", "text/plain; charset=utf-8")
                return
            if not target.is_file():
                self._send(404, "Not found", "text/plain; charset=utf-8")
                return
            ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
            if ctype.startswith("text/") or ctype in ("application/javascript", "application/json", "image/svg+xml"):
                ctype += "; charset=utf-8"
            self._send(200, target.read_bytes(), ctype)
        except Exception as exc:
            self._send(500, "Error: " + str(exc), "text/plain; charset=utf-8")

    # ---------- GET ----------
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)

        if path in ("/", "/index.html"):
            self._serve_file(EDITOR_DIR / "index.html", EDITOR_DIR)
            return
        if path in ("/editor.css", "/editor.js"):
            self._serve_file(EDITOR_DIR / path.lstrip("/"), EDITOR_DIR)
            return
        if path.startswith("/preview"):
            rel = path[len("/preview"):].lstrip("/") or "index.html"
            self._serve_file(SITE / rel, SITE)
            return
        if path == "/api/state":
            self.api_state()
            return
        if path == "/api/backups":
            self.api_backups()
            return
        if path == "/api/uploads":
            self.api_uploads()
            return
        self._send(404, "Not found", "text/plain; charset=utf-8")

    def do_HEAD(self):
        self.do_GET()

    # ---------- POST ----------
    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        try:
            body = self._read_json()
        except Exception as exc:
            self._json({"ok": False, "error": "请求解析失败：%s" % exc}, 400)
            return

        try:
            if path == "/api/posts":
                self.api_save_post(body)
            elif path == "/api/delete":
                self.api_delete_post(body)
            elif path == "/api/upload":
                self.api_upload(body)
            elif path == "/api/restore":
                self.api_restore(body)
            elif path == "/api/publish":
                res = git_publish(body.get("message"))
                self._json(res, 200 if res.get("ok") else 400)
            else:
                self._json({"ok": False, "error": "未知接口"}, 404)
        except ValueError as exc:
            self._json({"ok": False, "error": str(exc)}, 400)
        except Exception as exc:
            self._json({"ok": False, "error": "服务器错误：%s" % exc}, 500)

    # ---------- API ----------
    def api_state(self):
        cfg = load_config()
        posts = load_posts()
        cats = []
        for g in cfg.get("categories", []):
            cats.append(
                {
                    "key": g.get("key"),
                    "name": g.get("name"),
                    "children": [{"key": c.get("key"), "name": c.get("name")} for c in (g.get("children") or [])],
                }
            )
        tags = sorted({t for p in posts for t in (p.get("tags") or [])})
        self._json(
            {
                "ok": True,
                "site": {
                    "title": (cfg.get("site") or {}).get("title", "若叶手记"),
                    "author": (cfg.get("site") or {}).get("author", ""),
                },
                "categories": cats,
                "tags": tags,
                "posts": posts,
                "git": git_info(),
                "root": str(ROOT),
                "postsFile": str(POSTS_JS),
            }
        )

    def api_save_post(self, body):
        cfg = load_config()
        raw = body.get("post")
        post = validate_post(raw, cfg)
        original = str(body.get("originalSlug") or "").strip().lower()
        posts = load_posts()
        # slug 冲突检查（改 slug 时忽略自己）
        for p in posts:
            if p.get("slug") == post["slug"] and p.get("slug") != original:
                raise ValueError("slug「%s」已被另一篇文章占用" % post["slug"])
        replaced = False
        new_posts = []
        for p in posts:
            if original and p.get("slug") == original:
                new_posts.append(post)
                replaced = True
            elif not original and p.get("slug") == post["slug"]:
                new_posts.append(post)
                replaced = True
            else:
                new_posts.append(p)
        if not replaced:
            new_posts.append(post)
        write_posts(new_posts)
        self._json({"ok": True, "post": post, "posts": load_posts(), "git": git_info()})

    def api_delete_post(self, body):
        slug = str(body.get("slug") or "").strip()
        if not slug:
            raise ValueError("缺少 slug")
        posts = load_posts()
        remain = [p for p in posts if p.get("slug") != slug]
        if len(remain) == len(posts):
            raise ValueError("没有找到这篇文章")
        write_posts(remain)
        self._json({"ok": True, "posts": remain, "git": git_info()})

    def api_upload(self, body):
        path = save_upload(body.get("filename"), body.get("dataUrl"))
        target = SITE / path
        self._json({"ok": True, "path": path, "size": target.stat().st_size if target.exists() else 0})

    def api_backups(self):
        items = []
        if BACKUP_DIR.exists():
            files = sorted(BACKUP_DIR.glob("posts-*.js"), key=lambda f: f.stat().st_mtime, reverse=True)
            for f in files[:MAX_BACKUPS]:
                st = f.stat()
                items.append(
                    {
                        "name": f.name,
                        "size": st.st_size,
                        "time": datetime.fromtimestamp(st.st_mtime).strftime("%Y-%m-%d %H:%M:%S"),
                    }
                )
        self._json({"ok": True, "backups": items})

    def api_restore(self, body):
        name = str(body.get("name") or "").strip()
        if not re.match(r"^posts-\d{8}-\d{6}(-\d+)?\.js$", name):
            raise ValueError("备份文件名不合法")
        src = BACKUP_DIR / name
        if not src.is_file():
            raise ValueError("找不到该备份")
        content = src.read_text(encoding="utf-8")
        with _write_lock:
            old = POSTS_JS.read_text(encoding="utf-8") if POSTS_JS.exists() else None
            if old is not None:
                _save_backup(old)
            tmp = POSTS_JS.with_suffix(".js.tmp")
            tmp.write_text(content, encoding="utf-8", newline="\n")
            os.replace(tmp, POSTS_JS)
            try:
                check = node_eval(POSTS_JS, "window.BLOG_POSTS.length")
                if not isinstance(check, int):
                    raise RuntimeError("备份内容校验失败")
            except Exception as exc:
                if old is not None:
                    POSTS_JS.write_text(old, encoding="utf-8", newline="\n")
                raise RuntimeError("恢复失败，已回滚：" + str(exc))
        self._json({"ok": True, "posts": load_posts(), "git": git_info()})

    def api_uploads(self):
        items = []
        seen = set()
        for folder, prefix in ((UPLOAD_DIR, "assets/img/uploads/"), (COVERS_DIR, "assets/img/covers/")):
            if not folder.exists():
                continue
            for f in folder.iterdir():
                if not f.is_file() or f.suffix.lower() not in IMAGE_EXT:
                    continue
                rel = prefix + f.name
                if rel in seen:
                    continue
                seen.add(rel)
                st = f.stat()
                items.append(
                    {
                        "name": f.name,
                        "path": rel,
                        "dir": "uploads" if folder == UPLOAD_DIR else "covers",
                        "size": st.st_size,
                        "time": datetime.fromtimestamp(st.st_mtime).strftime("%Y-%m-%d %H:%M"),
                    }
                )
        items.sort(key=lambda x: x["time"], reverse=True)
        self._json({"ok": True, "files": items})


# --------------------------------------------------------------------------
def main():
    parser = argparse.ArgumentParser(description="若叶手记 · 本地写作台")
    parser.add_argument("--port", type=int, default=8787, help="监听端口（默认 8787）")
    parser.add_argument("--host", default="127.0.0.1", help="监听地址（默认仅本机）")
    parser.add_argument("--no-browser", action="store_true", help="启动后不自动打开浏览器")
    args = parser.parse_args()

    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8")
        except Exception:
            pass

    if not POSTS_JS.exists():
        print("[x] 找不到 %s，请确认工具放在 <项目>/tools/editor/ 下。" % POSTS_JS)
        sys.exit(1)
    try:
        subprocess.run(["node", "-v"], capture_output=True, check=True)
    except Exception:
        print("[x] 未检测到 Node.js。写作台用 Node 读取 / 校验 posts.js，请先安装 Node.js 18+。")
        sys.exit(1)

    server = None
    port = args.port
    last_err = None
    for offset in range(0, 21):
        port = args.port + offset
        try:
            server = EditorHTTPServer((args.host, port), Handler)
            break
        except OSError as exc:
            last_err = exc
            continue
    if server is None:
        print("[x] 端口 %d~%d 都被占用了：%s" % (args.port, args.port + 20, last_err))
        sys.exit(1)
    if port != args.port:
        print("[!] 端口 %d 被占用，已自动改用 %d" % (args.port, port))
    url = "http://%s:%d/" % (args.host, port)
    print("")
    print("  若叶手记 · 本地写作台")
    print("  ----------------------------------------")
    print("  项目目录 : %s" % ROOT)
    print("  文章文件 : %s" % POSTS_JS)
    print("  访问地址 : %s" % url)
    print("  按 Ctrl+C 退出")
    print("")
    if not args.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已退出。")


if __name__ == "__main__":
    main()
