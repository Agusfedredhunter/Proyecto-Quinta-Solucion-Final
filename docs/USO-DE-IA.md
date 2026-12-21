# Uso de IA — Bitácora crítica

Este documento registra las interacciones verificables con el agente de IA (**Antigravity CLI 1.6.1**, modelo **Gemini Hydrogen (Medium)**) extraídas de [`docs/sesiones.md`](sesiones.md), cubriendo las tres instancias pedidas por la consigna: **especificación (SDD)**, **implementación con TDD** y **seguridad (fallas 25–32)**.

> [!NOTE]
> Todas las interacciones registradas abajo provienen de [`docs/sesiones.md`](sesiones.md), donde el usuario indicó trabajar en modo de propuesta sin edición directa de archivos (`"No edites ningún archivo"`). No se reconstruyen conversaciones de memoria ni se atribuyen cambios que no figuren en la exportación.

## Resumen de cobertura

| Sesión | Etapa | Fallas / Criterios | Entradas |
| --- | --- | --- | --- |
| Sesión 1 | Especificación (SDD) | `CA-4` (`crear-pedido`) y `CA-14` (Falla 30, `seguridad-30-autorizacion-campo`) | Entradas 1 y 2 |
| Sesión 2 | Implementación con TDD | `CA-4` y `CA-14` (Falla 30) en tests y servicios | Entradas 3 y 4 |
| Sesión 3 | Seguridad GraphQL (25–32) | Fallas 25–32 en localhost y `NODE_ENV=production` | Entradas 5 y 6 |

---

## Entrada 1 — Sesión 1 (Especificación): Revisión de `CA-4` y `CA-14` contra `schema.graphql` y `consigna.md`

- **Qué se le pidió al agente:** revisar `openspec/changes/migrar-api-graphql/specs/crear-pedido/spec.md` y `openspec/changes/migrar-api-graphql/specs/seguridad-30-autorizacion-campo/spec.md` contra `src/graphql/schema.graphql` y `docs/referencia/consigna.md`, sin editar archivos, y proponer criterios *Dado / Cuando / Entonces* y tareas de prueba para `CA-4` (mesa inexistente dentro del rango 1–40) y `CA-14` (visitante anónimo en `Mesa.pedidos`).
- **Qué devolvió:**
  - En `CA-4`, señaló que el SDL (`NuevoPedidoInput.mesaId: Int`), `esquemaPedido` (`min(1).max(40)` en `src/graphql/validacion.ts`) y `mesaValida` (`src/services/pedidos.service.ts`) no modelan una tabla de mesas persistida, por lo que cualquier entero en `1..40` se acepta. Propuso dos alternativas (`CA-4a` para aclarar el alcance actual de rango 1–40 y `CA-4b` si se agregara una tabla/catálogo de mesas) y tests para los límites `0`, `1`, `40` y `41`.
  - En `CA-14`, propuso desdoblar el criterio genérico en tres: `CA-14a` (visitante anónimo → `UNAUTHENTICATED`), `CA-14b` (usuario `CLIENTE` → `FORBIDDEN`) y `CA-14c` (personal `ADMIN`, `BARISTA`, `MOZO` → resuelve la lista).
- **Qué estaba mal o incompleto:** el agente señaló correctamente la brecha entre la redacción del spec (`"mesa inexistente"`) y la implementación real sin entidad `Mesa` persistida, pero en la propuesta de `CA-4` dejó abierta una bifurcación (Opción A vs. Opción B) en lugar de contrastar si la consigna exigía crear una tabla de mesas o bastaba con la validación de rango; además, la distinción entre `UNAUTHENTICATED` y `FORBIDDEN` en `CA-14` requería validación explícita contra la tabla de errores de la consigna antes de aprobar el cambio en el spec.
- **Cómo se detectó:** mediante revisión manual de la respuesta contra `docs/referencia/consigna.md` y `src/graphql/schema.graphql` en la misma sesión de especificación.
- **Cómo se corrigió:** en el turno siguiente (ver Entrada 2) se pidió verificar explícitamente el código de error esperado para visitantes anónimos en `Mesa.pedidos`, y posteriormente en [`openspec/changes/migrar-api-graphql/tasks.md`](../openspec/changes/migrar-api-graphql/tasks.md) se asentó que `CA-4` ya estaba cubierto en el límite superior por el test de mesa `41`.

---

## Entrada 2 — Sesión 1 (Especificación, Falla 30): Confirmación de `UNAUTHENTICATED` vs. `FORBIDDEN` en `Mesa.pedidos`

