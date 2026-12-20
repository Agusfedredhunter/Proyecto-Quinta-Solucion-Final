import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db';
import * as pedidos from '../src/services/pedidos.service';
import * as resenas from '../src/services/comentarios.service';
import * as usuarios from '../src/services/usuarios.service';

beforeAll(async () => {
  await pool.query(`CREATE TABLE usuarios (
      id SERIAL PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      rol TEXT NOT NULL DEFAULT 'cliente',
      nombre TEXT,
      creado_en TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`CREATE TABLE productos (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL UNIQUE,
      tipo TEXT NOT NULL,
      variedad TEXT,
      tamano TEXT,
      gramos INTEGER,
      precio_base NUMERIC(10, 2) NOT NULL DEFAULT 0,
      precio_por_gramo NUMERIC(10, 2) NOT NULL DEFAULT 0,
      descripcion TEXT,
      activo BOOLEAN NOT NULL DEFAULT TRUE
    )`);
  await pool.query(`CREATE TABLE pedidos (
      id SERIAL PRIMARY KEY,
      mesa TEXT,
      cliente TEXT,
      estado TEXT NOT NULL DEFAULT 'abierto',
      total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      creado_en TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`CREATE TABLE pedido_items (
      id SERIAL PRIMARY KEY,
      pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
      producto_id INTEGER NOT NULL REFERENCES productos(id),
      cantidad INTEGER NOT NULL,
      precio_unitario NUMERIC(10, 2) NOT NULL DEFAULT 0
    )`);
  await pool.query(`CREATE TABLE comentarios (
      id SERIAL PRIMARY KEY,
      autor TEXT,
      texto TEXT,
      calificacion INTEGER,
      creado_en TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(
    `INSERT INTO productos (nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    ['Espresso Mediano Colombia', 'espresso', 'Colombia', 'Mediano', 27, 2500, 180, 'Cafe de Colombia']
  );
});

afterAll(async () => {
  await pool.end();
});

describe('Persistencia de pedidos y reseñas sin Docker', () => {
  it('CA-4: guarda el pedido y sus ítems y permite recuperarlos desde el servicio', async () => {
    const creado = await pedidos.crear({
      mesa: '4',
      cliente: 'Cliente de prueba',
      items: [{ productoId: 1, cantidad: 2 }],
    });

    expect(creado).not.toBeNull();
    expect(Number(creado?.total)).toBe(14720);
    const recuperado = await pedidos.obtenerConItems(creado!.id);
    expect(recuperado).not.toBeNull();
    expect(recuperado?.items).toHaveLength(1);
    expect(recuperado?.items[0]?.producto_nombre).toBe('Espresso Mediano Colombia');
    expect(Number(recuperado?.items[0]?.precio_unitario)).toBe(7360);
  });

  it('CA-7: guarda y recupera una reseña desde el servicio', async () => {
    const creada = await resenas.crear({
      autor: 'cliente_prueba',
      texto: 'Buen café',
      calificacion: 5,
    });

    const listado = await resenas.listar();
    expect(listado).toHaveLength(1);
    expect(listado[0]).toMatchObject({
      id: creada.id,
      autor: 'cliente_prueba',
      texto: 'Buen café',
      calificacion: 5,
    });
  });

  it('TP4: el login usa hashes, rechaza inyección SQL y no expone hashes al listar usuarios', async () => {
    const password = 'ClaveDePruebaSegura!';
    const hash = await bcrypt.hash(password, 4);
    await pool.query(
      'INSERT INTO usuarios (username, password, rol, nombre) VALUES ($1, $2, $3, $4)',
      ['admin_prueba', hash, 'admin', 'Admin de prueba']
    );

    const autentica = await usuarios.autenticar('admin_prueba', password);
    expect(autentica?.username).toBe('admin_prueba');
    expect(await usuarios.autenticar('admin_prueba', 'incorrecta')).toBeNull();
    expect(await usuarios.autenticar("' OR 1=1 --", password)).toBeNull();

    const listado = await usuarios.listar();
    expect(listado[0]).not.toHaveProperty('password');
  });
});
