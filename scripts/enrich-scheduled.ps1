# Wrapper agendado pra rodar enrich-package-quantity-from-off.mjs.
# Carrega .env.local, roda o node, loga em scripts/_enrich-logs/<timestamp>.log.

$ErrorActionPreference = "Continue"
$projectDir = "C:\Antigravity\apexy"
Set-Location $projectDir

# Carrega .env.local
$envFile = Join-Path $projectDir ".env.local"
if (Test-Path $envFile) {
  Get-Content $envFile | ForEach-Object {
    if ($_ -match '^([^=#]+)=(.*)$') {
      $key = $matches[1].Trim()
      $val = $matches[2].Trim().Trim('"').Trim("'")
      Set-Item -Path "Env:$key" -Value $val
    }
  }
}

# Log dir
$logDir = Join-Path $projectDir "scripts\_enrich-logs"
if (!(Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir | Out-Null }
$ts = Get-Date -Format "yyyy-MM-dd_HHmmss"
$logFile = Join-Path $logDir "$ts.log"

"=== Enrich scheduled run @ $ts ===" | Out-File -FilePath $logFile -Encoding utf8
node "$projectDir\scripts\enrich-package-quantity-from-off.mjs" 2>&1 | Tee-Object -FilePath $logFile -Append
"=== Done @ $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') ===" | Out-File -FilePath $logFile -Encoding utf8 -Append
