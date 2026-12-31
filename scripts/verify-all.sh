#!/usr/bin/env bash
set -euo pipefail

echo ">>> [1/4] Verificando higiene de repositorio y privacidad..."
if grep -rnE "USD 9\.000|0,87/auto|gho_|AIzaSy" src/ public/ >/dev/null 2>&1; then
  echo "ERROR: Se detectó texto sensible o tarifa privada en src/ o public/."
  exit 1
fi
if find src/ public/ -name "*.tmp" -o -name "*.bak" | grep -q .; then
  echo "ERROR: Hay archivos temporales (.tmp/.bak) dentro de src/ o public/."
  exit 1
fi

echo ">>> [2/4] Typecheck estricto (astro check + TypeScript)..."
npm run check

echo ">>> [3/4] Build de producción (Astro SSG + Sharp + Cloudflare adapter)..."
npm run build

echo ">>> [4/4] Validación de empaquetado Cloudflare Workers (wrangler deploy --dry-run)..."
npx wrangler deploy --dry-run --outdir=.wrangler/dry-run-check >/dev/null
rm -rf .wrangler/dry-run-check

echo ">>> VERIFICADO AL 100%"
