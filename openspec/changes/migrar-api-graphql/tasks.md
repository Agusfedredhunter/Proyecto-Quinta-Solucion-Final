# Estado, cobertura y entregables

Este archivo distingue la implementación, los tests presentes, las ejecuciones verificadas y la evidencia humana pendiente. Las specs están versionadas, pero el historial no prueba por sí solo su aprobación previa.

## Resumen de estado (2026-12-11)

- **Implementación:** el endpoint GraphQL, las operaciones documentadas y los controles indicados en las specs están presentes en el repositorio; el detalle y sus límites aparecen en las matrices siguientes.
- **Cobertura automatizada:** `npm test` aprobó 23 archivos y 74 tests; `npm run test:seguridad` aprobó 13 archivos y 48 tests; `npm run check:security` aprobó 37/37 controles. Los E2E aprobaron 2/2 recorridos con `npm run test:e2e`.
- **Herramientas:** `npm run codegen` y `npm run typecheck` terminaron correctamente. Estos resultados son ejecuciones registradas para esa fecha; no afirman que se hayan repetido después.
- **Evidencia humana:** siguen pendientes las mediciones de DevTools, las exportaciones originales de IA, la evidencia primaria de las observaciones manuales, las revisiones de PR y la validación grupal indicadas al final.
- **Decisiones externas:** hace falta resolver si se incorporan los reportes REST sin equivalente en el SDL y validar la correspondencia con las 24 correcciones oficiales del TP4.

En las tablas, **cubierto** significa que existe al menos un test automatizado identificable; no implica cobertura exhaustiva ni demuestra una ejecución distinta de las que se consignan arriba. **Pendiente de evidencia** se reserva para artefactos o decisiones que los tests no pueden aportar.

## Matriz de funcionalidades y cobertura

| Funcionalidad / criterio | Implementación y tests identificados | Estado de cobertura y límite de evidencia |
|---|---|---|
| Endpoint GraphQL, CA-1 | `src/app.ts`; `tests/graphql.http.test.ts`, `tests/graphql.rest.test.ts`, `tests/graphql.seguridad-http.test.ts` | El endpoint acepta solo POST. Las pruebas comprueban formato HTTP, rechazo de GET y rutas REST de dominio retiradas. `tests/graphql.rest.test.ts` también verifica páginas y `/api/salud`. No existe `/api/csrf-token`; el cliente usa la cookie CSRF emitida al servir páginas. |
| Filtros de catálogo, CA-2 | `src/services/catalogo.service.ts`; `tests/graphql.catalogo.test.ts`, `tests/graphql.paginas.test.ts` | Los casos forman parte de la suite actual `npm test`, aprobada el 2026-12-11. |
| Precio de dominio, CA-3 | `tests/graphql.catalogo.test.ts` usa `listarConConsulta` con un adaptador SQL simulado y verifica el valor 7360; otras pruebas de catálogo sustituyen servicios. | Cobertura del cálculo por la función de servicio con SQL simulado. No es prueba de integración con PostgreSQL real. |
| Crear pedido, CA-4 | `tests/graphql.pedidos-api.test.ts`, `tests/graphql.validacion.test.ts`, `tests/graphql.persistencia.test.ts` | Hay casos de creación, pedido sin mesa, producto inexistente, validación de mesa y persistencia/recuperación mediante `pg-mem`. No se encontró un test explícito de mesa inexistente. |
| Seguimiento, CA-5 | `tests/graphql.pedidos-api.test.ts`; privacidad adicional en `tests/graphql.campo-sensible.test.ts` | Hay caso anónimo y pedido inexistente. La visibilidad de `Pedido.cliente` se trata por separado en CA-18. |
| Permisos y transiciones, CA-6 | `tests/graphql.autorizacion.test.ts`, `tests/graphql.estados.test.ts`, `tests/graphql.pedidos-api.test.ts` | Los casos forman parte de la suite actual `npm test`, aprobada el 2026-12-11. |
| Reseñas, CA-7 | `tests/graphql.resenas-api.test.ts`, `tests/graphql.validacion.test.ts`, `tests/graphql.autorizacion.test.ts`, `tests/graphql.persistencia.test.ts` | Hay cobertura de sesión, texto, validación, datos devueltos y persistencia/recuperación con `pg-mem`. |
| Sesión, CA-8 | `tests/graphql.login.test.ts`, `tests/graphql.sesion.test.ts`, `tests/graphql.sesion-http.test.ts`, `tests/graphql.seguridad-http.test.ts` | Los casos forman parte de la suite actual `npm test`, aprobada el 2026-12-11; la prueba HTTP de sesión también pasó dirigida. |
| Administración, CA-9 | `tests/graphql.admin.test.ts`, `tests/graphql.autorizacion.test.ts` | Los casos forman parte de la suite actual `npm test`, aprobada el 2026-12-11. |
| DataLoader, CA-10 | `tests/graphql.n-plus-1.test.ts` | Supertest envía POST a `/graphql`; la operación resuelve veinte pedidos con sus mesas, ítems y productos, y el adaptador SQL inyectado registra dos consultas por lote. La fuente de datos es simulada, no un PostgreSQL real. |
| Introspección y sugerencias, CA-11 | `tests/graphql.produccion.test.ts` | El test comprueba introspección rechazada y que un error de campo desconocido no sugiera `cambiarRol`. No acredita una observación manual de producción. |
| Límites de alias, profundidad y costo; login con alias, CA-12 | `tests/graphql.seguridad-http.test.ts`, `tests/graphql.login.test.ts` | Hay tests automatizados para estos controles y para permitir la consulta de cola bajo el presupuesto. Los números CA de los tests no sustituyen los números de falla 25–28. |
| Body, batching y límite de listas, CA-13 | `tests/graphql.seguridad-http.test.ts`, `tests/graphql.paginas.test.ts` | El test de body verifica HTTP 413; el de batching verifica status de error, no efectos laterales ni el formato exacto del cuerpo; el límite de lista verifica rechazo con `BAD_USER_INPUT`. |
| Autorización de `Mesa.pedidos`, CA-14 | `tests/graphql.campo-sensible.test.ts`, `tests/graphql.autorizacion.test.ts` | Hay un caso automatizado con usuario CLIENTE que recibe `FORBIDDEN`. La privacidad de `Pedido.cliente` es distinta. |
| Sitio y panel, CA-15 | `src/public/js/graphql.js`, `tests/graphql.rest.test.ts`, `tests/graphql.cliente.test.ts` | Hay comprobaciones de las páginas, cabeceras, salud y tratamiento de `errors` con HTTP 200. No hay test de navegador dedicado a cada interacción visual. |
| Cola de barra, CA-16 | `tests/e2e/pedidos.spec.ts` contiene dos recorridos Playwright | `npm run test:e2e` aprobó el 2026-12-11 los dos recorridos: pedido enviado desde el sitio y pedido avanzado a `LISTO` por una barista. |
| Privacidad de `Pedido.cliente`, CA-18 | `openspec/changes/proteger-cliente/specs/pedido-cliente/spec.md`; test en `tests/graphql.campo-sensible.test.ts` | Los casos cubren visitante, otro cliente, dueño y personal ADMIN, BARISTA y MOZO. La spec es retrospectiva y no prueba aprobación previa. CA-17 no está definido en la documentación disponible. |

