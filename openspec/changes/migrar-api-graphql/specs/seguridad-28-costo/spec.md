# Falla 28: consultas costosas

## Requisito y escenario

**Dado** una operación cuyo costo excede el máximo o un campo de lista con un límite no permitido, **cuando** se valida, **entonces** se rechaza antes de ejecutar resolvers.

La falla 28 es una numeración de seguridad, no el CA-28 de los nombres de tests.

## Controles y errores

En `src/graphql/seguridad.ts`:

- Se cuentan hasta 200 campos; exceder el máximo se rechaza como exceso de costo.
- El costo ponderado máximo es 12.000.
- Los campos `productos`, `pedidos`, `resenas` y `usuarios` reciben un factor según `limit`, acotado a 50. Si no hay argumento literal utilizable, el factor es 50.
- Cada campo `items` aporta un factor de costo de 20. Es distinto del límite de resultados: `src/graphql/loaders.ts` carga como máximo 20 ítems por pedido.
- Un argumento literal `limit` mayor a 50 se rechaza con `BAD_USER_INPUT`; no es el mismo error que exceder alias, profundidad o costo, que se formatea como `TOO_MANY_REQUESTS`.

## Cobertura automatizada

`tests/graphql.seguridad-http.test.ts` comprueba el exceso de campos/costo, el costo de listas anidadas, la consulta permitida de cola y el rechazo de `limit: 51`. `tests/graphql.paginas.test.ts` comprueba límites y parámetros SQL. La suite de seguridad aprobó el 2026-12-11: 13 archivos y 48 tests.

## Estado de evidencia manual

`docs/SEGURIDAD-GRAPHQL.md` relata una observación manual; no se encontraron capturas ni exportación original.
