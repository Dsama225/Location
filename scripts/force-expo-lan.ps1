# Script pour forcer Expo en mode LAN et resoudre les problemes de connexion

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Configuration forcee d'Expo en mode LAN" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Arreter tous les processus Expo/Node sur les ports 8081 et 3002
Write-Host "1. Arret des processus existants..." -ForegroundColor Yellow

$port8081 = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue
if ($port8081) {
    $processId8081 = $port8081.OwningProcess | Select-Object -First 1 -Unique
    Write-Host "   Arret du processus Expo (PID: $processId8081)" -ForegroundColor Yellow
    Stop-Process -Id $processId8081 -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 3
}

$port3002 = Get-NetTCPConnection -LocalPort 3002 -ErrorAction SilentlyContinue
if ($port3002) {
    $processId3002 = $port3002.OwningProcess | Select-Object -First 1 -Unique
    Write-Host "   Arret du processus Backend API (PID: $processId3002)" -ForegroundColor Yellow
    Stop-Process -Id $processId3002 -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

Write-Host "   Processus arretes" -ForegroundColor Green
Write-Host ""

# 2. Nettoyer le cache Expo
Write-Host "2. Nettoyage du cache Expo..." -ForegroundColor Yellow
$expoCache = Join-Path $PSScriptRoot "..\.expo"
if (Test-Path $expoCache) {
    Remove-Item -Path $expoCache -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "   Cache Expo nettoye" -ForegroundColor Green
} else {
    Write-Host "   Aucun cache a nettoyer" -ForegroundColor Gray
}
Write-Host ""

# 3. Creer/Modifier le fichier de configuration Expo
Write-Host "3. Configuration d'Expo en mode LAN..." -ForegroundColor Yellow
$expoSettingsPath = Join-Path $PSScriptRoot "..\.expo\settings.json"
$expoDir = Split-Path $expoSettingsPath -Parent

if (-not (Test-Path $expoDir)) {
    New-Item -ItemType Directory -Path $expoDir -Force | Out-Null
}

$expoSettings = @{
    hostType = "lan"
    lanType = "ip"
    dev = $true
    minify = $false
    urlRandomness = $null
    https = $false
    scheme = $null
    devClient = $false
} | ConvertTo-Json

Set-Content -Path $expoSettingsPath -Value $expoSettings -Force
Write-Host "   Configuration Expo mise a jour" -ForegroundColor Green
Write-Host ""

# 4. Obtenir l'IP locale
Write-Host "4. Configuration reseau:" -ForegroundColor Yellow
$ipAddress = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
    $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" 
} | Select-Object -First 1).IPAddress

if ($ipAddress) {
    Write-Host "   IP locale: $ipAddress" -ForegroundColor Green
    Write-Host "   URL Expo: exp://${ipAddress}:8081" -ForegroundColor Cyan
    Write-Host "   URL HTTP: http://${ipAddress}:8081" -ForegroundColor Cyan
} else {
    Write-Host "   Impossible de detecter l'IP locale" -ForegroundColor Red
    exit 1
}
Write-Host ""

# 5. Verifier le pare-feu
Write-Host "5. Verification du pare-feu..." -ForegroundColor Yellow
$firewallRule = Get-NetFirewallRule -DisplayName "Expo Metro Bundler Port 8081" -ErrorAction SilentlyContinue
if (-not $firewallRule) {
    Write-Host "   ATTENTION: Regle de pare-feu non trouvee" -ForegroundColor Yellow
    Write-Host "   Vous devrez peut-etre configurer le pare-feu manuellement" -ForegroundColor Yellow
    Write-Host "   Port a autoriser: 8081 (TCP)" -ForegroundColor Yellow
} else {
    Write-Host "   Regle de pare-feu configuree" -ForegroundColor Green
}
Write-Host ""

# 6. Instructions finales
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Configuration terminee!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Prochaines etapes:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Demarrer le Backend API (Terminal 1):" -ForegroundColor White
Write-Host "   cd backend-api" -ForegroundColor Cyan
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Demarrer Expo en mode LAN (Terminal 2):" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host "   OU" -ForegroundColor Gray
Write-Host "   npx expo start --lan --host lan" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. Sur votre iPhone:" -ForegroundColor White
Write-Host "   - Ouvrir Expo Go" -ForegroundColor Cyan
Write-Host "   - Scanner le QR code OU" -ForegroundColor Cyan
Write-Host "   - Entrer: exp://${ipAddress}:8081" -ForegroundColor Cyan
Write-Host ""
Write-Host "Si le probleme persiste:" -ForegroundColor Yellow
Write-Host "   - Verifier que l'iPhone et l'ordinateur sont sur le meme WiFi" -ForegroundColor White
Write-Host "   - Essayer le mode tunnel: npm run dev:tunnel" -ForegroundColor White
Write-Host "   - Configurer le pare-feu Windows pour le port 8081" -ForegroundColor White
Write-Host ""
