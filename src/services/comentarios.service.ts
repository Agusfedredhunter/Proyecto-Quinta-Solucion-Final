import * as db from '../db';
import type { QueryResult, QueryResultRow } from 'pg';
import type { Comentario } from '../tipos';
import { crearErrorHttp } from '../validacion';

export interface NuevoComentario {
  autor: string;
  texto: string;
  calificacion: number;
}

export interface ConsultaListaResenas {
  <T extends QueryResultRow = QueryResultRow>(sql: string, parametros?: unknown[]): Promise<QueryResult<T>>;
}

export async function listar(limite = 50): Promise<Comentario[]> {
  return listarConConsulta(db.query, limite);
}

export async function listarConConsulta(consulta: ConsultaListaResenas, limite = 50): Promise<Comentario[]> {
  const limit = Number.isSafeInteger(limite) ? Math.min(Math.max(limite, 1), 50) : 50;
  const { rows } = await consulta<Comentario>(
    'SELECT * FROM comentarios ORDER BY id DESC LIMIT $1',
    [limit]
  );
  return rows;
}
export async function crear({ autor, texto, calificacion }: NuevoComentario): Promise<Comentario> {
  if (
    typeof autor !== 'string' || autor.trim().length < 1 || autor.trim().length > 80 ||
    typeof texto !== 'string' || texto.trim().length < 1 || texto.length > 500
  ) {
    throw crearErrorHttp(400, 'El nombre o el texto de la reseña no son válidos.');
  }
  if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
    throw crearErrorHttp(400, 'La calificación debe ser un entero entre 1 y 5.');
  }


  const { rows } = await db.query<Comentario>(
    `INSERT INTO comentarios (autor, texto, calificacion)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [autor, texto, calificacion]
  );
  return rows[0];
}


export async function eliminar(id: number | string): Promise<Comentario | null> {
  const { rows } = await db.query<Comentario>(
    'DELETE FROM comentarios WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
}
