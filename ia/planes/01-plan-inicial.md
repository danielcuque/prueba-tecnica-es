# Plan inicial (generado con Claude Code, revisado por mí)

> Generado tras leer el PDF completo y analizar `data/productos.csv` con un script de Python.
> Este documento se escribió **antes** de generar código.

## 1. Análisis del CSV (120 filas de datos + encabezado)

| Línea | Id | Problema detectado | Decisión |
|---|---|---|---|
| 3 y 17 | 2 | Fila **duplicada exacta** | Se carga una vez; la segunda se reporta como `DUPLICATE_ROW` |
| 10 y 11 | 9 / 101 | **Mismo UPC** (`731135748917`) con productos distintos | Gana la primera aparición; la 101 se rechaza (`UPC_CONFLICT`) |
| 59 y 96 | 50 | **Id repetido** con productos distintos | El `Id` del archivo no es una llave confiable → la llave natural es el UPC. Ambas se cargan; se guarda `sourceId` sin restricción de unicidad |
| 24 | 102 | UPC con **cero a la izquierda** `010433218194` | Válido. Demuestra que el UPC **no puede ser numérico** (se perdería el 0) |
| 32 | 103 | UPC de **11 dígitos** `10433218194` (Excel quitó el 0) | Rechazada (`INVALID_UPC`). No se rellena: rellenando chocaría con la 102 y no podemos adivinar |
| 39 | 104 | UPC en **notación científica** `4.24E+11` | Rechazada: el valor real es irrecuperable |
| 45 | 105 | UPC con letra **O** en vez de cero `32871O122691` | Rechazada: no se corrigen datos de negocio en silencio |
| 49 | 106 | UPC con **dígito verificador inválido** | Rechazada (`INVALID_UPC_CHECK_DIGIT`) |
| 54 | 107 | UPC con **espacios** alrededor | Se normaliza con `trim` y se carga |
| 62 | 108 | Códigos en **minúsculas** `lac` / `lac-yog` | Se normaliza a mayúsculas y se carga |
| 67, 72 | 109, 110 | Comas y comillas **escapadas correctamente** | Parser CSV real (no `split(',')`) |
| 76 | 111 | `UpcDescription` **vacía** | Se carga: la descripción no es obligatoria según las reglas |
| 81 | 112 | Subcategoría `LAC-LEC` con categoría `BEB` | Rechazada (`SUBCATEGORY_MISMATCH`) — regla de negocio explícita |
| 86 | 113 | `CategoryCode` vacío | Rechazada (`MISSING_FIELD`). No se infiere del prefijo de la subcategoría |
| 91 | 114 | `SubCategoryCode` vacío | Rechazada (`MISSING_FIELD`) |
| 101 | 115 | Fecha **inexistente** `2026-02-30` | Rechazada (`INVALID_DATE`) |
| 106 | 116 | Fecha en formato `15/03/2026 10:00` | Rechazada (`INVALID_DATE`): el formato acordado es ISO 8601 UTC |
| 111 | 117 | `UpdatedDate` **anterior** a `DateAdded` | Rechazada (`INVALID_AUDIT_DATES`) |
| 116 | 118 | **Coma sin comillas** en la descripción (10 columnas) | Reparable de forma determinista: la descripción es el único texto libre → se unen las columnas sobrantes y se carga con advertencia |

### Conflicto "cargar todas las filas tal como vienen" vs. reglas de negocio
El PO pide cargar *todas* las filas *tal como vienen*, pero también exige UPC único,
campos obligatorios y que la subcategoría pertenezca a la categoría. Ambas cosas no
pueden cumplirse a la vez. Decisión:

* **Ninguna fila se pierde**: cada fila del archivo queda registrada en la tabla
  `import_rows` (staging) con su contenido crudo, número de línea, estado
  (`LOADED`, `REPAIRED`, `DUPLICATE`, `REJECTED`) y el motivo.
* Solo las filas válidas pasan a `products`. El catálogo mantiene su integridad.
* El resumen de la carga muestra los totales y el detalle de rechazos para que
  negocio corrija el archivo de origen.

## 2. Requisitos del PO que NO se implementan literalmente

