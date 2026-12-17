#Requires -Version 7.2
# Ejecutar desde la raíz con pwsh y Docker Compose.
# El proyecto aleatorio tiene su propio volumen y no publica puertos.
$ErrorActionPreference = 'Stop'
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$project = 'gs1test' + [guid]::NewGuid().ToString('N')
$composeArgs = @('-p', $project, '--env-file', "$PSScriptRoot/../.env.example",
    '-f', "$PSScriptRoot/../compose.yml", '-f', "$PSScriptRoot/compose.test.yml")
$testEnv = @{
    DB_HOST = 'db'
    DB_PORT = '5432'
    DB_NAME = 'bodega_test'
    DB_ADMIN_USER = 'gs1_test_admin'
    DB_ADMIN_PASSWORD = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    DB_PASSWORD = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
}
$previous = @{}
try {
    foreach ($key in $testEnv.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key)
        [Environment]::SetEnvironmentVariable($key, $testEnv[$key])
    }
    docker compose @composeArgs up -d --build --wait --wait-timeout 90
    if ($LASTEXITCODE) { throw 'No se pudo iniciar el proyecto de prueba' }
    Get-Content -Raw -Encoding UTF8 "$PSScriptRoot/productos.mjs" |
        docker compose @composeArgs exec -T api node --input-type=module
    if ($LASTEXITCODE) { throw 'Fallaron las pruebas de productos' }
} finally {
    try {
        docker compose @composeArgs down -v --rmi local
        if ($LASTEXITCODE) { throw "Revisar limpieza del proyecto $project" }
    } finally {
        foreach ($key in $previous.Keys) {
            [Environment]::SetEnvironmentVariable($key, $previous[$key])
        }
    }
}
