import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { GraphQLError } from 'graphql';
import type { Request, Response } from 'express';
import { crearServidorGraphQL } from '../src/graphql/servidor';
import { crearLoaders } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import type { Resolvers } from '../src/graphql/generated';
import type { Producto, ProductoConPrecio, Usuario } from '../src/tipos';
import { crearResolversAdmin, type ServiciosAdminGraphQL } from '../src/graphql/resolvers/admin';
import { resolvers } from '../src/graphql/resolvers';
import { validarHost, validarNoCambiarPropioRol } from '../src/graphql/validacion';

describe('Validaciones de administración GraphQL', () => {
  it('CA-9: impide cambiar el rol de la propia cuenta', () => {
    assert.throws(() => validarNoCambiarPropioRol(7, '7'), (error: unknown) => {
      return error instanceof GraphQLError && error.extensions.code === 'FORBIDDEN';
    });
    assert.doesNotThrow(() => validarNoCambiarPropioRol(7, '8'));
  });

  it('CA-9: permite sólo hosts exactos de la lista blanca', () => {
    assert.equal(validarHost({ host: 'localhost' }).host, 'localhost');
    assert.throws(() => validarHost({ host: 'localhost; whoami' }), (error: unknown) => {
      return error instanceof GraphQLError && error.extensions.code === 'BAD_USER_INPUT';
    });
  });

  it('CA-9: resuelve consultas administrativas y devuelve sus datos', async () => {
    const { servidor } = await iniciarServidor();
    try {
      const usuarios = await servidor.executeOperation({ query: 'query { usuarios { id usuario rol } }' }, { contextValue: contextoAdmin() });
      const reporte = await servidor.executeOperation({ query: 'query { reportePorOrigen { origen unidades facturado pedidos } }' }, { contextValue: contextoAdmin() });
      assert.equal(usuarios.body.kind, 'single');
      assert.equal(reporte.body.kind, 'single');
      if (usuarios.body.kind !== 'single' || reporte.body.kind !== 'single') throw new Error('Se esperaban respuestas individuales.');
      assert.deepEqual(JSON.parse(JSON.stringify(usuarios.body.singleResult.data)), {
        usuarios: [{ id: '2', usuario: 'barista', rol: 'BARISTA' }],
      });
      assert.deepEqual(JSON.parse(JSON.stringify(reporte.body.singleResult.data)), {
        reportePorOrigen: [{ origen: 'Colombia', unidades: 2, facturado: 14720, pedidos: 1 }],
      });
    } finally {
      await servidor.stop();
    }
  });

  it('CA-9: rechaza fechas inválidas del reporte con BAD_USER_INPUT', async () => {
    const { servidor } = await iniciarServidor();
    try {
      const resultado = await servidor.executeOperation({
        query: 'query ReporteFechaInvalida { reportePorOrigen(desde: "2026-02-30") { origen } }',
      }, { contextValue: contextoAdmin() });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
    } finally {
      await servidor.stop();
    }
  });

  it('CA-9: cambia el rol de otro usuario y conserva los errores de validación', async () => {
    const { servidor } = await iniciarServidor();
    try {
      const resultado = await servidor.executeOperation({
        query: 'mutation { cambiarRol(usuarioId: "2", rol: CLIENTE) { id usuario rol } }',
      }, { contextValue: contextoAdmin() });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
        cambiarRol: { id: '2', usuario: 'barista', rol: 'CLIENTE' },
      });

      const propio = await servidor.executeOperation({
        query: 'mutation { cambiarRol(usuarioId: "1", rol: CLIENTE) { id } }',
      }, { contextValue: contextoAdmin() });
      assert.equal(propio.body.kind, 'single');
      if (propio.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(propio.body.singleResult.errors?.[0]?.extensions?.code, 'FORBIDDEN');

      const inexistente = await servidor.executeOperation({
        query: 'mutation { cambiarRol(usuarioId: "99", rol: CLIENTE) { id } }',
      }, { contextValue: contextoAdmin() });
      assert.equal(inexistente.body.kind, 'single');
      if (inexistente.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(inexistente.body.singleResult.errors?.[0]?.extensions?.code, 'NOT_FOUND');
    } finally {
      await servidor.stop();
    }
  });

  it('CA-9: prueba conexiones sólo contra hosts permitidos', async () => {
    const { servidor, hostsProbados } = await iniciarServidor();
    try {
      const resultado = await servidor.executeOperation({
        query: 'mutation { probarConexion(host: "localhost") }',
      }, { contextValue: contextoAdmin() });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), { probarConexion: true });
      assert.deepEqual(hostsProbados, ['localhost']);

      const invalido = await servidor.executeOperation({
        query: 'mutation { probarConexion(host: "localhost; whoami") }',
      }, { contextValue: contextoAdmin() });
      assert.equal(invalido.body.kind, 'single');
      if (invalido.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(invalido.body.singleResult.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
      assert.deepEqual(hostsProbados, ['localhost']);
    } finally {
      await servidor.stop();
    }
  });

  it('CA-9: crea, actualiza y elimina productos con servicios aislados', async () => {
    const { servidor } = await iniciarServidor();
    try {
      const input = '{ nombre: "Espresso prueba", tipo: EXPRESO, descripcion: "Prueba", precioBase: 2500, precioPorGramo: 180, tamanio: "Mediano", gramosCafe: 27, origen: "Colombia" }';
      for (const query of [
        `mutation { crearProducto(input: ${input}) { id nombre precio } }`,
        `mutation { actualizarProducto(id: "3", input: ${input}) { id nombre precio } }`,
        'mutation { eliminarProducto(id: "3") { id nombre } }',
      ]) {
        const resultado = await servidor.executeOperation({ query }, { contextValue: contextoAdmin() });
        assert.equal(resultado.body.kind, 'single');
        if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
        assert.equal(resultado.body.singleResult.errors, undefined);
      }

      const invalido = await servidor.executeOperation({
        query: `mutation { actualizarProducto(id: "0", input: ${input}) { id } }`,
      }, { contextValue: contextoAdmin() });
      assert.equal(invalido.body.kind, 'single');
      if (invalido.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(invalido.body.singleResult.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');

      const noEncontrado = await servidor.executeOperation({
        query: `mutation { actualizarProducto(id: "99", input: ${input}) { id } }`,
      }, { contextValue: contextoAdmin() });
      assert.equal(noEncontrado.body.kind, 'single');
      if (noEncontrado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(noEncontrado.body.singleResult.errors?.[0]?.extensions?.code, 'NOT_FOUND');
    } finally {
      await servidor.stop();
    }
  });

  it('CA-9: devuelve INTERNAL_SERVER_ERROR si falla cada operación administrativa', async () => {
    const entradaProducto = '{ nombre: "Espresso prueba", tipo: EXPRESO, descripcion: "Prueba", precioBase: 2500, precioPorGramo: 180, tamanio: "Mediano", gramosCafe: 27, origen: "Colombia" }';
    const casos: { operacion: string; ajustes: AjustesServiciosAdmin }[] = [
      { operacion: 'query { usuarios { id } }', ajustes: { usuarios: { listar: async () => { throw new Error('fallo'); } } } },
      { operacion: 'query { reportePorOrigen { origen } }', ajustes: { reportes: { reportePorOrigen: async () => { throw new Error('fallo'); } } } },
      { operacion: 'mutation { cambiarRol(usuarioId: "2", rol: CLIENTE) { id } }', ajustes: { usuarios: { actualizar: async () => { throw new Error('fallo'); } } } },
      { operacion: 'mutation { probarConexion(host: "localhost") }', ajustes: { comprobarConexion: async () => { throw new Error('fallo'); } } },
      { operacion: `mutation { crearProducto(input: ${entradaProducto}) { id } }`, ajustes: { catalogo: { crear: async () => { throw new Error('fallo'); } } } },
      { operacion: `mutation { actualizarProducto(id: "3", input: ${entradaProducto}) { id } }`, ajustes: { catalogo: { actualizar: async () => { throw new Error('fallo'); } } } },
      { operacion: 'mutation { eliminarProducto(id: "3") { id } }', ajustes: { catalogo: { eliminar: async () => { throw new Error('fallo'); } } } },
      { operacion: 'mutation { cambiarContrasena(nueva: "ClaveSegura123!") { id } }', ajustes: { usuarios: { cambiarPassword: async () => { throw new Error('fallo'); } } } },
    ];

    for (const caso of casos) {
      const { servidor } = await iniciarServidor(caso.ajustes);
      try {
        const resultado = await servidor.executeOperation(
          { query: caso.operacion },
          { contextValue: contextoAdmin() }
        );
        assert.equal(resultado.body.kind, 'single');
        if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
        assert.equal(resultado.body.singleResult.errors?.[0]?.extensions?.code, 'INTERNAL_SERVER_ERROR');
      } finally {
        await servidor.stop();
      }
    }
  });

  it('cambiarContrasena acepta una clave válida y rechaza una demasiado corta', async () => {
    const { servidor } = await iniciarServidor();
    try {
      const resultado = await servidor.executeOperation({
        query: 'mutation { cambiarContrasena(nueva: "ClaveSegura123!") { id usuario rol } }',
      }, { contextValue: contextoAdmin() });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(resultado.body.singleResult.errors, undefined);

      const invalida = await servidor.executeOperation({
        query: 'mutation { cambiarContrasena(nueva: "corta") { id } }',
      }, { contextValue: contextoAdmin() });
      assert.equal(invalida.body.kind, 'single');
      if (invalida.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.equal(invalida.body.singleResult.errors?.[0]?.extensions?.code, 'BAD_USER_INPUT');
    } finally {
      await servidor.stop();
    }
  });
});

type AjustesServiciosAdmin = {
  usuarios?: Partial<ServiciosAdminGraphQL['usuarios']>;
  reportes?: Partial<ServiciosAdminGraphQL['reportes']>;
  catalogo?: Partial<ServiciosAdminGraphQL['catalogo']>;
  comprobarConexion?: ServiciosAdminGraphQL['comprobarConexion'];
};

async function iniciarServidor(ajustes: AjustesServiciosAdmin = {}): Promise<{
  servidor: ReturnType<typeof crearServidorGraphQL>;
  hostsProbados: string[];
}> {
  const hostsProbados: string[] = [];
  const usuarioBase: Omit<Usuario, 'password'> = {
    id: 2,
    username: 'barista',
    rol: 'barista',
    nombre: 'Barista',
    creado_en: new Date('2026-01-01T00:00:00.000Z'),
  };
  const productoBase: Producto = {
    id: 3,
    activo: true,
    nombre: 'Espresso prueba',
    tipo: 'espresso',
    variedad: 'Colombia',
    tamano: 'Mediano',
    gramos: 27,
    precio_base: 2500,
    precio_por_gramo: 180,
    descripcion: 'Prueba',
  };
  const productoConPrecio: ProductoConPrecio = { ...productoBase, precio: 7360 };
  const servicios: ServiciosAdminGraphQL = {
    usuarios: {
      listar: async () => [usuarioBase],
      actualizar: async (id, cambios) => id === '99' ? null : ({ ...usuarioBase, rol: cambios.rol ?? usuarioBase.rol }),
      cambiarPassword: async (id, _password) => ({ id, username: 'admin', rol: 'admin', nombre: 'Administradora' }),
      ...ajustes.usuarios,
    },
    reportes: {
      reportePorOrigen: async () => [{ origen: 'Colombia', unidades: 2, facturado: 14720, pedidos: 1 }],
      ...ajustes.reportes,
    },
    catalogo: {
      crear: async () => productoBase,
      obtener: async () => productoConPrecio,
      actualizar: async (id) => id === 99 ? null : productoBase,
      eliminar: async () => productoBase,
      ...ajustes.catalogo,
    },
    comprobarConexion: ajustes.comprobarConexion ?? (async (host) => { hostsProbados.push(host); return true; }),
  };
  const admin = crearResolversAdmin(servicios);
  const mapa: Resolvers = {
    ...resolvers,
    Query: { ...resolvers.Query, ...admin.Query },
    Mutation: { ...resolvers.Mutation, ...admin.Mutation },
  };
  const servidor = crearServidorGraphQL('development', mapa);
  await servidor.start();
  return { servidor, hostsProbados };
}

function contextoAdmin(): ContextoGraphQL {
  return {
    request: {} as Request,
    response: {} as Response,
    usuario: { id: 1, username: 'admin', rol: 'admin', nombre: 'Admin' },
    loaders: crearLoaders(),
  };
}
