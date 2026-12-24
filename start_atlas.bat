@echo off
setlocal
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 20 or later, or open index.html to read without a server.
  popd
  pause
  exit /b 1
)
if /i "%~1"=="--check" (
  node tools\preview.cjs --check
) else (
  node tools\preview.cjs --open
)
set "result=%errorlevel%"
popd
if not "%result%"=="0" if /i not "%~1"=="--check" pause
exit /b %result%
