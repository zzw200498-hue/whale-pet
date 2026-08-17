@echo off
rem ============================================
rem  Install Whale Girl Pet auto-start shortcut
rem ============================================
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install_startup.ps1"
echo.
pause