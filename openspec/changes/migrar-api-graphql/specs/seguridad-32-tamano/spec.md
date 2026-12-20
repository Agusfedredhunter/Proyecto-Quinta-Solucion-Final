# Falla 32: tamaño del body

## Requisito y escenario

**Dado** un body GraphQL mayor a 100 KB, **cuando** se envía a la API, **entonces** se rechaza antes de procesar la operación.

## Control y cobertura

`src/app.ts` limita el body GraphQL a 100 KB y responde con HTTP 413 cuando Express detecta exceso. `tests/graphql.seguridad-http.test.ts` comprueba el status 413 para un documento grande.

El test no comprueba el cuerpo de la respuesta ni el tamaño exacto del límite efectivo; esta spec no afirma esos detalles.

## Estado de evidencia

La prueba está incluida en `npm run test:seguridad`, que aprobó el 2026-12-11 (13 archivos, 48 tests). `docs/SEGURIDAD-GRAPHQL.md` relata una observación manual; falta su solicitud/respuesta originales o una captura/exportación que respalde el tamaño enviado y la respuesta.
