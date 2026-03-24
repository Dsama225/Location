# Script PowerShell pour nettoyer le cache Metro/Expo
# Usage: .\scripts\clean-cache.ps1

Write-Host "Nettoyage du cache Metro/Expo..." -ForegroundColor Yellow

# Supprimer le cache Metro
if (Test-Path "node_modules\.cache") {
    Remove-Item -Recurse -Force "node_modules\.cache"
    Write-Host "Cache Metro supprime" -ForegroundColor Green
}

# Supprimer le cache Expo
if (Test-Path ".expo") {
    Remove-Item -Recurse -Force ".expo"
    Write-Host "Cache Expo supprime" -ForegroundColor Green
}

# Supprimer les watchman watches (si watchman est installé)
try {
    watchman watch-del-all 2>$null
    Write-Host "Watchman watches supprimees" -ForegroundColor Green
} catch {
    Write-Host "Watchman non installe, ignore" -ForegroundColor Yellow
}

Write-Host "`nCache nettoye avec succes!" -ForegroundColor Green
Write-Host "Redémarrez le serveur avec: npm run dev:clear" -ForegroundColor Cyan
