# Seguridad de GraphQL

Este documento separa lo que está implementado en el código, lo que comprueban los tests y las observaciones manuales registradas para las fallas 25–32.

## Lectura rápida del estado

- **Automatizado:** el 2026-12-20 sobre `entrega-dev`, `npm run test:seguridad` aprobó 48 tests en 13 archivos y `npm run check:security` aprobó 37/37 controles.
- **Observación en localhost:** el 2026-12-20 se verificaron manualmente las ocho fallas (25–32) mediante peticiones `POST /graphql` reales: las fallas 25 y 31 contra `src/app.ts` con `NODE_ENV=production` en `127.0.0.1`, y las fallas 26–30 y 32 contra `http://127.0.0.1:8081/graphql` (`origen_app_e2e` con PostgreSQL 16). Las solicitudes y respuestas exactas figuran en cada apartado.
- **Alcance:** las pruebas automatizadas acreditan los casos descritos en su sección; las observaciones de localhost acreditan el comportamiento puntual registrado el 2026-12-20.

Para las fallas 25–32, el cruce temático de las correcciones heredadas del TP4 está en `docs/referencia/COBERTURA-SEGURIDAD-TP4.md`; para confirmar su correspondencia numérica con las 24 correcciones oficiales hace falta la lista fuente del TP4 o la validación del grupo.

## 25. Introspección abierta en producción

**Problema:** la introspección permite consultar el esquema de GraphQL.

**Control implementado:** `src/graphql/servidor.ts` configura `introspection: false` en producción y desactiva la landing page de Apollo.

**Test automatizado:** `tests/graphql.produccion.test.ts` inicia el servidor con configuración de producción y comprueba que la consulta de `__schema` produzca errores. También verifica que un campo desconocido no sugiera `cambiarRol`. El test no comprueba un status HTTP.

**Observación verificada en localhost (2026-12-20):** en `127.0.0.1` con `NODE_ENV=production`, enviando `POST /graphql` con `{"query":"query { __schema { types { name } } }"}`, el servidor respondió **HTTP 400** con `extensions.code: "GRAPHQL_VALIDATION_FAILED"` y `extensions.validationErrorCode: "INTROSPECTION_DISABLED"` sin exponer el esquema.

**Qué cambiaría en un proyecto real:** además de desactivar la introspección en producción, se usarían *persisted queries* (consultas persistidas o lista blanca por hash) para que el servidor solo ejecute operaciones conocidas y no acepte documentos arbitrarios; el esquema completo se compartiría únicamente en un portal interno o entorno de *staging* autenticado.

## 26. Abuso de alias en login

**Problema:** varias ejecuciones de login con alias dentro de una operación podrían concentrar intentos en una sola solicitud.

**Control implementado:** `src/graphql/seguridad.ts` limita a diez los alias por operación. El resolver de login llama al limitador por cada ejecución de `login`.

**Tests automatizados:** `tests/graphql.seguridad-http.test.ts` comprueba que once alias sean rechazados. `tests/graphql.login.test.ts` verifica que alias de login cuenten intentos individualmente con un limitador simulado; `tests/graphql.limiter.test.ts` comprueba el límite y el vencimiento de la ventana.

**Observación verificada en localhost (2026-12-20):** en `http://127.0.0.1:8081/graphql`, enviando una operación con 11 alias (`a0: __typename ... a10: __typename`), el servidor respondió **HTTP 400** con `{"errors":[{"message":"La operación supera el límite de alias permitido.","locations":[{"line":1,"column":159}],"extensions":{"code":"TOO_MANY_REQUESTS"}}]}`.

**Qué cambiaría en un proyecto real:** el límite de intentos de login y de alias debería respaldarse en un almacén compartido como Redis (no en memoria del proceso) para funcionar detrás de múltiples instancias o balanceadores, combinando conteo por IP y por cuenta con bloqueo progresivo, alertas de seguridad y *persisted queries* en el *gateway*.

## 27. Consultas profundas

**Problema:** una consulta con demasiados niveles de relaciones puede consumir recursos.

**Control implementado:** `src/graphql/seguridad.ts` limita la profundidad a seis niveles. Cuando se supera el límite, el validador asigna `extensions.code: TOO_MANY_REQUESTS`.

**Test automatizado:** `tests/graphql.seguridad-http.test.ts` envía una consulta anidada que supera el límite y comprueba que se rechace con `TOO_MANY_REQUESTS`. El test comprueba que el status sea de error, no un valor HTTP específico.

