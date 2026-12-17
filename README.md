# API de bodega

Servicio REST para registrar productos, consultar existencias, modificar datos y dar de baja productos sin perder sus registros. Incluye categorías y productos ficticios para una demostración local.

## Requisitos

- Docker Desktop con contenedores Linux o Docker Engine con Docker Compose v2.24.4 o posterior.
- Git para obtener el proyecto y PowerShell 7.2 o posterior (`pwsh`) para los ejemplos y las pruebas automatizadas. Windows PowerShell 5.1 no es compatible.
- Puerto local 8080 disponible para el servicio de desarrollo. Las pruebas funcionan aunque esté ocupado.

Docker instala Node.js 24, Express 5 y el cliente pg a partir de los manifiestos del proyecto. PostgreSQL 17 se ejecuta en un segundo contenedor.

## Instalación y configuración

Abrir la raíz del repositorio en PowerShell 7.2 o posterior. Comprobar la versión con `$PSVersionTable.PSVersion`. En una copia nueva, generar dos contraseñas independientes. Si el volumen procede de la versión con un solo rol, seguir primero la [migración del volumen](docs/despliegue.md).

```powershell
if (-not (Test-Path .env)) {
    $admin = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    $app = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    (Get-Content .env.example) -replace '^DB_ADMIN_PASSWORD=$', "DB_ADMIN_PASSWORD=$admin" -replace '^DB_PASSWORD=$', "DB_PASSWORD=$app" |
        Set-Content -Encoding ascii .env
    Remove-Variable admin, app
}
docker compose config -q
docker compose up -d --build --wait
docker compose ps
```

La [plantilla](.env.example) define DB_HOST=db, DB_PORT=5432 y DB_NAME=bodega_gs1. El servicio db inicializa el administrador con DB_ADMIN_USER y DB_ADMIN_PASSWORD. La API recibe únicamente las credenciales de gs1_app con DB_PASSWORD. Ambas claves son obligatorias y deben ser distintas. Cambiar .env por sí solo no actualiza las contraseñas de un volumen existente.

En un volumen nuevo, PostgreSQL ejecuta [schema.sql](database/schema.sql), [seed.sql](database/seed.sql) y [role.sql](database/role.sql) una vez. Se crean tres categorías y cinco productos, cuatro activos. El volumen pertenece al proyecto Compose y es independiente de cualquier PostgreSQL instalado en el host.

## Probar la API

```powershell
$base = 'http://127.0.0.1:8080'
Invoke-RestMethod "$base/health"
Invoke-RestMethod "$base/productos"
```

La primera llamada debe devolver `status=ok` después de consultar PostgreSQL. La segunda lista los productos activos, incluidos los agotados.

| Método | Ruta | Resultado |
| --- | --- | --- |
| POST | /productos | 201, producto creado y cabecera Location |
| GET | /productos | 200, lista de activos |
| GET | /productos/{id} | 200, producto activo |
| PUT | /productos/{id} | 200, producto actualizado |
| DELETE | /productos/{id} | 204, baja lógica sin cuerpo |

El siguiente ejemplo crea una fila, la modifica y la deja inactiva. El código aleatorio evita colisiones entre ejecuciones.

```powershell
$datos = @{
    codigo = 'DEMO-' + [guid]::NewGuid().ToString('N')
    nombre = 'Caja de prueba'
    stock = 0
    id_categoria = 1
}
$json = 'application/json'
$nuevo = Invoke-RestMethod "$base/productos" -Method Post -ContentType $json -Body ($datos | ConvertTo-Json)
$url = "$base/productos/$($nuevo.id_producto)"
Invoke-RestMethod $url
$datos.stock = 12
Invoke-RestMethod $url -Method Put -ContentType $json -Body ($datos | ConvertTo-Json)
Invoke-RestMethod $url -Method Delete
```

POST y PUT requieren los cuatro campos. Un cuerpo inválido devuelve 400, un producto ausente o inactivo devuelve 404, un código duplicado devuelve 409 y una categoría inexistente devuelve 422.

## Pruebas y operación

```powershell
pwsh -NoProfile -File ./tests/productos.ps1
```

El script funciona sin .env. Crea un proyecto temporal sin puertos publicados con base bodega_test y claves efímeras. Comprueba 34 respuestas HTTP, los permisos del rol y la fila desactivada en PostgreSQL. Al terminar elimina los recursos de prueba. Consultar la [evidencia detallada](docs/pruebas-productos.md).

Para revisar registros y detener el entorno de desarrollo conservando los datos, ejecutar los siguientes comandos.

```powershell
docker compose logs --tail 50 api db
docker compose down
```

## Decisiones y documentación

- El [modelo ER](docs/modelo-er.md) y el [diccionario](docs/diccionario-datos.md) describen la relación obligatoria de cada producto con su categoría. PostgreSQL protege la unicidad incluso con solicitudes simultáneas.
- Las [rutas](src/productos.js) usan parámetros SQL. La baja conserva el código y las existencias. El [servidor](src/server.js) centraliza las respuestas de error.
- Las [consultas SQL](database/queries.sql) generan informes con psql. La baja requiere indicar expresamente el identificador.
- El [Dockerfile](Dockerfile) ejecuta Node sin privilegios. [Compose](compose.yml) publica únicamente la API en la interfaz local y espera a que la base acepte conexiones.
- Consultar la [guía de despliegue y diagnóstico](docs/despliegue.md) para Ubuntu y la [guía de defensa](docs/defensa.md) para Git, CI/CD, verificación y escalamiento.
