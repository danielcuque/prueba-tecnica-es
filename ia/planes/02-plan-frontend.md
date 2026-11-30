# Plan del Front (Next.js 15 + shadcn/ui)

## Decisión central: patrón BFF (Backend for Frontend)

El enunciado pedía guardar el JWT en `localStorage` y enviar el `JWT_SECRET` desde el navegador. Con Next.js
se puede algo más seguro sin perder la experiencia (la sesión se mantiene entre recargas):

```
Navegador ──(cookie httpOnly "session")──> Servidor Next.js ──(Authorization: Bearer)──> API NestJS
            Server Actions / Server Components            API_URL (no NEXT_PUBLIC)
```

* **Login** (`loginAction`): llama a `POST /auth/login` y guarda el token en una cookie `httpOnly`,
  `SameSite=Lax`, con la misma expiración que el JWT. El JavaScript del navegador nunca ve el token.
* **Lecturas**: Server Components llaman a la API con el token de la cookie (`lib/api.ts`, `server-only`).
* **Mutaciones**: Server Actions (`createProductAction`, `updateProductAction`, `deleteProductAction`).
  Solo envían los campos editables; la auditoría la fija la API.
* **Sesión**: `requireUser()` valida contra `GET /auth/me` en cada render; si la API responde 401, se
  redirige a `/session-expired`, que borra la cookie y vuelve al login.
* **Middleware**: si no hay cookie, `/products/*` redirige a `/login` (filtro rápido; la autoridad es la API).
* **Roles en el Front**: el layout obtiene el rol de `/auth/me`; las acciones de escritura solo se renderizan
  para admin y `/products/new` y `/products/:id/edit` redirigen al manager con un aviso. **La API aplica los
  permisos de todos modos (403).**

## Pantallas

| Ruta | Contenido | Rol |
|---|---|---|
| `/login` | Bloque `login-01` de shadcn adaptado: errores por campo, mensaje de la API, aviso de sesión expirada | — |
| `/products` | Tabla: UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y de modificación. Búsqueda, filtro por categoría, orden por columna, paginación | admin, manager |
| `/products/:id` | Detalle completo incluyendo auditoría e Id de origen; editar/eliminar solo admin | admin, manager |
| `/products/new` | Formulario | admin |
| `/products/:id/edit` | Formulario con la auditoría actual de solo lectura | admin |

## Formulario

* Validación inmediata con **zod** (mismas reglas que la API: obligatorios, 12 dígitos, dígito verificador).
* Errores de la API (`400` con `errors` por campo, `409` de UPC duplicado) se muestran debajo de cada campo.
* **HU-E3**: al elegir una categoría se cargan sus subcategorías (`getSubCategoriesAction`) y se limpia la
  selección anterior; la subcategoría está deshabilitada mientras no haya categoría.
* Al guardar: toast de confirmación y regreso al listado actualizado (`revalidatePath`).
* Eliminar: `AlertDialog` de confirmación con el nombre y el UPC del producto.

## Componentes shadcn usados

`login-01` (bloque), `card`, `field`, `input`, `label`, `button`, `select`, `table`, `badge`, `alert`,
`alert-dialog`, `tooltip`, `sonner`, `separator`, `dropdown-menu`, `skeleton`.
