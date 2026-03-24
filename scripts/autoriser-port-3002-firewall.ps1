# Ouvre le port 3002 dans le pare-feu Windows pour que l'app (iPhone/Android) puisse joindre le backend.
# Execution : Clic droit > Executer avec PowerShell (ou en tant qu'administrateur si demande)

$ruleName = "Backend API Next Location (3002)"
$existing = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
if ($existing) {
  Write-Host "La regle existe deja. Suppression puis recreation..."
  Remove-NetFirewallRule -DisplayName $ruleName
}
New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -Protocol TCP -LocalPort 3002 -Action Allow | Out-Null
Write-Host "OK : Port 3002 autorise. Redemarrez l'app et reessayez." -ForegroundColor Green
