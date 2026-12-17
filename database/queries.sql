-- Sección 4 · PostgreSQL con psql
-- Ejecute desde la raíz con la conexión de psql configurada:
--   psql -v ON_ERROR_STOP=1 -f database/queries.sql
-- Para aplicar también la baja, añada -v id_producto=1 antes de -f
-- y sustituya 1 por el identificador elegido. Los informes preceden a la baja.
-- Se usan los nombres de schema.sql: categoria y producto se relacionan
-- por id_categoria (integer). activo es boolean y no depende del stock.

-- 8. Productos activos, incluidos los agotados.
SELECT p.codigo, p.nombre, p.stock, c.nombre AS categoria
FROM producto AS p
JOIN categoria AS c ON c.id_categoria = p.id_categoria
WHERE p.activo
ORDER BY c.nombre, p.nombre, p.codigo;

-- 9. Filtrar en el JOIN conserva las categorías sin coincidencias.
-- COUNT de la clave del producto ignora los nulos del LEFT JOIN.
SELECT c.nombre AS categoria, COUNT(p.id_producto) AS total_activos
FROM categoria AS c
LEFT JOIN producto AS p ON p.id_categoria = c.id_categoria AND p.activo
GROUP BY c.id_categoria, c.nombre
ORDER BY c.nombre;

-- 10. Solo modificar datos cuando se indique la clave primaria entera.
\if :{?id_producto}
UPDATE producto
SET activo = false
WHERE id_producto = :'id_producto'::integer AND activo
RETURNING id_producto, codigo, activo;
\endif
