import { afterAll as after, describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import { ApolloServer } from '@apollo/server';
import { crearResolvers, type ServiciosCatalogoGraphQL } from '../src/graphql/resolvers';
import { listarConConsulta } from '../src/services/catalogo.service';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import { crearLoaders } from '../src/graphql/loaders';
import type { Producto } from '../src/tipos';
import type { QueryResult, QueryResultRow } from 'pg';

describe('Catálogo GraphQL', () => {
  it('CA-2: aplica los filtros y producto inexistente devuelve null', async () => {
    let filtrosAplicados: Parameters<ServiciosCatalogoGraphQL['listar']>[0] | undefined;
    const servicios: ServiciosCatalogoGraphQL = {
      listar: async (filtros) => {
        filtrosAplicados = filtros;
        return [{
          id: 5,
          activo: true,
          nombre: 'Expreso mediano Colombia',
          tipo: 'espresso',
          variedad: 'Colombia',
          tamano: 'mediano',
          gramos: 18,
          precio_base: 2500,
          precio_por_gramo: 180,
          descripcion: 'Café colombiano',
          precio: 7360,
        }];
      },
      obtener: async () => null,
    };
    const servidor = new ApolloServer({
      typeDefs: readFileSync(path.join(__dirname, '../src/graphql/schema.graphql'), 'utf8'),
      resolvers: crearResolvers(servicios),
    });
    await servidor.start();

    try {
      const resultado = await servidor.executeOperation({
        query: `query CatalogoFiltrado($filtro: FiltroProductos, $id: ID!) {
          productos(filtro: $filtro) { id tipo nombre precio }
          producto(id: $id) { id }
        }`,
        variables: {
          filtro: { tipo: 'EXPRESO', origen: 'Colombia', texto: 'mediano', precioMax: 7500 },
          id: '99999',
        },
      }, {
        contextValue: {
          request: {} as Request,
          response: {} as Response,
          usuario: null,
          loaders: crearLoaders(),
        } satisfies ContextoGraphQL,
      });

      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
        productos: [{ id: '5', tipo: 'EXPRESO', nombre: 'Expreso mediano Colombia', precio: 7360 }],
        producto: null,
      });
      assert.deepEqual(filtrosAplicados, {
        tipo: 'espresso', variedad: 'Colombia', q: 'mediano', limit: 50,
      });
    } finally {
      await servidor.stop();
    }
  });

  it('CA-3: GraphQL devuelve el precio calculado por el servicio de catálogo', async () => {
    const fila: Producto = {
      id: 5,
      activo: true,
      nombre: 'Expreso mediano Colombia',
      tipo: 'espresso',
      variedad: 'Colombia',
      tamano: 'mediano',
      gramos: 27,
      precio_base: 2500,
      precio_por_gramo: 180,
      descripcion: 'Café colombiano',
    };
    const consulta = async <T extends QueryResultRow = QueryResultRow>(
      _sql: string,
      _parametros: unknown[] = [],
    ): Promise<QueryResult<T>> => ({
      rows: [fila as unknown as T],
      command: 'SELECT',
      rowCount: 1,
      oid: 0,
      fields: [],
    });
    const servicios: ServiciosCatalogoGraphQL = {
      listar: (filtros) => listarConConsulta(consulta, filtros),
      obtener: async () => null,
    };
    const servidor = new ApolloServer({
      typeDefs: readFileSync(path.join(__dirname, '../src/graphql/schema.graphql'), 'utf8'),
      resolvers: crearResolvers(servicios),
    });
    await servidor.start();
    try {
      const resultado = await servidor.executeOperation({
        query: 'query PrecioDelDominio { productos { id precio } }',
      }, {
        contextValue: {
          request: {} as Request,
          response: {} as Response,
          usuario: null,
          loaders: crearLoaders(),
        } satisfies ContextoGraphQL,
      });
      assert.equal(resultado.body.kind, 'single');
      if (resultado.body.kind !== 'single') throw new Error('Se esperaba una respuesta individual.');
      assert.deepEqual(JSON.parse(JSON.stringify(resultado.body.singleResult.data)), {
        productos: [{ id: '5', precio: 7360 }],
      });
    } finally {
      await servidor.stop();
    }
  });
});