## Matriz de fallas GraphQL 25–32

Los números de esta tabla identifican las fallas de seguridad de la consigna. Algunos tests usan nombres CA-11, CA-12, CA-13 o CA-14; esos identificadores funcionales no son la numeración de las fallas.

| Falla | Control descrito en código | Test automatizado identificado | Evidencia manual |
|---|---|---|---|
| 25 — Introspección | Apollo desactiva introspección en producción. | `tests/graphql.produccion.test.ts` comprueba que introspección produzca error. | `docs/SEGURIDAD-GRAPHQL.md` relata una observación; no se encontraron capturas o exportación original. |
| 26 — Alias | Validador limita alias; el resolver de login cuenta cada ejecución. | `tests/graphql.seguridad-http.test.ts` rechaza más de diez alias; `tests/graphql.login.test.ts` prueba intentos de login con alias. | Solo consta el relato en `docs/SEGURIDAD-GRAPHQL.md`; evidencia primaria pendiente. |
| 27 — Profundidad | Validador limita la profundidad a seis niveles y formatea el exceso como `TOO_MANY_REQUESTS`. | `tests/graphql.seguridad-http.test.ts` comprueba rechazo y código. | Solo consta el relato en `docs/SEGURIDAD-GRAPHQL.md`; evidencia primaria pendiente. |
| 28 — Costo | Validador limita campos y costo ponderado; los límites de lista se aplican aparte. | `tests/graphql.seguridad-http.test.ts` prueba costo, consulta de cola y límite de lista; `tests/graphql.paginas.test.ts` prueba límites SQL. | Solo consta el relato en `docs/SEGURIDAD-GRAPHQL.md`; evidencia primaria pendiente. |
| 29 — Batching HTTP | El endpoint devuelve error ante un arreglo de operaciones, según la prueba actual. | `tests/graphql.seguridad-http.test.ts` comprueba status de error. No prueba efectos laterales ni formato del cuerpo. | Solo consta el relato en `docs/SEGURIDAD-GRAPHQL.md`; evidencia primaria pendiente. |
| 30 — Autorización por campo | `Mesa.pedidos` exige autorización de personal. | `tests/graphql.campo-sensible.test.ts` comprueba que un usuario CLIENTE recibe `FORBIDDEN`. `Pedido.cliente` se prueba aparte. | Solo consta el relato en `docs/SEGURIDAD-GRAPHQL.md`; se describe como observación manual, sin artefacto primario localizado. |
| 31 — Sugerencias | Producción oculta sugerencias y detalles de esquema. | `tests/graphql.produccion.test.ts` comprueba que el error no sugiera `cambiarRol`. | Solo consta el relato en `docs/SEGURIDAD-GRAPHQL.md`; evidencia primaria pendiente. |
| 32 — Tamaño del body | Express limita el body GraphQL a 100 KB. | `tests/graphql.seguridad-http.test.ts` comprueba HTTP 413. No verifica el cuerpo de respuesta ni el tamaño exacto del límite efectivo. | Solo consta el relato en `docs/SEGURIDAD-GRAPHQL.md`; evidencia primaria pendiente. |

