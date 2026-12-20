# Proteger el nombre del cliente en pedidos

## Problema

`pedido(id)` es pública y `Pedido.cliente` muestra el nombre guardado en el pedido. Esa combinación permite consultar nombres sin iniciar sesión.

## Cambio

El campo `Pedido.cliente` se muestra a su dueño y al personal autenticado (ADMIN, BARISTA o MOZO), porque el panel administrativo lo usa para listar pedidos. Para visitas y otros clientes devuelve `null`. El resto de la consulta pública de seguimiento no cambia.

## Verificación

`tests/graphql.campo-sensible.test.ts` comprueba que el campo queda oculto para visitantes y otros clientes, y visible para el dueño y para personal ADMIN, BARISTA y MOZO. La suite `npm test` aprobó el 2026-12-11 (23 archivos, 74 tests). La prueba no demuestra por sí sola aprobación previa de la especificación.
