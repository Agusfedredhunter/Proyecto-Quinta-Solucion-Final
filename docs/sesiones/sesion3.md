
      ▄▀▀▄        Antigravity CLI 1.6.1
     ▀▀▀▀▀▀       codex2.000000000@gmail.com (Antigravity Starter Quota)
    ▀▀▀▀▀▀▀▀      Gemini Hydrogen (Medium)
   ▄▀▀    ▀▀▄     ~/Desktop/tp5prog/cafeteriaOrigenCiberseguridad
  ▄▀▀      ▀▀▄
────────────────────────────────────────────────────────────
> No edites ningún archivo. Revisá docs/SEGURIDAD-GRAPHQL.md, src/graphql/seguridad.ts, src/graphql/servidor.ts y src/app.ts para las fallas 25–32. Proponé de forma resumida las
  peticiones
    │ concretas para probarlas manualmente en localhost (incluyendo NODE_ENV=production para 25 y 31) y qué evidencia de request/response conviene registrar en
  docs/SEGURIDAD-GRAPHQL.md junto con
    npm
    │ run test:seguridad y npm run check:security
○ Thought for 4.8s (Reviewing specified security documentation and source paths to formulate manual test payloads for vulnerabilities twenty-five through thirty-two. Environment...)
● Explored 4 files (SEGURIDAD-GRAPHQL.md, seguridad.ts, servidor.ts, +1) (ctrl+o to expand)

