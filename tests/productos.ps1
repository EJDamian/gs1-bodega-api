# Ejecutar desde la raíz con PowerShell 7 y Docker Compose.
# El proyecto aleatorio tiene su propio volumen y no publica puertos.
$ErrorActionPreference = 'Stop'
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$project = 'gs1test' + [guid]::NewGuid().ToString('N')
$composeArgs = @('-p', $project, '-f', "$PSScriptRoot/../compose.yml", '-f', "$PSScriptRoot/compose.test.yml")
try {
    docker compose @composeArgs up -d --build --wait --wait-timeout 90
    if ($LASTEXITCODE) { throw 'No se pudo iniciar el proyecto de prueba' }
    Get-Content -Raw -Encoding UTF8 "$PSScriptRoot/productos.mjs" |
        docker compose @composeArgs exec -T api node --input-type=module
    if ($LASTEXITCODE) { throw 'Fallaron las pruebas de productos' }
} finally {
    docker compose @composeArgs down -v --rmi local
    if ($LASTEXITCODE) { throw "Revisar limpieza del proyecto $project" }
}
