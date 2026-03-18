@echo off
REM Script de démarrage pour as-tech-ci
REM Se place dans le répertoire racine
cd /d "%~dp0"

echo.
echo ========================================
echo     Gestion Entrées/Sorties
echo     Installing dependencies...
echo ========================================
echo.

REM Installer les dépendances avec node si disponible
node install-deps.js

if errorlevel 1 (
    echo.
    echo ❌ Installation failed
    pause
    exit /b 1
)

echo.
echo ========================================
echo     Starting application...
echo     Backend: http://localhost:5000
echo     Frontend: http://localhost:3000
echo ========================================
echo.

npm run dev
