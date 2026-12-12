@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install Node.js 18 or newer first.
  pause
  exit /b 1
)
echo Open http://127.0.0.1:3000 in your browser after the server starts.
echo Keep this window open while using the hotel website.
node server.js
pause