## Seguridad heredada del TP4

| Requisito | Evidencia disponible | Estado de trazabilidad |
|---|---|---|
| Mantener las correcciones de seguridad del TP4 | La consigna lo exige. `docs/referencia/VULNERABILIDADES.md` y `docs/referencia/REFLEXIONES_TP4.md` describen 28 temas locales VUL-01…28. | `docs/referencia/COBERTURA-SEGURIDAD-TP4.md` relaciona los temas locales con controles y pruebas actuales. El repositorio no permite certificar que sus 24 primeras etiquetas correspondan exactamente a la numeración oficial del TP4; hace falta la lista fuente o validación del grupo. |

## Entrega y cuestiones pendientes

- La correspondencia de los tests REST heredados con las operaciones vigentes está documentada en `docs/referencia/COBERTURA-TESTS-REST.md`. Las páginas y `/api/salud` se comprueban en la suite Vitest; los casos de rutas retiradas se mantienen como referencia TP4, no como cobertura del API actual. Las consultas de reportes antiguos que no existen en el SDL siguen sin equivalente.
- La aplicación rechaza GET para todas las operaciones GraphQL. No hay una ruta `/api/csrf-token`: la cookie CSRF se emite en las páginas y la carga de imágenes la envía en un header.
- Medir con DevTools las solicitudes de la misma pantalla de pedidos en TP4 y TP final; guardar cantidades, fecha, navegador y condición de caché en `docs/REST-VS-GRAPHQL.md`.
- Incorporar las exportaciones auténticas de tres sesiones (especificación, implementación con TDD y seguridad) y completar `docs/USO-DE-IA.md` con cinco interacciones verificables, al menos dos sobre fallas 25–32. Para cada interacción hacen falta el pedido real, la respuesta del agente, qué se detectó, cómo se detectó y cómo se corrigió.
- El enlace al video de 3–5 minutos que pide la consigna continúa pendiente de aportar por el grupo; no se crea ni se simula como parte de esta revisión documental.
- Aportar los PR por funcionalidad y sus revisiones de otro integrante, además de evidencia de que cada spec se aprobó antes del código. El historial debe permitir revisar los commits y aportes de cada integrante, e incluir `Co-Authored-By` en los commits generados con agente cuando corresponda. No inferir esos datos de los archivos OpenSpec.
- Cargar el enlace del repositorio en el Google Sheet de la materia.
- Obtener la lista oficial de las 24 correcciones del TP4 o una validación del grupo que permita confirmar la correspondencia numérica con el cruce temático de `docs/referencia/COBERTURA-SEGURIDAD-TP4.md`.
- Decidir en el grupo si los reportes REST antiguos de facturación, cantidad vendida y producto más vendido deben tener operaciones equivalentes en el SDL. Si se acuerda incorporarlos, definir sus datos y contrato antes de cambiar esquema y documentación.
- Adjuntar evidencia primaria de las observaciones manuales de seguridad 25–32: solicitudes y respuestas originales o capturas/exportaciones que permitan comprobar los entornos, cargas y resultados descritos en `docs/SEGURIDAD-GRAPHQL.md`.
- Mantener explícito que las specs están versionadas, pero no demuestran por sí solas aprobación previa al código.

## Resultados de ejecución verificados

Resultados actuales verificados el 2026-12-11: `npm run codegen` y `npm run typecheck` terminaron correctamente; `npm test` aprobó 23 archivos y 74 tests; `npm run test:seguridad` aprobó 13 archivos y 48 tests; `npm run check:security` aprobó 37/37 controles; `npm run test:e2e` aprobó 2/2 recorridos. Las pruebas dirigidas HTTP de sesión y N+1 aprobaron 1 test cada una. E2E se ejecutó con Docker; el build utiliza el lockfile y la base de pruebas PostgreSQL conserva fixtures con `E2E_DATABASE=postgres`. Vitest mostró un aviso de compatibilidad de `configLoader: native` en `vitest.config.ts`, sin impedir las suites.

## Historial TDD disponible

El historial contiene secuencias etiquetadas para algunos cambios. Para login existen `aa09dda` (spec en el registro de tareas), `3d5e685` (test, rojo en el mensaje) y `8cdf81a` (implementación, verde en el mensaje). Para costo por listas existen `63341d7` (spec), `ba54841` (test) y `8364a27` (implementación). Estos commits respaldan el orden y las etiquetas de los cambios, pero no incluyen por sí solos las salidas que prueben la ejecución roja, la ejecución verde o una aprobación previa de la spec. No todas las funcionalidades tienen una secuencia trazable completa.
