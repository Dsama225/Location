# Script pour corriger l'erreur Worklets (mismatch JS/Native)
Write-Host "Nettoyage complet pour corriger l'erreur Worklets..." -ForegroundColor Cyan

# 1. Nettoyer les caches
Write-Host "`n1. Nettoyage des caches..." -ForegroundColor Yellow
if (Test-Path ".expo") { 
    Remove-Item -Recurse -Force ".expo"
    Write-Host "  .expo supprime" 
}
if (Test-Path "node_modules\.cache") { 
    Remove-Item -Recurse -Force "node_modules\.cache"
    Write-Host "  node_modules/.cache supprime" 
}
if (Test-Path ".metro") { 
    Remove-Item -Recurse -Force ".metro"
    Write-Host "  .metro supprime" 
}

# 2. Vérifier babel.config.js
Write-Host "`n2. Verification de babel.config.js..." -ForegroundColor Yellow
if (Test-Path "babel.config.js") {
    $babelContent = Get-Content "babel.config.js" -Raw
    if ($babelContent -match "react-native-reanimated/plugin") {
        Write-Host "  babel.config.js OK" -ForegroundColor Green
    }
}

Write-Host "`n3. Prochaines etapes:" -ForegroundColor Yellow
Write-Host "  Pour iOS: npx expo prebuild --clean --platform ios" -ForegroundColor Cyan
Write-Host "  Pour Android: npx expo prebuild --clean --platform android" -ForegroundColor Cyan
Write-Host "`nNettoyage termine!" -ForegroundColor Green
