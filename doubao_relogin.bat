@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Doubao Relogin (one click)

set "NODE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE set "NODE=%%N"
if not defined NODE (
  echo [ERROR] Node.js not found. Install Node.js first.
  pause
  exit /b 1
)

echo ==========================================
echo  Doubao 会话续期（一键）
echo ==========================================
echo.
echo [1/3] 停掉本机签名服务（释放 Edge profile 锁）...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8791" ^| findstr "LISTENING"') do (
  taskkill /f /pid %%a >nul 2>nul
)
ping -n 3 127.0.0.1 >nul

echo [2/3] 打开 Edge 复用已登录 profile 抓取最新 cookie ...
echo        （若仍处于登录态，窗口会自己关；若已掉线，请扫码登录）
"%NODE%" doubao_capture.js --once

echo [3/3] 重启签名服务 ...
start "" /b "%NODE%" doubao_sign.js
ping -n 4 127.0.0.1 >nul

echo.
echo 完成。检查方式：浏览器打开 http://127.0.0.1:8765/?k=你的口令
echo 卡片「上次执行」应为绿色 ✅。
echo.
pause
