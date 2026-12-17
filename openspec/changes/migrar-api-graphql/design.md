# Diseño de la migración

## Arquitectura implementada

- El contrato de producción está en `src/graphql/schema.graphql`; GraphQL Code Generator genera los tipos de resolvers.
- Apollo Server 4 se integra con Express 4 en `src/graphql/servidor.ts` y `src/app.ts`.
- El contexto de cada solicitud lee la sesión y crea DataLoaders.
- Los resolvers validan y autorizan operaciones y delegan el acceso de dominio a `src/services/`.
- `src/public/js/graphql.js` centraliza las solicitudes del sitio y el panel.
- En producción se desactivan la introspección y las sugerencias del esquema.

La aplicación acepta solo POST en `/graphql`; los demás métodos reciben 405. Las rutas REST montadas son `GET /api/salud` y `POST /api/admin/imagenes`. El servidor emite una cookie CSRF legible al servir páginas y el cliente la envía en `X-CSRF-Token` para la carga de imágenes; no hay una ruta independiente para obtener el token.

## Límites de las operaciones

Los controles están implementados en `src/graphql/seguridad.ts`, los resolvers y los servicios:

- La validación rechaza más de 10 alias, más de 6 niveles de profundidad, más de 200 campos o un costo ponderado superior a 12.000. Los excesos de alias, profundidad y costo se formatean como `TOO_MANY_REQUESTS`.
- El costo asigna factor 20 al campo `items`. Los campos `productos`, `pedidos`, `resenas` y `usuarios` se ponderan según su argumento `limit`, con máximo 50; si no se especifica, el factor es 50.
- Un `limit` literal mayor a 50 se rechaza con `BAD_USER_INPUT`. Los resolvers y loaders aplican límites en SQL cuando corresponde. `itemsPorPedido` carga como máximo 20 ítems por pedido; ese límite de resultados está en `src/graphql/loaders.ts`, separado del factor de costo.
- El rechazo de un body GraphQL mayor a 100 KB lo hace Express antes del middleware de Apollo y devuelve HTTP 413.
- El endpoint devuelve un status de error ante un arreglo de operaciones. El test comprueba ese rechazo; no determina qué componente lo produce, ni verifica efectos laterales o fija el cuerpo de respuesta.

## Seguridad de campos y datos

El resolver de `Mesa.pedidos` exige autorización de personal. Es una regla distinta de la privacidad del campo `Pedido.cliente`: el seguimiento público conserva estado, ítems y total, mientras que `cliente` se limita al dueño y al personal autorizado. Esta segunda regla está en `../proteger-cliente/specs/pedido-cliente/spec.md`; su prueba actual cubre visitante, otro cliente, dueño y personal ADMIN, BARISTA y MOZO.

Las validaciones de entradas, las reglas de pedidos, los permisos y los códigos de error se describen en las specs funcionales correspondientes. Este archivo conserva decisiones de arquitectura y límites; las condiciones observables y sus pruebas están en `specs/`, y su estado se resume en `tasks.md`.

## Identificadores y estado histórico

Las fallas de seguridad GraphQL se identifican como 25–32, siguiendo la numeración de la consigna. Los nombres de algunos tests usan CA-11 a CA-14; esos CA no son los números de falla. `tasks.md` mantiene la tabla de relación entre criterio, prueba y evidencia.

La documentación OpenSpec actual fue completada después de parte de la implementación. No acredita que cada spec se haya aprobado antes de programar ni que cada cambio se haya revisado en un PR. El historial de commits muestra secuencias para algunos cambios, pero los mensajes por sí solos no prueban que cada test haya sido ejecutado en rojo y luego en verde.
