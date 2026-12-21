# Cafetería Origen

Proyecto final de Programación IV. La API de dominio usa GraphQL y conserva los servicios del proyecto para el catálogo, los pedidos y las reseñas. El sitio, el panel de administración y la cola de barra consultan esa API.

## Requisitos e instalación

Se necesita Docker con Docker Compose v2. Para ejecutar los comandos npm también se necesita Node.js 20 o superior.

En PowerShell, desde la carpeta del proyecto, generá el archivo local `.env`:

```powershell
.\scripts\generar-env.ps1
```

El script crea siete secretos aleatorios y no sobrescribe un `.env` existente. En otros sistemas, copiá `.env.example` como `.env` y completá sus valores.

La aplicación inicializa estas cuentas:

| Usuario | Rol |
| --- | --- |
| `admin` | Administrador |
| `valentina` | Administradora |
| `barista` | Barista |
| `mozo` | Mozo |
| `cliente` | Cliente |

Sus contraseñas se configuran con `ADMIN_INITIAL_PASSWORD`, `OWNER_INITIAL_PASSWORD`, `BARISTA_INITIAL_PASSWORD`, `MOZO_INITIAL_PASSWORD` y `CLIENT_INITIAL_PASSWORD`. Las cinco deben tener al menos 24 caracteres y no empezar con `CAMBIA_`; de lo contrario, la inicialización falla. Cambiar una contraseña en `.env` después de que la cuenta ya se creó no modifica su contraseña guardada.

Levantá la aplicación:

```powershell
docker compose up -d --build
```

El sitio queda en `http://localhost:8080`, el panel en `http://localhost:8080/admin.html`, GraphQL en `http://localhost:8080/graphql` y el control de salud en `http://localhost:8080/api/salud`.

Compose publica la aplicación en `127.0.0.1` usando el puerto configurado en `APP_PORT`, cuyo valor predeterminado es `8080`. Si ese puerto está ocupado, en PowerShell podés usar otro:

```powershell
$env:APP_PORT = "8090"
docker compose up -d --build
```

Para revisar el estado y los logs:

```powershell
docker compose ps
docker compose logs -f app
```

Para detener los servicios:

```powershell
docker compose down
```

`docker compose down -v` también elimina el volumen de la base de datos.

## API y rutas

El esquema de producción está en `src/graphql/schema.graphql`. La aplicación monta GraphQL en `/graphql`; el sitio y el panel envían ahí sus operaciones. Los archivos del sitio se sirven como contenido estático y las imágenes cargadas se sirven bajo `/uploads/`.

En `src/app.ts` están montadas estas rutas REST:

- `GET /api/salud`, usada para el control de salud de Docker.
- `POST /api/admin/imagenes`, usada para cargar imágenes desde el panel. Requiere sesión de administrador.

El servidor emite la cookie legible `csrf` al servir las páginas. El módulo cliente la envía en `X-CSRF-Token` al cargar imágenes; no hay una ruta REST separada para obtener el token.

Las rutas REST de dominio heredadas no están montadas desde `src/app.ts`.

## Esquema GraphQL de producción

```graphql
enum TipoProducto { EXPRESO FILTRADO PASTELERIA }
enum EstadoPedido { PENDIENTE EN_PREPARACION LISTO ENTREGADO CANCELADO }
enum Rol { ADMIN BARISTA MOZO CLIENTE }

type Variedad { nombre: String! descripcion: String! }
type Producto {
  id: ID!
  tipo: TipoProducto!
  nombre: String!
  descripcion: String!
  tamanio: String
  gramosCafe: Int
  variedad: Variedad
  precio: Int!
}
type ItemPedido { producto: Producto! cantidad: Int! subtotal: Int! }
type Mesa { id: ID! numero: Int! pedidos(estado: EstadoPedido, limit: Int = 50): [Pedido!]! }
type Pedido {
  id: ID!
  mesa: Mesa
  cliente: String
  estado: EstadoPedido!
  items: [ItemPedido!]!
  total: Int!
  creadoEn: String!
}
type Resena { id: ID! autor: String! texto: String! puntaje: Int! creadaEn: String! }
type Usuario { id: ID! usuario: String! rol: Rol! }
type ReporteOrigen { origen: String! unidades: Int! facturado: Int! pedidos: Int! }

input FiltroProductos { tipo: TipoProducto origen: String texto: String precioMax: Int }
input ItemPedidoInput { productoId: ID! cantidad: Int! }
input NuevoPedidoInput { mesaId: Int items: [ItemPedidoInput!]! }
input ProductoInput {
  nombre: String!
  tipo: TipoProducto!
  origen: String
  tamanio: String
  gramosCafe: Int
  precioBase: Int!
  precioPorGramo: Int!
  descripcion: String!
}

type Query {
  productos(filtro: FiltroProductos, limit: Int = 50): [Producto!]!
  producto(id: ID!): Producto
  pedido(id: ID!): Pedido
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int = 50): [Pedido!]!
  resenas(limit: Int = 50): [Resena!]!
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]!
  usuarios(limit: Int = 50): [Usuario!]!
  yo: Usuario
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
  crearPedido(input: NuevoPedidoInput!): Pedido!
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido!
  crearResena(texto: String!, puntaje: Int!): Resena!
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario!
  probarConexion(host: String!): Boolean!
  crearProducto(input: ProductoInput!): Producto!
  actualizarProducto(id: ID!, input: ProductoInput!): Producto!
  eliminarProducto(id: ID!): Producto!
  cambiarContrasena(nueva: String!): Usuario!
}
```

