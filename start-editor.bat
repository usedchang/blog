@echo off
chcp 65001 >nul
title Wakaba Notes - Local Editor
cd /d "%~dp0"

rem ============================================================
rem  Wakaba Notes - Local Editor launcher (Windows)
rem  Double-click to start: http://127.0.0.1:8787
rem ============================================================

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [x] Node.js not found. Please install Node.js 18+ first: https://nodejs.org/
  echo.
  pause
  exit /b 1
)

python --version >nul 2>nul
if errorlevel 1 goto try_py
echo Starting Wakaba Notes local editor...
echo.
python tools\editor\server.py %*
goto done

:try_py
py -3 --version >nul 2>nul
if errorlevel 1 (
  echo.
  echo [x] Python not found. Please install Python 3.9+ first: https://www.python.org/
  echo.
  pause
  exit /b 1
)
echo Starting Wakaba Notes local editor...
echo.
py -3 tools\editor\server.py %*
goto done

:done
if errorlevel 1 (
  echo.
  echo Server exited with an error. Press any key to close this window.
  pause >nul
)