- **Qué se le pidió al agente:** verificar contra `src/graphql/schema.graphql` y `docs/referencia/consigna.md` si un visitante anónimo en `Mesa.pedidos` (`CA-14`) debe recibir `UNAUTHENTICATED` (en lugar de `FORBIDDEN` como un `CLIENTE` autenticado) y consolidar la propuesta.
- **Qué devolvió:** confirmó con citas exactas (`docs/referencia/consigna.md:168-173`, `docs/referencia/consigna.md:334` y `src/graphql/schema.graphql:17`) que `Mesa.pedidos` es no anulable (`[Pedido!]!`), por lo que el rechazo en `exigirRol` corta la resolución del campo y devuelve `UNAUTHENTICATED` si `contexto.usuario` es `null` y `FORBIDDEN` si hay sesión con rol `CLIENTE`. Consolidó los criterios `CA-14a`, `CA-14b` y `CA-14c` y las tareas para `tests/graphql.campo-sensible.test.ts`.
- **Qué estaba mal o pendiente:** aunque la verificación teórica fue correcta, la propuesta se quedó en borrador por la restricción de no editar archivos y dejó pendiente detectar que la especificación y los tests previos solo cubrían el rol `cliente` (`FORBIDDEN`) y no el caso anónimo ni el personal autorizado (`admin`, `barista`, `mozo`).
- **Cómo se detectó:** al cruzar `tests/graphql.campo-sensible.test.ts` con la matriz de roles exigida en `docs/referencia/consigna.md` (`anónimo`, `cliente`, `barista`, `admin`).
- **Cómo se corrigió:** se dejó consolidada la especificación en tres criterios verificables (`CA-14a`, `CA-14b`, `CA-14c`) y se listaron los casos concretos a incorporar en `tests/graphql.campo-sensible.test.ts`.

---

## Entrada 3 — Sesión 2 (TDD): Propuesta de tests en rojo para `CA-4` y `CA-14` (Falla 30)

- **Qué se le pidió al agente:** analizar `tests/graphql.pedidos-api.test.ts`, `tests/graphql.campo-sensible.test.ts` y los resolvers/servicios involucrados, y proponer de forma resumida: (1) tests puntuales en rojo para `CA-4` y `CA-14`, y (2) el cambio mínimo en código solo si algún caso lo requería para pasar a verde.
- **Qué devolvió:** propuso dos tests concretos:
  1. `CA-4: rechaza una mesa menor a 1 con BAD_USER_INPUT` (probando `mesaId: 0` en `crearPedido`).
  2. `CA-14: un visitante anónimo no puede alcanzar Mesa.pedidos desde una relación pública` (probando `usuario: null` en `pedido(id: "3") { mesa { pedidos { id } } }` esperando `UNAUTHENTICATED`).
  Luego, bajo el subtítulo *"2) Cambio mínimo en código para pasar a verde"*, afirmó que *"No se requiere ningún cambio en código para que ambos tests pasen a verde en la API GraphQL"*.
- **Qué estaba mal o era confuso:** el agente presentó los tests como respuesta a un pedido de *"tests puntuales en rojo"* y mantuvo el subtítulo *"Cambio mínimo en código para pasar a verde"*, pero al mismo tiempo indicó que ambos pasarían directamente a verde sin tocar el código de producción. Eso generaba una contradicción aparente respecto al flujo TDD (rojo → verde) y ocultaba en qué capa (servicio vs. validador GraphQL) existía realmente una diferencia.
- **Cómo se detectó:** por revisión directa del usuario al leer la respuesta en la Sesión 2, señalando la inconsistencia entre pedir un cambio mínimo para pasar a verde y decir que no hacía falta cambiar nada.
- **Cómo se corrigió:** en el turno siguiente (Entrada 4), el agente aclaró la ambigüedad y precisó la diferencia entre el validador GraphQL y el servicio de dominio.

---

## Entrada 4 — Sesión 2 (TDD, Falla 30): Aclaración de la contradicción rojo/verde y brecha en `pedidos.service.ts`

- **Qué se le pidió al agente:** explicar por qué hablaba de *"cambio mínimo para pasar a verde"* si al mismo tiempo decía que no hacía falta cambiar nada en el código.
- **Qué devolvió:** reconoció que reutilizó el subtítulo del prompt del usuario aunque la conclusión técnica era que ambos controles ya estaban implementados en la API GraphQL (`esquemaPedido` en `src/graphql/validacion.ts:5` ya valida `min(1).max(40)`, y `exigirRol` en `src/graphql/resolvers/pedido.ts:34` ya devuelve `UNAUTHENTICATED` ante `usuario === null`). Aclaró además un detalle que no había destacado antes: si un test llamara directamente al servicio `pedidos.crear` (`src/services/pedidos.service.ts:118-120`) con `mesa: '41'`, ese test sí arrancaría en rojo porque `mesaValida` solo valida el patrón `/^[1-9]\d{0,9}$/` y no el tope `40`.
- **Qué estaba mal o pendiente:** en la primera respuesta de la Sesión 2, el agente no advirtió de entrada que los tests propuestos para `CA-4` (`mesaId: 0`) y `CA-14` (`usuario: null`) no iban a fallar inicialmente contra el código actual, sino que cubrían casos faltantes de la suite existente; tampoco explicó inicialmente la diferencia entre la validación en `src/graphql/validacion.ts` y la de `src/services/pedidos.service.ts`.
- **Cómo se detectó:** mediante la repregunta crítica del usuario durante la Sesión 2.
- **Cómo se corrigió:** se explicitó que el código GraphQL ya cubría ambos casos y que la brecha real de validación de tope `40` existe únicamente si se invoca `pedidos.crear` por fuera del validador GraphQL.

