@echo off
rem AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
setlocal DisableDelayedExpansion
set "node_runtime=%~dp0tools\node\node.exe"
if not exist "%node_runtime%" (
    where node.exe >nul 2>&1
    if errorlevel 1 (
        echo Node.js not found. Install the Windows LTS version from https://nodejs.org/
        echo Open a new terminal and check: node --version
        pause
        exit /b 1
    )
    set "node_runtime=node.exe"
)

call "%~dp0Build.bat"
if errorlevel 1 (
    pause
    exit /b 1
)
cd /d "%~dp0"
if errorlevel 1 exit /b 1
"%node_runtime%" web\server.cjs --open
set "result=%errorlevel%"
if not "%result%"=="0" pause
exit /b %result%
