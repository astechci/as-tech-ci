@echo off
REM Script de démarrage de l'application AS-TECH-CI
REM Ce script démarre le backend et le frontend simultanément

cd /d "%~dp0"

echo.
echo ========================================
echo   AS-TECH-CI - Application
echo ========================================
echo.
echo Démarrage du backend et du frontend...
echo.
echo  Frontend: http://localhost:3000
echo  Backend:  http://localhost:5000
echo.

REM Lancer le backend dans une fenêtre séparée
start "Backend - AS-TECH-CI" cmd /k & "C:\Program Files\nodejs\npm.cmd" run backend

REM Attendre un peu pour que le backend démarre
timeout /t 3 /nobreak

REM Lancer le frontend dans une fenêtre séparée  
start "Frontend - AS-TECH-CI" cmd /k & "C:\Program Files\nodejs\npm.cmd" run frontend

echo.
echo ========================================
echo  Les deux serveurs devraient démarrer
echo  Vérifiez les deux fenêtres de terminal
echo ========================================
echo.
pause
