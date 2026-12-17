# Falla 31: sugerencias del esquema

## Requisito y escenario

**Dado** `NODE_ENV=production`, **cuando** se consulta un campo inexistente, **entonces** el error no sugiere nombres de campos válidos.

## Control y cobertura

La configuración de producción oculta detalles del esquema en `src/graphql/servidor.ts`. `tests/graphql.produccion.test.ts` comprueba que el mensaje para un campo escrito incorrectamente no incluya `cambiarRol` ni la sugerencia “Quisiste decir”.

## Estado de evidencia

La prueba está incluida en `npm run test:seguridad`, que aprobó el 2026-12-11 (13 archivos, 48 tests). La observación manual descrita en `docs/SEGURIDAD-GRAPHQL.md` no tiene evidencia primaria localizada; hacen falta la solicitud/respuesta originales o una captura/exportación.
