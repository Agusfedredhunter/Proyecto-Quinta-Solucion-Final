# Falla 26: abuso de alias

## Requisito y escenario

**Dado** un POST GraphQL con más de diez alias, **cuando** se valida, **entonces** se rechaza; cada ejecución del campo `login` consume un intento aunque use alias.

La falla 26 es la numeración de seguridad de la consigna. Los tests asociados usan CA funcionales y esa numeración no debe confundirse con CA-26.

## Control y cobertura

`src/graphql/seguridad.ts` limita los alias y el resolver de login cuenta los intentos por ejecución. El exceso de alias se formatea como `TOO_MANY_REQUESTS`. `tests/graphql.seguridad-http.test.ts` comprueba el rechazo de más de diez alias; `tests/graphql.login.test.ts` comprueba el conteo de intentos con alias.

## Estado de evidencia

Los tests están incluidos en `npm run test:seguridad`, que aprobó el 2026-12-11 (13 archivos, 48 tests). `docs/SEGURIDAD-GRAPHQL.md` describe una observación manual; falta su solicitud y respuesta originales o una captura/exportación que permita corroborarla.
