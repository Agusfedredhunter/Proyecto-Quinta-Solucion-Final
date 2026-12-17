import { afterAll as after, describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import type { Request, Response } from 'express';
import app from '../src/app';
import * as db from '../src/db';
import { crearServidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import { resolvers } from '../src/graphql/resolvers';
import type { Resolvers } from '../src/graphql/generated';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import { sesiones } from '../src/middleware/sesion';

after(async () => {
  await db.pool.end();
});

describe('Protecciones HTTP GraphQL', () => {
  it('CA-12: rechaza una operación con más de diez alias', async () => {
    const campos = Array.from({ length: 11 }, (_valor, indice) => `alias${indice}: __typename`).join('\n');
    const respuesta = await request(app).post('/graphql').send({ query: `query MuchosAlias { ${campos} }` });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: rechaza consultas más profundas que seis niveles', async () => {
    const query = `query ConsultaProfunda {
      pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } }
    }`;
    const respuesta = await request(app).post('/graphql').send({ query });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: rechaza operaciones cuyo costo supera el máximo', async () => {
    const campos = Array.from({ length: 201 }, () => '__typename').join('\n');
    const respuesta = await request(app).post('/graphql').send({ query: `query CostoAlto { ${campos} }` });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: pondera el costo por listas anidadas aunque el documento tenga pocos campos', async () => {
    const lista = `pedidos(limit: 50) {
      items { cantidad subtotal producto { id nombre precio descripcion tamanio variedad { nombre descripcion } } }
    }`;
    const respuesta = await request(app).post('/graphql').send({
      query: `query ListasCostosas { primera: ${lista} segunda: ${lista} }`,
    });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'TOO_MANY_REQUESTS');
  });

  it('CA-12: permite la consulta de cola usada por la pantalla de barra', async () => {
    const mapa: Resolvers = {
      ...resolvers,
      Query: { ...resolvers.Query, pedidos: () => [] },
    };
    const servidor = crearServidorGraphQL('development', mapa);
    await servidor.start();
    try {
      const resultado = await servidor.executeOperation({
        query: `query ColaBarra {
          pendientes: pedidos(estado: PENDIENTE, limit: 50) {
            id estado creadoEn mesa { numero } items { cantidad subtotal producto { nombre } }
          }
          enPreparacion: pedidos(estado: EN_PREPARACION, limit: 50) {
            id estado creadoEn mesa { numero } items { cantidad subtotal producto { nombre } }
          }
        }`,
      }, {
        contextValue: {
          request: {} as Request,
          response: {} as Response,
          usuario: { id: 1, username: 'barista', rol: 'barista', nombre: 'Barista' },
          loaders: crearLoaders(),
        } satisfies ContextoGraphQL,
      });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(resultado.body.singleResult.errors, undefined);
    } finally {
      await servidor.stop();
    }
  });

  it('CA-13: no permite pedir más de 50 elementos en una lista paginada', async () => {
    const respuesta = await request(app).post('/graphql').send({
      query: 'query LimiteExcesivo { pedidos(limit: 51) { id } }',
    });

    assert.ok(respuesta.status >= 400);
    assert.equal(respuesta.body.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
  });

  it('CA-8: exige JSON o un header especial para prevenir CSRF', async () => {
    const respuesta = await request(app).post('/graphql')
      .type('form')
      .send({ query: 'query Origen { __typename }' });

    assert.ok(respuesta.status >= 400);
  });

  it('CA-8: obtiene el token desde la página y no expone una ruta REST adicional', async () => {
    const pagina = await request(app).get('/').set('Accept', 'text/html');
    const cabeceraCookies = pagina.headers['set-cookie'];
    const cookies = Array.isArray(cabeceraCookies) ? cabeceraCookies : cabeceraCookies ? [cabeceraCookies] : [];
    const cookieCsrf = cookies?.find((cookie) => cookie.startsWith('csrf='));
    assert.ok(cookieCsrf);
    assert.doesNotMatch(cookieCsrf, /httponly/i);

    const rutaAdicional = await request(app).get('/api/csrf-token');
    assert.equal(rutaAdicional.status, 404);
  });

  it('CA-8: valida la cookie y el header CSRF antes de autorizar la carga de imágenes', async () => {
    const pagina = await request(app).get('/').set('Accept', 'text/html');
    const cabeceraCookies = pagina.headers['set-cookie'];
    const cookies = Array.isArray(cabeceraCookies) ? cabeceraCookies : cabeceraCookies ? [cabeceraCookies] : [];
    const cookieCsrf = cookies.find((cookie) => cookie.startsWith('csrf='));
    assert.ok(cookieCsrf);
    const token = cookieCsrf.split(';', 1)[0]?.slice('csrf='.length);
    assert.ok(token);

    const sinToken = await request(app).post('/api/admin/imagenes')
      .set('Cookie', `csrf=${token}`)
      .send({});
    assert.equal(sinToken.status, 403);

    const conToken = await request(app).post('/api/admin/imagenes')
      .set('Cookie', `csrf=${token}`)
      .set('X-CSRF-Token', token)
      .send({});
    assert.equal(conToken.status, 401);
  });

  it('TP4: la carga de imágenes autenticada rechaza extensión y contenido inválidos', async () => {
    const idSesion = randomBytes(32).toString('hex');
    const ahora = Date.now();
    sesiones.set(idSesion, {
      usuario: { id: 1, username: 'admin_prueba', rol: 'admin', nombre: 'Admin' },
      creadaEn: ahora,
      expiraEn: ahora + 60_000,
    });
    try {
      const pagina = await request(app).get('/').set('Accept', 'text/html');
      const cabeceraCookies = pagina.headers['set-cookie'];
      const cookies = Array.isArray(cabeceraCookies) ? cabeceraCookies : cabeceraCookies ? [cabeceraCookies] : [];
      const cookieCsrf = cookies.find((cookie) => cookie.startsWith('csrf='));
      assert.ok(cookieCsrf);
      const token = cookieCsrf.split(';', 1)[0]?.slice('csrf='.length);
      assert.ok(token);
      const cookie = `sid=${idSesion}; csrf=${token}`;

      const extensionInvalida = await request(app).post('/api/admin/imagenes')
        .set('Cookie', cookie)
        .set('X-CSRF-Token', token)
        .send({ nombre: 'payload.html', contenidoBase64: Buffer.from('<script>alert(1)</script>').toString('base64') });
      assert.equal(extensionInvalida.status, 400);

      const firmaInvalida = await request(app).post('/api/admin/imagenes')
        .set('Cookie', cookie)
        .set('X-CSRF-Token', token)
        .send({ nombre: 'payload.png', contenidoBase64: Buffer.from('no es un PNG').toString('base64') });
      assert.equal(firmaInvalida.status, 400);
    } finally {
      sesiones.delete(idSesion);
    }
  });

  it('CA-13: rechaza batching HTTP y operaciones GraphQL enviadas por GET', async () => {
    const batch = await request(app).post('/graphql').send([{ query: 'query Uno { __typename }' }]);
    assert.ok(batch.status >= 400);

    const getQuery = await request(app).get('/graphql')
      .query({ query: 'query Salud { __typename }' });
    assert.equal(getQuery.status, 405);

    const getMutation = await request(app).get('/graphql')
      .query({ query: 'mutation LogoutPorGet { logout }' });
    assert.equal(getMutation.status, 405);
  });

  it('CA-13: limita el cuerpo HTTP a 100 KB', async () => {
    const query = `query DocumentoGrande { __typename } ${' '.repeat(101 * 1024)}`;
    const respuesta = await request(app).post('/graphql').send({ query });

    assert.equal(respuesta.status, 413);
  });
});
