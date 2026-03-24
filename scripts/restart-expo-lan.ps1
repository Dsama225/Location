# Script pour arreter et redemarrer Expo en mode LAN

Write-Host "Arret du serveur Expo actuel..." -ForegroundColor Yellow

# Trouver et arreter le processus Expo sur le port 8081
$portConnection = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue
if ($portConnection) {
    $processId = $portConnection.OwningProcess | Select-Object -First 1 -Unique
    if ($processId) {
        Write-Host "Arret du processus PID: $processId" -ForegroundColor Yellow
        Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 3
        Write-Host "Processus arrete" -ForegroundColor Green
    }
} else {
    Write-Host "Aucun processus trouve sur le port 8081" -ForegroundColor Green
}

# Attendre que le port soit libere
Write-Host "Attente de la liberation du port..." -ForegroundColor Cyan
$maxWait = 10
$waited = 0
while ($waited -lt $maxWait) {
    $stillInUse = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue
    if (-not $stillInUse) {
        break
    }
    Start-Sleep -Seconds 1
    $waited++
    Write-Host "." -NoNewline
}
Write-Host ""

# Obtenir l'IP locale
$ipAddress = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
    $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" 
} | Select-Object -First 1).IPAddress

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Demarrage d'Expo en mode LAN" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
if ($ipAddress) {
    Write-Host "IP locale: $ipAddress" -ForegroundColor Green
    Write-Host "URL pour votre appareil: exp://$ipAddress`:8081" -ForegroundColor Cyan
}
Write-Host ""
Write-Host "Appuyez sur Ctrl+C pour arreter" -ForegroundColor Yellow
Write-Host ""

# Changer vers le repertoire du projet
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptPath
Set-Location $projectRoot

# Demarrer Expo en mode LAN
$env:EXPO_NO_TELEMETRY = "1"
npx expo start --lan
