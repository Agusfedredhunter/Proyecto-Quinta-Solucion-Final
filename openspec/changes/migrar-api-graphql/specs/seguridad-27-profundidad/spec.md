# Falla 27: consultas profundas

## Requisito y escenario

**Dado** una operación con más de seis niveles, **cuando** se valida, **entonces** se rechaza antes de ejecutar resolvers.

La falla 27 corresponde a seguridad; los nombres CA usados por los tests son identificadores funcionales distintos.

## Control y cobertura

`src/graphql/seguridad.ts` limita la profundidad. El error de exceso se formatea como `TOO_MANY_REQUESTS`. `tests/graphql.seguridad-http.test.ts` comprueba el rechazo y el código GraphQL.

## Estado de evidencia

La prueba está incluida en `npm run test:seguridad`, que aprobó el 2026-12-11 (13 archivos, 48 tests). La observación manual se describe en `docs/SEGURIDAD-GRAPHQL.md`; falta su solicitud y respuesta originales o una captura/exportación.
