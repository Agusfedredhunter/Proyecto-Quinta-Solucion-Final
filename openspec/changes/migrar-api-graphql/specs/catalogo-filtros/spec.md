# Catálogo con filtros

## Requisito

`productos` filtra por tipo, origen, texto y precio máximo con consultas parametrizadas. `producto(id)` devuelve `null` cuando no existe. Las listas respetan el límite descrito en la spec de seguridad 28.

### CA-2
**Dado** un filtro válido, **cuando** se consulta el catálogo, **entonces** se aplican sus filtros sin concatenar valores en SQL; **cuando** el ID no existe, **entonces** `producto` devuelve `null`.

## SDL y errores

`productos(filtro: FiltroProductos, limit: Int = 50): [Producto!]!`; `producto(id: ID!): Producto`. Las entradas inválidas usan `BAD_USER_INPUT` cuando corresponde.

## Diseño y cobertura

Resolver en `src/graphql/resolvers/index.ts`; consultas en `src/services/catalogo.service.ts`. Tests identificados: `tests/graphql.catalogo.test.ts` y `tests/graphql.paginas.test.ts`. La cobertura de precio CA-3 se describe en `precio-dominio/spec.md`.

## Estado

Implementación y tests de filtros, producto ausente y paginación están presentes. La suite `npm test` aprobó el 2026-12-11: 23 archivos y 74 tests.
