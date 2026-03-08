@echo off
echo Stopping all ArtChain services...
taskkill /F /IM node.exe 2>nul
echo Done! All node processes stopped.
pause
