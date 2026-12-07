# Changelog

Todos los cambios relevantes de este proyecto se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/).

## [Unreleased]

### Añadido

- Favicon multi-resolución `src/app/favicon.ico` (16, 24, 32, 48, 64, 128 y
  256 px), generado desde `public/icon-512.png`.
- Archivos fuente `public/icon_*.ico` conservados en el repositorio.

## [v1.1.1] — 2026-12-07

Actualización de runtime para restaurar los deploys en Vercel.

### Cambiado

- Runtime de **Node.js 20.x → 24.x** en `package.json` (`engines.node`).
- `.nvmrc` y `.node-version` actualizados a `24`.
- `@types/node` actualizado de `^20` a `^24`.
- `setup.sh` ahora recomienda Node 24 y advierte si la versión es inferior a 22.
- README actualizado con el nuevo runtime.

### Corregido

- Deploy de producción en Vercel que fallaba porque **Node.js 20 fue deprecado
  el 1 de octubre de 2026**. Vercel solo ofrece actualmente `22.x`, `24.x` y
  `26.x`.
- Verificado el nuevo deploy: **Deployment has completed** ✅.

### Notas

- Se eligió Node 24.x (LTS anterior) por compatibilidad con Next.js 14.
- Para migrar a Node 26 en el futuro basta con cambiar `engines.node`,
  `.nvmrc` y `.node-version`.

## [v1.1.0] — 2026-12-07

Corrección integral de la base del proyecto: seguridad, validación, schema de
base de datos, cron, zona horaria, PWA y documentación.

### Añadido

- `schema.sql` con:
  - Tablas `birthdays` y `push_subscriptions`.
  - Índices por mes/día y por nombre.
  - Índice único en `push_subscriptions.endpoint` (requerido por el `upsert`).
  - Constraints de día/mes (idempotentes para tablas ya existentes).
  - Función `upcoming_birthdays()`, con manejo de fechas como 29 de febrero.
  - **Row Level Security (RLS) activo sin políticas**: los clientes con anon
    key no pueden leer ni escribir; `service_role` sigue operando desde el
    servidor.
- `src/lib/validation.ts` con validación de:
  - Nombre, nota, día, mes y año de cumpleaños.
  - Fechas imposibles (por ejemplo, 31 de febrero).
  - IDs UUID en rutas de edición/borrado.
  - Suscripciones push (`endpoint`, `p256dh`, `auth`).
- Protección del cron con `CRON_SECRET` (`Authorization: Bearer ...`).
- Endpoint `DELETE /api/push/subscribe` para desuscribirse.
- Estado de error en la UI con botón **Reintentar**.
- PWA: `public/manifest.webmanifest`, `icon-192.png`, `icon-512.png` y
  metadata en `layout.tsx`.
- Cabeceras de seguridad y de cache en `next.config.mjs`.
- `.env.example` con todas las variables requeridas, incluido `CRON_SECRET`.
- `.nvmrc` para fijar la versión de Node.

### Cambiado

- **Next.js 14.2.3 → 14.2.35** (parches de seguridad).
- API routes reescritas:
  - Validación de payloads y respuestas `400` para datos inválidos.
  - Respuestas `401` para cron no autorizado y `404` para recursos inexistentes.
  - Mensajes de configuración faltante en lugar de errores opacos.
  - `runtime = "nodejs"` explícito en las rutas.
- Cron:
  - Verifica `CRON_SECRET` cuando está configurado.
  - Valida variables VAPID antes de usarlas.
  - Solo elimina suscripciones inválidas (`404`/`410`), no las transitorias.
- Helpers de fecha:
  - Cálculos de "hoy" y "días restantes" en zona `America/Lima`.
  - Corregido el bug de mutación en `daysUntilBirthday`.
- Frontend:
  - `handleSave` y `handleDelete` verifican `res.ok` y muestran errores reales.
  - El modal muestra el mensaje de error devuelto por el servidor.
  - `PushButton` solicita permiso, valida la VAPID key y permite desactivar
    notificaciones.
- `sw.js`: parseo seguro del payload y mejor manejo del click.
- `setup.sh` convertido en un script seguro: instala dependencias y prepara
  `.env.local`, pero **ya no regenera ni sobrescribe `src/`**.
- README reescrito con seguridad, estructura, deploy y diagnóstico de métricas.

### Corregido

- Errores de Postgres/API al hacer `upsert` de suscripciones por falta de
  restricción única en `endpoint`.
- Errores 500 en APIs ante JSON malformado, IDs inválidos o campos fuera de
  rango.
- Errores 404 de los iconos referenciados por el service worker.
- Fallos silenciosos de guardado/eliminación en la interfaz.
- Cálculo incorrecto de cumpleaños alrededor de la medianoche por uso de UTC.

### Seguridad

- RLS habilitado en ambas tablas sin políticas públicas.
- La `service_role` se usa únicamente en el servidor.
- Cron protegido opcionalmente con secreto.
- Cabeceras `X-Content-Type-Options`, `Referrer-Policy` y `X-Frame-Options`.
- Variables secretas documentadas y excluidas de git.

### Documentación

- README actualizado: stack, variables, seguridad, estructura, deploy y
  explicación de las métricas de Vercel/Supabase.
- Guía paso a paso para configurar `CRON_SECRET` en Vercel y en local.

## [v1.0.0] — 2026-03-18

Primera versión limpia del proyecto.

### Incluido

- Aplicación Next.js 14 (App Router) para gestionar cumpleaños.
- CRUD de cumpleaños con Supabase.
- Secciones **Hoy**, **Próximos 7 días** y **Todos** con búsqueda y filtros.
- Notificaciones push diarias a las 8:00am (Lima) vía Vercel Cron.
- Script de importación desde Excel (`.xlsx`).
- Clientes de Supabase lazy para evitar fallos en build time.
- Documentación inicial en `README.md`.

[v1.1.1]: https://github.com/FranciscoML/birthday-tracker/compare/v1.1.0...v1.1.1
[v1.1.0]: https://github.com/FranciscoML/birthday-tracker/compare/v1.0.0...v1.1.0
[v1.0.0]: https://github.com/FranciscoML/birthday-tracker/releases/tag/v1.0.0
