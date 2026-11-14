@echo off
title Stop UrumSima Services
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo =========================================================
echo    توقف تمام سرویس‌های UrumSima Lead Intelligence
echo =========================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\stop-all.ps1"

echo.
echo تمام سرویس‌ها با موفقیت متوقف شدند.
pause

