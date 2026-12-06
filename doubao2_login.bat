@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Doubao 2nd account login

set "NODE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE set "NODE=%%N"
if not defined NODE (
  echo [ERROR] Node.js not found. Install Node.js first.
  pause
  exit /b 1
)

echo ==========================================
echo  豆包 2 号登录（一次性）
echo ==========================================
echo.
echo 会弹出一个独立的 Edge 窗口（独立 profile，不影响主号登录态）。
echo 请在该窗口里登录你的【第二个】豆包账号（扫码/手机号都行）。
echo 登录成功后脚本自动写入 doubao_cookie2.txt 并关闭窗口。
echo.
"%NODE%" doubao_capture.js --profile doubao_profile2 --cookie doubao_cookie2.txt --once

echo.
echo 完成。回到签到中心点「刷新」，豆包 2号 卡片应显示登录有效。
echo.
pause
