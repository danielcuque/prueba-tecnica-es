# Uso de IA en la prueba

## Herramientas

| Herramienta | Uso |
|---|---|
| **Claude Code** (CLI, modelo Claude Opus 5.5) | Agente principal: análisis del PDF y del CSV, plan, implementación de API y Front, pruebas, Docker y documentación |
| **Playwright** (lo ejecutó el agente) | Verificación end-to-end del Front en un navegador headless con capturas de pantalla |
| **Subagentes de Claude Code** | Tareas en paralelo con archivos asignados y un contrato de API fijado antes (ver [`planes/04-plan-modulos.md`](planes/04-plan-modulos.md)); el agente principal integró, verificó y commiteó |
| **Newman** (CLI de Postman) | Ejecutar la colección de autenticación localmente y en la CI |

No se usaron Copilot, ChatGPT ni Cursor.

## Cómo se trabajó

1. **Contexto completo antes de generar código.** Le pasé el correo de la prueba, la ruta del paquete y el
   repositorio ([`prompts/01-prompt-inicial.md`](prompts/01-prompt-inicial.md)). El agente leyó el PDF completo y
   analizó `productos.csv` con un script antes de escribir una línea de código.
2. **Plan escrito y versionado primero** ([`planes/01-plan-inicial.md`](planes/01-plan-inicial.md)): análisis
   fila por fila del CSV, requisitos del PO que no se implementarían literalmente y por qué, arquitectura, modelo
   físico y orden de commits. Fue el primer commit del repositorio.
3. **Ajustes de dirección durante la sesión** ([`prompts/02-indicaciones-durante-la-sesion.md`](prompts/02-indicaciones-durante-la-sesion.md)):
   cambiar el ORM a Drizzle, usar un template de shadcn para el Front y probar en navegador.
4. **Commits incrementales** por funcionalidad (Conventional Commits), cada uno compilado y probado antes.
5. **Verificación con evidencia**, no por inspección: `curl` contra la API real, 61 pruebas unitarias,
   28 verificaciones end-to-end con Playwright y una instalación desde cero con Docker
   ([`planes/03-verificacion.md`](planes/03-verificacion.md)).

### Sobre los prompts

Los prompts de `01` y `02` son los que realmente envié: un prompt inicial con todo el contexto (el correo, la
ruta del paquete y el repositorio) y luego indicaciones cortas para cambiar de dirección. Al final de la sesión
escribí [`prompts/03-prompts-estructurados.md`](prompts/03-prompts-estructurados.md): la versión que usaría para
repetir el trabajo, con etiquetas XML (contexto, tarea, restricciones, criterios de aceptación). La lección
principal fue dar **desde el inicio** las restricciones que llegaron a mitad de camino (ORM, librería de UI,
alcance y decisiones de seguridad) y criterios de aceptación verificables.

## Qué acepté, qué modifiqué y qué descarté

### Decisiones mías que cambiaron lo que propuso la IA

| La IA propuso | Decidí | Por qué |
|---|---|---|
| TypeORM como ORM | **Drizzle ORM** | Esquema en TypeScript sin decoradores en las entidades, tipos inferidos, migraciones SQL legibles con `drizzle-kit` y SQL explícito para la carga idempotente (`onConflictDoNothing`) |
| Front con Tailwind y componentes propios | **shadcn/ui** (bloque `login-01` + componentes) | Componentes accesibles y consistentes sin invertir tiempo en diseño |
| Ninguna verificación en navegador | **Probar el Front en un navegador** | No había MCP de Chrome disponible, así que el agente usó Playwright headless con capturas |
| Habilitar el login por `GET` por compatibilidad con el PDF (con headers de desuso y sin registrar credenciales) | **Revertirlo** antes de hacer commit | Aunque reducía el riesgo, las credenciales seguían quedando en logs y en el historial. Prioricé la seguridad sobre el contrato literal |
| (Yo pregunté) panel de usuarios, roles y permisos con sidebar | **No construir la administración de usuarios/roles**; sidebar solo con módulos en alcance (Productos, Categorías de solo lectura, Bitácora de carga) | El enunciado los declara fuera del alcance (sección 6) |
| (Yo pregunté) desplegar en Vercel | **No desplegar** | Los evaluadores levantan con Docker; desplegar API + BD aparte agrega riesgo y expone credenciales de prueba |
| Mensajes de error con nombres técnicos (`upcCode es obligatorio`) | **Lenguaje de negocio** ("El código UPC es obligatorio") | Los ve el usuario final; además se indica el dígito verificador esperado y se enlaza al producto con el UPC repetido |

### Propuestas de la IA que acepté (después de revisarlas)

La decisión más importante fue **no implementar literalmente los requisitos inseguros del PO** (el enunciado
avisa que las historias las escribió un perfil no técnico). Acepté cumplir el objetivo de negocio y cambiar la
forma técnica, porque puedo defender cada caso:

