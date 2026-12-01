# Catálogo de Productos UPC

[![CI](https://github.com/danielcuque/prueba-tecnica-es/actions/workflows/ci.yml/badge.svg)](https://github.com/danielcuque/prueba-tecnica-es/actions/workflows/ci.yml)

Aplicación full-stack para administrar un catálogo de productos identificados por código UPC:
carga inicial desde CSV, API REST con autenticación JWT y roles, y un Front para consultar y administrar.

| Capa | Tecnología |
|---|---|
| API | Node.js 22 · **NestJS 11** · **Drizzle ORM** · class-validator · JWT HS256 |
| Front | **Next.js 15** (App Router, Server Actions) · React 19 · **shadcn/ui** · Tailwind CSS 4 |
| Base de datos | **PostgreSQL 16** (`docker-compose.yml` entregado, extendido) |
| Pruebas | Jest (61 pruebas unitarias) · Postman/Newman · Playwright |

> **Importante:** varios requisitos del enunciado se implementaron de forma distinta por razones de
> seguridad o integridad de datos. Están justificados en [Supuestos y decisiones](#supuestos-y-decisiones).
> El uso de IA está documentado en [`ia/`](ia/README.md).

## Funcionalidades

La aplicación tiene un **sidebar** con tres módulos:

| Módulo | Ruta | Qué permite | Roles |
|---|---|---|---|
| **Productos** | `/products` | Listado con búsqueda, filtro de categoría con búsqueda, orden por columna y filas virtualizadas; detalle; alta, edición e historial en un modal; eliminación con confirmación | Consultar: admin y manager · Escribir: admin |
| **Categorías** | `/categories` | Consulta de solo lectura de categorías → subcategorías con conteo de productos; cada una enlaza al listado filtrado | admin, manager |
| **Bitácora de carga** | `/import-log` | Resultado de la última carga del CSV: resumen por estado (cargado, reparado, duplicado, rechazado) y cada registro con su motivo y su línea original | admin, manager |

Otros detalles de la interfaz:

* Login con un botón para mostrar u ocultar la contraseña.
* Menú de usuario (avatar) con correo, rol y cierre de sesión.
* Validación inmediata en el formulario: indica cuál debería ser el dígito verificador del UPC y, si el UPC ya
  existe, enlaza al producto que lo usa.
* Categorías y subcategorías por nombre (Bebidas, Leches…) además de su código.
* **Código de barras UPC-A** generado a partir del código (detalle del producto y vista previa en vivo al
  escribirlo en el formulario), con la codificación estándar de 95 módulos.
* Color por categoría y un resumen del catálogo sobre el listado (productos, categorías, última modificación y
  filas rechazadas en la carga).
* Fechas en pantalla en ISO 8601 UTC, como pide la HU-02; la versión legible aparece como tooltip.

No se implementaron el CRUD de categorías ni la administración de usuarios y roles desde el Front porque el
enunciado los declara **fuera del alcance** (sección 6).

---

## Inicio rápido (Docker, recomendado)

Requisitos: Docker Desktop (Compose v2). Puertos libres: 5432, 3000 y 3001.

```bash
docker compose up -d --build              # db + api + web (la API aplica las migraciones al arrancar)
docker compose exec api npm run load:prod # carga inicial desde data/productos.csv
```

* Front: <http://localhost:3001>
* API: <http://localhost:3000> · estado: <http://localhost:3000/health>

El archivo `.env` está versionado a propósito (lo pide el enunciado), así que no hay que configurar nada.
Si algún puerto está ocupado, se puede cambiar sin editar archivos:
`POSTGRES_PORT=5433 API_PORT=3002 WEB_PORT=3003 docker compose up -d --build`.

Reiniciar desde cero: `docker compose down -v`.

## Desarrollo local (sin contenedores para API/Front)

Requisitos: Node.js 20 o 22 LTS.

```bash
# 1. Base de datos
docker compose up -d db

# 2. API (http://localhost:3000)
cd api
npm ci
npm run load          # aplica migraciones + carga inicial (idempotente)
npm run start:dev

# 3. Front (http://localhost:3001) — en otra terminal
cd web
npm ci
npm run dev
```

API y Front leen el `.env` de la raíz del repo.

## Carga inicial

```bash
cd api && npm run load                          # local
docker compose exec api npm run load:prod       # Docker
```

El comando aplica las migraciones pendientes, procesa `data/productos.csv` en **una transacción** y
muestra un resumen:

```
Registros en el archivo: 120
┌───────────────┬────────────┬────────┬─────────────┐
│ (index)       │ en archivo │ nuevas │ total en BD │
├───────────────┼────────────┼────────┼─────────────┤
│ Categorías    │ 5          │ 5      │ 5           │
│ SubCategorías │ 17         │ 17     │ 17          │
│ Productos     │ 108        │ 108    │ 108         │
│ Usuarios      │ '-'        │ 2      │ 2           │
└───────────────┴────────────┴────────┴─────────────┘
Filas reparadas: 1 · Duplicadas exactas: 1 · Rechazadas: 11
```

* **Idempotente:** al ejecutarla de nuevo no se duplica nada (`ON CONFLICT DO NOTHING` por UPC, código o
  usuario) y tampoco se pisan los cambios hechos desde la aplicación.
* **Ningún registro se pierde:** cada registro del archivo queda en la tabla `import_rows` con su
  contenido original, su estado (`LOADED`, `REPAIRED`, `DUPLICATE`, `REJECTED`) y el motivo:

  ```sql
  select line_number, source_id, status, reason_code, reason from import_rows where status <> 'LOADED';
  ```

* Crea los usuarios `admin@prueba.local` y `manager@prueba.local`.

### Qué se hace con cada problema del CSV

| Línea | Id | Problema | Resultado |
|---|---|---|---|
| 17 | 2 | Fila duplicada exacta | `DUPLICATE`: se carga una sola vez |
| 11 | 101 | Mismo UPC que el Id 9 con otro producto | `REJECTED / UPC_CONFLICT` (gana la primera aparición) |
| 96 | 50 | Id repetido con otro producto y otro UPC | Se carga: el Id del archivo **no** es llave (la llave natural es el UPC) |
| 24 | 102 | UPC con cero a la izquierda `010433218194` | Se carga **conservando el 0** |
| 32 | 103 | UPC de 11 dígitos (Excel quitó el 0) | `REJECTED / INVALID_UPC` |
| 39 | 104 | UPC en notación científica `4.24E+11` | `REJECTED / INVALID_UPC` (valor irrecuperable) |
| 45 | 105 | Letra `O` en lugar de cero | `REJECTED / INVALID_UPC` |
| 49 | 106 | Dígito verificador UPC-A inválido | `REJECTED / INVALID_UPC_CHECK_DIGIT` |
| 54 | 107 | Espacios alrededor del UPC | Se normaliza (`trim`) y se carga |
| 62 | 108 | Códigos en minúsculas | Se normalizan a mayúsculas y se carga |
| 67, 72 | 109, 110 | Comas y comillas escapadas | Parser CSV real; se cargan |
| 76 | 111 | Descripción vacía | Se carga (la descripción no es obligatoria) |
| 81 | 112 | Subcategoría `LAC-LEC` en categoría `BEB` | `REJECTED / SUBCATEGORY_MISMATCH` |
| 86, 91 | 113, 114 | Categoría o subcategoría vacía | `REJECTED / MISSING_FIELD` |
| 101 | 115 | Fecha inexistente `2026-02-30` | `REJECTED / INVALID_DATE` |
| 106 | 116 | Fecha `15/03/2026 10:00` | `REJECTED / INVALID_DATE` |
| 111 | 117 | `UpdatedDate` anterior a `DateAdded` | `REJECTED / INVALID_AUDIT_DATES` |
| 116 | 118 | Coma sin comillas en la descripción (10 columnas) | `REPAIRED`: se unen las columnas sobrantes en la descripción |

## Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar |

### Ejemplo de login y uso de la API

```bash
# Login (POST con body JSON)
curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}'
# => {"accessToken":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."}

TOKEN=<accessToken>

curl -s http://localhost:3000/products -H "Authorization: Bearer $TOKEN"

curl -s -X POST http://localhost:3000/products \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"upcCode":"036000291452","upcDescription":"Producto de prueba","categoryCode":"BEB","subCategoryCode":"BEB-AGU"}'

curl -s -X DELETE http://localhost:3000/products/1 -H "Authorization: Bearer $TOKEN"
```

### Colección de Postman

[`docs/postman/catalogo-upc-auth.postman_collection.json`](docs/postman/catalogo-upc-auth.postman_collection.json)
prueba la sección 7 (Autenticación) del enunciado: 25 requests con 41 aserciones automáticas.

| Carpeta | Qué valida |
|---|---|
| 1. Login | Token HS256 con rol y expiración, 401 genérico (usuario inexistente o contraseña incorrecta), 400 sin campos, 405 para el login por GET con credenciales en la URL |
| 2. Validación del token | 401 sin token, mal formado, alterado, `alg: none` y **firmado con un secreto enviado en `X-Jwt-Secret`** (el ataque que habilitaba el requisito original) |
| 3. Roles y permisos | Manager consulta (200) y no puede crear/editar/eliminar (403); token en el body → 401; admin crea (201), edita (200) y elimina (204) |

Importar en Postman y ejecutar con el Runner, o desde la terminal (con la API levantada y la carga hecha):

```bash
npx newman run docs/postman/catalogo-upc-auth.postman_collection.json
```

La CI la ejecuta en cada push.

Si una contraseña se olvida, soporte asigna una nueva (las contraseñas no se pueden leer, ver decisiones):

```bash
cd api && npm run user:reset-password -- manager@prueba.local NuevaClave123!
```

## Endpoints

Todos exigen `Authorization: Bearer <token>`, salvo los marcados como públicos.

| Método | Ruta | Descripción | Rol |
|---|---|---|---|
| POST | `/auth/login` | Body `{ username, password }` → `{ accessToken }` | Público |
| GET | `/auth/login` | Responde **405** explicando que se debe usar POST | Público |
| GET | `/auth/me` | Usuario y rol del token | admin, manager |
| GET | `/products` | Lista todos los productos | admin, manager |
| GET | `/products/:id` | Detalle (404 si no existe) | admin, manager |
| POST | `/products` | Crea (`upcCode`, `upcDescription`, `categoryCode`, `subCategoryCode`) | admin |
| PUT | `/products/:id` | Reemplaza los campos editables | admin |
| DELETE | `/products/:id` | Elimina (204) | admin |
| GET | `/categories` | Categorías con número de subcategorías y de productos | admin, manager |
| GET | `/categories/:categoryCode/subcategories` | Subcategorías de una categoría, con número de productos | admin, manager |
| GET | `/subcategories/:subCategoryCode` | Subcategoría con su categoría y sus productos | admin, manager |
| GET | `/import/rows` | Bitácora de la última carga: resumen por estado y cada registro con su motivo | admin, manager |
| GET | `/health` | Estado de la API y de PostgreSQL (503 si la BD no responde) | Público |

Respuestas de error uniformes:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "upcCode es obligatorio",
  "errors": { "upcCode": ["upcCode es obligatorio"] },
  "path": "/products",
  "timestamp": "2026-11-30T18:38:11.845Z",
  "requestId": "f7b86b75-7ad5-4953-b70c-ac0eb4387fcf"
}
```

| Código | Cuándo |
|---|---|
| 400 | Campos obligatorios, UPC inválido, subcategoría que no pertenece a la categoría, campos no permitidos |
| 401 | Sin token, token inválido o expirado, credenciales incorrectas |
| 403 | `manager` intenta crear, editar o eliminar |
| 404 | Producto, categoría o subcategoría inexistente |
| 409 | `upcCode` ya existe |
| 500 | Error inesperado: mensaje genérico + `requestId` (el detalle técnico queda en el log de la API) |

## Pruebas

```bash
cd api
npm test          # 61 pruebas unitarias (Jest)
npm run test:cov  # con cobertura
```

Cubren: campos obligatorios, UPC-A (formato y dígito verificador), UPC único (409), subcategoría vs.
categoría, 404, auditoría fijada por la API, login HS256 con rol y expiración, 401 genérico, tokens
falsificados y `alg: none`, permisos por rol (403) y la carga completa de `data/productos.csv`.

### Integración continua

Cada push a `main` ejecuta [GitHub Actions](.github/workflows/ci.yml):

| Job | Qué verifica |
|---|---|
| API | ESLint, build y las 61 pruebas unitarias |
| Web | ESLint y build de Next.js |
| Docker | Instalación desde cero (`docker compose up --wait`), carga inicial, idempotencia de una segunda carga y smoke test: `/health`, login, 108 productos, 401 sin token, 403 manager, 409 UPC duplicado, 201 alta, Front en `/login` |

Además, el flujo completo del Front (login, CRUD, roles, validaciones, logout) se verificó con un
script de Playwright: ver [`ia/planes/03-verificacion.md`](ia/planes/03-verificacion.md).

## Variables de entorno (`.env` en la raíz)

| Variable | Uso |
|---|---|
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT` | Base de datos (docker-compose) |
| `DATABASE_URL` | Conexión de la API cuando corre local |
| `API_PORT` | Puerto de la API (3000) |
| `JWT_SECRET` | Secreto HS256. **Solo lo conoce la API** |
| `JWT_EXPIRES_IN` | Expiración del token (8h) |
| `CORS_ORIGINS` | Orígenes permitidos (lista separada por comas) |
| `CSV_PATH` | Archivo para la carga inicial |
| `WEB_PORT` | Puerto del Front (3001) |
| `API_URL` | URL de la API vista desde el servidor de Next.js (no se expone al navegador) |

## Supuestos y decisiones

El enunciado aclara que las historias las redactó un Product Owner sin perfil técnico. Algunos requisitos
contradicen otras reglas del mismo documento o abren problemas de seguridad graves. En esos casos se
cumplió el **objetivo de negocio** y se cambió la **forma técnica**:

| Requisito del enunciado | Problema | Qué se implementó |
|---|---|---|
| El Front envía `JWT_SECRET` (`X-Jwt-Secret`, `NEXT_PUBLIC_JWT_SECRET`) y la API firma/valida con él | Cualquier persona lo ve en el bundle y puede **fabricar un token de admin** | El secreto vive solo en la API; el header se ignora |
| El token no expira | Un token robado sirve para siempre | Expira (`JWT_EXPIRES_IN=8h`); la cookie expira junto con él |
| Login `GET /auth/login?username=&password=` | Las credenciales quedan en logs, historial y proxies | `POST /auth/login` con body JSON. El GET responde 405 explicando el cambio |
| 401 que distingue "usuario no existe" de "contraseña incorrecta" | Permite enumerar usuarios | Mensaje único "Usuario o contraseña incorrectos" (y tiempo de respuesta similar) |
| Contraseñas legibles en la BD para que soporte las consulte | Una fuga de la BD expone todas las cuentas | Hash **bcrypt**; soporte usa `npm run user:reset-password` |
| Token en `localStorage` | Robable por cualquier XSS | Cookie **httpOnly** + `SameSite=Lax` gestionada por el servidor de Next.js (BFF). La sesión se mantiene entre recargas igual |
| Token en el **body** al crear/editar/eliminar | No es estándar y mezcla autenticación con datos | `Authorization: Bearer` en todos los métodos. Un campo `token` en el body responde 400 |
| `GET /products/:id/delete` | Un GET con efecto lo disparan prefetch, crawlers o un `<img>` (CSRF) | `DELETE /products/:id` |
| Devolver el mensaje técnico completo del error | Expone SQL, stack y estructura interna | Mensaje genérico + `requestId`; el detalle se registra en el log con ese id |
| El Front envía `DateAdded`, `AddedBy`, `UpdatedDate`, `ModifiedBy` | La auditoría sería falsificable | La API los fija con la hora del servidor y el usuario del token; el formulario los **muestra** de solo lectura |
| El Front descarga todo el catálogo para validar el UPC duplicado | No escala y tiene condición de carrera | Índice único en BD + `409` que el formulario muestra en el campo |
| CORS abierto a cualquier origen | Superficie innecesaria | Lista blanca (`CORS_ORIGINS`). El Front llama a la API desde su servidor, así que CORS ni siquiera interviene |
| UPC como campo numérico | Pierde ceros a la izquierda (`010433218194`) | `varchar(12)` + `CHECK '^[0-9]{12}$'` + índice único (la búsqueda es igual de rápida) |
| Cargar "todas las filas tal como vienen" | Contradice UPC único, campos obligatorios y subcategoría ↔ categoría | Solo las filas válidas entran al catálogo; **todas** quedan registradas en `import_rows` con su motivo |
| `POST /load` sin token | Cualquiera podría alterar el catálogo | La carga es un comando (`npm run load`); no hay endpoint |

Sobre el login por `GET`, se evaluó habilitarlo por compatibilidad con el contrato del enunciado (con headers
`Deprecation` y sin registrar las credenciales), pero se **descartó**: las credenciales seguirían quedando en
los logs de acceso y en el historial del navegador. Se mantiene el 405 explicativo.

Otros supuestos:

* **Subcategoría ↔ categoría:** el CSV sigue la convención `<CAT>-<SUB>` (ej. `LAC-LEC`). Se usa esa
  convención para validar la pertenencia; no depende del orden de las filas.
* **Nombres de categoría:** el CSV solo trae códigos (`BEB`, `LAC-LEC`…). Los nombres legibles (Bebidas, Leches…)
  se dedujeron de los productos de cada grupo y están en `api/src/import/catalog-names.ts`; la carga los aplica.
* **El producto no guarda su categoría:** se deriva de la subcategoría, así que no puede quedar inconsistente.
* **Descripción opcional:** las reglas solo exigen UPC, categoría y subcategoría.
* **UPC-A con dígito verificador:** se valida en la carga, en la API y en el Front.
* **Recarga después de eliminar:** si se elimina desde la app un producto que está en el CSV y se vuelve a
  ejecutar la carga, el producto reaparece (el CSV es la fuente oficial). Los productos editados no se
  sobrescriben.
* **Huecos en los ids:** `ON CONFLICT DO NOTHING` consume valores de la secuencia, así que los ids de productos
  creados después de una recarga pueden no ser consecutivos. No afecta la funcionalidad.
* **PUT en lugar de PATCH:** la edición reemplaza los campos editables (los tres obligatorios siempre se envían).
* **Bitácora visible para ambos roles:** es información de solo consulta, igual que el catálogo.
* **Virtualización en lugar de paginación:** el listado carga el catálogo completo (requisito: "todos los
  productos") y solo renderiza las filas visibles. Con un catálogo de miles de productos, el siguiente paso sería
  paginar y filtrar en la API.
* **Sin debounce en la búsqueda:** el filtro es local, sin peticiones por tecla; se usa `useDeferredValue` para
  que escribir siga fluido.

## Estructura

```
├── docker-compose.yml   # db (entregado) + api + web
├── .env                 # versionado a propósito
├── data/productos.csv
├── api/                 # NestJS
│   ├── drizzle/         # migraciones SQL generadas por drizzle-kit
│   └── src/
│       ├── auth/        # login, guards globales (JWT + roles), decoradores
│       ├── catalog/     # categorías y subcategorías (solo lectura, con conteos)
│       ├── products/    # CRUD + subcategoría con productos
│       ├── import/      # validador, plan de carga, servicio, comando CLI y GET /import/rows
│       ├── users/       # usuarios (bcrypt) + comando de reseteo
│       ├── health/      # GET /health
│       ├── common/      # filtro de errores, validación, fechas, UPC
│       └── database/    # esquema Drizzle, módulo y migrador
├── web/                 # Next.js + shadcn/ui
│   └── src/
│       ├── app/actions/ # Server Actions (login, logout, CRUD)
│       ├── app/(app)/   # pantallas protegidas: products, categories, import-log
│       ├── components/  # sidebar, menú de usuario, tablas, formulario, diálogos
│       └── lib/         # cliente de API (solo servidor), sesión, validación
├── docs/
│   ├── capturas/        # capturas de pantalla
│   └── postman/         # colección de autenticación y roles + generador
├── .github/workflows/   # CI: lint, build, pruebas, Docker desde cero y Postman
└── ia/                  # documentación del uso de IA
```

## Capturas

![Login](docs/capturas/login.png)

| Admin | Manager |
|---|---|
| ![Listado admin](docs/capturas/productos-admin.png) | ![Listado manager](docs/capturas/productos-manager.png) |
| ![UPC duplicado](docs/capturas/formulario-upc-duplicado.png) | ![Detalle](docs/capturas/detalle.png) |
| ![Categorías](docs/capturas/categorias.png) | ![Bitácora de carga](docs/capturas/bitacora.png) |
