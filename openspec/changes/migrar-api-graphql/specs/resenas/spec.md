# Reseñas

## Requisito

Crear una reseña requiere sesión, texto de 1 a 500 caracteres y puntaje de 1 a 5. El texto se almacena como dato y se muestra escapado.

### CA-7
**Dado** un usuario autenticado y una reseña válida, **cuando** la crea, **entonces** se guarda con el autor de la sesión; las entradas fuera de rango se rechazan.

## SDL y errores

`crearResena(texto: String!, puntaje: Int!): Resena!`; `Resena` incluye autor, texto, puntaje y fecha. Sin sesión: `UNAUTHENTICATED`; entrada inválida: `BAD_USER_INPUT`.

## Diseño y cobertura

El resolver usa `src/services/comentarios.service.ts`; el front trata el texto como texto. Tests: `tests/graphql.resenas-api.test.ts`, `tests/graphql.validacion.test.ts` y `tests/graphql.autorizacion.test.ts`.

## Estado

Hay cobertura automatizada de autenticación, validación, datos devueltos y persistencia con `pg-mem` dentro de la suite sin Docker. `npm test` aprobó el 2026-12-11: 23 archivos y 74 tests.
