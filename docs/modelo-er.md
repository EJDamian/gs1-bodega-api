# Modelo de bodega

Una categoría agrupa de cero a muchos productos. Cada producto pertenece a una sola categoría.

```mermaid
erDiagram
    categoria ||--o{ producto : agrupa
    categoria {
        integer id_categoria PK
        varchar nombre UK
    }
    producto {
        integer id_producto PK
        varchar codigo UK
        varchar nombre
        integer stock
        boolean activo
        integer id_categoria FK
    }
```

## Decisiones de diseño

- PostgreSQL genera las claves primarias. Cambiar un nombre o código conserva la identidad del registro.
- El nombre único evita duplicar categorías y permite cargar datos sin fijar identificadores.
- La clave foránea obligatoria impide productos huérfanos. RESTRICT protege las categorías con productos, incluso inactivos. El índice de la clave foránea facilita localizar los productos relacionados.
- La baja lógica guarda `activo = false` y conserva la fila, el stock y la reserva del código. La aplicación debe usar esta operación para las bajas. El esquema no bloquea el borrado directo de productos por usuarios con permiso DELETE.
- El stock representa unidades enteras. Cero indica que se agotaron y es independiente del estado del producto.

## Carga de prueba

En una base PostgreSQL vacía, ejecutar desde la raíz con la conexión de psql configurada.

```sh
psql -v ON_ERROR_STOP=1 -f database/schema.sql -f database/seed.sql
```

Crear el esquema una sola vez. Cada archivo usa su propia transacción para evitar cargas parciales. Repetir la semilla omite nombres de categoría y códigos existentes sin sobrescribir cambios.

Los datos ficticios incluyen tres productos de Papelería, dos de Embalaje y ninguno de Limpieza. PAP-002 está agotado y PAP-003 está inactivo con siete unidades.

Consultar el [diccionario de datos](diccionario-datos.md) para los límites y valores iniciales.
