@echo off
:: Ouvre le port 3002 dans le pare-feu Windows pour que l'app (iPhone/Android) puisse joindre le backend.
:: Clic droit sur ce fichier > Executer en tant qu'administrateur
netsh advfirewall firewall add rule name="Backend API Next Location (3002)" dir=in action=allow protocol=TCP localport=3002
if %errorlevel% equ 0 (
  echo OK : Port 3002 autorise. Redemarrez l'app et reessayez.
) else (
  echo Erreur : executez ce script en tant qu'administrateur (clic droit ^> Executer en tant qu'administrateur).
)
pause
