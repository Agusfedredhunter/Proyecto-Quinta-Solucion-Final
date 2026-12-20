import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import { createRequire } from 'node:module';
import path from 'node:path';
import config from './config';

function obtenerConstructorPool(): typeof Pool {
  if (process.env.NODE_ENV !== 'test' || process.env.E2E_DATABASE === 'postgres') return Pool;
  const cargarModulo = createRequire(path.resolve('package.json'));
  const { newDb } = cargarModulo('pg-mem') as typeof import('pg-mem');
  return newDb().adapters.createPg().Pool as unknown as typeof Pool;
}

const ConstructorPool = obtenerConstructorPool();

export const pool = new ConstructorPool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  user: config.db.user,
  password: config.db.password,
  max: 10,
  idleTimeoutMillis: 30000,
});

pool.on('error', (err) => {
  console.error('[db] error inesperado en el pool:', err.message);
});

/**
 * Ejecuta una consulta y devuelve el resultado de `pg`.
 * @param text   Consulta SQL (preferiblemente parametrizada: $1, $2, ...)
 * @param params Valores de los parámetros
 *
 * El tipo `T` describe la forma de cada fila: `db.query<Producto>(...)`.
 */
// ============================================================
// CÓDIGO ORIGINAL DEL REPOSITORIO DEL TP
// Funcionalidad: ejecución centralizada de consultas tipadas
// ============================================================
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}
