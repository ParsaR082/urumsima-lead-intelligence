@echo off
title UrumSima Lead Intelligence Platform
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo =========================================================
echo    UrumSima Lead Intelligence Platform
echo    اجرای یکپارچه تمام سرویس‌ها همراه با لاگ زنده
echo =========================================================
echo.

npm run runner
pause

