BEGIN;

CREATE TABLE categoria (
    id_categoria integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre varchar(100) NOT NULL UNIQUE CHECK (nombre ~ '[^[:space:]]')
);

CREATE TABLE producto (
    id_producto integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo varchar(50) NOT NULL UNIQUE CHECK (codigo ~ '[^[:space:]]'),
    nombre varchar(150) NOT NULL CHECK (nombre ~ '[^[:space:]]'),
    stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
    activo boolean NOT NULL DEFAULT true,
    id_categoria integer NOT NULL REFERENCES categoria (id_categoria) ON DELETE RESTRICT
);

CREATE INDEX producto_id_categoria_idx ON producto (id_categoria);

COMMIT;
