@echo off
cd /d "%~dp0\frontend"
echo Suppression du dossier node_modules existant...
if exist node_modules rmdir /s /q node_modules
if exist package-lock.json del package-lock.json
echo.
echo Installation des dépendances...
call & "C:\Program Files\nodejs\npm.cmd" install
if errorlevel 1 (
    echo Erreur lors de l'installation!
    pause
    exit /b 1
)
echo.
echo Installation complétée!
