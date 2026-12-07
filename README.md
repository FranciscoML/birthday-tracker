# 🎂 Birthday Tracker

Aplicación personal para gestionar cumpleaños con notificaciones push automáticas. Desplegada en Vercel con base de datos en Supabase.

**Versión actual:** `v1.1.1` · [Ver changelog](CHANGELOG.md)

## Stack

| Capa | Tecnología |
|---|---|
| Frontend + API | Next.js 14 (App Router) |
| Base de datos | Supabase (PostgreSQL) |
| Notificaciones | Web Push API + VAPID |
| Deploy | Vercel (Hobby) |
| Runtime | Node.js 24.x |

## Funcionalidades

- 🎉 Sección **Hoy** — cumpleaños del día destacados
- 📅 Sección **Próximos 7 días** — swipe horizontal con 3 cards visibles
- 🔍 Sección **Todos** — búsqueda por nombre/nota y filtro por mes
- ➕ Agregar, editar y eliminar cumpleaños
- 🎂 Edad calculada automáticamente si se conoce el año
- 🔔 Notificaciones push diarias a las 8:00am (Lima, UTC-5) vía Vercel Cron
- 📥 Script de migración desde Excel (.xlsx)

## Dependencias principales

```json
{
  "dependencies": {
    "@supabase/supabase-js": "^2.43.4",
    "next": "14.2.35",
    "react": "^18",
    "web-push": "^3.6.7",
    "xlsx": "^0.18.5"
  },
  "devDependencies": {
    "dotenv": "^16.4.5",
    "tsx": "^4.11.0",
    "typescript": "^5"
  }
}
```

## Configuración local

### 1. Clonar el repositorio

```bash
git clone https://github.com/FranciscoML/birthday-tracker.git
cd birthday-tracker
```

### 2. Instalar dependencias

```bash
npm install
```

Node 24.x es el runtime soportado (ver `.nvmrc`). Node 20 ya no está disponible en Vercel.

### 3. Variables de entorno

```bash
cp .env.example .env.local
```

Completa `.env.local` con tus valores:

| Variable | Dónde obtenerla |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon/public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` |
| `VAPID_EMAIL` | `mailto:tu@email.com` |
| `CRON_SECRET` | Opcional — protege `/api/push/cron` |

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` y `VAPID_PRIVATE_KEY` son secretos: solo deben
> existir en el servidor (Vercel Environment Variables). Nunca en el cliente.

### 4. Correr en desarrollo

```bash
npm run dev
# → http://localhost:3000
```

## Base de datos

Corre `schema.sql` en **Supabase → SQL Editor → New query**:

```bash
# El archivo está en la raíz del proyecto
schema.sql
```

Crea las tablas `birthdays` y `push_subscriptions`, sus índices, la función
`upcoming_birthdays()` y habilita **Row Level Security** en ambas tablas.

La app accede a la base de datos únicamente desde las API routes del servidor
con `service_role`. Por eso RLS se deja **sin políticas**: los clientes con la
anon key no pueden leer ni escribir nada, y `service_role` sigue funcionando.

## Seguridad

- Todas las API routes validan el cuerpo (`src/lib/validation.ts`) y devuelven
  `400` para datos inválidos en vez de `500`.
- `POST /api/push/subscribe` valida `endpoint`, `p256dh` y `auth`.
- `/api/push/cron` exige `Authorization: Bearer $CRON_SECRET` cuando
  `CRON_SECRET` está configurado (Vercel Cron lo envía automáticamente).
- Los errores de configuración (variables faltantes) se devuelven como mensajes
  claros en lugar de crashes opacos.
- Cabeceras de seguridad y cache del service worker configuradas en
  `next.config.mjs`.

## Importación desde Excel

```bash
# 1. Coloca el archivo en la raíz del proyecto
cp /ruta/a/Cumpleaños.xlsx .

# 2. Ejecuta el script
npm run import-excel
```

El script parsea nombres con notas entre paréntesis, convierte meses en español a números, trata `Año = 0` como `NULL` e inserta en lotes de 50.

## Estructura del proyecto

```
birthday-tracker/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── birthdays/route.ts        → GET + POST
│   │   │   ├── birthdays/[id]/route.ts   → PUT + DELETE
│   │   │   └── push/
│   │   │       ├── subscribe/route.ts    → POST + DELETE suscripción
│   │   │       └── cron/route.ts         → Cron diario 8am Lima
│   │   ├── favicon.ico                   → Favicon multi-tamaño (16–256 px)
│   │   ├── globals.css                   → Design system + variables
│   │   ├── layout.tsx                    → Metadata, PWA, iconos
│   │   └── page.tsx                      → UI principal
│   ├── components/
│   │   ├── BirthdayBanner.tsx            → Próximos 7 días (swipe)
│   │   ├── BirthdayCard.tsx              → Card individual
│   │   ├── BirthdayModal.tsx             → Modal agregar/editar
│   │   └── PushButton.tsx                → Suscripción push
│   ├── lib/
│   │   ├── supabase.ts                   → Clientes lazy (public + admin)
│   │   ├── helpers.ts                    → Fechas en zona America/Lima
│   │   └── validation.ts                 → Validación de payloads
│   └── types/index.ts                    → Birthday, UpcomingBirthday...
├── public/
│   ├── sw.js                             → Service Worker push
│   ├── manifest.webmanifest              → PWA
│   └── icon-192.png / icon-512.png       → Iconos
├── scripts/
│   └── import-excel.ts                   → Migración desde Excel
├── schema.sql                            → SQL para Supabase
├── vercel.json                           → Cron: 0 13 * * * (8am Lima)
├── CHANGELOG.md                          → Historial de versiones
├── .env.example                          → Variables requeridas
├── .nvmrc                                → Node 24
├── .node-version                         → Node 24 (otras herramientas)
├── setup.sh                              → Preparación local (sin generar código)
└── package.json
```

