# Cola de barra

## Requisito

El personal autorizado consulta pedidos y cambia sus estados según las transiciones permitidas: `PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO`; `CANCELADO` solo se permite desde `PENDIENTE`. La pantalla de barra muestra pendientes y en preparación, actualiza la cola cada diez segundos y tras una mutación exitosa.

### CA-6
**Dado** personal autenticado con rol autorizado, **cuando** consulta o cambia pedidos, **entonces** se aplican permisos y transiciones válidas; una transición inválida devuelve `BAD_USER_INPUT`.

### CA-16
**Dado** personal de barra que abre `barra.html`, **cuando** consulta y avanza pedidos, **entonces** ve la cola correspondiente y esta se actualiza periódicamente y tras una mutación exitosa.

## SDL y errores

`pedidos(mesaId: Int, estado: EstadoPedido, limit: Int = 50): [Pedido!]!`; `cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!`. Sin sesión: `UNAUTHENTICATED`; rol insuficiente: `FORBIDDEN`; transición inválida: `BAD_USER_INPUT`.

## Diseño y cobertura

Reglas de estado en `src/estados-pedido.ts`; autorización en resolvers y servicios. Tests: `tests/graphql.estados.test.ts`, `tests/graphql.autorizacion.test.ts`, `tests/graphql.pedidos-api.test.ts` y dos recorridos en `tests/e2e/pedidos.spec.ts`.

## Estado

La cobertura automatizada unitaria y E2E está presente. `npm test` aprobó 23 archivos y 74 tests el 2026-12-11. `npm run test:e2e` aprobó ese día los dos recorridos: envío de pedido desde el sitio y avance del pedido a `LISTO` por una barista.
