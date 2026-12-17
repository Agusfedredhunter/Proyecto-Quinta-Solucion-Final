# Falla 30: autorización por campo

## Requisito y escenario

**Dado** una consulta pública que navega a `Mesa.pedidos`, **cuando** el usuario no tiene el rol requerido, **entonces** el acceso al campo se rechaza aunque la query raíz sea pública.

## SDL y control

`Mesa.pedidos(estado: EstadoPedido, limit: Int): [Pedido!]!`. El resolver verifica autorización y responde con el error correspondiente al contexto.

La privacidad de `Pedido.cliente` es una regla separada: seguir un pedido no vuelve público el nombre del cliente. Está descrita en `../../../proteger-cliente/specs/pedido-cliente/spec.md` (CA-18).

## Cobertura automatizada

`tests/graphql.campo-sensible.test.ts` comprueba que un usuario con rol CLIENTE recibe `FORBIDDEN` al navegar a `Mesa.pedidos`. `tests/graphql.autorizacion.test.ts` aporta cobertura de permisos. El caso específico citado no prueba por separado visitante, ADMIN, BARISTA y MOZO.

## Estado de evidencia manual

La suite `npm run test:seguridad` aprobó el 2026-12-11 (13 archivos, 48 tests). `docs/SEGURIDAD-GRAPHQL.md` relata una observación manual; falta su solicitud y respuesta originales o una captura/exportación que la respalde.
