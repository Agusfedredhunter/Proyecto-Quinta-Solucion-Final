# Reglas para asistentes de IA

## Proyecto

Cafetería Origen es el proyecto final de Programación IV. Usa Node.js, TypeScript, Express 4, Apollo Server 4 y PostgreSQL. El SDL de producción está en `src/graphql/schema.graphql`; los resolvers llaman a la lógica de dominio de `src/services/`. El sitio y el panel comparten el cliente `src/public/js/graphql.js`.

La aplicación también monta `GET /api/salud` y `POST /api/admin/imagenes`. El servidor emite la cookie CSRF al servir páginas y el cliente la envía en `X-CSRF-Token` al subir imágenes; no existe `GET /api/csrf-token`. Las rutas REST de dominio no están montadas.

## Antes de cambiar algo

- Revisá el estado de Git y los cambios existentes antes de editar. No descartes ni sobrescribas cambios que no hiciste.
- Leé la consigna y los archivos relacionados con el cambio: SDL, resolvers, servicios, validaciones, tests y especificaciones.
- Hacé cambios acotados al pedido. No modifiques código, configuración o tests para hacer que la documentación parezca cumplida.
- Si falta evidencia o hay una contradicción con la consigna, dejala explícita. No inventes resultados, decisiones, revisiones, sesiones ni aportes de integrantes.
- No cambies de rama ni crees commits salvo que el grupo lo pida. Cuando se genere un commit con cambios del agente, agregá el trailer `Co-Authored-By` correspondiente.

## Diseño de la API

- Tratá `src/graphql/schema.graphql` como el contrato de producción. Cambialo junto con los resolvers y las pruebas cuando cambie una operación o un tipo.
- `src/graphql/schema.test.graphql` contiene operaciones de fixtures exclusivas del entorno de pruebas. No expongas `resetear` ni `sembrar` en producción.
- Después de cambiar el SDL o la configuración de Codegen, ejecutá `npm run codegen` y `npm run typecheck`. No edites `src/graphql/generated.ts` a mano como sustituto de Codegen.
- Mantené TypeScript con `strict: true`. No agregues `any` en código escrito a mano. Si Codegen produce tipos auxiliares inadecuados, corregí la configuración o el ajuste existente y comprobalo ejecutando el script de Codegen.
- Mantené los resolvers enfocados en autorización, validación de entrada y coordinación. Las reglas de negocio y el acceso de dominio corresponden a `src/services/`.
- Usá SQL parametrizado en consultas nuevas o modificadas. No concatenes entradas del usuario en SQL.
- Validá las entradas en el límite de la API con los validadores existentes en `src/graphql/validacion.ts`. Para reglas nuevas, agregá o ajustá esquemas Zod y sus pruebas; usá los validadores compartidos en vez de duplicar reglas.
- Los DataLoaders se crean por petición desde `src/graphql/contexto.ts`. Reutilizá los loaders existentes para relaciones que cargan datos en lotes. No compartas instancias globales entre peticiones ni agregues loaders sin comprobar el problema que resuelven.
- Respetá los servicios existentes para precios, pedidos y otras reglas de negocio; no recalcules estas reglas en resolvers ni en el cliente.

## Seguridad

Conservá las correcciones del TP4 y los controles de GraphQL. Los controles actuales para las fallas 25–32 son:

- **25, introspección:** desactivada en producción; la landing page de Apollo está desactivada.
- **26, alias y fuerza bruta:** máximo de diez alias y límite de login contado por intento.
- **27, profundidad:** máximo seis niveles.
- **28, costo:** máximo de 200 campos, presupuesto de costo de 12.000, listas de hasta 50 resultados y hasta 20 ítems por pedido.
- **29, batching:** batching HTTP de Apollo deshabilitado.
- **30, autorización por campo:** verificá permisos en cada resolver que exponga datos sensibles, también al navegar relaciones. `Mesa.pedidos` tiene autorización propia; `Pedido.cliente` solo se expone al dueño o al personal autorizado.
- **31, sugerencias del esquema:** no reveles detalles del esquema en errores de producción.
- **32, tamaño del body:** el parser de `/graphql` limita el cuerpo a 100 KB.

