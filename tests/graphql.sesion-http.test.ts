import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app';
import { pool } from '../src/db';

beforeAll(async () => {
  await pool.query(`CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    rol TEXT NOT NULL,
    nombre TEXT,
    creado_en TIMESTAMPTZ DEFAULT now()
  )`);
  await pool.query(
    'INSERT INTO usuarios (username, password, rol, nombre) VALUES ($1, $2, $3, $4)',
    ['http_barista', await bcrypt.hash('ClavePrueba123!', 4), 'barista', 'Barista HTTP']
  );
});

afterAll(async () => {
  await pool.end();
});

describe('Sesión GraphQL por HTTP', () => {
  it('CA-8: conserva la cookie de login para yo y la invalida al cerrar sesión', async () => {
    const login = await request(app).post('/graphql').send({
      query: 'mutation Login($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }',
      variables: { usuario: 'http_barista', contrasena: 'ClavePrueba123!' },
    });
    expect(login.status).toBe(200);
    expect(login.body.data.login).toMatchObject({ usuario: 'http_barista', rol: 'BARISTA' });
    const setCookies = login.headers['set-cookie'] as unknown as string[];
    const cookieSesion = setCookies.find((cookie) => cookie.startsWith('sid='));
    expect(cookieSesion).toBeDefined();
    expect(cookieSesion).toMatch(/httponly/i);
    expect(cookieSesion).toMatch(/samesite=lax/i);
    const cookie = cookieSesion?.split(';', 1)[0];
    expect(cookie).toBeTruthy();

    const yo = await request(app).post('/graphql').set('Cookie', cookie as string).send({
      query: 'query YoHTTP { yo { usuario rol } }',
    });
    expect(yo.body.data.yo).toEqual({ usuario: 'http_barista', rol: 'BARISTA' });

    const logout = await request(app).post('/graphql').set('Cookie', cookie as string).send({
      query: 'mutation LogoutHTTP { logout }',
    });
    expect(logout.body.data.logout).toBe(true);

    const despues = await request(app).post('/graphql').set('Cookie', cookie as string).send({
      query: 'query YoTrasLogout { yo { usuario } }',
    });
    expect(despues.body.data.yo).toBeNull();
  });
});
