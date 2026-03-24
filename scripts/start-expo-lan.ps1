# Script PowerShell pour démarrer Expo en mode LAN avec vérifications préalables

Write-Host "🚀 Démarrage d'Expo en mode LAN..." -ForegroundColor Cyan

# Vérifier si Node.js est installé
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js détecté: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js n'est pas installé ou n'est pas dans le PATH" -ForegroundColor Red
    exit 1
}

# Vérifier si Expo CLI est installé
try {
    $expoVersion = npx expo --version 2>&1
    Write-Host "✅ Expo CLI détecté: $expoVersion" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Expo CLI non trouvé, installation..." -ForegroundColor Yellow
    npm install -g expo-cli
}

# Vérifier le port 8081
$portInUse = Get-NetTCPConnection -LocalPort 8081 -ErrorAction SilentlyContinue

if ($portInUse) {
    Write-Host "⚠️  Le port 8081 est déjà utilisé" -ForegroundColor Yellow
    Write-Host "💡 Arrêtez le processus existant ou utilisez un autre port" -ForegroundColor Yellow
    Write-Host "   Pour arrêter: Ctrl+C dans le terminal où Expo tourne" -ForegroundColor Yellow
    Write-Host ""
    $continue = Read-Host "Continuer quand même? (O/N)"
    if ($continue -ne "O" -and $continue -ne "o") {
        exit 0
    }
}

# Obtenir l'IP locale
$ipAddress = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { 
    $_.IPAddress -like "192.168.*" -or $_.IPAddress -like "10.*" 
} | Select-Object -First 1).IPAddress

if ($ipAddress) {
    Write-Host "`n🌐 Votre adresse IP locale: $ipAddress" -ForegroundColor Green
    Write-Host "📱 URL pour votre appareil: http://$ipAddress`:8081" -ForegroundColor Cyan
} else {
    Write-Host "`n⚠️  Impossible de détecter l'IP locale" -ForegroundColor Yellow
}

Write-Host "`n🚀 Démarrage d'Expo en mode LAN..." -ForegroundColor Cyan
Write-Host "   (Appuyez sur Ctrl+C pour arrêter)`n" -ForegroundColor Gray

# Démarrer Expo en mode LAN
$env:EXPO_NO_TELEMETRY = "1"
npx expo start --lan
