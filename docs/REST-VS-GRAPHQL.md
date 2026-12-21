# REST y GraphQL

En el TP4, las operaciones de dominio se atendían con rutas REST. En el TP final, el sitio y el panel envían operaciones GraphQL mediante `POST /graphql`. La migración cambia cómo se piden los datos; las reglas de negocio siguen en los servicios del proyecto.

## Qué cambió

- **Datos de pedidos:** GraphQL permite seleccionar pedido, mesa e ítems en una operación. DataLoader agrupa consultas SQL repetidas: el test CA-10 cuenta dos consultas del adaptador SQL al cargar veinte pedidos con sus relaciones. Ese resultado no es una medición de solicitudes de red ni de tiempo de respuesta.
- **Caché HTTP:** REST podía aprovechar caché por URL para respuestas GET, según sus cabeceras. El cliente actual envía GraphQL por POST, así que no obtiene automáticamente esa caché por URL. No hay una medición de caché del TP4 y del TP final para afirmar una mejora o una pérdida observada.
- **Errores:** REST distinguía resultados con códigos HTTP. GraphQL comunica errores de dominio en `errors[].extensions.code`; un error de resolver puede llegar dentro de una respuesta HTTP 200. Los errores de validación HTTP y el límite de tamaño pueden usar un status no exitoso, por ejemplo HTTP 413 para un body demasiado grande.
- **Archivos:** la carga sigue por `POST /api/admin/imagenes`; no se envía el archivo mediante una operación GraphQL.

La implementación también monta `GET /api/salud`. La cookie legible `csrf` se emite al servir las páginas y el cliente la envía en `X-CSRF-Token` al endpoint REST de imágenes; no existe `GET /api/csrf-token`. Las únicas rutas REST de aplicación que se conservan son el control de salud y la carga de imágenes.

## Cantidad de solicitudes en la pantalla de pedidos

Se midió la carga inicial de `http://localhost:8090/admin.html` (con sesión de `admin` iniciada y entrando a la pestaña **Pedidos**) en ambas versiones bajo las mismas condiciones: Chromium `159.0.8154.6` (vía Playwright), viewport `1280x720`, caché deshabilitada (`Network.setCacheDisabled: true`) y espera hasta `networkidle` más 500 ms.

| Versión y pantalla | URL / versión o commit | Solicitudes | Fecha y hora | Navegador / viewport | Caché y criterio de fin | Evidencia Network |
| --- | --- | ---: | --- | --- | --- | --- |
| TP4, pantalla de pedidos | `http://localhost:8090/admin.html` (`b7af7d5`) | 13 | 2026-12-20 12:26 ART | Chromium 159.0.8154.6 / 1280x720 | Sin caché (`setCacheDisabled`), `networkidle` + 500 ms | 3 estáticos (`/admin.html`, `/css/styles.css`, `/js/admin.js`) + 10 REST (`/api/auth/yo`, `/api/pedidos`, `/api/productos`, `/api/admin/usuarios`, 2× `/api/reportes/facturacion`, `/api/reportes/ticket-promedio`, 2× `/api/reportes/mas-vendido`, `/api/reportes/cantidad-vendida`) |
| TP final, pantalla de pedidos | `http://localhost:8090/admin.html` (`e54f7ac`) | 10 | 2026-12-20 12:29 ART | Chromium 159.0.8154.6 / 1280x720 | Sin caché (`setCacheDisabled`), `networkidle` + 500 ms | 4 estáticos (`/admin.html`, `/css/styles.css`, `/js/graphql.js`, `/js/admin.js`) + 6 `POST /graphql` |

En esta medición reproducible, la pantalla de administración pasó de **13 solicitudes** (10 llamadas REST de API) en el TP4 a **10 solicitudes** (6 llamadas `POST /graphql`) en el TP final. El conteo SQL de CA-10 es una comprobación aparte de DataLoader y no reemplaza esta medición de red.

## Referencias

- README: instalación, esquema GraphQL, ejemplos y rutas actuales.
- `docs/referencia/VULNERABILIDADES.md`: inventario histórico de vulnerabilidades del TP4.
- `docs/SEGURIDAD-GRAPHQL.md`: controles y observaciones de las fallas GraphQL 25–32.
- `openspec/changes/migrar-api-graphql/tasks.md`: estado de pruebas y pendientes de entrega.
