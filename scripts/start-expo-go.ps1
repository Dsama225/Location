# Script pour demarrer Expo Go (iOS et Android)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Demarrage pour Expo Go" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Obtenir l'IP locale
$ipAddress = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
    $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" 
} | Select-Object -First 1).IPAddress

if ($ipAddress) {
    Write-Host "IP locale detectee: $ipAddress" -ForegroundColor Green
    Write-Host ""
    Write-Host "URL pour Expo Go:" -ForegroundColor Cyan
    Write-Host "  exp://${ipAddress}:8081" -ForegroundColor Yellow
    Write-Host ""
} else {
    Write-Host "Impossible de detecter l'IP locale" -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "Instructions:" -ForegroundColor Cyan
Write-Host "1. Assurez-vous que le Backend API est demarre (port 3002)" -ForegroundColor White
Write-Host "2. Sur votre telephone (iOS/Android):" -ForegroundColor White
Write-Host "   - Ouvrir Expo Go" -ForegroundColor White
Write-Host "   - Scanner le QR code OU" -ForegroundColor White
Write-Host "   - Entrer: exp://${ipAddress}:8081" -ForegroundColor Yellow
Write-Host ""
Write-Host "Appuyez sur Ctrl+C pour arreter" -ForegroundColor Gray
Write-Host ""

# Changer vers le repertoire du projet
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptPath
Set-Location $projectRoot

# Demarrer Expo en mode LAN
$env:EXPO_NO_TELEMETRY = "1"
npx expo start --lan