---

## Entrada 5 — Sesión 3 (Seguridad, Fallas 25–32): Diseño de payloads manuales para localhost y `NODE_ENV=production`

- **Qué se le pidió al agente:** revisar `docs/SEGURIDAD-GRAPHQL.md`, `src/graphql/seguridad.ts`, `src/graphql/servidor.ts` y `src/app.ts` para las fallas 25–32, proponer las peticiones concretas para probarlas manualmente en localhost (incluyendo `NODE_ENV=production` para 25 y 31) y detallar qué evidencia registrar en `docs/SEGURIDAD-GRAPHQL.md` junto con `npm run test:seguridad` y `npm run check:security`.
- **Qué devolvió:** entregó un listado de peticiones `POST /graphql` con `Content-Type: application/json` (justificando el header por `csrfPrevention: true`) para todas las fallas 25–32, indicando payload, código HTTP esperado (`400`, `200` con error de autorización en la 30, `413` en la 32) y `extensions.code` esperado (`INTROSPECTION_DISABLED`, `GRAPHQL_VALIDATION_FAILED`, `TOO_MANY_REQUESTS`, `BAD_USER_INPUT`, `INTERNAL_SERVER_ERROR`, `UNAUTHENTICATED`/`FORBIDDEN`), además de la estructura de evidencia recomendada.
- **Qué estaba mal o incompleto:**
  - En la Falla 28, propuso un payload de costo ponderado (`productos(limit: 50)` + `pedidos(limit: 50)` anidado) sin mostrar el cálculo numérico previo para confirmar que superaba exactamente el presupuesto `12.000`, y en la Falla 32 sugirió generar un texto de `~103.000` caracteres sin precisar el límite exacto en bytes de `express.json({ limit: '100kb' })` (102.400 bytes).
  - Para la Falla 30, solo dio el ejemplo general sin separar explícitamente qué header/cookie enviar para probar `UNAUTHENTICATED` vs. `FORBIDDEN` (`CLIENTE`).
- **Cómo se detectó:** al revisar las respuestas esperadas contra la configuración de `src/app.ts`, `src/graphql/seguridad.ts` y `src/graphql/servidor.ts`, y luego al ejecutar las peticiones reales contra `127.0.0.1` y `http://127.0.0.1:8081/graphql`.
- **Cómo se corrigió:** en [`docs/SEGURIDAD-GRAPHQL.md`](SEGURIDAD-GRAPHQL.md) se registraron las peticiones exactas ejecutadas el 2026-12-20 y sus respuestas reales en `127.0.0.1` (`NODE_ENV=production` para fallas 25 y 31) y `http://127.0.0.1:8081/graphql` (fallas 26–30 y 32), verificando HTTP `400`, `200` con `UNAUTHENTICATED` y `413` `BAD_USER_INPUT`.

---

## Entrada 6 — Sesión 3 (Seguridad, Fallas 25–32): Guía paso a paso con Postman en localhost

- **Qué se le pidió al agente:** guiar paso a paso la ejecución manual de las fallas 25–32 desde Postman en localhost, esperando la respuesta del usuario después de cada prueba, sin modificar archivos ni subir nada al remoto.
- **Qué devolvió:** indicó levantar el servidor en PowerShell con `$env:NODE_ENV="production"` y `npm start` (asumiendo puerto `3000` por defecto salvo `PORT`/`APP_PORT`) y comenzó con la **Prueba 1 (Falla 25 — Introspección)** enviando `query { __schema { types { name } } }` a `POST http://localhost:3000/graphql`, esperando HTTP `400`, `GRAPHQL_VALIDATION_FAILED` y `INTROSPECTION_DISABLED`.
- **Qué estaba mal o desalineado:** el agente asumió `npm start` contra una base local en `http://localhost:3000/graphql` sin verificar si el entorno activo estaba corriendo en Docker Compose (`8081` en E2E / `8090` en el contenedor local), lo que puede provocar errores de conexión o probar otro puerto si ya existe un contenedor levantado; además, la exportación de la sesión 3 finaliza tras la instrucción de la Prueba 1 antes de registrar el resultado devuelto por Postman.
- **Cómo se detectó:** al contrastar la guía de la Sesión 3 con las observaciones reales documentadas en [`docs/SEGURIDAD-GRAPHQL.md`](SEGURIDAD-GRAPHQL.md) (donde las pruebas de localhost del 2026-12-20 se ejecutaron en `127.0.0.1` para `NODE_ENV=production` y en `http://127.0.0.1:8081/graphql` para `origen_app_e2e`).
- **Cómo se corrigió:** se mantuvo la separación explícita entre el entorno `NODE_ENV=production` (fallas 25 y 31) y la instancia `origen_app_e2e` en el puerto `8081` (fallas 26–30 y 32), dejando documentadas las salidas reales obtenidas el 2026-12-20 en [`docs/SEGURIDAD-GRAPHQL.md`](SEGURIDAD-GRAPHQL.md).
