import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { expressMiddleware } from '@as-integrations/express4';
import { crearServidorGraphQL } from '../src/graphql/servidor';
import type { QueryResult, QueryResultRow } from 'pg';
import { crearLoadersConConsulta, type ConsultaGraphQL } from '../src/graphql/loaders';
import type { ContextoGraphQL } from '../src/graphql/contexto';
import type { Resolvers } from '../src/graphql/generated';
import { resolvers } from '../src/graphql/resolvers';
import type { PedidoSource } from '../src/graphql/tipos';
import type { Producto } from '../src/tipos';

describe('DataLoader GraphQL', () => {
  it('CA-10: POST /graphql resuelve veinte pedidos con dos consultas SQL por lote', async () => {
    const pedidos: PedidoSource[] = Array.from({ length: 20 }, (_unused, indice) => ({
      id: indice + 1,
      mesa: '4',
      cliente: 'cliente',
      estado: 'abierto',
      total: 7360,
      creado_en: new Date('2026-01-01T12:00:00.000Z'),
    }));
    const productos: Producto[] = pedidos.map((pedido) => ({
      id: pedido.id,
      activo: true,
      nombre: `Expreso ${pedido.id}`,
      tipo: 'espresso',
      variedad: 'Colombia',
      tamano: 'mediano',
      gramos: 18,
      precio_base: 2500,
      precio_por_gramo: 180,
      descripcion: 'Café',
    }));
    const items = pedidos.map((pedido) => ({
      id: pedido.id,
      pedido_id: pedido.id,
      producto_id: pedido.id,
      cantidad: 1,
      precio_unitario: 7360,
      producto_nombre: '',
    }));
    const consultas: string[] = [];
    const consulta: ConsultaGraphQL = async <T extends QueryResultRow>(sql: string): Promise<QueryResult<T>> => {
      consultas.push(sql);
      const filas: unknown[] = sql.includes('FROM pedido_items') ? items
        : sql.includes('FROM productos') ? productos
          : [];
      return {
        command: 'SELECT', rowCount: filas.length, oid: 0, fields: [], rows: filas as T[],
      };
    };
    const mapa: Resolvers = {
      ...resolvers,
      Query: { ...resolvers.Query, pedidos: () => pedidos },
    };
    const servidor = crearServidorGraphQL('development', mapa);
    await servidor.start();
    const aplicacion = express();
    aplicacion.use(express.json());
    aplicacion.use('/graphql', expressMiddleware(servidor, {
      context: async ({ req, res }) => ({
        request: req,
        response: res,
        usuario: { id: 9, username: 'barista', rol: 'barista', nombre: 'Barista' },
        loaders: crearLoadersConConsulta(consulta),
      } satisfies ContextoGraphQL),
    }));
    try {
      const resultado = await request(aplicacion).post('/graphql').send({
        query: 'query PedidosConRelaciones { pedidos { id mesa { numero } items { cantidad subtotal producto { id nombre } } } }',
      });
      assert.equal(resultado.status, 200);
      assert.equal(resultado.body.errors, undefined);
      assert.equal(resultado.body.data.pedidos.length, 20);
      assert.equal(consultas.length, 2);
      assert.ok(consultas[0]?.includes('pedido_items'));
      assert.match(consultas[0] ?? '', /fila <= 20/);
      assert.ok(consultas[1]?.includes('productos'));
    } finally {
      await servidor.stop();
    }
  });
});
