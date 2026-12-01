# Prompts estructurados (reformulación)

> **Qué es este archivo:** una reformulación que hice **al final de la sesión** de los prompts reales
> ([`01-prompt-inicial.md`](01-prompt-inicial.md) y [`02-indicaciones-durante-la-sesion.md`](02-indicaciones-durante-la-sesion.md),
> que se conservan sin cambios). No son los prompts que se enviaron: son la versión que usaría para repetir
> el trabajo o delegarlo, con lo que aprendí durante la prueba.

## Por qué esta estructura

Mis prompts reales fueron conversacionales: un prompt inicial con todo el contexto y luego correcciones de
dirección cortas. Funcionó porque el agente tenía el PDF y el código a la vista, pero varias decisiones
(Drizzle, shadcn, trabajo en paralelo, no implementar el login por GET) llegaron como correcciones a mitad de camino.
Con un prompt estructurado esas restricciones se dan **desde el inicio**:

* **Etiquetas XML** para separar contexto, tarea, restricciones y criterios de aceptación: el modelo no confunde
  datos (el correo, el PDF) con instrucciones.
* **Restricciones explícitas** (qué no hacer) y **criterios de aceptación verificables**, para que el agente sepa
  cuándo terminó y cómo demostrarlo.
* **Formato de salida** definido, para que el resultado se pueda revisar rápido.

---

## 1. Análisis y plan (antes de escribir código)

```xml
<contexto>
Prueba técnica full-stack con entrega hoy a las 22:00 (hora de El Salvador).
Stack obligatorio: NestJS (API), Next.js (Front), PostgreSQL con el docker-compose entregado.
Paquete: C:\Users\...\paquete_candidato (PDF con historias de usuario, data/productos.csv, docker-compose.yml, .env.example).
Repositorio destino (público): https://github.com/danielcuque/prueba-tecnica-es
Aviso del correo: las historias las redactó un Product Owner sin perfil técnico.
</contexto>

<tarea>
1. Lee el PDF completo y analiza data/productos.csv fila por fila.
2. Lista los problemas de datos del CSV (duplicados, formatos, campos vacíos, reglas de negocio) con la línea exacta.
3. Identifica los requisitos del PDF que son inseguros o que contradicen otras reglas del mismo documento.
4. Propón la arquitectura, el modelo físico y el orden de commits.
</tarea>

<restricciones>
- No escribas código todavía; el entregable es un plan.
- No "adivines" datos de negocio: si una fila no se puede corregir de forma determinista, se rechaza con motivo.
- Para cada requisito inseguro: identifica la necesidad de negocio detrás y propón cómo cumplirla de forma segura.
- Prioriza HU-01 a HU-04; los extras solo si sobra tiempo.
- ORM: Drizzle. Front: shadcn/ui.
</restricciones>

<formato_salida>
Markdown para ia/planes/01-plan-inicial.md con: tabla de problemas del CSV (línea, Id, problema, decisión),
tabla de requisitos que no se implementan literalmente (requisito, riesgo, implementación), árbol de carpetas,
modelo de datos y lista de commits en Conventional Commits.
</formato_salida>
```

## 2. Carga inicial del CSV

```xml
<contexto>
Plan aprobado en ia/planes/01-plan-inicial.md. Esquema Drizzle en api/src/database/schema.ts.
El PDF exige: cargar todas las filas, UPC único, CategoryCode/SubCategoryCode obligatorios,
subcategoría perteneciente a su categoría, carga re-ejecutable sin duplicar, resumen al terminar.
</contexto>

<tarea>
Implementa la carga inicial como comando CLI (npm run load) que aplique migraciones y cargue el CSV en una transacción.
</tarea>

<diseño>
- Validador de fila como función pura (sin BD) para poder probarlo.
- "Plan de carga" puro que decida duplicados exactos vs. UPC en conflicto (gana la primera aparición).
- Servicio que escribe en BD con ON CONFLICT DO NOTHING (no duplica ni pisa ediciones hechas desde la app).
- Bitácora: cada registro del archivo en import_rows con estado (LOADED, REPAIRED, DUPLICATE, REJECTED) y motivo.
</diseño>

<restricciones>
- Normalizaciones permitidas: trim, códigos en mayúsculas, coma sin comillas en la descripción (única columna libre).
- Todo lo demás se rechaza con motivo; nada se corrige en silencio.
- No exponer la carga como endpoint sin autenticación.
</restricciones>

<criterios_de_aceptacion>
- Primera ejecución: 120 registros → 108 productos, 1 reparado, 1 duplicado, 11 rechazados; 2 usuarios con bcrypt.
- Segunda ejecución: 0 inserciones.
- El UPC 010433218194 conserva el cero a la izquierda.
- Pruebas unitarias del validador con cada caso problemático del CSV.
</criterios_de_aceptacion>
```

## 3. Autenticación y roles