| Requisito | Riesgo | Implementación |
|---|---|---|
| El Front envía `JWT_SECRET` y la API firma con él | Cualquiera puede fabricar un token de admin | El secreto solo vive en la API |
| Token que no expira | Un token robado sirve para siempre | Expira en 8h |
| Login por GET con credenciales en la URL | Las credenciales quedan en logs | POST con body; GET responde 405 explicativo |
| 401 que distingue usuario inexistente vs. contraseña incorrecta | Enumeración de usuarios | Mensaje único |
| Contraseñas legibles para soporte | Fuga masiva de credenciales | bcrypt + comando de reseteo |
| Token en localStorage | Robo por XSS | Cookie httpOnly (patrón BFF con Server Actions) |
| Token en el body; borrar con GET | No estándar; CSRF/prefetch | Bearer en todo; `DELETE` |
| Devolver el error técnico completo | Expone internals | Mensaje genérico + `requestId` en el log |
| Auditoría enviada por el Front | Falsificable | La fija la API |
| UPC numérico | Pierde ceros a la izquierda | `varchar(12)` + CHECK + índice único |
| Cargar todas las filas "tal como vienen" | Contradice las reglas de negocio | Filas válidas al catálogo; **todas** a `import_rows` con su motivo |

También acepté:

* El **análisis del CSV**: 18 casos problemáticos detectados (duplicados, Id repetido, cero a la izquierda,
  notación científica, letra O, dígito verificador, fechas inválidas, coma sin comillas, etc.) con una decisión
  explícita para cada uno.
* Validar el **dígito verificador UPC-A**: lo propuso el agente al ver que 116 de 117 UPC de 12 dígitos eran
  válidos y uno no; eso indicaba un dato corrupto plantado.
* La separación **validador puro → plan de carga → servicio con transacción**, para probar la lógica sin BD.
* **Repositorios** separados de los servicios para probar las reglas de negocio con mocks.

### Errores de la IA detectados en la revisión (y corregidos)

| Problema | Cómo se detectó | Corrección |
|---|---|---|
| Scripts CLI con `tsx`: esbuild no emite la metadata de decoradores y la inyección de dependencias de Nest falla | Revisión antes de ejecutar | Se cambió a `ts-node --transpile-only` |
| El hash de relleno para usuarios inexistentes era un string inventado, no un hash bcrypt válido (anulaba la protección de tiempo) | Revisión del código | Se genera un hash real al arrancar |
| `Promise.all` de consultas dentro de una transacción (una sola conexión) | Advertencia de deprecación de `pg` | Consultas secuenciales |
| Un campo vacío devolvía 3 mensajes (obligatorio, texto, formato) | Prueba con `curl` | `stopAtFirstError` y orden de decoradores |
| Tailwind 4.3 rompe `next/font` en Next 15.5 (`magic-string` ESM) | Falló el build | Se fijó Tailwind 4.1.14 |
| La fuente salía serif: las variables de `next/font` estaban en `<body>` y `font-sans` se aplica en `<html>` | Revisión visual de las capturas | Se movieron las variables a `<html>` |
| En Git Bash (Windows) la ruta `/data/...` se convertía en `C:/Program Files/Git/data/...` | Falló la carga en Docker | `CSV_PATH` en el compose; el comando no necesita argumentos |
| Un comando `taskkill` con filtro demasiado amplio para detener un proceso local | Revisión propia del agente | Se verificó que no afectó otros procesos y se usó PID explícito en adelante |
| Una API arrancada en segundo plano quedó huérfana ocupando el puerto 3000 | Al liberar puertos para la demo | Se detuvo por PID y se informó |
| Commit de un subagente (historial en modal) sin el componente `dialog.tsx` que usaba: ese commit no compilaba solo | Revisión de los commits antes del push | `git commit --fixup` + autosquash para que cada commit compile |
| Componentes de shadcn con `cursor-default` en las opciones de menús y selects | Revisión manual de la UI | Se cambió a `cursor-pointer` y se verificó el cursor calculado con Playwright |
| `w-[--radix-popover-trigger-width]` (sintaxis de Tailwind 3) no aplicaba en Tailwind 4 | Captura del filtro de categorías | Sintaxis `w-(--radix-popover-trigger-width)` |

### Qué descarté

* **Endpoint `POST /load` sin token**: se descartó por seguridad; la carga es un comando CLI.
* **Inferir la categoría de la fila 113** desde el prefijo de la subcategoría, o **rellenar el UPC de 11 dígitos**
  con un 0: se descartó porque no se "adivinan" datos de negocio. Se rechazan con motivo.
* **Validación de UPC duplicado descargando todo el catálogo en el Front**: se descartó por la carrera y el costo;
  se usa el 409 de la API.
* **PATCH parcial**: no aporta valor con 4 campos editables y complicaría validar categoría/subcategoría.

## Contenido de esta carpeta

```
ia/
├── README.md                                  # este resumen
├── prompts/
│   ├── 01-prompt-inicial.md                   # prompt con el que inició la sesión
│   ├── 02-indicaciones-durante-la-sesion.md   # cambios de dirección durante la sesión
│   └── 03-prompts-estructurados.md            # reformulación con etiquetas XML (no son los originales)
├── planes/
│   ├── 01-plan-inicial.md                     # plan previo al código (análisis CSV, decisiones, arquitectura)
│   ├── 02-plan-frontend.md                    # diseño del Front (BFF, sesión, pantallas)
│   ├── 03-verificacion.md                     # cómo se verificó y resultados
│   └── 04-plan-modulos.md                     # sidebar, categorías y bitácora: contrato y trabajo en paralelo
└── verificacion/
    └── e2e-playwright.mjs                     # script end-to-end usado para validar el Front
```
