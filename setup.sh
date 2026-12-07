#!/usr/bin/env bash
# =============================================================
# Birthday Tracker — Setup
# Ejecutar desde la raíz del proyecto: bash setup.sh
#
# Este script solo prepara el entorno local. NO genera el código
# fuente (vive en src/ y se versiona en git).
# =============================================================
set -euo pipefail

echo "🎂 Birthday Tracker — Setup"
echo "============================"

# ── Node ──────────────────────────────────────────────────
if ! command -v node >/dev/null 2>&1; then
  echo "❌ Node.js no está instalado. Instala Node 24.x (ver .nvmrc)."
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "⚠️  Node $(node -v) detectado. Se recomienda Node 24.x (ver .nvmrc)."
fi

# ── Dependencias ──────────────────────────────────────────
echo "📦 Instalando dependencias..."
npm install

# ── Variables de entorno ──────────────────────────────────
if [ ! -f .env.local ]; then
  echo "🔐 Creando .env.local desde .env.example..."
  cp .env.example .env.local
  echo "   Completa los valores en .env.local antes de continuar."
else
  echo "🔐 .env.local ya existe — no se modifica."
fi

# ── Base de datos ─────────────────────────────────────────
echo ""
echo "🗄️  Siguiente paso: ejecuta schema.sql en Supabase → SQL Editor."
echo ""
echo "▶  Desarrollo:  npm run dev   (http://localhost:3000)"
echo "▶  Producción:  npm run build && npm start"
