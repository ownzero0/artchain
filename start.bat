@echo off
echo Starting ArtChain...

:: Kill any process already using port 8545
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8545 " ^| findstr "LISTENING" 2^>nul') do taskkill /F /PID %%a >nul 2>&1

start "Hardhat" cmd /k "cd /d C:\Users\mazti\Downloads\ArtChain && npx hardhat node"
timeout /t 4 /nobreak > nul

start "Backend" cmd /k "cd /d C:\Users\mazti\Downloads\ArtChain\ArtChain && node server.js"
timeout /t 3 /nobreak > nul

start "Frontend" cmd /k "cd /d C:\Users\mazti\Downloads\ArtChain\frontend && npm start"

echo.
echo All services launched in separate windows:
echo   Hardhat  -^> http://localhost:8545
echo   Backend  -^> http://localhost:5000
echo   Frontend -^> http://localhost:3000
echo.
pause
