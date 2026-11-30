# Plan: sidebar, categorías y bitácora de carga

## Alcance

Antes de construir, se revisó el enunciado: el CRUD de categorías y la **administración de usuarios y roles
desde el Front** están fuera del alcance (sección 6). Por eso el sidebar solo incluye módulos en alcance:

| Módulo | Justificación |
|---|---|
| Productos | CRUD (HU-02, HU-04) |
| Categorías (solo lectura) | "Consulta de solo lectura de Categorías y SubCategorías" está dentro del alcance; además muestra la jerarquía Categoría → SubCategoría → Producto (HU-01, criterio 1) |
| Bitácora de carga | Hace visible la decisión de que ningún registro del CSV se pierde (HU-01, criterio 3 y 4) |

## Contrato de API (fijado antes de repartir el trabajo)

```ts
GET /import/rows → {
  importedAt: string | null,                       // ISO 8601 UTC de la última carga
  summary: { total, loaded, repaired, duplicate, rejected },
  rows: Array<{ lineNumber, sourceId, upcCode, status, reasonCode, reason, raw }>  // por línea
}
GET /categories → Array<{ code, name, subCategoryCount, productCount }>
GET /categories/:categoryCode/subcategories → Array<{ code, name, categoryCode, productCount }>
```

Ambos exigen token (cualquier rol): son consultas, como el resto del catálogo.

## Trabajo en paralelo

| Agente | Archivos asignados | Entrega |
|---|---|---|
| API | `api/src/import/**`, `api/src/catalog/**`, `api/src/app.module.ts` | `ImportController` + repositorio, conteos con left join, pruebas unitarias |
| Sidebar + categorías | `web/src/app/(app)/layout.tsx`, `app-sidebar.tsx`, `categories/**`, componentes `sidebar` de shadcn, filtro inicial por URL en productos | Layout con sidebar colapsable, página de categorías con enlaces al listado filtrado |
| Bitácora | `web/src/app/(app)/import-log/**`, `import-log-table.tsx` | Tarjetas de resumen que filtran, tabla con búsqueda y fila original expandible |

Reglas para los agentes: no salir de sus archivos, no instalar paquetes (salvo el `shadcn add sidebar`
asignado), no hacer commit ni build de Docker. El agente principal integró, ejecutó las pruebas y la
verificación en el navegador, y separó los commits por funcionalidad.
