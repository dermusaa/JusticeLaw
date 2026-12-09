@echo off
setlocal
cd /d "%~dp0frontend"
where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js was not found. Install Node.js 22.12 or newer and run this file again.
  pause & exit /b 1
)
where npm >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js, which includes npm.
  pause & exit /b 1
)
for /f "tokens=1 delims=." %%v in ('node -v') do set NODEMAJOR=%%v
set NODEMAJOR=%NODEMAJOR:v=%
if %NODEMAJOR% LSS 22 (
  echo [ERROR] Node.js 22.12 or newer is required. You have:
  node -v
  pause & exit /b 1
)
if not exist node_modules (
  echo Installing dependencies. This needs internet access the first time...
  call npm.cmd install
  if errorlevel 1 (
    echo [ERROR] npm install failed. Check your internet connection and try again.
    pause & exit /b 1
  )
)
set VITE_BASE=/
set VITE_API_URL=/
set VITE_DEMO=true
echo.
echo JusticeLaw DEMO preview: http://localhost:5173/
echo Demo accounts are on the Client Portal login page. Leave this window open. Ctrl+C stops it.
echo.
start "" "http://localhost:5173/"
call npm.cmd run dev -- --port 5173
pause
