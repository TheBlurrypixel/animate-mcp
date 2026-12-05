@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
rem No shell startup commands, Node installation, tunnel or credentials required.
set "ANIMATE_MCP_CONFIG="
set "ANIMATE_MCP_ALLOW_RAW="
set "ANIMATE_MCP_DESKTOP="
if not defined APPDATA goto missing
if not exist "%APPDATA%\AnimateMCP\runtime-path.txt" goto missing
set "ANIMATE_EXE="
set /p "ANIMATE_EXE=" < "%APPDATA%\AnimateMCP\runtime-path.txt"
if not defined ANIMATE_EXE goto missing
if not exist "%ANIMATE_EXE%" goto missing
"%ANIMATE_EXE%" desktop-mcp
exit /b %errorlevel%
:missing
>&2 echo Install the Animate MCP ZXP, open its panel in Animate, then reconnect this plugin. The local runtime was not found.
exit /b 1
