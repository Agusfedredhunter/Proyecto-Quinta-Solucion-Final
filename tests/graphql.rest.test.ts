import { afterAll as after, describe, it } from 'vitest';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import * as db from '../src/db';

after(async () => {
  await db.pool.end();
});

describe('API REST retirada', () => {
  it('CA-1: expone las funciones del dominio sólo por /graphql', async () => {
    const rutas = ['/api/auth', '/api/productos', '/api/pedidos', '/api/reportes', '/api/comentarios', '/api/admin/usuarios', '/api/_diagnostico'];
    for (const ruta of rutas) {
      const respuesta = await request(app).get(ruta);
      assert.equal(respuesta.status, 404, `${ruta} ya no debe exponer API REST`);
    }
  });

  it('sirve el sitio, el panel y conserva el control de salud', async () => {
    const inicio = await request(app).get('/');
    assert.equal(inicio.status, 200);
    assert.ok(inicio.text.includes('Origen'));

    const panel = await request(app).get('/admin.html');
    assert.equal(panel.status, 200);

    const salud = await request(app).get('/api/salud');
    assert.equal(salud.status, 200);
    assert.equal(salud.body.ok, true);

    assert.match(inicio.headers['content-security-policy'] ?? '', /default-src 'self'/);
    assert.equal(inicio.headers['x-content-type-options'], 'nosniff');
  });
});
