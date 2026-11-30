# Verificación

Todo lo que se afirma en el README se comprobó ejecutándolo.

## 1. API con `curl` (base de datos real)

| Caso | Resultado |
|---|---|
| Login válido | `{ accessToken }`; header `{"alg":"HS256"}`; payload con `role` y `exp` |
| Contraseña incorrecta / usuario inexistente | Mismo 401 "Usuario o contraseña incorrectos" |
| `GET /auth/login?...` | 405 con explicación |
| Token `alg: none` falsificado | 401 |
| Sin token | 401 |
| `GET /products` (manager) | 108 productos, fechas `YYYY-MM-DDTHH:mm:ssZ` |
| `POST /products` (manager) | 403 |
| Body vacío | 400 con un mensaje por campo obligatorio |
| `addedBy` o `token` en el body | 400 "El campo ... no está permitido" |
| UPC existente | 409 |
| Subcategoría de otra categoría | 400 en `subCategoryCode` |
| Dígito verificador inválido | 400 |
| Crear → editar → eliminar → eliminar de nuevo | 201 → 200 → 204 → 404 |
| `GET /products/abc` | 400 · `GET /products/99999` → 404 |

## 2. Carga inicial

* Primera ejecución: 5 categorías, 17 subcategorías, 108 productos, 2 usuarios; 1 reparada, 1 duplicada, 11 rechazadas.
* Segunda ejecución: 0 nuevos en todo, 108 "ya existían" → **idempotente**.
* `import_rows`: 107 LOADED + 1 REPAIRED + 1 DUPLICATE + 11 REJECTED = 120 registros del archivo.
* El UPC `010433218194` se guardó con el cero a la izquierda.

## 3. Pruebas unitarias (Jest)

```
Test Suites: 5 passed, 5 total
Tests:       61 passed, 61 total
```

## 4. Front con Playwright (Chromium headless)

Script: [`../verificacion/e2e-playwright.mjs`](../verificacion/e2e-playwright.mjs). Se ejecutó contra
`next start` local y contra el stack completo en Docker después de `docker compose down -v` (instalación desde cero).

```
PASS  sin sesión redirige a /login
PASS  botón mostrar/ocultar contraseña
PASS  login inválido muestra mensaje genérico
PASS  admin ve el listado  — 108 de 108 productos
PASS  admin ve botón Nuevo producto
PASS  token en cookie httpOnly  — httpOnly=true sameSite=Lax
PASS  token NO está en localStorage  — {}
PASS  token NO legible desde document.cookie
PASS  búsqueda filtra  — 9 de 108 productos
PASS  front valida obligatorios
PASS  subcategoría deshabilitada sin categoría
PASS  HU-E3 subcategorías de BEB  — BEB-AGU,BEB-ENE,BEB-GAS,BEB-JUG
PASS  UPC duplicado muestra error en el campo (409)
PASS  HU-E3 cambiar categoría limpia la subcategoría
PASS  front valida dígito verificador
PASS  crear muestra confirmación y vuelve al listado
PASS  producto nuevo aparece en el listado
PASS  detalle muestra auditoría del usuario
PASS  editar actualiza
PASS  cancelar no elimina
PASS  eliminar quita el producto del listado
PASS  detalle de id inexistente muestra 'no existe'
PASS  logout vuelve al login y descarta la cookie
PASS  manager ve el listado
PASS  manager NO ve Nuevo producto
PASS  manager NO ve editar/eliminar
PASS  manager ve detalle sin acciones
PASS  manager en /products/new es redirigido con aviso
```

Las capturas están en [`../../docs/capturas`](../../docs/capturas). Al revisarlas se detectó que la fuente
se mostraba serif (variables de `next/font` aplicadas en el elemento equivocado) y se corrigió.

## 5. Docker desde cero

```bash
docker compose down -v
docker compose up -d --build        # db, api (healthy vía /health), web
docker compose exec api npm run load:prod
```

API `healthy`, `GET /health` → `{"status":"ok","api":"up","database":"up",...}`, y las 28 verificaciones
de Playwright pasan contra los contenedores.

## 6. Integración continua (GitHub Actions)

Pipeline en [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), con tres jobs: API (lint, build y pruebas),
Web (lint y build) y Docker (instalación desde cero, carga, idempotencia y smoke test de la API y el Front).
La primera ejecución pasó en verde. Se actualizaron `actions/checkout` y `actions/setup-node` a v5 porque
v4 corre sobre Node 20, que GitHub marcó como obsoleto en los runners.