El esquema de pruebas agrega `resetear` y `sembrar` solo cuando `NODE_ENV=test`. No forman parte del esquema de producción.

## Ejemplos de operaciones

Cada bloque es una operación independiente. Las operaciones del sitio usan variables para enviar los valores.

### Consultas

```graphql
query Productos($filtro: FiltroProductos, $limit: Int) {
  productos(filtro: $filtro, limit: $limit) { id tipo nombre precio }
}
```

```graphql
query Producto($id: ID!) {
  producto(id: $id) { id nombre precio }
}
```

```graphql
query Pedido($id: ID!) {
  pedido(id: $id) {
    id estado total creadoEn cliente
    items { cantidad subtotal producto { id nombre precio } }
    mesa { numero }
  }
}
```

`pedido(id)` se puede consultar sin iniciar sesión. Si el pedido no existe, el resolver devuelve `NOT_FOUND`. El campo `cliente` solo se muestra al dueño del pedido o al personal ADMIN, BARISTA o MOZO; en los demás casos devuelve `null`.

```graphql
query Pedidos($mesaId: Int, $estado: EstadoPedido, $limit: Int) {
  pedidos(mesaId: $mesaId, estado: $estado, limit: $limit) {
    id estado total creadoEn mesa { numero }
  }
}
```

`pedidos` y el campo `Mesa.pedidos` requieren una sesión con rol ADMIN, BARISTA o MOZO.

```graphql
query Resenas($limit: Int) {
  resenas(limit: $limit) { id autor texto puntaje creadaEn }
}
```

```graphql
query ReportePorOrigen($desde: String, $hasta: String) {
  reportePorOrigen(desde: $desde, hasta: $hasta) {
    origen unidades facturado pedidos
  }
}
```

`reportePorOrigen` requiere rol ADMIN.

```graphql
query Usuarios($limit: Int) {
  usuarios(limit: $limit) { id usuario rol }
}
```

`usuarios` requiere rol ADMIN.

```graphql
query Yo {
  yo { id usuario rol }
}
```

### Mutaciones

```graphql
mutation Login($usuario: String!, $contrasena: String!) {
  login(usuario: $usuario, contrasena: $contrasena) { id usuario rol }
}
```

```graphql
mutation Logout { logout }
```

```graphql
mutation CrearPedido($input: NuevoPedidoInput!) {
  crearPedido(input: $input) { id estado total mesa { numero } }
}
```

Variables para crear un pedido:

```json
{
  "input": {
    "mesaId": 4,
    "items": [{ "productoId": "5", "cantidad": 2 }]
  }
}
```

`crearPedido` no requiere sesión y permite omitir `mesaId`.

```graphql
mutation CambiarEstadoPedido($id: ID!, $estado: EstadoPedido!) {
  cambiarEstadoPedido(id: $id, estado: $estado) { id estado }
}
```

Esta mutación requiere rol ADMIN o BARISTA.

```graphql
mutation CrearResena($texto: String!, $puntaje: Int!) {
  crearResena(texto: $texto, puntaje: $puntaje) {
    id autor texto puntaje creadaEn
  }
}
```

Crear una reseña requiere una sesión iniciada con cualquiera de los roles ADMIN, BARISTA, MOZO o CLIENTE.

```graphql
mutation CambiarRol($usuarioId: ID!, $rol: Rol!) {
  cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol }
}
```

```graphql
mutation ProbarConexion($host: String!) {
  probarConexion(host: $host)
}
```

`cambiarRol` y `probarConexion` requieren rol ADMIN. El administrador no puede cambiar su propio rol.

```graphql
mutation CrearProducto($input: ProductoInput!) {
  crearProducto(input: $input) { id nombre precio }
}
```

```graphql
mutation ActualizarProducto($id: ID!, $input: ProductoInput!) {
  actualizarProducto(id: $id, input: $input) { id nombre precio }
}
```

```graphql
mutation EliminarProducto($id: ID!) {
  eliminarProducto(id: $id) { id nombre }
}
```

Las tres mutaciones de productos requieren rol ADMIN.

```graphql
mutation CambiarContrasena($nueva: String!) {
  cambiarContrasena(nueva: $nueva) { id usuario rol }
}
```

Cambiar la contraseña requiere una sesión iniciada con cualquiera de los cuatro roles.

En el esquema de pruebas, `resetear` y `sembrar` solo están disponibles con `NODE_ENV=test`:

