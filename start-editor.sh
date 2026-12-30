#!/usr/bin/env bash
# ============================================================
#  若叶手记 · 本地写作台 启动脚本（Git Bash / macOS / Linux）
#  用法：./start-editor.sh            （默认 8787 端口并自动打开浏览器）
#        ./start-editor.sh --port 9000 --no-browser
# ============================================================
set -u

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "[x] 未检测到 Node.js，请先安装 Node.js 18+：https://nodejs.org/"
  exit 1
fi

if command -v python3 >/dev/null 2>&1; then
  PY=python3
elif command -v python >/dev/null 2>&1; then
  PY=python
else
  echo "[x] 未检测到 Python，请先安装 Python 3.9+：https://www.python.org/"
  exit 1
fi

exec "$PY" tools/editor/server.py "$@"
