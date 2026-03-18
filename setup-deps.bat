@echo off
cd /d "%~dp0backend"
echo Installing backend dependencies...
call npm install
if errorlevel 1 (
    echo Backend installation failed!
    pause
    exit /b 1
)

cd /d "%~dp0frontend"
echo Installing frontend dependencies...
call npm install
if errorlevel 1 (
    echo Frontend installation failed!
    pause
    exit /b 1
)

cd /d "%~dp0"
echo All dependencies installed successfully!
echo.
echo You can now run: npm run dev
pause
