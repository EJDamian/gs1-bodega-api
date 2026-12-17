# Diccionario de datos

Todos los campos son obligatorios. Los textos deben contener al menos un carácter distinto de espacio en blanco. Los límites de longitud son decisiones de diseño para este catálogo.

| Tabla | Campo | Tipo PostgreSQL | Valor inicial | Significado y restricciones |
| --- | --- | --- | --- | --- |
| categoria | id_categoria | integer | Identidad automática | Clave primaria de la categoría |
| categoria | nombre | varchar(100) | Requerido al insertar | Nombre único de la categoría |
| producto | id_producto | integer | Identidad automática | Clave primaria del producto |
| producto | codigo | varchar(50) | Requerido al insertar | Código único entre todos los productos, incluidos los inactivos. Admite letras y ceros iniciales |
| producto | nombre | varchar(150) | Requerido al insertar | Nombre descriptivo, puede repetirse |
| producto | stock | integer | 0 | Unidades disponibles, mínimo 0 |
| producto | activo | boolean | true | false identifica una baja lógica |
| producto | id_categoria | integer | Requerido al insertar | Clave foránea a categoria.id_categoria. Impide eliminar una categoría referenciada |

Los códigos se comparan tal como se almacenan. Con la configuración estándar de PostgreSQL, las mayúsculas y los espacios finales son significativos.