| Requisito del PDF | Riesgo | Implementación |
|---|---|---|
| UPC como campo numérico | Pierde ceros a la izquierda (fila 102) | `varchar(12)` + `CHECK (upc_code ~ '^[0-9]{12}$')` + índice único |
| Contraseñas legibles desde la BD para soporte | Fuga de credenciales | Hash **bcrypt**. Soporte usa el comando `npm run user:reset-password` |
| Token que no expira | Token robado sirve para siempre | Expiración configurable (`JWT_EXPIRES_IN`, 8h) |
| El Front envía `JWT_SECRET` (`X-Jwt-Secret`) y la API firma con él | Cualquiera puede firmar un token `admin`. `NEXT_PUBLIC_*` se publica en el bundle | El secreto solo vive en la API. El header se ignora |
| Login con `GET` y credenciales en la URL | Las contraseñas quedan en logs, historial y proxies | `POST /auth/login` con body JSON |
| 401 que distingue "usuario no existe" de "contraseña incorrecta" | Enumeración de usuarios | Mensaje genérico único |
| Token en `localStorage` | Robo por XSS | Cookie `httpOnly` + `SameSite=Lax` gestionada por Next.js (patrón BFF) |
| Token en el body para crear/editar/eliminar | No es estándar, mezcla auth con datos | `Authorization: Bearer` en todos los métodos |
| `GET /products/:id/delete` | GET con efecto: prefetch/crawlers/CSRF borran datos | `DELETE /products/:id` |
| Respuesta con el mensaje técnico completo del error | Expone stack, SQL, estructura interna | Mensaje genérico + `requestId`; el detalle va al log del servidor |
| El Front envía `DateAdded`, `AddedBy`, `UpdatedDate`, `ModifiedBy` | Auditoría falsificable | La API los fija con la hora del servidor y el usuario del token |
| El Front descarga todos los productos para validar UPC duplicado | No escala y tiene carrera; la regla debe vivir en la API | Índice único en BD → `409 Conflict`, que el Front muestra en el campo |
| CORS abierto a cualquier origen | Superficie innecesaria | Lista blanca por variable `CORS_ORIGINS` |
| `POST /load` sin token | Cualquiera puede recargar/alterar datos | La carga es un **comando CLI** (`npm run load`), no endpoint |

## 3. Arquitectura

```
/
├── docker-compose.yml   # db (entregado) + api + web
├── .env                 # versionado a propósito (requisito)
├── data/productos.csv
├── api/                 # NestJS 11 + Drizzle ORM + PostgreSQL 16
│   └── src/
│       ├── auth/        # login, JwtAuthGuard global, RolesGuard, @Public, @Roles
│       ├── users/       # entidad User (bcrypt)
│       ├── catalog/     # Category, SubCategory (solo lectura)
│       ├── products/    # CRUD
│       ├── import/      # parser + validador CSV + comando de carga
│       ├── health/      # /health (API + BD)
│       ├── common/      # filtro global de errores, utilidades de fecha
│       └── database/    # data-source + migraciones
├── web/                 # Next.js 15 (App Router) + Tailwind
│   └── src/
│       ├── app/api/     # BFF: login/logout + proxy hacia la API con cookie httpOnly
│       ├── app/login
│       └── app/products # listado, detalle, crear, editar
└── ia/
```

### Modelo físico
* `categories(code PK, name)`
* `sub_categories(code PK, category_code FK → categories)`
* `products(id serial PK, source_id int null, upc_code varchar(12) UNIQUE CHECK, upc_description text,
   sub_category_code FK → sub_categories, date_added timestamptz, updated_date timestamptz, added_by, modified_by)`
  - La categoría del producto se deriva de su subcategoría (no se duplica → no puede quedar inconsistente).
* `users(id, username UNIQUE, password_hash, role CHECK IN ('admin','manager'))`
* `import_rows(id, line_number, source_id, raw, status, reason, upc_code, created_at)` — staging/auditoría de la carga.

### Idempotencia de la carga
* Categorías/subcategorías: `INSERT ... ON CONFLICT DO NOTHING`.
* Productos: `ON CONFLICT (upc_code) DO NOTHING` → re-ejecutar no duplica **ni pisa** cambios hechos desde la app.
* Usuarios: `ON CONFLICT (username) DO NOTHING`.
* `import_rows`: se reemplaza en cada ejecución (refleja la última carga).
* Todo dentro de una transacción.

## 4. Orden de trabajo (commits)
1. chore: estructura del repo, docker-compose, .env, plan en `ia/`
2. chore(api): scaffold NestJS + config + Drizzle ORM
3. feat(db): esquema Drizzle y migración inicial (drizzle-kit)
4. feat(import): parser/validador CSV + comando `npm run load` con resumen
5. feat(auth): login POST + JWT HS256 + guards + roles
6. feat(catalog): endpoints de categorías/subcategorías
7. feat(products): CRUD con validaciones y 404/409
8. feat(api): filtro global de errores + CORS + /health
9. test(api): pruebas unitarias (reglas de producto, auth, roles, CSV)
10. chore(web): scaffold Next.js
11. feat(web): login/logout con cookie httpOnly (BFF)
12. feat(web): listado + detalle de productos
13. feat(web): formulario crear/editar con selects dependientes + eliminar con confirmación
14. chore(docker): Dockerfiles y healthchecks
15. docs: README + ia/

## 5. Cambio de plan: ORM
Durante el scaffolding decidí usar **Drizzle ORM** en lugar de TypeORM (que había propuesto la IA):
* Esquema en TypeScript, tipos inferidos sin decoradores ni `reflect-metadata` en las entidades.
* `drizzle-kit generate` produce migraciones SQL legibles y versionadas → reproducibilidad (DoD de HU-01).
* SQL explícito (`onConflictDoNothing`) para la carga idempotente.
* Se integra en Nest como un provider (`DRIZZLE`) inyectable.
