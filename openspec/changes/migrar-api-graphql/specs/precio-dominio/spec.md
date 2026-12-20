# Precio calculado por el dominio

## Requisito

El precio GraphQL lo calcula la lógica de dominio de catálogo; el cliente no debe recalcularlo. El expreso mediano de Colombia cuesta 7360 en el caso documentado.

### CA-3
**Dado** un producto del catálogo, **cuando** se consulta su precio, **entonces** se devuelve el valor calculado por el dominio; para el producto de referencia, el valor es 7360.

## SDL y errores

`type Producto { precio: Int! }`. Si el producto no existe, `producto` devuelve `null`.

## Diseño y cobertura

El cálculo se encuentra en `src/catalogo.ts` y se aplica desde el servicio de catálogo. `tests/graphql.catalogo.test.ts` contiene pruebas con servicios sustituidos y un caso que usa `listarConConsulta` con un adaptador SQL simulado para obtener el precio 7360. Ese caso no usa PostgreSQL real.

## Estado

El comportamiento y el test descrito están presentes. La suite `npm test` aprobó el 2026-12-11: 23 archivos y 74 tests. El caso de precio usa un adaptador SQL simulado, no PostgreSQL real.
