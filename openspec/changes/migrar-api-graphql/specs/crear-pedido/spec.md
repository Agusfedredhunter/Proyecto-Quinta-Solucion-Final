# Crear pedido

## Requisito

`crearPedido` acepta una mesa opcional y de 1 a 20 ítems; cada cantidad es un entero de 1 a 20. El servicio calcula el total y asigna el estado inicial `PENDIENTE`.

### CA-4
**Dado** un pedido válido, **cuando** se crea, **entonces** el servicio calcula el total y devuelve el estado `PENDIENTE`; una mesa o producto inexistente se informa como `BAD_USER_INPUT`.

## SDL y errores

`input NuevoPedidoInput { mesaId: Int items: [ItemPedidoInput!]! }`; `crearPedido(input: NuevoPedidoInput!): Pedido!`. Las entradas inválidas usan `BAD_USER_INPUT`.

## Diseño y cobertura

`tests/graphql.pedidos-api.test.ts` y `tests/graphql.validacion.test.ts` cubren creación, pedido sin mesa, producto inexistente y un `mesaId` fuera del rango permitido. El caso comprueba el límite 1-40; no consulta una entidad de mesa persistida.

## Estado

La implementación y los casos indicados están presentes. La persistencia y recuperación del pedido se prueban con `pg-mem` en `tests/graphql.persistencia.test.ts`; la suite `npm test` aprobó el 2026-12-11 (23 archivos, 74 tests). La validación comprueba el rango de mesa, no la existencia de una entidad persistida de mesa.
