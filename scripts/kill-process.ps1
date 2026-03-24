# Script PowerShell pour arrêter un processus de manière sécurisée
# Usage: .\scripts\kill-process.ps1 -ProcessId <PID>
# Usage: .\scripts\kill-process.ps1 -Port <PORT>

param(
    [Parameter(ParameterSetName="ByPID")]
    [int]$ProcessId,
    
    [Parameter(ParameterSetName="ByPort")]
    [int]$Port
)

function Kill-ProcessSafely {
    param([int]$ProcessId)
    
    # Vérifier si le processus existe
    $process = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
    
    if ($process) {
        Write-Host "Arret du processus PID $ProcessId ($($process.ProcessName))..." -ForegroundColor Yellow
        try {
            Stop-Process -Id $ProcessId -Force -ErrorAction Stop
            Write-Host "[OK] Processus $ProcessId arrete avec succes" -ForegroundColor Green
            return $true
        } catch {
            Write-Host "[ERREUR] Erreur lors de l'arret du processus $ProcessId : $($_.Exception.Message)" -ForegroundColor Red
            return $false
        }
    } else {
        Write-Host "[INFO] Le processus $ProcessId n'existe pas ou a deja ete arrete" -ForegroundColor Yellow
        return $false
    }
}

# Si un port est spécifié, trouver les processus qui l'utilisent
if ($Port) {
    Write-Host "=== Recherche des processus utilisant le port $Port ===" -ForegroundColor Cyan
    
    $connections = netstat -ano | findstr ":$Port"
    
    if (-not $connections) {
        Write-Host "Aucun processus n'utilise le port $Port" -ForegroundColor Green
        exit 0
    }
    
    $processIds = @()
    
    foreach ($line in $connections) {
        if ($line -match "LISTENING\s+(\d+)") {
            $procId = [int]$matches[1]
            if ($processIds -notcontains $procId) {
                $processIds += $procId
            }
        }
    }
    
    if ($processIds.Count -eq 0) {
        Write-Host "Aucun processus trouvé sur le port $Port" -ForegroundColor Yellow
        exit 0
    }
    
    Write-Host "`nProcessus trouvés sur le port $Port :" -ForegroundColor Yellow
    foreach ($procId in $processIds) {
        $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
        if ($proc) {
            Write-Host "  PID: $procId - $($proc.ProcessName)" -ForegroundColor White
        } else {
            Write-Host "  PID: $procId - Processus introuvable" -ForegroundColor Gray
        }
    }
    
    Write-Host "`nArret des processus..." -ForegroundColor Cyan
    $killed = 0
    foreach ($procId in $processIds) {
        if (Kill-ProcessSafely -ProcessId $procId) {
            $killed++
        }
    }
    
    Write-Host "`n=== Résumé ===" -ForegroundColor Cyan
    Write-Host "$killed processus arrêté(s) sur $($processIds.Count) trouvé(s)" -ForegroundColor $(if ($killed -eq $processIds.Count) { "Green" } else { "Yellow" })
    
} elseif ($ProcessId) {
    # Si un PID est spécifié directement
    Kill-ProcessSafely -ProcessId $ProcessId
} else {
    Write-Host "Erreur: Vous devez spécifier soit -ProcessId soit -Port" -ForegroundColor Red
    Write-Host "Usage: .\scripts\kill-process.ps1 -ProcessId <PID>" -ForegroundColor Yellow
    Write-Host "Usage: .\scripts\kill-process.ps1 -Port <PORT>" -ForegroundColor Yellow
    exit 1
}
