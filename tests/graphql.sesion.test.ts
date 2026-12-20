import { afterAll as after, describe, it } from 'vitest';
import assert from 'node:assert/strict';
import type { Request, Response } from 'express';
import { servidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import { crearSesion, obtenerSesion, sesiones } from '../src/middleware/sesion';

after(async () => {
  await servidorGraphQL.stop();
});

describe('Sesión GraphQL', () => {
  it('TP4: crea identificadores aleatorios y cookies protegidas', () => {
    const usuario = { id: 18, username: 'cliente_demo', rol: 'cliente' as const, nombre: 'Cliente' };
    const opciones: Record<string, unknown>[] = [];
    const respuesta = {
      cookie: (_nombre: string, _valor: string, ajustes: Record<string, unknown>) => opciones.push(ajustes),
    } as unknown as Response;
    const request = { headers: {} } as Request;

    const primero = crearSesion(request, respuesta, usuario);
    const segundo = crearSesion(request, respuesta, usuario);
    try {
      assert.match(primero, /^[a-f0-9]{64}$/);
      assert.match(segundo, /^[a-f0-9]{64}$/);
      assert.notEqual(primero, segundo);
      assert.equal(opciones[0]?.httpOnly, true);
      assert.equal(opciones[0]?.sameSite, 'lax');
      assert.equal(opciones[0]?.path, '/');
      assert.equal(opciones[0]?.maxAge, 30 * 60 * 1000);
      assert.equal(typeof opciones[0]?.secure, 'boolean');
    } finally {
      sesiones.delete(primero);
      sesiones.delete(segundo);
    }
  });

  it('TP4: elimina una sesión vencida al intentar recuperarla', () => {
    const id = 'sesion-vencida-test';
    sesiones.set(id, {
      usuario: { id: 18, username: 'cliente_demo', rol: 'cliente', nombre: 'Cliente' },
      creadaEn: Date.now() - 60_001,
      expiraEn: Date.now() - 1,
    });
    try {
      const request = { headers: { cookie: `sid=${id}` } } as Request;
      assert.equal(obtenerSesion(request), null);
      assert.equal(sesiones.has(id), false);
    } finally {
      sesiones.delete(id);
    }
  });

  it('CA-8: yo devuelve al usuario de la sesión actual con el rol del esquema', async () => {
    const resultado = await servidorGraphQL.executeOperation({
      query: 'query UsuarioActual { yo { id usuario rol } }',
    }, {
      contextValue: {
        request: {} as Request,
        response: {} as Response,
        usuario: { id: 17, username: 'barista_demo', rol: 'barista', nombre: 'Barista' },
        loaders: crearLoaders(),
      } satisfies ContextoGraphQL,
    });

    assert.equal(resultado.body.kind, 'single');
    if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
    assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
      yo: { id: '17', usuario: 'barista_demo', rol: 'BARISTA' },
    });
  });
});