No amplíes ni elimines límites o permisos sin una razón documentada y pruebas que cubran el cambio. Conservá `csrfPrevention` de Apollo, la protección CSRF de las rutas REST y los controles de sesión. No implementes la comprobación de hosts mediante ejecución de comandos del sistema. Conservá el mecanismo de validación y la lista de hosts permitidos existentes.

## Especificaciones, pruebas y TDD

- La consigna pide una especificación por funcionalidad y por falla nueva, con criterios numerados en formato Dado / Cuando / Entonces, fragmento SDL, errores, diseño, riesgos y tareas vinculadas a tests.
- Para trabajo nuevo, prepará y revisá la especificación antes de implementar. El grupo debe aprobarla en un PR antes del código. Trabajá en una rama por funcionalidad y pedí revisión de otro integrante antes de integrar.
- Convertí cada criterio de aceptación en al menos un test y referencialo en el nombre del test cuando corresponda.
- Seguí el orden test rojo → implementación verde → refactor, dejando esa secuencia visible en commits separados cuando el grupo realice ese flujo.
- No cambies ni borres tests para hacer pasar una implementación. Si un test contradice el requisito, revisá primero la especificación y registrá la corrección.
- Las especificaciones actuales se separaron en OpenSpec, pero algunas se escribieron después de implementar. No afirmes que prueban aprobación previa ni reconstruyas retrospectivamente secuencias que no estén en el historial.

El proyecto usa Vitest para las pruebas unitarias, de resolvers e integración HTTP, según `vitest.config.ts`. `npm test` incluye las pruebas GraphQL, HTTP y persistencia con `pg-mem` sin requerir Docker. No ejecutes pruebas si la tarea del usuario lo prohíbe.

Scripts actuales:

- `npm test`: pruebas GraphQL que coinciden con `tests/graphql.*.test.ts`.
- `npm run test:seguridad`: selección de pruebas GraphQL de seguridad, autenticación, autorización, límites y administración.
- `npm run check:security`: controles estáticos; no reemplaza pruebas de comportamiento.
- `npm run test:e2e`: Playwright con Docker Compose.
- `npm run test:todo`: suite Vitest definida en `vitest.config.ts`; no incluye `tests/e2e/`.
- `npm run typecheck`: comprobación de tipos.
- `npm run codegen`: generación de tipos desde el SDL y ajuste de tipos auxiliares.

La persistencia de pedidos y reseñas cuenta con pruebas en `tests/graphql.persistencia.test.ts`. Las pruebas REST del nivel superior ejercitan rutas de dominio retiradas y no forman parte de la suite Vitest actual; consultá `docs/referencia/COBERTURA-TESTS-REST.md` para la correspondencia con pruebas GraphQL o la justificación de los casos sin equivalente. No presentes rutas antiguas como cobertura actual.

La consigna pide al menos dos recorridos E2E: un cliente envía un pedido y una barista lo ve en la cola y lo pasa a `LISTO`. Revisá `tests/e2e/` antes de afirmar qué está cubierto.

## Evidencias y uso de IA

- No afirmes que una prueba pasó sin haberla ejecutado o sin atribuir claramente el resultado a un registro histórico.
- Diferenciá tests automáticos, controles estáticos y observaciones manuales.
- En la documentación, separá el requisito, la implementación, los tests que lo cubren, las ejecuciones registradas y la evidencia humana. Indicá comando, fecha y resultado solo cuando se hayan comprobado.
- No atribuyas a una sesión, persona o agente una acción que no esté respaldada por evidencia disponible.
- Las especificaciones retrospectivas y los commits no prueban por sí solos aprobación previa, revisión por PR ni reparto de tareas.
- No inventes exportaciones de sesiones. La consigna exige al menos tres sesiones exportadas —especificación, implementación con TDD y seguridad— y una bitácora `USO-DE-IA.md` con al menos cinco entradas, dos sobre las fallas 25–32.
- La consigna también solicita un video de 3–5 minutos enlazado desde el README y una reflexión para cada falla 25–32 en `SEGURIDAD-GRAPHQL.md`. Si esos entregables faltan, registralos como pendientes; no los reemplaces con afirmaciones no verificadas.
