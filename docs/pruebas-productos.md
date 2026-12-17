# Sección 6 · Pruebas de la API de productos

Desde la raíz del proyecto, con PowerShell 7.2 o posterior y Docker Compose, ejecutar:

```powershell
pwsh -NoProfile -File ./tests/productos.ps1
```

El script crea un proyecto Compose con nombre aleatorio y datos de prueba nuevos. Ejecuta solicitudes HTTP con fetch desde el contenedor api contra el puerto interno 3000. Imprime cada respuesta, verifica el contenido y consulta directamente PostgreSQL para comprobar la baja. Al terminar retira los recursos temporales, incluido su volumen.

El archivo `tests/compose.test.yml` elimina la publicación de puertos solo para las pruebas. La API de desarrollo puede seguir usando el puerto 8080 durante la ejecución. El script usa .env.example en lugar de .env, fija db:5432 y bodega_test, genera dos contraseñas temporales y restaura las variables al terminar.

La prueba comprueba que gs1_test_admin sea dueño de la base y que gs1_app no tenga privilegios de superusuario, creación de bases ni creación de roles. PostgreSQL rechazó con SQLSTATE 42501 cinco operaciones del usuario de la API: borrar productos, modificar su identificador, insertar categorías, crear tablas en public y truncar producto.

## Evidencia de ejecución

Se verificaron 34 respuestas HTTP. La tabla resume el recorrido del producto creado en la prueba.

| Solicitud | HTTP | Resultado observado |
| --- | --- | --- |
| GET /productos | 200 | Cuatro activos, incluido PAP-002 con stock cero |
| POST /productos | 201 | ID 6 y cabecera Location con /productos/6 |
| GET /productos/6 | 200 | PR-006, Caja d'Ámbar, stock 0, categoría 1 |
| GET /productos | 200 | Cinco activos |
| PUT /productos/6 | 200 | PR-007, Caja nueva, stock 12, categoría 2 |
| GET /productos/6 | 200 | Se confirmó la modificación |
| DELETE /productos/6 | 204 | Respuesta sin cuerpo |
| GET /productos/6 | 404 | Producto inactivo |
| GET /productos | 200 | Los cuatro activos iniciales |

### Cuerpos JSON usados

POST y PUT requieren los cuatro campos. PUT reemplaza los datos editables. El servidor controla el identificador y el estado.

```json
{"codigo":"PR-006","nombre":"Caja d'Ámbar","stock":0,"id_categoria":1}
```

```json
{"codigo":"PR-007","nombre":"Caja nueva","stock":12,"id_categoria":2}
```

### Verificación directa tras la baja

La consulta parametrizada `SELECT * FROM producto WHERE id_producto = $1` con el valor 6 devolvió una fila.

```json
{"id_producto":6,"codigo":"PR-007","nombre":"Caja nueva","stock":12,"activo":false,"id_categoria":2}
```

### Errores esperados

- 400 para JSON inválido, campos faltantes o no admitidos, textos vacíos o demasiado largos, identificador inválido y stock negativo, fraccionario, textual o fuera de rango.
- 404 para un producto inexistente o inactivo, incluso al repetir la baja.
- 409 para códigos duplicados, incluidos los de productos inactivos.
- 415 para texto sin el tipo de contenido application/json.
- 422 para una categoría inexistente.

Tras rechazar las modificaciones inválidas, la consulta individual devolvió los datos del alta sin cambios.
