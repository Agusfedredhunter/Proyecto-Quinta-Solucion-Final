const fs = require('node:fs');
const path = require('node:path');

const archivo = path.join(__dirname, '..', 'src', 'graphql', 'generated.ts');
let contenido = fs.readFileSync(archivo, 'utf8');
const cambios = [
  ['SubscriptionSubscribeFn<any, TParent, TContext, TArgs>', 'SubscriptionSubscribeFn<unknown, TParent, TContext, TArgs>'],
  ['SubscriptionResolveFn<TResult, any, TContext, TArgs>', 'SubscriptionResolveFn<TResult, unknown, TContext, TArgs>'],
  ['(...args: any[]) => SubscriptionObject', '(...args: unknown[]) => SubscriptionObject'],
];

for (const [anterior, nuevo] of cambios) {
  if (!contenido.includes(anterior)) {
    throw new Error(`No se encontró el tipo generado esperado: ${anterior}`);
  }
  contenido = contenido.replace(anterior, nuevo);
}

fs.writeFileSync(archivo, contenido);
