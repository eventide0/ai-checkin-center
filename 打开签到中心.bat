@echo off
chcp 65001 >nul
setlocal
title 签到中心

set "DIR=%~dp0"
set "PORT=8765"
set "KEY="
if exist "%~dp0.env" (
  for /f "usebackq tokens=1,* delims==" %%A in ("%~dp0.env") do (
    if /i "%%A"=="WB_ACCESS_KEY" set "KEY=%%B"
  )
)

set "NODE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE set "NODE=%%N"
set "PY="
for /f "delims=" %%P in ('where python 2^>nul') do if not defined PY set "PY=%%P"
set "PYW="
for /f "delims=" %%P in ('where pythonw 2^>nul') do if not defined PYW set "PYW=%%P"
if not defined PYW if defined PY set "PYW=%PY%"
if not defined PYW set "PYW=pythonw"

set "WB_ACCESS_KEY=%KEY%"
set "DOUBAO_SIGNER_URL=http://127.0.0.1:8791"
cd /d "%DIR%"

netstat -ano -p TCP | findstr ":%PORT%" | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 goto open

echo 正在启动服务，请稍候...
if defined NODE powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%NODE%' -ArgumentList 'doubao_sign.js' -WorkingDirectory '%DIR%' -WindowStyle Hidden" >nul 2>nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%PYW%' -ArgumentList 'web_server.py' -WorkingDirectory '%DIR%' -WindowStyle Hidden" >nul 2>nul

set "TRY=0"
:wait
ping -n 2 127.0.0.1 >nul
set /a TRY+=1
netstat -ano -p TCP | findstr ":%PORT%" | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 goto open
if %TRY% geq 30 goto fail
goto wait

:fail
echo 服务启动超时，请在本目录运行 python web_server.py 查看报错。
pause
exit /b 1

:open
if defined KEY ( start "" "http://127.0.0.1:%PORT%/?k=%KEY%" ) else ( start "" "http://127.0.0.1:%PORT%/" )
exit /b 0
