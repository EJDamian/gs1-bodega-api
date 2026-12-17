# Historial de prompts de IA · Bodega GS1

Este anexo de la sección 8 reúne las solicitudes dirigidas a Codex durante las secciones 3 a 8. Se conservaron las palabras del usuario y se normalizaron los saltos de línea y el formato de las listas. Las notas de contexto resumen dos mensajes de consola y omiten credenciales, rutas personales e identificadores de contenedores.

## Sección 3 · Solicitud inicial

Actúa como arquitecto de software, desarrollador backend y especialista en bases de datos y DevOps.

Analiza el documento Evaluacion_DevOps_Junior_GS1_v2.docx ubicado en el proyecto gs1-bodega-api.

Utilizaremos Node.js, Express.js, PostgreSQL, Docker, Docker Compose y Git.

Implementa exclusivamente la sección 3 de la evaluación.

Requerimientos:

1. Diseñar el modelo entidad-relación de categoria y producto.
2. Definir claves primarias, foráneas, cardinalidad y tipos de datos.
3. Garantizar que el código del producto sea único.
4. Impedir que el stock sea negativo.
5. Permitir la baja lógica mediante el campo activo.
6. Crear un diccionario de datos.
7. Insertar tres categorías, incluyendo una sin productos.
8. Insertar cinco productos, incluyendo uno inactivo.

Crea los siguientes archivos:

- database/schema.sql
- database/seed.sql
- docs/modelo-er.md
- docs/diccionario-datos.md
- history/prompts.md
- .gitignore

Aplica buenas prácticas, utiliza datos ficticios y justifica las decisiones técnicas.

Una vez implementado, revisa los archivos y realiza pruebas reales de los scripts mediante un contenedor temporal de PostgreSQL, sin publicar puertos innecesarios.

Presenta un informe de cumplimiento, archivos creados, pruebas realizadas y errores encontrados.

No incluyas el documento original de la evaluación en Git.
No avances a la sección 4 sin mi autorización.

## Sección 4 · Solicitud del usuario

Te autorizo a avanzar exclusivamente a la sección 4. Crea database/queries.sql, actualiza history/prompts.md y realiza pruebas reales en PostgreSQL con Docker. Presenta un informe de resultados y no avances a la sección 5.

> **Nota de contexto.** El usuario compartió la salida del arranque de PostgreSQL 17 en Docker. Se comprobó que aceptaba conexiones y que las tablas todavía no existían.

### Solicitud de ejecución en la base local

Te autorizo a ejecutar schema.sql, seed.sql y queries.sql en el contenedor gs1-postgres, utilizando la base de datos bodega_gs1. Verifica los resultados y presenta un informe sin avanzar a la sección 5.

## Sección 5 · Solicitud del usuario

Te autorizo a avanzar exclusivamente a la sección 5 de la evaluación. Implementa los requerimientos, actualiza history/prompts.md, realiza pruebas reales y presenta un informe de cumplimiento sin avanzar a la sección 6.

## Sección 6 · Solicitud del usuario

Te autorizo a avanzar exclusivamente a la sección 6 de la evaluación. Implementa la API REST de productos, actualiza history/prompts.md, realiza pruebas reales con Docker y presenta un informe de cumplimiento sin avanzar a la sección 7.

> **Nota de contexto.** El usuario adjuntó la salida de PowerShell que mostraba un conflicto en el puerto 8080 al ejecutar las pruebas. Se ajustó el [entorno de pruebas](../tests/compose.test.yml) para que pudiera funcionar sin publicar puertos. Se verificaron las [34 respuestas HTTP y la baja lógica](../docs/pruebas-productos.md) con la API de desarrollo en ejecución.

## Sección 7 · Solicitud del usuario

Te autorizo a avanzar exclusivamente a la sección 7 de la evaluación. Implementa los requerimientos, actualiza history/prompts.md, realiza las verificaciones correspondientes y presenta un informe de cumplimiento sin avanzar a la sección 8.

## Sección 8 · Solicitud del usuario

Te autorizo a avanzar exclusivamente a la sección 8 de la evaluación. Implementa los requerimientos, actualiza history/prompts.md, realiza las verificaciones correspondientes y presenta un informe de cumplimiento.

## Auditoría final · Solicitud del usuario

Realiza una auditoría final del proyecto gs1-bodega-api contra las secciones 3 a 8 de la evaluación. Ejecuta las pruebas y presenta un informe de cumplimiento, errores y recomendaciones antes de publicarlo en GitHub.

## Ajustes posteriores a la auditoría · Solicitud del usuario

Te autorizo a separar los roles de PostgreSQL, reforzar el aislamiento de las pruebas y corregir los requisitos de PowerShell. Actualiza history/prompts.md, ejecuta las pruebas con Docker y presenta un informe sin publicar aún en GitHub.
