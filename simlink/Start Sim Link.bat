@echo off
title Abel Jets Sim Link
cd /d "%~dp0"
if not exist "runtime\node.exe" goto zip
"runtime\node.exe" "app\app.js"
echo.
echo   Sim Link has stopped.
pause
exit /b
:zip
echo.
echo   Please extract the ZIP first: right-click it and choose "Extract All". Then open this file from the new folder.
echo.
pause
