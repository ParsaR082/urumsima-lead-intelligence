@echo off
title UrumSima Lead Intelligence Platform (Production Mode)
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo =========================================================
echo    UrumSima Lead Intelligence Platform (Production Mode)
echo    اجرای یکپارچه در حالت پروداکشن
echo =========================================================
echo.

npm run runner:prod
pause