**Observación verificada en localhost (2026-12-20):** en `http://127.0.0.1:8081/graphql`, enviando una consulta de 7 niveles (`pedido(id: "5") { mesa { pedidos { mesa { pedidos { mesa { numero } } } } } }`), el servidor respondió **HTTP 400** con `{"errors":[{"message":"La consulta supera la profundidad máxima permitida.","locations":[{"line":1,"column":68}],"extensions":{"code":"TOO_MANY_REQUESTS"}}]}`.

**Qué cambiaría en un proyecto real:** el control de profundidad se complementaría con *timeouts* explícitos por consulta y por conexión SQL, análisis previo en un API *gateway* antes de llegar al runtime de Node.js y *persisted queries* para evitar que clientes externos definan anidamientos arbitrarios.

## 28. Consultas costosas

**Problema:** una operación puede pedir muchos campos o multiplicar el costo mediante listas y relaciones.

**Controles implementados:**

- **Cantidad de campos:** `src/graphql/seguridad.ts` rechaza operaciones con más de 200 campos.
- **Costo ponderado:** la misma regla calcula un costo máximo de 12.000. Las listas tienen un peso según su límite y cada campo `items` se pondera como hasta 20 ítems.
- **Resultados de listas:** los resolvers validan un máximo de 50 resultados mediante `validarLimiteLista`. La regla GraphQL rechaza límites literales mayores a 50 y los servicios pasan el límite validado como parámetro SQL.
- **Ítems de pedidos:** `validarPedido` limita a 20 los ítems de cada pedido nuevo. Además, `src/graphql/loaders.ts` limita a 20 las filas de ítems cargadas por pedido.

**Tests automatizados:** `tests/graphql.seguridad-http.test.ts` comprueba el límite de campos, el costo de listas anidadas y que la consulta de la cola siga siendo válida. `tests/graphql.paginas.test.ts` comprueba límites y parámetros usados en las consultas SQL. Las validaciones de pedidos se ejercitan en los tests GraphQL de pedidos.

**Observación verificada en localhost (2026-12-20):** en `http://127.0.0.1:8081/graphql`, enviando `query { productos(limit: 50) { id nombre } pedidos(limit: 50) { id mesa { pedidos(limit: 50) { id items { cantidad producto { id } } } } } }`, el servidor respondió **HTTP 400** con `{"errors":[{"message":"La operación supera el costo máximo permitido.","locations":[{"line":1,"column":99}],"extensions":{"code":"TOO_MANY_REQUESTS"}}]}`.

**Qué cambiaría en un proyecto real:** se reemplazaría el tope simple por paginación basada en cursores (*cursor-based pagination*), cuotas de costo por usuario/token en Redis, métricas de complejidad observadas en APM para calibrar pesos reales de cada resolver y caché por campo o *dataloader* distribuido cuando corresponda.

## 29. Batching HTTP

**Problema:** un arreglo de operaciones en un solo POST podría concentrar trabajo en una solicitud.

**Control implementado:** Apollo rechaza el batching HTTP; la aplicación no lo habilita.

**Test automatizado:** `tests/graphql.seguridad-http.test.ts` envía un arreglo JSON y comprueba que se rechace con un status HTTP de error. Ese test no comprueba el código GraphQL de la respuesta ni efectos laterales.

**Observación verificada en localhost (2026-12-20):** en `http://127.0.0.1:8081/graphql`, enviando el arreglo `[{"query":"{ __typename }"},{"query":"{ __typename }"}]`, el servidor respondió **HTTP 400** con `{"errors":[{"message":"Ocurrió un error interno.","extensions":{"code":"INTERNAL_SERVER_ERROR"}}]}`.

**Qué cambiaría en un proyecto real:** si el *frontend* necesitara agrupar consultas, se evaluaría un *gateway* con límite estricto de lote y presupuesto de costo acumulado por petición HTTP, o bien multiplexación HTTP/2 con operaciones individuales y *rate limiting* por solicitud.

## 30. Autorización de `Mesa.pedidos`

**Problema:** una consulta pública podría navegar por relaciones y llegar a información reservada al personal.

**Control implementado:** el resolver de `Mesa.pedidos` exige rol ADMIN, BARISTA o MOZO, además del control de permisos de `Query.pedidos`.

