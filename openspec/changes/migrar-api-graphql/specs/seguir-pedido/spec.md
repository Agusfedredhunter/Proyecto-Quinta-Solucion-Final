# Seguir pedido

## Requisito

Una persona puede consultar un pedido por ID sin iniciar sesión y ver estado, ítems y total. Esta visibilidad no incluye automáticamente el campo `Pedido.cliente`, cuya autorización se define por separado en CA-18.

### CA-5
**Dado** un ID existente, **cuando** se consulta `pedido`, **entonces** devuelve estado, ítems y total sin requerir sesión; si el pedido no existe, devuelve `NOT_FOUND`.

## SDL y errores

`pedido(id: ID!): Pedido`; el tipo `Pedido` incluye `estado`, `items`, `total` y `creadoEn`. El ID inexistente usa `NOT_FOUND`. El campo `cliente` se rige por `../../../proteger-cliente/specs/pedido-cliente/spec.md` (CA-18).

## Diseño y cobertura

El resolver consulta el servicio de pedidos y los ítems se cargan con DataLoader. `tests/graphql.pedidos-api.test.ts` cubre seguimiento anónimo y pedido inexistente; `tests/graphql.campo-sensible.test.ts` cubre por separado el campo `cliente`.

## Estado

La cobertura automatizada de CA-5 está presente y se incluyó en `npm test`, que aprobó el 2026-12-11 (23 archivos, 74 tests). La regla adicional de CA-18 tiene una spec retrospectiva y su cobertura de roles se limita a los casos indicados en esa spec.
