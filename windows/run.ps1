# Open the app in the default browser (no install needed).
$app = Join-Path (Split-Path $PSScriptRoot -Parent) 'index.html'
Start-Process $app
