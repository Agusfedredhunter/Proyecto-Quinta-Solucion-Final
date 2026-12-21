# Sesión

## Requisito

`login` y `logout` usan la cookie de sesión existente. `yo` devuelve al usuario actual o `null`. El mensaje de login no distingue entre usuario inexistente y contraseña incorrecta.

### CA-8
**Dado** un inicio o cierre de sesión, **cuando** se ejecuta, **entonces** se conserva el contrato de cookie; `yo` refleja la sesión y el error de login no distingue usuario de contraseña.

## SDL y errores

`login(usuario: String!, contrasena: String!): Usuario!`; `logout: Boolean!`; `yo: Usuario`. Login fallido usa mensaje genérico; el límite de intentos usa `TOO_MANY_REQUESTS`.

## Diseño y cobertura

Se reutiliza `src/middleware/sesion.ts` desde `src/graphql/contexto.ts`. Tests: `tests/graphql.login.test.ts`, `tests/graphql.sesion.test.ts` y `tests/graphql.seguridad-http.test.ts`. El conteo individual de logins con alias también se describe en la spec de falla 26.

## Estado

La cobertura automatizada citada está presente. `npm test` aprobó el 2026-12-11: 23 archivos y 74 tests; la prueba HTTP de sesión también pasó en ejecución dirigida (1 test). Los commits permiten consultar cambios históricos, pero no prueban por sí solos la aprobación previa de la especificación.
