# CLAUDE.md

Guía para agentes de IA (Claude Code) que trabajen en este repositorio.

## Proyecto

Catálogo de productos UPC: API NestJS 11 + Drizzle ORM + PostgreSQL 16 (`api/`) y Front Next.js 15 +
shadcn/ui (`web/`). Prueba técnica: el alcance y las decisiones están en `README.md` y en `ia/`.

## Comandos

```bash
docker compose up -d --build              # db + api + web (la API migra al arrancar)
docker compose exec api npm run load:prod # carga inicial (idempotente)

cd api
npm run start:dev         # API en :3000 (lee ../.env)
npm run load              # migraciones + carga
npm run db:generate       # nueva migración tras cambiar src/database/schema.ts
npm run db:migrate
npm test                  # Jest (debe pasar antes de cada commit)
npx eslint "src/**/*.ts"

cd web
npm run dev               # Front en :3001 (API_URL apunta a la API)
npx tsc --noEmit && npm run lint
```

## Arquitectura (no romper)

- **Seguridad por defecto:** `JwtAuthGuard` y `RolesGuard` son globales (`APP_GUARD`). Un endpoint nuevo
  queda protegido; solo `@Public()` lo abre. La escritura de productos exige `@Roles('admin')`.
- **Capas en la API:** controller (solo HTTP) → service (reglas de negocio, sin Drizzle) → repository (SQL).
  Los services se prueban con repositorios simulados.
- **Errores:** lanzar excepciones de Nest con `{ message, errors: { campo: [msg] } }`. El filtro global da
  formato uniforme; un 500 nunca expone detalles internos (solo `requestId`).
- **Mensajes al usuario** en español y en lenguaje de negocio ("El código UPC…"), no con nombres de columnas.
- **Auditoría** (`dateAdded`, `addedBy`, `updatedDate`, `modifiedBy`) la fija la API; el DTO no la acepta.
- **UPC** es `varchar(12)` con dígito verificador UPC-A, validado en la carga, la API (`ProductDto`) y el
  Front (`web/src/lib/product-schema.ts`). Si cambia la regla, cambiar los tres.
- **El producto no guarda su categoría:** se deriva de la subcategoría.
- **Front (BFF):** el JWT vive en una cookie httpOnly; solo `web/src/lib/api.ts` (`server-only`) habla con la
  API. Lecturas en Server Components, escrituras en Server Actions (`web/src/app/actions/`).
- **Fechas:** ISO 8601 UTC sin milisegundos (`toIsoUtc`).

## Convenciones

- Commits pequeños con Conventional Commits en español; cada commit debe compilar y pasar las pruebas.
- Componentes de UI con shadcn/ui (`web/src/components/ui/`); no modificar esos archivos salvo necesidad.
- Documentar decisiones que se aparten del enunciado en `README.md` (Supuestos y decisiones) y el uso de IA
  en `ia/`.
- Alcance: el CRUD de categorías y la administración de usuarios y roles desde el Front están **fuera del
  alcance** según el enunciado.
