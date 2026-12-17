# Guía de defensa de la API

## 18. Git, revisión y CI/CD

El proyecto se entrega en un repositorio local. El siguiente flujo describe cómo integrar cambios futuros con un equipo y un remoto privado autorizado.

1. Partir de main actualizada y crear una rama por tarea, por ejemplo `git switch -c codex/validacion-stock`. Revisar el alcance con `git status --short` y `git diff`.
2. Ejecutar las pruebas. Seleccionar los archivos relacionados con `git add`, revisar `git diff --cached` y comprobar el formato con `git diff --cached --check`. Crear un commit que explique la intención del cambio.
3. Solicitar revisión con el objetivo, riesgos y evidencia. Revisar validaciones, consultas parametrizadas, cambios al esquema y posibles secretos. Corregir observaciones y repetir las pruebas antes de integrar en main.

### Pipeline propuesto

| Etapa | Comprobación o acción | Criterio para continuar |
| --- | --- | --- |
| Validación | Obtener el commit en un entorno limpio, revisar sintaxis, secretos y Compose | Sin errores ni secretos expuestos |
| Construcción | Crear la imagen con npm ci y el archivo de bloqueo | Construcción reproducible |
| Integración | Ejecutar tests/productos.ps1 con Docker, PowerShell 7.2 o posterior y credenciales efímeras | 34 respuestas correctas, baja confirmada y permisos verificados |
| Entrega | Tras la revisión, etiquetar la imagen aprobada con el identificador del commit y registrar su digest | Artefacto identificable en un registro privado |
| Despliegue | Probar en preproducción, comprobar /health y el listado, y exigir aprobación para producción | Conservar la imagen anterior para revertir si fallan las comprobaciones |

El pipeline está descrito para la defensa. No hay automatización externa ni despliegue de producción configurados. Antes de revertir una versión se debe comprobar la compatibilidad con el esquema y disponer de un respaldo si hay cambios de datos.

### Secretos y permisos

Usar .env solo en desarrollo y compartir .env.example con la contraseña vacía. Excluir secretos del contexto de construcción y evitar imprimir variables o valores resueltos por Compose. En CI, usar un gestor de secretos por entorno, credenciales temporales y permisos de lectura para las pruebas. Reservar la publicación y el despliegue a identidades autorizadas. Si se filtra una clave, revocarla, reemplazarla y comunicar el incidente.

El usuario node ejecuta la API dentro del contenedor. PostgreSQL reserva la administración para el rol que inicializa el volumen. La API utiliza gs1_app, que puede consultar ambas tablas, insertar productos y actualizar sus campos editables y el estado. Las columnas IDENTITY permiten generar identificadores sin otorgar permisos directos sobre las secuencias. La baja lógica no requiere DELETE.

## 19. Demostración y límites

1. Mostrar `docker compose ps` y consultar /health. Explicar que la API verifica la conexión con PostgreSQL mediante SELECT 1.
2. Consultar el listado inicial. Explicar por qué un producto con stock cero aparece y uno inactivo queda fuera.
3. Ejecutar el ejemplo del [README](../README.md) en una base de demostración. Mostrar cómo se conserva el identificador cuando cambia el stock.
4. Ejecutar `./tests/productos.ps1`. Mostrar el 409 ante un código duplicado, el 422 para una categoría ausente y el 204 de la baja. La última comprobación SQL confirma que la fila permanece con activo=false. Ver [resultados HTTP](pruebas-productos.md).
5. Explicar el diagnóstico de [conectividad y persistencia](despliegue.md). El servicio db se resuelve en la red interna y el volumen conserva los datos al recrear los contenedores.

Las pruebas cubren el entorno local con datos ficticios. No se probó un servidor Ubuntu independiente, carga sostenida ni recuperación desde respaldos. El servicio local carece de autenticación y autorización por usuario. Antes de exponerlo a terceros se requieren esos controles.

### Cuándo escalar

Si la base falla y el diagnóstico requiere permisos adicionales, registrar hora, versión, impacto, pasos de reproducción y errores depurados de secretos. Consultar el estado de los servicios y los registros disponibles. Detener cambios que puedan agravar el incidente, conservar el volumen y contactar al responsable de infraestructura o bases de datos por el canal autorizado. Indicar las comprobaciones realizadas y el acceso o intervención puntual que se necesita. Tras la corrección, repetir las pruebas afectadas y documentar la causa y el resultado.
