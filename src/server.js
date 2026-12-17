const express = require('express');
const { Pool } = require('pg');
const productos = require('./productos');

const app = express();
app.disable('x-powered-by');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 2000,
  statement_timeout: 2000,
  query_timeout: 3000,
});

function logDatabaseError(error) {
  console.error('PostgreSQL:', error.code || 'connection_error');
}

pool.on('error', logDatabaseError);

app.get('/health', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (error) {
    logDatabaseError(error);
    res.status(503).json({ status: 'unavailable' });
  }
});

app.use('/productos', express.json({ limit: '16kb' }), productos(pool));
app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status === 400 || error instanceof URIError) {
    return res.status(400).json({ error: 'Solicitud mal formada' });
  }
  if (error.status === 413) return res.status(413).json({ error: 'Cuerpo demasiado grande' });
  if (error.status === 415) return res.status(415).json({ error: 'Formato no soportado' });
  if (error.code === '23505') {
    return res.status(409).json({ error: 'El código ya está registrado' });
  }
  if (error.code === '23503') {
    return res.status(422).json({ error: 'La categoría no existe' });
  }
  logDatabaseError(error);
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', '57P01', '53300'].includes(error.code)) {
    return res.status(503).json({ error: 'Servicio temporalmente no disponible' });
  }
  res.status(500).json({ error: 'Error interno del servidor' });
});

const server = app.listen(3000, '0.0.0.0', () => {
  console.log('HTTP listo en el puerto 3000');
});

function shutdown() {
  server.close(() => pool.end());
}

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
