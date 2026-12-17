BEGIN;

INSERT INTO categoria (nombre) VALUES
    ('Papelería'),
    ('Embalaje'),
    ('Limpieza')
ON CONFLICT (nombre) DO NOTHING;

-- Resolver las claves por nombre evita depender del orden de las identidades.
INSERT INTO producto (codigo, nombre, stock, activo, id_categoria)
SELECT d.codigo, d.nombre, d.stock, d.activo,
       (SELECT id_categoria FROM categoria WHERE nombre = d.categoria)
FROM (VALUES
    ('PAP-001', 'Cuaderno Brisa', 24, true, 'Papelería'),
    ('PAP-002', 'Lápiz Nube', 0, true, 'Papelería'),
    ('PAP-003', 'Carpeta Prado', 7, false, 'Papelería'),
    ('EMB-001', 'Caja Sierra', 36, true, 'Embalaje'),
    ('EMB-002', 'Cinta Río', 12, true, 'Embalaje')
) AS d(codigo, nombre, stock, activo, categoria)
ON CONFLICT (codigo) DO NOTHING;

COMMIT;
