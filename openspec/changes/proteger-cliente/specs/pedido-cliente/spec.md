# Pedido.cliente

## Problema

La query pública `pedido(id)` permite seguir el pedido, pero eso no implica que el nombre del cliente también sea público. El campo `Pedido.cliente` requiere una regla de autorización propia.

## Requisito

El campo `Pedido.cliente` devuelve `null` a visitantes y a clientes que no sean dueños del pedido. Devuelve el nombre al cliente dueño y al personal autenticado con rol ADMIN, BARISTA o MOZO.

### Escenarios

- **Dado** un pedido con nombre de cliente y una persona sin sesión, **cuando** consulta `pedido(id) { cliente }`, **entonces** recibe `cliente: null`.
- **Dado** un cliente autenticado que no es dueño, **cuando** consulta `pedido(id) { cliente }`, **entonces** recibe `cliente: null`.
- **Dado** el cliente dueño del pedido, **cuando** consulta `pedido(id) { cliente }`, **entonces** recibe el nombre del pedido.
- **Dado** personal autenticado con rol ADMIN, BARISTA o MOZO, **cuando** consulta `pedido(id) { cliente }`, **entonces** recibe el nombre del pedido.

## Relación con los criterios

Los archivos del proyecto usan CA-18 para esta regla. La documentación disponible no define CA-17 ni explica la numeración; no se le asigna significado. Esta spec se agregó después de parte de la implementación y no demuestra aprobación previa del grupo.

## Implementación y cobertura

La comprobación está en el resolver de `Pedido.cliente`. `tests/graphql.campo-sensible.test.ts` cubre visitante, otro cliente, dueño y personal con roles ADMIN, BARISTA y MOZO.

## Estado

La implementación y los casos para los tres roles de personal están presentes. La suite `npm test` aprobó el 2026-12-11: 23 archivos y 74 tests. La spec es retrospectiva y no demuestra aprobación previa.
