# Administración

## Requisito

Las operaciones administrativas requieren rol ADMIN. No se puede cambiar el propio rol. `probarConexion` conserva la validación de host permitido y no usa shell. La regla de validación existente no debe implementarse mediante ejecución de comandos del sistema.

### CA-9
**Dado** un usuario que ejecuta una operación administrativa, **cuando** no es ADMIN, **entonces** recibe `FORBIDDEN`; un admin no puede cambiar su propio rol y `probarConexion` solo acepta hosts permitidos.

## SDL y errores

Las operaciones incluyen `usuarios`, `cambiarRol`, `reportePorOrigen`, `probarConexion` y las mutaciones de productos y contraseña definidas en `src/graphql/schema.graphql`. Errores esperados: `UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT` y `NOT_FOUND`.

## Diseño y cobertura

Los resolvers están en `src/graphql/resolvers/admin.ts`; los servicios se pueden inyectar para aislar las pruebas. `tests/graphql.admin.test.ts` cubre consultas administrativas, cambio de rol, hosts permitidos, éxitos de crear/actualizar/eliminar productos y cambio de contraseña. También comprueba errores de cambio de rol, host, actualización de producto y contraseña. `tests/graphql.autorizacion.test.ts` cubre restricción de rol.

El test de errores de servicio recorre cada operación administrativa y comprueba `INTERNAL_SERVER_ERROR`. La suite `npm test` aprobó el 2026-12-11: 23 archivos y 74 tests.

## Estado

La implementación y los casos felices y de error descritos están presentes en el árbol de trabajo. Los casos están incluidos en la ejecución de `npm test` del 2026-12-11 (23 archivos, 74 tests aprobados).
