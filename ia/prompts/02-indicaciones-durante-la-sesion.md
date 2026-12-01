# Indicaciones durante la sesión

Mensajes que envié mientras el agente trabajaba, en orden, y su efecto.

| # | Mensaje | Momento | Efecto |
|---|---|---|---|
| 1 | `para el orm, usa drizzle` | Mientras se generaba el proyecto NestJS (el plan decía TypeORM) | Se reemplazó TypeORM por Drizzle ORM + drizzle-kit antes de escribir el esquema. Se actualizó el plan (sección 5) |
| 2 | `para el frontend, usa algun template de shadcn + nextjs` | Antes de empezar el Front | Se inicializó shadcn/ui (estilo radix-nova) y se partió del bloque `login-01` para el login; tabla, formularios y diálogos con componentes de shadcn |
| 3 | `saldre asi que intenta avanzar de manera independiente lo maximo posible hasta que regrese` | Con la carga inicial terminada | El agente siguió de forma autónoma: auth, CRUD, pruebas, Front, Docker y documentación, con commits incrementales y push |
| 4 | `si puedes, abre un mcp de chrome para probar` | Durante el Front | No había un MCP de Chrome conectado en la sesión; el agente instaló Playwright en un directorio temporal y verificó el Front en Chromium headless (ver [`../planes/03-verificacion.md`](../planes/03-verificacion.md)) |
| 5 | `se pueden correr pipelines de gh en mi cuenta personal?` → `si, agrégala` | Con todo terminado | El agente confirmó que Actions estaba habilitado (gratis en repos públicos) y agregó un pipeline de CI con lint, build, pruebas y un smoke test con Docker. Vigiló la primera ejecución hasta verla en verde |
| 6 | Rediseño del login según una captura de referencia + botón para mostrar la contraseña | Revisión visual | Login a dos columnas, color de marca, botón accesible para mostrar/ocultar la contraseña |
| 7 | Etiquetas de formulario legibles, historial en un modal, tooltip y cursor en botones, menú de avatar, encabezados de tabla | Revisión visual de la app | Cambios de UX; el historial y el avatar los implementaron dos subagentes en paralelo (indicación: "haz tareas en paralelo"), cada uno limitado a sus archivos, y el agente principal integró y verificó |
| 8 | "¿Agregaste el debounce?" | Revisión de la búsqueda | Se explicó que el filtro es local (sin peticiones por tecla), así que no requiere debounce; se agregó `useDeferredValue` |
| 9 | Filtro de categorías con búsqueda y virtualización de la tabla | Revisión de la tabla | Combobox (Popover + Command) y `@tanstack/react-virtual` con encabezado fijo |
| 10 | "¿Las categorías no tienen nombre?" | Revisión del formulario | El CSV solo trae códigos; se agregaron nombres deducidos de los productos y se documentó como supuesto |
| 11 | "Mejora los códigos de error" | Revisión del formulario | Mensajes en lenguaje de negocio, dígito verificador esperado y enlace al producto que ya usa el UPC |
| 12 | Panel de usuarios/roles y sidebar | Pregunta de alcance | El agente señaló que el enunciado los deja **fuera del alcance** antes de implementarlos |
| 13 | `genera la coleccion para postman para probar estas validaciones de autenticacion` (con la sección 7 del PDF) | Preparación de la defensa | Colección de 25 requests / 41 aserciones generada por script, ejecutada con Newman y agregada a la CI |
| 14 | `agrega el sidebar con categorías y bitácora de carga` | Tras la discusión de alcance | Tres subagentes en paralelo (API, sidebar + categorías, bitácora) con un contrato de API fijado antes; ver [`../planes/04-plan-modulos.md`](../planes/04-plan-modulos.md) |
| 15 | `vi que me dijiste no hiciste lo que pedia el PO, por que?` | Preparación de la defensa | Explicación requisito por requisito: necesidad de negocio, riesgo y alternativa implementada |
| 16 | `si, haz que el GET también funcione` → `mejor revierte lo que puede causar problemas de seguridad` | Decisión sobre el login por GET | Se implementó con headers de desuso y luego se revirtió antes del commit; se mantiene el 405 |
| 17 | `actualiza el readme y la carpeta ia con estos cambios` | Cierre | Este documento, el README (Funcionalidades, endpoints, supuestos) y el plan 04 |
| 18 | Fechas legibles en pantalla → luego, al releer el *Definition of Done* de la HU-02, mostrarlas en ISO 8601 | Revisión del PDF | Se corrigió la interpretación inicial del agente (que había dicho que el formato ISO aplicaba solo a la API); la versión legible quedó como tooltip |
| 19 | `se ve bastante similar al mio, ve que puedes cambiar para que se sienta unico el mio` (tras revisar un repositorio público de otro candidato) | Diferenciación | Detalles del dominio, no cosméticos: código de barras UPC-A real, color por categoría y resumen del catálogo. No se copió código de otros repositorios |

## Extractos relevantes de la conversación

**Sobre el CSV** (el agente, después del análisis):

> Leí el PDF y analicé el CSV: tiene muchas trampas intencionales (Ids duplicados, UPCs con cero a la
> izquierda, notación científica, letra O en vez de cero, fechas inválidas, comas sin comillas) y varios
> requisitos "del PO" son inseguros.

**Sobre Drizzle** (el agente, al recibir la indicación 1):

> Entendido: Drizzle en lugar de TypeORM (drizzle-orm + drizzle-kit con el driver pg).

**Sobre `tsx`** (el agente, al revisar sus propios scripts):

> Importante: `tsx` usa esbuild, que no emite metadata de decoradores, y la inyección de dependencias de Nest
> falla. Cambio los scripts a `ts-node`.

**Sobre el puerto 5432 ocupado** (el agente):

> El puerto 5432 lo ocupa un Postgres que ya tenías en tu máquina; no lo toco. Para mis pruebas locales
> levanto la BD en 5434 con una variable de entorno; el `.env` del repo queda en 5432 para el evaluador.

**Sobre el paquete npm `cn`** (el agente, al ver un import inesperado generado por shadcn):

> Algo raro: los componentes importan `cn` desde un paquete npm llamado "cn". Lo reviso [...] Es el paquete
> oficial de shadcn (`github.com/shadcn-ui/cn`), lo dejo.
