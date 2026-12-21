Antigravity CLI 1.6.1
     ▀▀▀▀▀▀       codexnumero1.00000@gmail.com (Antigravity Starter Quota)
    ▀▀▀▀▀▀▀▀      Gemini Hydrogen (Medium)
   ▄▀▀    ▀▀▄     ~/Desktop/tp5prog/cafeteriaOrigenCiberseguridad
  ▄▀▀      ▀▀▄

────────────────────────────────────────────────────────────
> No edites ningún archivo. Revisá openspec/changes/migrar-api-graphql/specs/crear-pedido/spec.md y openspec/changes/migrar-api-graphql/specs/seguridad-30-autorizacion-campo/spec.md
  contra
    │ src/graphql/schema.graphql y docs/referencia/consigna.md. Proponé de forma resumida qué criterios Dado / Cuando / Entonces y qué tareas de prueba habría que agregar o precisar
  para CA-4 (mesa
    │ inexistente dentro del rango 1–40) y CA-14 (visitante anónimo en Mesa.pedidos).

○ Thought for 5.1s (Reviewing specification files against the GraphQL schema and reference documentation to identify coverage gaps for CA-4. Initial assumption suggests straightf...)
● Explored 4 files (crear-pedido/spec.md, seguridad-30-autorizacion-campo/spec.md, schema.graphql, +1)
● Ran (rg -n "crearPedido|Mesa:|mesaId" src/graphql/ tests/graphql.campo-sensible.test.ts tests/graphql.pedidos-api.test.ts tests/graphql.validacion.test.ts) failed
● Explored 2 files (validacion.ts, graphql.campo-sensible.test.ts)
● Ran (Select-String -Path "src\graphql\**\*.ts", "src\graphql\*.ts" -Pattern "Mesa:|crearPedido")
● Explored 5 files (graphql.pedidos-api.test.ts, graphql.validacion.test.ts, pedido.ts, +2) (ctrl+o to expand)

▸ Thought for 14s, 2.5k tokens

  Resumen de revisión y propuesta de ajustes para CA-4 y CA-14 (sin modificaciones de archivos):
  ──────
  1. CA-4 — Mesa inexistente dentro del rango 1–40

  Archivos revisados: openspec/changes/migrar-api-graphql/specs/crear-pedido/spec.md, src/graphql/schema.graphql:31, docs/referencia/consigna.md:180-185,
  src/graphql/validacion.ts:4-11, src/services/pedidos.service.ts:25-28, tests/graphql.pedidos-api.test.ts:112-127 y tests/graphql.validacion.test.ts:24-31.

  Brecha detectada:

  • La consigna pide devolver BAD_USER_INPUT ante una "mesa o producto inexistente", pero en el SDL (NuevoPedidoInput.mesaId: Int), en esquemaPedido (min(1).max(40)) y en pedidos.
  service.ts (mesaValida) no existe una entidad o tabla de mesas persistida: cualquier entero en 1..40 se acepta como válido.
  • Hoy el spec mezcla "mesa inexistente" en el criterio con la aclaración en Estado de que solo se valida el rango 1–40.

  Criterios Dado / Cuando / Entonces propuestos (precisar según el alcance decidido):

  • Opción A (mantener dominio actual sin tabla de mesas):
      • CA-4a (rango inválido): Dado un pedido con mesaId fuera del rango 1–40 (por ejemplo 0 o 41) o no entero, cuando se ejecuta crearPedido, entonces se rechaza con
      BAD_USER_INPUT. (Aclarar explícitamente en el spec que, al no haber entidad Mesa persistida, "mesa inexistente" refiere a valores fuera de 1–40, y todo entero en 1..40 se
      considera habilitado).
  • Opción B (si se agrega existencia real dentro de 1–40, p. ej. catálogo/tabla de mesas):
      • CA-4b (mesa inexistente en rango): Dado un pedido con mesaId entero dentro de 1–40 que no corresponde a una mesa habilitada/existente, cuando se ejecuta crearPedido,
      entonces la mutación devuelve BAD_USER_INPUT y no persiste el pedido ni sus ítems.


  Tareas de prueba a agregar o precisar:

  1. En tests/graphql.validacion.test.ts y tests/graphql.pedidos-api.test.ts: cubrir ambos extremos del rango (mesaId: 0 y mesaId: 41 → BAD_USER_INPUT; mesaId: 1 y mesaId: 40 →
  aceptados) y precisar en el nombre/descripción del test actual (MesaInexistente con 41) si evalúa rango o existencia.
  2. (Solo si se adopta la Opción B) Agregar un test en tests/graphql.pedidos-api.test.ts (y en tests/graphql.persistencia.test.ts) con un mesaId dentro de 1–40 no registrado,
  verificando BAD_USER_INPUT y ausencia de inserción en base.
  ──────
  2. CA-14 — Visitante anónimo en Mesa.pedidos

  Archivos revisados: openspec/changes/migrar-api-graphql/specs/seguridad-30-autorizacion-campo/spec.md, src/graphql/schema.graphql:17, docs/referencia/consigna.md:166-173,
  src/graphql/resolvers/pedido.ts:34-40, src/graphql/autorizacion.ts:6-14 y tests/graphql.campo-sensible.test.ts:11-40.

  Brecha detectada:

  • El spec actual usa un único criterio genérico ("cuando el usuario no tiene el rol requerido"), y el test CA-14 en tests/graphql.campo-sensible.test.ts:11-40 solo prueba un
  usuario autenticado con rol cliente (FORBIDDEN).ñ
  • Sin embargo, mesaFieldsDefault.pedidos llama a exigirRol(contexto, ['admin', 'barista', 'mozo']), que distingue entre visitante sin sesión (UNAUTHENTICATED) y sesión con rol
  insuficiente (FORBIDDEN). Tampoco están cubiertos los roles habilitados (ADMIN, BARISTA, MOZO).

  Criterios Dado / Cuando / Entonces propuestos para CA-14:

  • CA-14a (visitante anónimo): Dado un visitante sin sesión (usuario: null) que ejecuta una query pública (pedido(id)) navegando a mesa { pedidos }, cuando se resuelve Mesa.
  pedidos, entonces el acceso al campo se rechaza con UNAUTHENTICATED y no se exponen pedidos de la mesa.
  • CA-14b (rol CLIENTE): Dado un usuario autenticado con rol CLIENTE que navega a Mesa.pedidos desde pedido(id), cuando se resuelve Mesa.pedidos, entonces el acceso al campo se
  rechaza con FORBIDDEN.
  • CA-14c (personal autorizado): Dado un usuario autenticado con rol ADMIN, BARISTA o MOZO que navega a Mesa.pedidos desde pedido(id), cuando se resuelve el campo, entonces
  devuelve la lista de pedidos de la mesa sin errores de autorización.

  Tareas de prueba a agregar en tests/graphql.campo-sensible.test.ts:

  1. Agregar un caso de test para visitante anónimo (usuario: null) consultando pedido(id: "3") { mesa { pedidos { id } } } y verificando errors[0].extensions.code ===
  'UNAUTHENTICATED'.
  2. Agregar casos (por ejemplo en bucle sobre ['admin', 'barista', 'mozo']) verificando que pedido(id: "3") { mesa { pedidos { id } } } responde sin errores de autorización y
  retorna los pedidos esperados, manteniendo el caso existente para cliente → FORBIDDEN.

