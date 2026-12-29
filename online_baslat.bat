@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo ============================================================
echo   PATI MAFYASI - Online Multiplayer Baslatiliyor...
echo   (Oyun acikken bu pencereyi acik birakin!)
echo ============================================================
echo.
python server.py --online
pause
