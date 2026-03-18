@echo off
REM Script d'installation et de démarrage pour Windows

echo.
echo ========================================
echo   Gestion Entrées/Sorties - Installation
echo ========================================
echo.

REM Vérifier si Node.js est installé
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERREUR] Node.js n'est pas installé ou n'est pas dans le PATH
    echo Veuillez installer Node.js depuis https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js trouvé
node --version
npm --version
echo.

REM Installation des dépendances
echo Installation des dépendances...
echo.

cd /d "%~dp0"

echo Installation des dépendances principales...
call npm install

if %errorlevel% neq 0 (
    echo [ERREUR] Erreur lors de l'installation des dépendances principales
    pause
    exit /b 1
)

cd backend
echo.
echo Installation des dépendances du backend...
call npm install

if %errorlevel% neq 0 (
    echo [ERREUR] Erreur lors de l'installation du backend
    pause
    exit /b 1
)

cd ..\frontend
echo.
echo Installation des dépendances du frontend...
call npm install

if %errorlevel% neq 0 (
    echo [ERREUR] Erreur lors de l'installation du frontend
    pause
    exit /b 1
)

cd ..
echo.
echo ========================================
echo   Installation terminée avec succès!
echo ========================================
echo.
echo Pour démarrer l'application, exécutez:
echo   npm run dev
echo.
echo Cela lancera:
echo   - Backend sur http://localhost:5000
echo   - Frontend sur http://localhost:3000
echo.
echo Compte de test:
echo   Username: admin
echo   Password: admin123
echo.
pause
