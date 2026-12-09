@echo off
rem AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
setlocal DisableDelayedExpansion
cd /d "%~dp0.."
if errorlevel 1 exit /b 1

set "compiler=%~dp0tools\w64devkit\bin\g++.exe"
if not exist "%compiler%" (
    where g++.exe >nul 2>&1
    if errorlevel 1 (
        echo C++ compiler not found. Install MinGW-w64 and add its bin folder to PATH.
        echo Open a new terminal and check: g++ --version
        exit /b 1
    )
    set "compiler=g++.exe"
)

if not exist "%~dp0bin" mkdir "%~dp0bin"
if not exist "%~dp0bin" exit /b 1
"%compiler%" -std=c++17 main.cpp -static -o "%~dp0bin\main.exe"
if errorlevel 1 exit /b 1
echo Build finished.
exit /b 0
