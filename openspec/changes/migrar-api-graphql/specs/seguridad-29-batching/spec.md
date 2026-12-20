# Falla 29: batching HTTP

## Requisito y escenario

**Dado** un arreglo de operaciones GraphQL en un POST, **cuando** llega a la API, **entonces** la solicitud se rechaza.

## Control y cobertura

`tests/graphql.seguridad-http.test.ts` envía un arreglo al endpoint y comprueba que la respuesta tenga status de error. El test no establece qué componente rechaza la solicitud.

Ese test no comprueba efectos laterales de las operaciones ni fija el formato o contenido del cuerpo de error; esta spec no afirma esos resultados.

## Estado de evidencia

La prueba está incluida en `npm run test:seguridad`, que aprobó el 2026-12-11 (13 archivos, 48 tests). `docs/SEGURIDAD-GRAPHQL.md` describe una observación manual; falta su solicitud y respuesta originales o una captura/exportación que permita corroborarla.
