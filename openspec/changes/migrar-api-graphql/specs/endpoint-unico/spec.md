# API GraphQL en un endpoint

## Requisito

La consigna dirige las operaciones de dominio a `/graphql` por POST y conserva `GET /api/salud` y `POST /api/admin/imagenes`. La cookie CSRF se emite al servir páginas y se envía en el header de la carga de imágenes; no existe una ruta separada `/api/csrf-token`. `src/app.ts` rechaza todos los métodos distintos de POST en `/graphql` con HTTP 405.

### CA-1
**Dado** el servidor iniciado, **cuando** llega una consulta GraphQL por POST, **entonces** se ejecuta contra el esquema; **cuando** se intenta una mutación por GET, **entonces** se rechaza.

## Contrato y errores

El SDL de producción está en `src/graphql/schema.graphql`. Los errores de parseo o validación se devuelven en `errors[]`; la mutación por GET se rechaza en la capa HTTP/GraphQL.

## Diseño y cobertura

Apollo Server se monta desde `src/app.ts`. Tests identificados: `tests/graphql.http.test.ts`, `tests/graphql.seguridad-http.test.ts` y `tests/graphql.rest.test.ts`. Este último prueba un conjunto de rutas REST de dominio con GET; no demuestra por sí solo que se hayan comprobado todos los métodos y rutas.

## Estado

- Implementación: middleware GraphQL y rutas citadas presentes en `src/app.ts`.
- Cobertura automatizada: POST, mutaciones GET y rutas seleccionadas.
- Ejecución: `npm test` aprobó el 2026-12-11 (23 archivos, 74 tests); en esta ejecución están incluidos los tests HTTP citados.
- Evidencia externa: no hay una decisión pendiente sobre `/api/csrf-token` o GET; la documentación describe el comportamiento verificado en el código y los tests.
