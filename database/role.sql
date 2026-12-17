-- Ejecutar una sola vez por clúster de desarrollo, como administrador.
-- CREATE ROLE falla si el nombre ya existe y evita modificar un rol ajeno.
\set ON_ERROR_STOP on
\getenv app_password APP_PASSWORD
\getenv admin_password POSTGRES_PASSWORD
BEGIN;
SELECT length(:'app_password') > 0 AND :'app_password' <> :'admin_password' AS valid_password \gset
\if :valid_password
\else
    DO $$ BEGIN RAISE EXCEPTION 'Se requieren claves distintas para la API y el administrador'; END $$;
\endif
CREATE ROLE gs1_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION
    NOBYPASSRLS PASSWORD :'app_password';
GRANT CONNECT ON DATABASE :"DBNAME" TO gs1_app;
GRANT USAGE ON SCHEMA public TO gs1_app;
GRANT SELECT ON public.categoria, public.producto TO gs1_app;
GRANT INSERT (codigo, nombre, stock, id_categoria),
      UPDATE (codigo, nombre, stock, id_categoria, activo)
    ON public.producto TO gs1_app;
-- Las columnas IDENTITY generan las claves sin acceso directo a las secuencias.
COMMIT;
