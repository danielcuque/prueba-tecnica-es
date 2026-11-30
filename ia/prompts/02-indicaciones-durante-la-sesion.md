# Indicaciones durante la sesión

Mensajes que envié mientras el agente trabajaba, en orden, y su efecto.

| # | Mensaje | Momento | Efecto |
|---|---|---|---|
| 1 | `para el orm, usa drizzle` | Mientras se generaba el proyecto NestJS (el plan decía TypeORM) | Se reemplazó TypeORM por Drizzle ORM + drizzle-kit antes de escribir el esquema. Se actualizó el plan (sección 5) |
| 2 | `para el frontend, usa algun template de shadcn + nextjs` | Antes de empezar el Front | Se inicializó shadcn/ui (estilo radix-nova) y se partió del bloque `login-01` para el login; tabla, formularios y diálogos con componentes de shadcn |
| 3 | `saldre asi que intenta avanzar de manera independiente lo maximo posible hasta que regrese` | Con la carga inicial terminada | El agente siguió de forma autónoma: auth, CRUD, pruebas, Front, Docker y documentación, con commits incrementales y push |
| 4 | `si puedes, abre un mcp de chrome para probar` | Durante el Front | No había un MCP de Chrome conectado en la sesión; el agente instaló Playwright en un directorio temporal y verificó el Front en Chromium headless (ver [`../planes/03-verificacion.md`](../planes/03-verificacion.md)) |
| 5 | `se pueden correr pipelines de gh en mi cuenta personal?` → `si, agrégala` | Con todo terminado | El agente confirmó que Actions estaba habilitado (gratis en repos públicos) y agregó un pipeline de CI con lint, build, pruebas y un smoke test con Docker. Vigiló la primera ejecución hasta verla en verde |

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
