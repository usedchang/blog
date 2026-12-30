#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
若叶手记 · 站点本地预览服务
==========================
把 site/ 目录用本地 HTTP 服务跑起来，方便预览（比 file:// 更接近线上环境：
localStorage、字体、KaTeX、相对路径等行为都一致）。

用法：
    python tools/site_server.py              # 默认 http://127.0.0.1:8080，自动打开浏览器
    python tools/site_server.py --port 9000 --no-browser

Windows 的 start-site.bat 是纯批处理直接打开 site/index.html（不需要本脚本）；
本脚本用于可选的本地 HTTP 预览，Git Bash / macOS / Linux 的 ./start-site.sh 会调用它。
"""
import argparse
import http.server
import socket
import sys
import threading
import webbrowser
from functools import partial
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"


class Handler(http.server.SimpleHTTPRequestHandler):
    """静态文件服务：禁用缓存 + 安静日志"""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1]).startswith(("4", "5")):
            sys.stderr.write("[site] %s\n" % (fmt % args))


def port_in_use(host, port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex((host, port)) == 0


def pick_port(host, start, tries=20):
    for p in range(start, start + tries):
        if not port_in_use(host, p):
            return p
    return start


def main():
    parser = argparse.ArgumentParser(description="若叶手记 · 站点本地预览服务")
    parser.add_argument("--port", type=int, default=8080, help="监听端口（默认 8080，被占用时自动顺延）")
    parser.add_argument("--host", default="127.0.0.1", help="监听地址（默认仅本机）")
    parser.add_argument("--no-browser", action="store_true", help="启动后不自动打开浏览器")
    args = parser.parse_args()

    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8")
        except Exception:
            pass

    if not (SITE / "index.html").exists():
        print("[x] 找不到 %s，请确认工具放在 <项目>/tools/ 下。" % (SITE / "index.html"))
        sys.exit(1)

    port = pick_port(args.host, args.port)
    if port != args.port:
        print("[i] 端口 %d 已被占用，自动改用 %d" % (args.port, port))

    handler = partial(Handler, directory=str(SITE))
    server = http.server.ThreadingHTTPServer((args.host, port), handler)
    url = "http://%s:%d/" % (args.host, port)

    print("")
    print("  若叶手记 · 本地预览")
    print("  ----------------------------------------")
    print("  站点目录 : %s" % SITE)
    print("  访问地址 : %s" % url)
    print("  提示     : 写作台请双击 start-editor.bat；按 Ctrl+C 退出")
    print("")
    if not args.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已退出。")


if __name__ == "__main__":
    main()