**Test automatizado:** `tests/graphql.campo-sensible.test.ts` comprueba que un usuario CLIENTE reciba `FORBIDDEN` al intentar consultar `Mesa.pedidos`. Ese caso no usa un visitante anónimo.

**Observación verificada en localhost (2026-12-20):** en `http://127.0.0.1:8081/graphql` como visitante anónimo, enviando `query { pedido(id: "5") { id mesa { numero pedidos { id } } } }`, el servidor respondió **HTTP 200** con `{"errors":[{"message":"Necesitás iniciar sesión.","locations":[{"line":1,"column":44}],"path":["pedido","mesa","pedidos"],"extensions":{"code":"UNAUTHENTICATED"}}],"data":{"pedido":{"id":"5","mesa":null}}}`.

El mismo archivo de tests comprueba aparte la privacidad de `Pedido.cliente`: el campo se muestra al dueño o al personal ADMIN, BARISTA o MOZO; visitantes y otros clientes reciben `null`.

**Qué cambiaría en un proyecto real:** la autorización por campo debería modelarse de forma declarativa (por ejemplo, directivas de esquema o una capa de políticas centralizada) y aplicarse también en la capa de servicio/dominio, con pruebas automáticas de matriz rol × campo para cada relación nueva del grafo.

## 31. Sugerencias que revelan el esquema

**Problema:** los errores por campos desconocidos pueden sugerir nombres válidos del esquema.

**Control implementado:** Apollo usa `hideSchemaDetailsFromClientErrors` en producción.

**Test automatizado:** `tests/graphql.produccion.test.ts` consulta un campo mal escrito y comprueba que el mensaje no sugiera `cambiarRol` ni incluya “Quisiste decir”. El test ejecuta la operación con el servidor configurado para producción; no verifica un status HTTP.

**Observación verificada en localhost (2026-12-20):** en `127.0.0.1` con `NODE_ENV=production`, enviando `mutation { cambiarRo(usuarioId: "1", rol: ADMIN) { id } }`, el servidor respondió **HTTP 400** con `{"errors":[{"message":"Cannot query field \"cambiarRo\" on type \"Mutation\".","locations":[{"line":1,"column":12}],"extensions":{"code":"GRAPHQL_VALIDATION_FAILED"}}]}`, sin sugerir `cambiarRol`.

**Qué cambiaría en un proyecto real:** además de ocultar sugerencias y detalles internos en `formatError`, se registrarían los errores completos con un identificador de correlación en logs estructurados internos (sin exponerlos al cliente) y se utilizarían *persisted queries* para que ningún cliente externo reciba mensajes de validación sobre campos arbitrarios.

## 32. Tamaño del body GraphQL

**Problema:** un body demasiado grande puede consumir memoria y trabajo de análisis antes de ejecutar la operación.

**Control implementado:** `src/app.ts` limita el parser JSON de `/graphql` a 100 KB. Cuando el límite se supera, responde HTTP 413 con `BAD_USER_INPUT` antes de llegar a Apollo.

**Test automatizado:** `tests/graphql.seguridad-http.test.ts` envía un documento mayor a 100 KB y comprueba HTTP 413. El test no comprueba el código de la respuesta ni el tamaño exacto del body.

**Observación verificada en localhost (2026-12-20):** en `http://127.0.0.1:8081/graphql`, enviando un body JSON con un filtro `texto` de 103.000 caracteres (> 100 KB), el servidor respondió **HTTP 413** con `{"errors":[{"message":"La solicitud excede el tamaño máximo permitido.","extensions":{"code":"BAD_USER_INPUT"}}]}`.

**Qué cambiaría en un proyecto real:** el límite de tamaño del cuerpo (y de cabeceras y *timeouts* de lectura) se aplicaría primero en el *reverse proxy* o WAF (por ejemplo Nginx o Cloudflare) antes de que el tráfico alcance Express, y con *persisted queries* el cliente solo enviaría un identificador corto y variables acotadas.

## Referencias

- README: esquema, ejemplos, instalación y rutas de la aplicación.
- `docs/referencia/VULNERABILIDADES.md`: problemas del punto de partida del TP4, sin tratarlos como fallas actuales.
- `openspec/changes/migrar-api-graphql/tasks.md`: cobertura identificada, resultados verificados y pendientes de evidencia.
- `AGENTS.md`: reglas de seguridad, pruebas y tratamiento de evidencia.
