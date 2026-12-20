# Migrar Cafetería Origen a GraphQL

## Motivo

Las pantallas necesitan datos distintos y la API REST agregaba rutas y llamadas específicas. La consigna del TP final propone reemplazar la API de dominio por GraphQL, migrar el sitio y el panel, y conservar las correcciones de seguridad del TP4.

## Alcance

El change documenta el esquema GraphQL, sus resolvers y servicios, las operaciones del sitio y del panel, la cola de barra, las sesiones, los límites de seguridad y sus pruebas. La implementación actual monta GraphQL en `/graphql` y conserva estas rutas REST:

- `GET /api/salud`.
- `POST /api/admin/imagenes`.

El token CSRF de la carga de imágenes se transporta en la cookie legible `csrf`, emitida al servir páginas y enviada por el cliente como `X-CSRF-Token`. No hay una ruta independiente `/api/csrf-token`.

La aplicación acepta solo POST en `/graphql`; `src/app.ts` rechaza los demás métodos con HTTP 405.

## Especificaciones relacionadas

`specs/` contiene las especificaciones funcionales y las de las fallas GraphQL 25-32. Sus escenarios describen el comportamiento esperado y se contrastan con la cobertura actual en `tasks.md`. La presencia de una spec no demuestra que se haya aprobado antes de implementar. Los archivos de specs están versionados; el historial no prueba por sí solo su fecha ni aprobación previa.

La privacidad de `Pedido.cliente` se documenta en el change relacionado `../proteger-cliente/` y su spec `../proteger-cliente/specs/pedido-cliente/spec.md`. Ese change no tiene `design.md` ni `tasks.md` en el árbol actual. Su propuesta y spec registran la cobertura del test, pero no acreditan aprobación antes de implementar. Está vinculada al criterio CA-18; la documentación disponible no define CA-17 y no se le asigna un significado.

## Fuera de alcance

La carga de archivos permanece en la ruta REST de imágenes. La migración opcional del menú React del TP3 no forma parte de la entrega base.

## Límites de evidencia

La propuesta describe la migración y su estado documentado; no acredita por sí misma aprobaciones previas, revisiones de PR, resultados de ejecución ni ciclos TDD. `tasks.md` separa implementación, cobertura, resultados anotados y evidencias pendientes.
