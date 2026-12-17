# Sección 5 · Entorno de desarrollo

## 11. Preparar Ubuntu Server 24.04 LTS

En un servidor nuevo con el repositorio Universe habilitado, un administrador revisa las actualizaciones antes de aplicarlas en una ventana de mantenimiento.

```bash
sudo apt update
apt list --upgradable
sudo apt upgrade
sudo apt install docker.io docker-compose-v2 git curl openssl
sudo systemctl enable --now docker
sudo docker compose version
sudo adduser --disabled-password --gecos "" bodega
sudo install -d -o bodega -g bodega -m 0750 /srv/gs1-bodega-api
```

Colocar los archivos del proyecto en ese directorio como usuario bodega. El usuario mantiene el código sin sudo. El administrador revisa los archivos antes de ejecutar Compose con sudo. No se necesita instalar Node ni PostgreSQL en el host. En Docker Desktop con PowerShell, ejecutar los comandos Docker sin sudo desde la raíz del proyecto.

## 12. Estado y registros del motor

```bash
sudo systemctl is-active docker
sudo systemctl status docker --no-pager
sudo journalctl -u docker --since "30 minutes ago" --no-pager
sudo docker info
```

Se espera un servicio activo y una respuesta del motor. Para seguir eventos del servicio usar `sudo journalctl -fu docker`. Los registros de api y db se consultan aparte con Compose.

## 13. Recursos y permisos

```bash
free -h
nproc
uptime
top -b -n 1 | head
df -h /srv /var/lib/docker
df -i /srv /var/lib/docker
sudo docker system df
sudo docker stats --no-stream
ls -ld /srv/gs1-bodega-api
```

Revisar memoria disponible, carga frente al número de CPU, utilización y espacio e inodos libres. El modo 0750 permite al propietario administrar el directorio y al grupo leerlo y recorrerlo. Para conceder lectura a un operador autorizado, agregarlo al grupo bodega con `sudo usermod -aG bodega nombre_operador` y renovar su sesión. Mantener los archivos compartidos en 0640 y el secreto en 0600. Los scripts SQL montados deben ser legibles por postgres dentro del contenedor. Usar 0644 para esos dos archivos de datos ficticios dentro del directorio restringido.

## 14. Imagen

Node 24 sobre Debian slim incluye el entorno de ejecución y reduce los paquetes base. Docker copia primero los manifiestos para reutilizar la instalación si solo cambia el código. npm ci instala las versiones fijadas de Express y pg con sus dependencias de ejecución. El JavaScript se ejecuta directamente. La imagen copia src y arranca con `node src/server.js` bajo el usuario node. El contexto de construcción excluye .env, Git y la evaluación.

## 15 y 16. Configurar y arrancar

En Linux, desde la raíz del proyecto como bodega, generar una contraseña local una sola vez.

```bash
umask 077
if [ ! -e .env ]; then
  admin=$(openssl rand -hex 32) && app=$(openssl rand -hex 32) &&
    sed -e "s/^DB_ADMIN_PASSWORD=$/DB_ADMIN_PASSWORD=$admin/" -e "s/^DB_PASSWORD=$/DB_PASSWORD=$app/" .env.example > .env
  unset admin app
fi
chmod 600 .env
chmod 644 database/schema.sql database/seed.sql database/role.sql
```

DB_HOST=db y DB_PORT=5432 apuntan al servicio interno. DB_NAME identifica la base. PostgreSQL usa DB_ADMIN_USER y DB_ADMIN_PASSWORD para la administración e inicializa gs1_app con DB_PASSWORD. Mantener .env fuera de Git. La rotación de claves exige actualizar el rol correspondiente en PostgreSQL y coordinar el cambio en .env.

Desde la raíz, con permisos para operar Docker, ejecutar lo siguiente.

```bash
sudo docker compose config -q
sudo docker compose up -d --build --wait
sudo docker compose ps
sudo docker compose logs --tail 50 api db
curl -i http://127.0.0.1:8080/health
sudo docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT count(*) FROM producto"'
```

