@echo off
rem ============================================
rem  Whale Girl Pet - launcher, no console window
rem ============================================
cd /d "%~dp0"
set "PYW="
if exist "%LOCALAPPDATA%\Programs\Python\Python312\pythonw.exe" set "PYW=%LOCALAPPDATA%\Programs\Python\Python312\pythonw.exe"
if exist "%LOCALAPPDATA%\Programs\Python\Python311\pythonw.exe" set "PYW=%LOCALAPPDATA%\Programs\Python\Python311\pythonw.exe"
if not defined PYW where pythonw.exe >nul 2>nul && set "PYW=pythonw.exe"
if defined PYW goto :run
echo [ERROR] pythonw.exe not found. Install Python first.
pause
exit /b 1
:run
start "" "%PYW%" "%~dp0pet.py"
exit /b 0