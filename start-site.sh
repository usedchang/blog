#!/usr/bin/env bash
# ============================================================
#  若叶手记 · 站点本地预览 启动脚本（Git Bash / macOS / Linux）
#  用法：./start-site.sh                （默认 8080 端口并自动打开浏览器）
#        ./start-site.sh --port 9000 --no-browser
# ============================================================
set -u

cd "$(dirname "$0")" || exit 1

if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "[x] 未检测到 Python，请先安装 Python 3.9+：https://www.python.org/"
  exit 1
fi

exec "$PY" tools/site_server.py "$@"
