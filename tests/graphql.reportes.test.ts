import { describe, expect, it } from 'vitest';
import type { QueryResult, QueryResultRow } from 'pg';
import { reportePorOrigenConConsulta } from '../src/services/reportes.service';

describe('Seguridad SQL de reportes GraphQL', () => {
  it('TP4: mantiene los filtros del reporte en parámetros SQL', async () => {
    let sqlEjecutado = '';
    let parametros: unknown[] = [];
    const consulta = async <T extends QueryResultRow>(sql: string, valores: unknown[] = []): Promise<QueryResult<T>> => {
      sqlEjecutado = sql;
      parametros = valores;
      return { command: 'SELECT', rowCount: 0, oid: 0, fields: [], rows: [] };
    };
    const entrada = "2026-01-01'; DROP TABLE pedidos; --";

    await reportePorOrigenConConsulta(consulta, entrada, null);

    expect(sqlEjecutado).toContain('pe.creado_en >= $1::timestamptz');
    expect(sqlEjecutado).not.toContain(entrada);
    expect(parametros).toEqual([entrada, null]);
  });
});
