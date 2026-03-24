@echo off
REM Script batch pour demarrer Expo sur Windows avec clear et LAN

echo ========================================
echo Demarrage d'Expo pour Expo Go
echo ========================================
echo.

REM Obtenir l'IP locale
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    set IP=%%a
    set IP=!IP:~1!
    goto :found
)
:found

if defined IP (
    echo IP locale detectee: %IP%
    echo.
    echo URL pour Expo Go: exp://%IP%:8081
    echo.
) else (
    echo Impossible de detecter l'IP locale
    echo.
)

echo Demarrage d'Expo avec --clear --lan...
echo Appuyez sur Ctrl+C pour arreter
echo.

npx expo start --clear --lan
