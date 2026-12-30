@echo off
chcp 65001 >nul
title Wakaba Notes - Site Preview
cd /d "%~dp0"

rem ============================================================
rem  Wakaba Notes - Local site preview launcher (Windows)
rem  Double-click to start: http://127.0.0.1:8080
rem ============================================================

python --version >nul 2>nul
if errorlevel 1 goto try_py
echo Starting Wakaba Notes local preview...
echo.
python tools\site_server.py %*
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
echo Starting Wakaba Notes local preview...
echo.
py -3 tools\site_server.py %*
goto done

:done
if errorlevel 1 (
  echo.
  echo Server exited with an error. Press any key to close this window.
  pause >nul
)