```graphql
mutation PrepararDatosDePrueba {
  resetear
  sembrar
}
```

Los errores de GraphQL incluyen un código en `errors[].extensions.code`. Algunos códigos usados por la API son `BAD_USER_INPUT`, `NOT_FOUND`, `UNAUTHENTICATED`, `FORBIDDEN` y `TOO_MANY_REQUESTS`.

## Pruebas y comandos

Las pruebas unitarias, de resolvers e integración HTTP usan Vitest. `npm test` se ejecuta sin Docker; las pruebas de persistencia usan `pg-mem`.

Desde la carpeta del proyecto:

```powershell
npm ci
npm test
npm run test:seguridad
npm run check:security
npm run typecheck
npm run codegen
npm run test:e2e
```

| Comando | Qué ejecuta |
| --- | --- |
| `npm test` | Vitest con `vitest.config.ts`: pruebas GraphQL de catálogo, pedidos, sesión, resolvers, seguridad, persistencia en memoria y HTTP. |
| `npm run test:seguridad` | Selección Vitest de archivos GraphQL de seguridad, autenticación, autorización, límites, administración y persistencia indicada en `package.json`. |
| `npm run check:security` | Revisión estática de controles; no reemplaza pruebas de comportamiento. |
| `npm run typecheck` | Verificación de tipos TypeScript. |
| `npm run codegen` | Genera tipos desde el SDL con GraphQL Code Generator y ajusta los tipos auxiliares generados. |
| `npm run test:e2e` | Playwright con Compose aislado; requiere Docker y las variables del `.env`. Tiene dos recorridos: envío de pedido desde el sitio y avance de un pedido por una barista. |
| `npm run test:todo` | Ejecuta la suite Vitest configurada, igual que `npm test`; no incluye `tests/e2e/pedidos.spec.ts`. |

Las rutas de dominio que probaban los tests REST del TP4 ya no están montadas. Los casos vigentes se migraron a pruebas GraphQL donde existe una operación equivalente; las rutas antiguas sin equivalente quedan justificadas en [`docs/referencia/COBERTURA-TESTS-REST.md`](docs/referencia/COBERTURA-TESTS-REST.md). La página principal, el panel, salud y la carga de imágenes conservan pruebas sobre la superficie que sigue activa.

Resultados verificados el 2026-12-20: `npm test` aprobó 23 archivos y 74 tests, `npm run test:seguridad` aprobó 13 archivos y 48 tests, `npm run check:security` aprobó 37/37 controles, `npm run typecheck` finalizó sin errores y `npm run test:e2e` aprobó los 2 recorridos Playwright. En la verificación previa del 2026-12-11 también había aprobado `npm run codegen`. El detalle de estas verificaciones está en [`tasks.md`](openspec/changes/migrar-api-graphql/tasks.md).

La persistencia de pedidos y reseñas se prueba en `tests/graphql.persistencia.test.ts`. Las specs retrospectivas no demuestran aprobación previa al código. Los pendientes de entrega que dependen del grupo están detallados en [`tasks.md`](openspec/changes/migrar-api-graphql/tasks.md).

## Archivos del proyecto

- `src/graphql/schema.graphql`: esquema de producción.
- `src/graphql/resolvers/`: resolvers GraphQL.
- `src/graphql/contexto.ts` y `src/graphql/loaders.ts`: contexto de la petición y cargas agrupadas.
- `src/services/`: reglas de negocio y acceso a datos del dominio.
- `src/public/`: sitio, panel y cola de barra.
- `tests/`: pruebas GraphQL, de seguridad y E2E.
- `openspec/`: especificaciones SDD generadas con **OpenSpec** (herramienta elegida por el grupo para todo el TP).
- `docs/SEGURIDAD-GRAPHQL.md`: controles y reflexiones sobre las fallas 25–32.
- `docs/REST-VS-GRAPHQL.md`: comparación de la migración, incluyendo la medición de solicitudes de red en `admin.html` (13 en TP4 vs. 10 en TP final).
- `docs/sesiones/`: exportaciones de las tres sesiones de IA (especificación SDD, implementación con TDD y seguridad 25–32).
- `docs/USO-DE-IA.md`: bitácora crítica con seis interacciones verificables extraídas de las sesiones reales.

Para completar la entrega faltan evidencia de PR, revisiones y contribuciones; la carga del enlace en el Google Sheet; la lista oficial o validación de las 24 correcciones TP4; y, si se desea conservar aparte, una captura/HAR de Network para `REST-VS-GRAPHQL.md`. El enlace al video requerido por la consigna también sigue sin incorporarse; queda fuera del trabajo documental de esta etapa. Los datos exactos que se necesitan están en [`tasks.md`](openspec/changes/migrar-api-graphql/tasks.md).

## Video de demostración

- [Video del proyecto (Google Drive)](https://drive.google.com/drive/folders/126BJz2APCrIyXPE1DuIwt94LV5A5gVPy?usp=sharing)