▸ Thought for 9s
  Tras revisar docs/SEGURIDAD-GRAPHQL.md, src/graphql/seguridad.ts, src/graphql/servidor.ts y src/app.ts, estas son las peticiones concretas para probar manualmente las fallas
  25–32 en localhost (todas con POST /graphql y header Content-Type: application/json, necesario por csrfPrevention: true en Apollo) y la evidencia recomendada para registrar.
  ──────
  1. Peticiones concretas para probar en localhost
  Con NODE_ENV=production (fallas 25 y 31)

  • 25. Introspección desactivada (introspection: false en src/graphql/servidor.ts:78):
    { "query": "query { __schema { types { name } } }" }
  Esperado: HTTP 400, extensions.code: "GRAPHQL_VALIDATION_FAILED" y extensions.validationErrorCode: "INTROSPECTION_DISABLED", sin devolver tipos del esquema. (Opcional: GET
  /graphql devuelve HTTP 405 desde src/app.ts:31-39).
  • 31. Sin sugerencias de esquema (hideSchemaDetailsFromClientErrors: true en src/graphql/servidor.ts:79):
    { "query": "mutation { cambiarRo(usuarioId: \"1\", rol: ADMIN) { id } }" }
  Esperado: HTTP 400, extensions.code: "GRAPHQL_VALIDATION_FAILED" y mensaje Cannot query field "cambiarRo" on type "Mutation". sin "Did you mean..." / "Quisiste decir" ni mención
  a cambiarRol.

  En entorno local / localhost (fallas 26–30 y 32)
  • 26. Límite de alias (máx. 10) (MAX_ALIAS = 10 en src/graphql/seguridad.ts:3):
    { "query": "query { a0:__typename a1:__typename a2:__typename a3:__typename a4:__typename a5:__typename a6:__typename a7:__typename a8:__typename a9:__typename a10:__typename
    }" }
  Esperado: HTTP 400, extensions.code: "TOO_MANY_REQUESTS" y "La operación supera el límite de alias permitido.".
  • 27. Profundidad máxima (máx. 6 niveles) (MAX_PROFUNDIDAD = 6 en src/graphql/seguridad.ts:4):
    { "query": "query { pedido(id: \"5\") { mesa { pedidos { mesa { pedidos { mesa { numero } } } } } } }" }
  Esperado: HTTP 400, extensions.code: "TOO_MANY_REQUESTS" y "La consulta supera la profundidad máxima permitida.".
  • 28. Consultas costosas (costo > 12.000 / campos > 200 / limit > 50) (src/graphql/seguridad.ts:5-7):
      • Costo ponderado (> 12.000):
        { "query": "query { productos(limit: 50) { id nombre } pedidos(limit: 50) { id mesa { pedidos(limit: 50) { id items { cantidad producto { id } } } } } }" }
      Esperado: HTTP 400, extensions.code: "TOO_MANY_REQUESTS" y "La operación supera el costo máximo permitido.".
      • Límite de lista (> 50):
        { "query": "query { productos(limit: 51) { id } }" }
      Esperado: HTTP 400, extensions.code: "BAD_USER_INPUT" y "El límite máximo por lista es 50.".
  • 29. Batching HTTP deshabilitado (Apollo Server 4 sin allowBatchedHttpRequests en src/graphql/servidor.ts:73-84):
    [{"query":"{ __typename }"},{"query":"{ __typename }"}]
  Esperado: HTTP 400 con extensions.code: "INTERNAL_SERVER_ERROR" ("Ocurrió un error interno." vía formatearError).
  • 30. Autorización por campo en Mesa.pedidos (sin cookie de sesión o con cookie de rol CLIENTE):
    { "query": "query { pedido(id: \"5\") { id mesa { numero pedidos { id } } } }" }
  Esperado: HTTP 200, data.pedido.mesa: null y error en path: ["pedido", "mesa", "pedidos"] con extensions.code: "UNAUTHENTICATED" (anónimo) o "FORBIDDEN" (CLIENTE).
  • 32. Tamaño máximo del body (100 KB) (express.json({ limit: '100kb' }) en src/app.ts:42):
  Enviar un JSON válido cuyo tamaño total supere 100 KB (p. ej. un filtro texto con ~103.000 caracteres):
    { "query": "query { productos(texto: \"aaaa...(x103000)...\") { id } }" }
  Esperado: HTTP 413 con extensions.code: "BAD_USER_INPUT" y "La solicitud excede el tamaño máximo permitido.".
  ──────
  2. Qué evidencia conviene registrar en docs/SEGURIDAD-GRAPHQL.md
  En docs/SEGURIDAD-GRAPHQL.md ya figura una base de observaciones del 2026-12-20; para dejar la evidencia completa y trazable junto con los controles automáticos, conviene
  registrar por bloque:

  1. Contexto de ejecución: fecha, rama/commit, entorno (NODE_ENV=production para 25 y 31; instancia local/Docker para 26–30 y 32) y URL destino (http://127.0.0.1:<puerto>/graphql).
  2. Por cada falla (25–32) — Request / Response exacto:
      • Método, ruta, headers relevantes (Content-Type: application/json, y si aplica ausencia de cookie o rol autenticado en la 30) y payload exacto (en la 32, indicar tamaño en
      bytes/caracteres en lugar de pegar los 103 KB literales).
      • Status HTTP observado y cuerpo JSON de respuesta (mensaje, locations/path si aplica y extensions.code / validationErrorCode), verificando que no haya stacktraces ni fugas
      de esquema.
  3. Salidas de las herramientas automatizadas (con fecha y resultado exacto observado):
      • npm run test:seguridad: cantidad de archivos y tests aprobados/fallidos.
      • npm run check:security: cantidad de controles aprobados sobre el total (p. ej. 37/37).
      • Aclarar explícitamente el alcance: qué cubren los tests automatizados (pg-mem / mocks), qué valida el análisis estático (check:security) y qué acredita la prueba manual en
      localhost (incluyendo los status HTTP reales 400, 413, 200 con error de autorización, y el comportamiento con NODE_ENV=production).
────────────────────────────────────────────────────────────
> Perfecto, guiame paso a paso para ejecutar las pruebas manuales de las fallas 25–32 desde Postman en localhost. Decime qué comandos ejecutar y qué resultados debería obtener.
  Esperá mi respuesta después de cada prueba antes de avanzar. No modifiques ningún archivo nunca ni subas nada nunca al repo remoto
○ Thought for 5.2s (Configuration mapping in the source reveals default environment variables and database credentials. PowerShell syntax requires specific environment variable d...)
● Explored 3 files (package.json, config.ts, server.ts) (ctrl+o to expand)

  Vamos paso a paso, sin modificar ningún archivo ni tocar el repo remoto. Empecemos por las dos pruebas que requieren NODE_ENV=production (25 y 31), empezando por la Falla 25.
  ──────
  Paso 1 — Levantar el servidor en modo production

  En src/server.ts:6-13, el servidor necesita conectarse a PostgreSQL al arrancar (inicializarBase()).

  En una terminal PowerShell en la carpeta del proyecto (asegurate de tener tu PostgreSQL local o de Docker corriendo y las variables DB_HOST, DB_PORT, DB_NAME, DB_USER,
  DB_PASSWORD configuradas si no usás .env):

    $env:NODE_ENV="production"
    npm start
  Deberías ver en consola:

  • [origen] datos iniciales verificados en la base de datos
  • [origen] Cafetería Origen escuchando en http://localhost:3000 (o el puerto que tengas en PORT / APP_PORT).
  ──────
  Prueba 1 — Falla 25: Introspección abierta en producción

  En Postman, creá una petición nueva:

  • Método: POST
  • URL: http://localhost:3000/graphql (ajustá el puerto si usás otro)
  • Headers:
      • Content-Type: application/json
  • Body (raw → JSON):
    {
      "query": "query { __schema { types { name } } }"
    }


  Resultado que deberías obtener

  • Status: 400 Bad Request
  • Body JSON: un objeto errors con:
      • extensions.code: "GRAPHQL_VALIDATION_FAILED"
      • extensions.validationErrorCode: "INTROSPECTION_DISABLED"
      • Sin lista de tipos del esquema.


  (Opcional si querés comprobar también el método HTTP: un GET http://localhost:3000/graphql debe responder 405 con "El endpoint GraphQL acepta solicitudes POST.")
  ──────
  Cuando ejecutes esta petición, contame qué status y respuesta te devolvió Postman (o si tuviste algún error al levantar el servidor) y seguimos con la Falla 31.
