@echo off
chcp 65001 >nul
title Wakaba Notes - Local Preview
cd /d "%~dp0"

rem ============================================================
rem  Wakaba Notes - Local preview launcher (Windows, pure batch)
rem  No Python, no server needed: opens site\index.html directly.
rem  For a local HTTP preview (closer to production), run:
rem      python tools\site_server.py
rem  ============================================================

if not exist "site\index.html" (
  echo.
  echo [x] site\index.html not found. Please keep this script in the project root.
  echo.
  pause
  exit /b 1
)

echo Opening Wakaba Notes in your default browser...
start "" "%~dp0site\index.html"
exit /b 0
