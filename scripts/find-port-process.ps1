# Script pour trouver quel processus utilise un port spécifique
param(
    [Parameter(Mandatory=$true)]
    [int]$Port
)

Write-Host "=== Recherche des processus utilisant le port $Port ===" -ForegroundColor Cyan

# Obtenir les connexions sur le port
$connections = netstat -ano | findstr ":$Port"

if (-not $connections) {
    Write-Host "Aucun processus n'utilise le port $Port" -ForegroundColor Green
    exit
}

$processIds = @()

foreach ($line in $connections) {
    if ($line -match "LISTENING\s+(\d+)") {
        $processId = $matches[1]
        if ($processIds -notcontains $processId) {
            $processIds += $processId
        }
    }
}

Write-Host "`nProcessus trouvés :" -ForegroundColor Yellow
foreach ($processId in $processIds) {
    $proc = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($proc) {
        Write-Host "`n  PID: $processId" -ForegroundColor White
        Write-Host "  Nom: $($proc.ProcessName)" -ForegroundColor White
        Write-Host "  Chemin: $($proc.Path)" -ForegroundColor Gray
        Write-Host "  Démarrage: $($proc.StartTime)" -ForegroundColor Gray
    } else {
        Write-Host "`n  PID: $processId - Processus introuvable (peut-être terminé)" -ForegroundColor Red
    }
}

Write-Host "`n=== Pour arrêter un processus ===" -ForegroundColor Cyan
Write-Host "Utilisez: .\scripts\kill-process.ps1 -ProcessId <PID>" -ForegroundColor Yellow
Write-Host "OU: .\scripts\kill-process.ps1 -Port $Port" -ForegroundColor Yellow
Write-Host "Exemple: .\scripts\kill-process.ps1 -ProcessId $($processIds[0])" -ForegroundColor Yellow
