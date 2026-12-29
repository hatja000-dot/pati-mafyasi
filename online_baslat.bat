@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo ============================================================
echo   ASO'NUN BOARDGAMESI - Online Multiplayer Baslatiliyor...
echo   Oyunlar: Pati Mafyasi + HavPoly (Kopek Monopoly)
echo   (Oyun acikken bu pencereyi acik birakin!)
echo ============================================================
echo.
python server.py --online
pause
