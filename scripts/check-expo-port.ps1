# Script PowerShell pour verifier et configurer le port Expo
# Ce script verifie si le port 8081 est disponible et configure le pare-feu si necessaire

Write-Host "Verification du port Expo (8081)..." -ForegroundColor Cyan

# Verifier si le port est utilise
$portInUse = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue

if ($portInUse) {
    Write-Host "Le port 8081 est deja utilise par le processus PID: $($portInUse.OwningProcess)" -ForegroundColor Yellow
    
    # Demander a l'utilisateur s'il veut arreter le processus
    $response = Read-Host "Voulez-vous arreter ce processus? (O/N)"
    if ($response -eq "O" -or $response -eq "o") {
        $processId = $portInUse.OwningProcess | Select-Object -First 1
        Stop-Process -Id $processId -Force
        Write-Host "Processus arrete" -ForegroundColor Green
        Start-Sleep -Seconds 2
    }
} else {
    Write-Host "Le port 8081 est disponible" -ForegroundColor Green
}

# Verifier la regle de pare-feu pour le port 8081
Write-Host ""
Write-Host "Verification du pare-feu Windows..." -ForegroundColor Cyan

$firewallRule = Get-NetFirewallRule -DisplayName "Expo Metro Bundler Port 8081" -ErrorAction SilentlyContinue

if (-not $firewallRule) {
    Write-Host "Regle de pare-feu non trouvee. Creation de la regle..." -ForegroundColor Yellow
    
    try {
        New-NetFirewallRule -DisplayName "Expo Metro Bundler Port 8081" `
            -Direction Inbound `
            -LocalPort 8081 `
            -Protocol TCP `
            -Action Allow `
            -Profile Any | Out-Null
        
        Write-Host "Regle de pare-feu creee avec succes" -ForegroundColor Green
    } catch {
        Write-Host "Erreur lors de la creation de la regle de pare-feu: $_" -ForegroundColor Red
        Write-Host "Vous devrez peut-etre executer ce script en tant qu'administrateur" -ForegroundColor Yellow
    }
} else {
    Write-Host "Regle de pare-feu deja configuree" -ForegroundColor Green
}

# Afficher l'IP locale
Write-Host ""
Write-Host "Votre adresse IP locale:" -ForegroundColor Cyan
$ipAddress = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" } | Select-Object -First 1).IPAddress
if ($ipAddress) {
    Write-Host "   $ipAddress" -ForegroundColor Green
    Write-Host ""
    Write-Host "URL pour votre appareil iOS/Android:" -ForegroundColor Cyan
    $url = "http://${ipAddress}:8081"
    Write-Host "   $url" -ForegroundColor Green
} else {
    Write-Host "   Impossible de detecter l'IP locale" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Verification terminee!" -ForegroundColor Green
Write-Host ""
Write-Host "Pour demarrer Expo en mode LAN, utilisez: npm run dev" -ForegroundColor Cyan
