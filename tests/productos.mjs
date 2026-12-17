// Se ejecuta por stdin dentro del contenedor aislado creado por productos.ps1.
import assert from 'node:assert/strict';
import pg from 'pg';

let total = 0;
async function comprobar(method, ruta, estado, datos, tipo = 'application/json') {
  const respuesta = await fetch('http://127.0.0.1:3000/productos' + ruta, {
    method,
    headers: { 'Content-Type': tipo },
    body: typeof datos === 'string' ? datos : JSON.stringify(datos),
  });
  const texto = await respuesta.text();
  assert.equal(respuesta.status, estado, method + ' /productos' + ruta + ' ' + texto);
  const resultado = texto ? JSON.parse(texto) : null;
  if (estado >= 400) assert.ok(resultado.error);
  if (estado === 204) assert.equal(texto, '');
  if (estado === 201) {
    assert.equal(respuesta.headers.get('location'), '/productos/' + resultado.id_producto);
  }
  console.log(++total, method, '/productos' + ruta, estado, texto);
  return resultado;
}

const inicial = await comprobar('GET', '', 200);
assert.equal(inicial.length, 4);
assert.ok(inicial.every(p => p.activo));
assert.ok(inicial.some(p => p.stock === 0));
const alta = { codigo: 'PR-006', nombre: "Caja d'Ámbar", stock: 0, id_categoria: 1 };
const creado = await comprobar('POST', '', 201, alta);
const id = creado.id_producto;
const ruta = '/' + id;
assert.deepEqual(creado, { ...alta, id_producto: id, activo: true });
assert.deepEqual(await comprobar('GET', ruta, 200), creado);
assert.equal((await comprobar('GET', '', 200)).length, 5);
await comprobar('POST', '', 409, alta);
await comprobar('POST', '', 409, { ...alta, codigo: 'PAP-003' });
for (const cambios of [
  { codigo: undefined }, { nombre: '   ' }, { codigo: 'x'.repeat(51) },
  { nombre: 'y'.repeat(151) }, { stock: -1 }, { stock: 1.2 }, { stock: '3' },
  { stock: 2147483648 }, { stock: undefined }, { id_categoria: null }, { activo: false },
]) {
  await comprobar('POST', '', 400, { ...alta, codigo: 'NUEVO', ...cambios });
}
await comprobar('POST', '', 422, { ...alta, codigo: 'NUEVO', id_categoria: 999 });
await comprobar('POST', '', 400, '{');
await comprobar('POST', '', 415, 'texto', 'text/plain');
await comprobar('GET', '/abc', 400);
await comprobar('GET', '/999', 404);
await comprobar('PUT', ruta, 409, { ...alta, codigo: 'PAP-001' });
await comprobar('PUT', ruta, 422, { ...alta, id_categoria: 999 });
await comprobar('PUT', ruta, 400, { stock: 5 });
assert.deepEqual(await comprobar('GET', ruta, 200), creado);
const cambio = { codigo: 'PR-007', nombre: 'Caja nueva', stock: 12, id_categoria: 2 };
const actualizado = await comprobar('PUT', ruta, 200, cambio);
assert.deepEqual(actualizado, { ...cambio, id_producto: id, activo: true });
assert.deepEqual(await comprobar('GET', ruta, 200), actualizado);
await comprobar('DELETE', ruta, 204);
await comprobar('GET', ruta, 404);
await comprobar('PUT', ruta, 404, cambio);
await comprobar('DELETE', ruta, 404);
await comprobar('POST', '', 409, cambio);
assert.deepEqual(await comprobar('GET', '', 200), inicial);

const env = process.env;
const db = new pg.Client({
  host: env.DB_HOST, port: Number(env.DB_PORT), database: env.DB_NAME,
  user: env.DB_USER, password: env.DB_PASSWORD,
});
await db.connect();
try {
  const { rows } = await db.query('SELECT * FROM producto WHERE id_producto = $1', [id]);
  assert.deepEqual(rows, [{ ...actualizado, activo: false }]);
  console.log(total, 'respuestas HTTP verificadas. Baja confirmada en PostgreSQL:', rows[0]);
} finally {
  await db.end();
}
