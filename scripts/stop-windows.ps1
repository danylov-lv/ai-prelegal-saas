# Stop and remove the Prelegal container.
$ErrorActionPreference = "Stop"

$container = "prelegal"

docker rm -f $container 2>$null | Out-Null
Write-Host "Prelegal stopped"
