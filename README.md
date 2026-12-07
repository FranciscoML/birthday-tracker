# 🎂 Birthday Tracker

Aplicación personal para gestionar cumpleaños con notificaciones push automáticas. Desplegada en Vercel con base de datos en Supabase.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend + API | Next.js 14 (App Router) |
| Base de datos | Supabase (PostgreSQL) |
| Notificaciones | Web Push API + VAPID |
| Deploy | Vercel (Hobby) |
| Runtime | Node.js 20.x |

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

Node 20.x es el runtime soportado (ver `.nvmrc`).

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
├── .env.example                          → Variables requeridas
├── .nvmrc                                → Node 20
├── setup.sh                              → Preparación local (sin generar código)
└── package.json
```

## Deploy en Vercel

1. Conectar el repositorio en [vercel.com](https://vercel.com)
2. **Framework Preset → Next.js**
3. **Node.js Version → 20.x** (o dejar que `engines`/`.nvmrc` lo definan;
   evita un override manual distinto al del proyecto)
4. Agregar las variables de entorno en **Settings → Environment Variables**
   (incluye `CRON_SECRET` si quieres proteger el cron)
5. El deploy es automático en cada push a `main`

### Sobre las métricas y recomendaciones de Vercel

- **Error Rate alto** suele venir de funciones que fallan por variables de
  entorno faltantes o por el cron sin protección. Este código ahora valida la
  configuración y devuelve errores explícitos (`401`/`500` con mensaje).
- **Node.js Version Override**: si el dashboard muestra un override, bórralo y
  deja que el proyecto use Node 20 (`engines` + `.nvmrc`).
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

## Licencia

MIT
