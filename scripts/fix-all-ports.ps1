# Script pour resoudre tous les problemes de ports (3002 et 8081)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Resolution des problemes de ports" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Verifier et liberer le port 3002 (Backend API)
Write-Host "1. Verification du port 3002 (Backend API)..." -ForegroundColor Yellow
$port3002 = Get-NetTCPConnection -LocalPort 3002 -ErrorAction SilentlyContinue
if ($port3002) {
    $processId3002 = $port3002.OwningProcess | Select-Object -First 1 -Unique
    Write-Host "   Port 3002 utilise par le processus PID: $processId3002" -ForegroundColor Yellow
    Write-Host "   Arret du processus..." -ForegroundColor Yellow
    Stop-Process -Id $processId3002 -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "   Port 3002 libere" -ForegroundColor Green
} else {
    Write-Host "   Port 3002 disponible" -ForegroundColor Green
}

Write-Host ""

# 2. Verifier et liberer le port 8081 (Expo)
Write-Host "2. Verification du port 8081 (Expo Metro Bundler)..." -ForegroundColor Yellow
$port8081 = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue
if ($port8081) {
    $processId8081 = $port8081.OwningProcess | Select-Object -First 1 -Unique
    Write-Host "   Port 8081 utilise par le processus PID: $processId8081" -ForegroundColor Yellow
    Write-Host "   Arret du processus..." -ForegroundColor Yellow
    Stop-Process -Id $processId8081 -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "   Port 8081 libere" -ForegroundColor Green
} else {
    Write-Host "   Port 8081 disponible" -ForegroundColor Green
}

Write-Host ""

# 3. Verifier les regles de pare-feu
Write-Host "3. Verification du pare-feu Windows..." -ForegroundColor Yellow
$firewallRule8081 = Get-NetFirewallRule -DisplayName "Expo Metro Bundler Port 8081" -ErrorAction SilentlyContinue
if (-not $firewallRule8081) {
    Write-Host "   Creation de la regle pour le port 8081..." -ForegroundColor Yellow
    try {
        New-NetFirewallRule -DisplayName "Expo Metro Bundler Port 8081" `
            -Direction Inbound `
            -LocalPort 8081 `
            -Protocol TCP `
            -Action Allow `
            -Profile Any | Out-Null
        Write-Host "   Regle de pare-feu creee pour le port 8081" -ForegroundColor Green
    } catch {
        Write-Host "   Erreur: $_" -ForegroundColor Red
        Write-Host "   Vous devrez peut-etre executer ce script en tant qu'administrateur" -ForegroundColor Yellow
    }
} else {
    Write-Host "   Regle de pare-feu deja configuree pour le port 8081" -ForegroundColor Green
}

$firewallRule3002 = Get-NetFirewallRule -DisplayName "Backend API Port 3002" -ErrorAction SilentlyContinue
if (-not $firewallRule3002) {
    Write-Host "   Creation de la regle pour le port 3002..." -ForegroundColor Yellow
    try {
        New-NetFirewallRule -DisplayName "Backend API Port 3002" `
            -Direction Inbound `
            -LocalPort 3002 `
            -Protocol TCP `
            -Action Allow `
            -Profile Any | Out-Null
        Write-Host "   Regle de pare-feu creee pour le port 3002" -ForegroundColor Green
    } catch {
        Write-Host "   Erreur: $_" -ForegroundColor Red
    }
} else {
    Write-Host "   Regle de pare-feu deja configuree pour le port 3002" -ForegroundColor Green
}

Write-Host ""

# 4. Afficher l'IP locale
Write-Host "4. Configuration reseau:" -ForegroundColor Yellow
$ipAddress = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
    $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" 
} | Select-Object -First 1).IPAddress

if ($ipAddress) {
    Write-Host "   IP locale: $ipAddress" -ForegroundColor Green
    Write-Host "   URL Backend API: http://${ipAddress}:3002" -ForegroundColor Cyan
    Write-Host "   URL Expo: exp://${ipAddress}:8081" -ForegroundColor Cyan
} else {
    Write-Host "   Impossible de detecter l'IP locale" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Resolution terminee!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Prochaines etapes:" -ForegroundColor Yellow
Write-Host "1. Demarrer le Backend API:" -ForegroundColor White
Write-Host "   cd backend-api" -ForegroundColor Cyan
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Demarrer Expo en mode LAN:" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host ""
