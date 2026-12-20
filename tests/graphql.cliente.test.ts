import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import vm from 'node:vm';

async function ejecutarCliente(respuestaHttp: { ok: boolean; status: number }, cuerpo: unknown) {
  const codigo = await readFile(join(process.cwd(), 'src/public/js/graphql.js'), 'utf8');
  const contexto = {
    window: {},
    fetch: async () => ({
      ok: respuestaHttp.ok,
      status: respuestaHttp.status,
      json: async () => cuerpo,
    }),
  };
  vm.runInNewContext(codigo, contexto);
  const api = contexto.window as { OrigenGraphQL: { consultar: (operacion: string) => Promise<{
    data: unknown;
    ok: boolean;
    status: number;
    errors: Array<{ message: string }>;
    error: string;
  }> } };
  return api.OrigenGraphQL.consultar('query { yo { id } }');
}

describe('Cliente GraphQL', () => {
  it('conserva data null cuando GraphQL devuelve errores parciales', async () => {
    const resultado = await ejecutarCliente({ ok: true, status: 200 }, { data: null, errors: [{ message: 'No autorizado' }] });
    assert.equal(resultado.data, null);
    assert.equal(resultado.ok, false);
    assert.equal(resultado.status, 200);
    assert.equal(resultado.error, 'No autorizado');
    assert.equal(resultado.errors.length, 1);
  });

  it('usa un objeto vacío si la respuesta no incluye data', async () => {
    const resultado = await ejecutarCliente({ ok: false, status: 400 }, { errors: [{ message: 'Consulta inválida' }] });
    assert.equal(JSON.stringify(resultado.data), '{}');
  });
});