```xml
<contexto>
Sección 7 y HU-03/HU-04 del PDF. Varios puntos del PO son inseguros (secreto enviado por el cliente,
token sin expiración, login por GET, 401 que revela si el usuario existe, token en el body, borrado por GET).
</contexto>

<tarea>
Implementa login, JWT y control por roles en la API.
</tarea>

<requisitos>
- POST /auth/login con body JSON → { accessToken }. GET /auth/login responde 405 explicando que se use POST.
- JWT HS256 con el rol y expiración configurable; el secreto vive solo en la API (se ignora X-Jwt-Secret).
- Guards globales: todo endpoint protegido por defecto; @Public() para abrir; @Roles('admin') para escribir.
- 401 con mensaje único para usuario inexistente o contraseña incorrecta, con tiempo de respuesta similar.
- Verificación restringida a HS256 (rechazar alg: none).
</requisitos>

<criterios_de_aceptacion>
- Sin token, token alterado, alg: none o firmado con otro secreto → 401.
- manager: GET → 200; POST/PUT/DELETE → 403. admin: CRUD completo.
- Pruebas unitarias de AuthService, JwtAuthGuard y RolesGuard.
- Cada desviación del PDF documentada en README → "Supuestos y decisiones".
</criterios_de_aceptacion>
```

## 4. Front (Next.js + shadcn/ui)

```xml
<contexto>
API terminada y probada. Front en web/ con Next.js 15 (App Router) y shadcn/ui.
El PDF pide token en localStorage y el JWT_SECRET en el Front (NEXT_PUBLIC_*): ambos se descartan por seguridad.
</contexto>

<tarea>
Implementa login/logout, listado, detalle, alta, edición y eliminación de productos.
</tarea>

<arquitectura>
- Patrón BFF: el JWT en cookie httpOnly; solo el servidor de Next habla con la API (lib/api.ts con "server-only").
- Lecturas en Server Components; escrituras en Server Actions que envían solo campos editables.
- La auditoría (fechas y usuarios) la fija la API; el formulario la muestra de solo lectura.
</arquitectura>

<ux>
- Validación inmediata con zod (mismas reglas que la API) y errores 400/409 de la API en cada campo.
- Selección dependiente Categoría → SubCategoría que limpia la selección (HU-E3).
- El manager no ve acciones de escritura; la API igual responde 403.
- Etiquetas en lenguaje de negocio ("Código UPC"), no nombres de columnas.
</ux>

<criterios_de_aceptacion>
Script de Playwright que verifique: redirección sin sesión, login inválido, cookie httpOnly (token fuera de
localStorage), CRUD completo, UPC duplicado, dígito verificador, roles y logout.
</criterios_de_aceptacion>
```

## 5. Trabajo en paralelo con subagentes

```xml
<contexto>
Se agregan dos módulos de solo lectura: Categorías y Bitácora de carga, con un sidebar.
La administración de usuarios/roles y el CRUD de categorías están fuera del alcance (sección 6 del PDF).
</contexto>

<contrato_api>
GET /import/rows → { importedAt, summary: { total, loaded, repaired, duplicate, rejected }, rows: [...] }
GET /categories → [{ code, name, subCategoryCount, productCount }]
GET /categories/:code/subcategories → [{ code, name, categoryCode, productCount }]
</contrato_api>

<reparto>
- Agente A (API): solo api/src/import/**, api/src/catalog/**, api/src/app.module.ts.
- Agente B (sidebar + categorías): solo layout, app-sidebar, categories/** y el filtro inicial por URL.
- Agente C (bitácora): solo import-log/** e import-log-table.tsx.
</reparto>

<reglas>
- No modificar archivos fuera de tu asignación, no instalar paquetes (salvo los indicados), no hacer commit.
- Verificar con tsc, eslint y pruebas antes de reportar.
- El agente principal integra, prueba en el navegador y separa los commits por funcionalidad.
</reglas>
```

## 6. Revisión final antes de entregar

```xml
<tarea>
Revisa el repositorio contra el PDF y el correo como lo haría el evaluador.
</tarea>

<pasos>
1. Checklist punto por punto (stack, ia/, commits, .env, README, HU-01..04, extras, puertos).
2. Clona el repositorio desde GitHub en una carpeta limpia y sigue el README al pie de la letra.
3. Ejecuta pruebas unitarias, Postman (newman) y Playwright sobre ese clon.
4. Busca restos: TODOs, logs de depuración, enlaces rotos, archivos de ejemplo sin uso.
</pasos>

<restricciones>
- No interrumpas servicios locales que estén corriendo; usa puertos alternos para la verificación.
- Reporta hallazgos antes de corregir algo que cambie comportamiento.
</restricciones>

<formato_salida>
Tabla de requisitos con estado, lista de correcciones aplicadas y pendientes para el candidato.
</formato_salida>
```
