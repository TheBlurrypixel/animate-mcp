@echo off
cd /d "%~dp0"
call npm ci
if errorlevel 1 exit /b 1
node scripts/build-standalone.mjs "%ProgramFiles%\nodejs\node.exe"
if errorlevel 1 exit /b 1
 dist\animate-mcp.exe --version
