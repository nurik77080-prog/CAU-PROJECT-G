@echo off
rem AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
setlocal DisableDelayedExpansion
call "%~dp0Build.bat"
if errorlevel 1 (
    pause
    exit /b 1
)
cd /d "%~dp0.."
if errorlevel 1 exit /b 1
"%~dp0bin\main.exe"
set "result=%errorlevel%"
if not "%result%"=="0" pause
exit /b %result%