────────────────────────────────────────────────────────────
> Verificá contra src/graphql/schema.graphql y consigna.md si en CA-14 un visitante anónimo en Mesa.pedidos debe recibir UNAUTHENTICATED (en vez de FORBIDDEN como un CLIENTE
    │ logueado) y corregí la propuesta.

● Explored 1 file (consigna.md) (ctrl+o to expand)

▸ Thought for 6s, 602 tokens

  Sí, confirmado: según docs/referencia/consigna.md:168-173 y src/graphql/schema.graphql:17, un visitante anónimo en Mesa.pedidos debe recibir UNAUTHENTICATED, mientras que un
  usuario logueado con rol CLIENTE debe recibir FORBIDDEN.

  Verificación contra consigna.md y schema.graphql

  • Tabla de errores en docs/referencia/consigna.md:168-173:
      • UNAUTHENTICATED (equivalente REST 401): "La operación requiere sesión y no hay una."
      • FORBIDDEN (equivalente REST 403): "Hay sesión, pero el rol no alcanza."
  • Cobertura de autorización en docs/referencia/consigna.md:334:
      • "La autorización se prueba con un contexto de anónimo, de cliente, de barista y de admin."
  • Contrato en src/graphql/schema.graphql:17:
      • Mesa.pedidos(estado: EstadoPedido, limit: Int = 50): [Pedido!]! es no anulable ([Pedido!]!), por lo que el rechazo en su resolver corta la resolución del campo y reporta el
      código correspondiente en errors[].extensions.code aunque Query.pedido sea pública.
  • Consistencia con la implementación actual: exigirRol, invocado por mesaFieldsDefault.pedidos, ya devuelve UNAUTHENTICATED si contexto.usuario es null y FORBIDDEN si el rol no
  está en ['admin', 'barista', 'mozo'].
  ──────
  Propuesta corregida y consolidada para CA-14 (openspec/changes/migrar-api-graphql/specs/seguridad-30-autorizacion-campo/spec.md)

  Criterios Dado / Cuando / Entonces:

  • CA-14a (visitante anónimo): Dado un visitante sin sesión (usuario: null) que ejecuta la query pública pedido(id) navegando a mesa { pedidos }, cuando se resuelve Mesa.pedidos,
  entonces el acceso al campo se rechaza con UNAUTHENTICATED y no se exponen los pedidos de la mesa.
  • CA-14b (rol CLIENTE): Dado un usuario autenticado con rol CLIENTE que ejecuta pedido(id) navegando a mesa { pedidos }, cuando se resuelve Mesa.pedidos, entonces el acceso al
  campo se rechaza con FORBIDDEN.
  • CA-14c (personal autorizado): Dado un usuario autenticado con rol ADMIN, BARISTA o MOZO que ejecuta pedido(id) navegando a mesa { pedidos }, cuando se resuelve Mesa.pedidos,
  entonces devuelve la lista de pedidos de esa mesa sin errores de autorización.

  Tareas de prueba en tests/graphql.campo-sensible.test.ts:

  1. Agregar un test para visitante anónimo (usuario: null) en pedido(id: "3") { mesa { pedidos { id } } } verificando extensions.code === 'UNAUTHENTICATED'.
  2. Mantener el test existente de CLIENTE verificando extensions.code === 'FORBIDDEN'.
  3. Agregar tests para los roles admin, barista y mozo en la misma navegación verificando que resuelve mesa.pedidos sin errores.
