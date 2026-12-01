# Prompt inicial (Claude Code)

Pegué el correo de la prueba completo, seguido de dos indicaciones. Abajo va un **extracto** del correo
(se omiten repeticiones y el enlace de descarga); las dos indicaciones finales van textuales.

> Versión estructurada de este mismo prompt, escrita al final de la sesión: [`03-prompts-estructurados.md`](03-prompts-estructurados.md).

```text
Horario – [30 de noviembre de 2026]

Hora de envío: 11:54 am, hora El Salvador.
Hora de entrega: 10:00 pm hora El Salvador es límite para enviar la prueba.
Los commits posteriores no se consideran.

Ten en cuenta que las historias de usuario están redactadas por un Product Owner (perfil no técnico).

El paquete incluye el PDF con las instrucciones completas, data/productos.csv, docker-compose.yml,
.env.example y README.md.

Requisitos obligatorios. Sin excepciones.
1. Stack obligatorio y no negociable
   Backend: Node.js con NestJS
   Frontend: ReactJS con Next.js
   Base de datos: PostgreSQL, usando el docker-compose.yml entregado
   Repositorio de código con acceso público.
2. Carpeta ia/ en la raíz del repositorio (herramientas, prompts, planes, qué se aceptó/modificó/descartó)
3. Historial de commits incremental (Conventional Commits sugerido)

Entrega: enlace al repositorio público antes de las 10:00 p. m., con README.md que incluya
los pasos para levantar el proyecto, ejecutar la carga inicial y las credenciales de prueba.
```

```text
la ruta de los archivos esta en C:\Users\danie\OneDrive\Desktop\paquete_candidato

el repositorio se llama https://github.com/danielcuque/prueba-tecnica-es
```

## Qué hizo el agente con este prompt

1. Leyó el PDF completo (11 páginas) y el README del paquete.
2. Analizó `data/productos.csv` con scripts de Python para encontrar problemas: columnas, Ids y UPC duplicados,
   formatos de UPC y fechas, pertenencia subcategoría/categoría, espacios, mayúsculas y dígito verificador.
3. Identificó qué requisitos del PO eran inseguros o contradictorios entre sí.
4. Escribió el plan ([`../planes/01-plan-inicial.md`](../planes/01-plan-inicial.md)) y lo versionó en el primer commit.
