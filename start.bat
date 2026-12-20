@echo off
chcp 65001 > nul
cd /d "%~dp0"

echo 正在啟動安裝程式，請稍候...

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"

set "EXIT_CODE=%ERRORLEVEL%"

echo.

if not "%EXIT_CODE%"=="0" (
    echo 安裝失敗，請檢查上方錯誤訊息。
) else (
    echo 安裝完成。
)

pause
exit /b %EXIT_CODE%