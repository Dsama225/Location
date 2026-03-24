@echo off
echo Nettoyage du cache Metro/Expo...

if exist "node_modules\.cache" (
    rmdir /s /q "node_modules\.cache"
    echo Cache Metro supprime
)

if exist ".expo" (
    rmdir /s /q ".expo"
    echo Cache Expo supprime
)

echo.
echo Cache nettoye avec succes!
echo Redemarrez le serveur avec: npm run dev:clear
pause