## Deploy en Vercel

1. Conectar el repositorio en [vercel.com](https://vercel.com)
2. **Framework Preset → Next.js**
3. **Node.js Version → 24.x** (o dejar que `engines`/`.nvmrc` lo definan;
   evita un override manual distinto al del proyecto)
4. Agregar las variables de entorno en **Settings → Environment Variables**
   (incluye `CRON_SECRET` si quieres proteger el cron)
5. El deploy es automático en cada push a `main`

### Proteger el cron con `CRON_SECRET`

`CRON_SECRET` es una contraseña interna que Vercel usa para demostrar que la
llamada a `/api/push/cron` viene de su programador y no de un tercero.

**1. Genera un secreto aleatorio** (guárdalo, lo usarás dos veces):

```bash
openssl rand -hex 32
# o, si no tienes openssl:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**2. Añádelo en Vercel:**

1. Entra al proyecto en [vercel.com](https://vercel.com) → **Settings**.
2. Abre **Environment Variables**.
3. Pulsa **Add New** (o **Create New**).
4. Completa:
   - **Key:** `CRON_SECRET`
   - **Value:** el secreto generado en el paso 1
   - **Environments:** marca al menos **Production** (puedes marcar también
     Preview y Development si quieres probarlo ahí).
5. Pulsa **Save**.
6. Ve a **Deployments** → último deploy → **Redeploy**, para que la función
   reciba la nueva variable. (Los cambios de variables no aplican solos hasta
   un nuevo deploy).

**3. (Opcional) Configúralo también en local:**

Añade la misma línea a `.env.local` (está en la raíz y no se sube a GitHub):

```bash
CRON_SECRET=el-mismo-secreto
```

**4. Verifica que funciona:**

```bash
# Sin secreto → debe responder 401
curl -i https://tu-dominio.vercel.app/api/push/cron

# Con secreto → debe responder 200
curl -i -H "Authorization: Bearer el-mismo-secreto" \
  https://tu-dominio.vercel.app/api/push/cron
```

No hace falta tocar `vercel.json`: cuando `CRON_SECRET` existe en el proyecto,
Vercel Cron envía automáticamente la cabecera
`Authorization: Bearer <CRON_SECRET>` en cada ejecución.

> Si rotas el secreto, actualiza la variable en Vercel y haz **Redeploy**.
> Vercel Cron usará el nuevo valor automáticamente.



- **Error Rate alto** suele venir de funciones que fallan por variables de
  entorno faltantes o por el cron sin protección. Este código ahora valida la
  configuración y devuelve errores explícitos (`401`/`500` con mensaje).
- **Node.js Version Override**: si el dashboard muestra un override, bórralo y
  deja que el proyecto use Node 24 (`engines` + `.nvmrc`).
- **Build Multiple Deployments / Prevent Frontend-Backend Mismatches /
  Custom Domain**: son recomendaciones de producto (algunas requieren plan de
  pago o comprar un dominio). No se resuelven desde el código.

### Sobre las métricas de Supabase

La app no usa Auth, Storage ni Realtime. Los errores/warnings en esos servicios
suelen ser tráfico de bots o escaneos contra el proyecto. Para reducirlos:

1. Ejecuta `schema.sql` (RLS activo sin políticas).
2. Desactiva servicios que no uses en Supabase (Auth providers, Realtime).
3. Si la anon key estuvo expuesta, rótala en Settings → API.
4. Revisa **Logs → Postgres** para confirmar que ya no hay errores de tablas
   faltantes o constraints.

## Notas técnicas

- Los clientes de Supabase se inicializan de forma **lazy** para evitar errores en build time
- Todas las API routes usan `export const dynamic = "force-dynamic"`
- El campo `year` se almacena como `NULL` cuando no se conoce; la edad se calcula en runtime
- El cron de Vercel dispara a las `13:00 UTC` = `08:00 AM Lima (UTC-5)`
- Los cálculos de "hoy" y "días restantes" usan la zona `America/Lima`

## Changelog

El historial completo de versiones está en [`CHANGELOG.md`](CHANGELOG.md).

| Versión | Fecha | Resumen |
|---|---|---|
| `v1.1.1` | 2026-12-07 | Node.js 24 y deploy de Vercel restaurado |
| `v1.1.0` | 2026-12-07 | Seguridad, validación, schema, cron, PWA y documentación |
| `v1.0.0` | 2026-03-18 | Primera versión limpia del proyecto |

## Licencia

MIT
