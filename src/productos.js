const { Router } = require('express');

const maxInteger = 2147483647;
const campos = ['codigo', 'nombre', 'stock', 'id_categoria'];
const columnas = 'id_producto, codigo, nombre, stock, activo, id_categoria';

function entero(valor, minimo) {
  return Number.isInteger(valor) && valor >= minimo && valor <= maxInteger;
}

function validarProducto(req, res, next) {
  if (!req.is('application/json')) {
    return res.status(415).json({ error: 'Se requiere application/json' });
  }
  const datos = req.body;
  if (!datos || Array.isArray(datos) || Object.keys(datos).some(k => !campos.includes(k))) {
    return res.status(400).json({ error: 'Campos permitidos: ' + campos.join(', ') });
  }
  for (const [campo, limite] of [['codigo', 50], ['nombre', 150]]) {
    const valor = datos[campo];
    if (typeof valor !== 'string' || !valor.trim() || valor.includes('\0') ||
        !valor.isWellFormed() || [...valor.trim()].length > limite) {
      return res.status(400).json({ error: `${campo} requiere de 1 a ${limite} caracteres válidos` });
    }
  }
  if (!entero(datos.stock, 0)) {
    return res.status(400).json({ error: 'stock debe ser un entero entre 0 y 2147483647' });
  }
  if (!entero(datos.id_categoria, 1)) {
    return res.status(400).json({ error: 'id_categoria debe ser un entero positivo válido' });
  }
  res.locals.valores = [datos.codigo.trim(), datos.nombre.trim(), datos.stock, datos.id_categoria];
  next();
}

function noEncontrado(res) {
  return res.status(404).json({ error: 'Producto activo no encontrado' });
}

module.exports = function productos(pool) {
  const router = Router();

  router.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || !entero(Number(id), 1)) {
      return res.status(400).json({ error: 'Identificador de producto inválido' });
    }
    next();
  });

  router.get('/', async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT ${columnas} FROM producto WHERE activo ORDER BY nombre, id_producto`
    );
    res.json(rows);
  });

  router.post('/', validarProducto, async (_req, res) => {
    const { rows } = await pool.query(
      `INSERT INTO producto (codigo, nombre, stock, id_categoria)
       VALUES ($1, $2, $3, $4) RETURNING ${columnas}`, res.locals.valores
    );
    res.location(`/productos/${rows[0].id_producto}`).status(201).json(rows[0]);
  });

  router.get('/:id', async (req, res) => {
    const { rows } = await pool.query(
      `SELECT ${columnas} FROM producto WHERE id_producto = $1 AND activo`, [req.params.id]
    );
    if (!rows.length) return noEncontrado(res);
    res.json(rows[0]);
  });

  router.put('/:id', validarProducto, async (req, res) => {
    const { rows } = await pool.query(
      `UPDATE producto SET codigo = $1, nombre = $2, stock = $3, id_categoria = $4
       WHERE id_producto = $5 AND activo RETURNING ${columnas}`,
      [...res.locals.valores, req.params.id]
    );
    if (!rows.length) return noEncontrado(res);
    res.json(rows[0]);
  });

  router.delete('/:id', async (req, res) => {
    const result = await pool.query(
      'UPDATE producto SET activo = false WHERE id_producto = $1 AND activo', [req.params.id]
    );
    if (!result.rowCount) return noEncontrado(res);
    res.status(204).end();
  });

  return router;
};
