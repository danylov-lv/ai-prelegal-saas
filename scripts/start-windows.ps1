# Build and start the Prelegal container. Backend available at http://localhost:8000
$ErrorActionPreference = "Stop"

$image = "prelegal:latest"
$container = "prelegal"
$root = Split-Path -Parent $PSScriptRoot

docker build -t $image $root
docker rm -f $container 2>$null | Out-Null
docker run -d --name $container -p 8000:8000 $image

Write-Host "Prelegal is running at http://localhost:8000"