La red bodega permite resolver db por nombre. Solo api publica un puerto en la interfaz local del host, del 8080 al 3000. La API espera a que PostgreSQL acepte conexiones TCP. GET /health ejecuta SELECT 1 y devuelve HTTP 200 si hay conexión o 503 si falla.

El volumen pgdata queda asociado al proyecto Compose y es independiente de gs1_pgdata. En el primer arranque con el volumen vacío se ejecutan schema.sql, seed.sql y role.sql en ese orden. Se esperan cinco productos. Para detener y retirar contenedores conservando datos, usar `sudo docker compose down` sin -v y mantener el mismo nombre de proyecto al reiniciar.

### Migración del volumen anterior con un solo rol

Solo para instalaciones previas que aún no tengan gs1_app. Conservar un respaldo y el mismo proyecto Compose. En .env renombrar DB_USER a DB_ADMIN_USER y DB_PASSWORD a DB_ADMIN_PASSWORD sin cambiar sus valores. Agregar DB_PASSWORD con una clave nueva y distinta. Conservar DB_NAME. Comprobar que no existan variables de sesión que sobrescriban el archivo.

Desde PowerShell 7.2 o posterior, ejecutar cada paso y detenerse ante cualquier error. En Linux usar sudo para Docker cuando proceda.

```powershell
docker compose config -q
docker compose up -d --wait db
docker compose exec -T db sh -c 'psql -X -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /docker-entrypoint-initdb.d/03-role.sql'
docker compose up -d --wait api
docker compose exec -T api printenv DB_USER
Invoke-RestMethod http://127.0.0.1:8080/health
```

Se espera gs1_app y estado ok. El script de permisos se ejecuta en una transacción y falla si el rol ya existe. No repetir la migración en un volumen actualizado ni eliminar el volumen.

## 17. Diagnosticar ECONNREFUSED

Dentro de api, localhost apunta al propio contenedor. Aunque db esté listo, la conexión a 127.0.0.1:5432 falla. Revisar el destino efectivo y los registros sin imprimir contraseñas.

```bash
sudo docker compose ps
sudo docker compose logs --tail 30 api db
sudo docker compose exec api printenv DB_HOST DB_PORT
sudo docker compose exec db pg_isready -h 127.0.0.1 -p 5432
```

Corregir DB_HOST a db y DB_PORT a 5432 en .env. Revisar también variables exportadas que puedan sobrescribir esos valores. Recrear solo api para que lea el entorno nuevo. La base y su volumen permanecen intactos.

```bash
sudo docker compose up -d --no-deps --force-recreate --wait api
sudo docker compose exec api getent hosts db
curl -i http://127.0.0.1:8080/health
sudo docker compose ps
```

Confirmar resolución de db, HTTP 200 y ambos servicios saludables. Si persiste el fallo, revisar la red compartida y comprobar las credenciales del volumen existente antes de cambiar la configuración.

## Evidencia de la prueba local

Se utilizó Docker Desktop con contenedores Linux y un proyecto Compose temporal. La preparación de Ubuntu se documentó sin modificar el sistema anfitrión.

| Prueba | Resultado observado |
| --- | --- |
| Inicio con volumen vacío | Ambos servicios saludables, Node v24.24.0 como usuario node (UID 1000) |
| Datos iniciales | 3 categorías, 5 productos y 4 activos |
| Acceso desde el host | HTTP 200 en 127.0.0.1:8080/health, sin puerto publicado para db |
| DB_HOST=127.0.0.1 en api | HTTP 503 y ECONNREFUSED en los registros |
| DB_HOST=db y recreación exclusiva de api | HTTP 200 |
| Persistencia | Se creó una tabla de prueba con el valor 42. Tras ejecutar down y up se recuperó el 42 y se obtuvo HTTP 200 |

Al finalizar se retiraron los contenedores, la red y el volumen del proyecto temporal. El contenedor independiente gs1-postgres siguió en ejecución.
