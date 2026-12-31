# Descubrimiento Obligatorio de MCPs, `skills.sh` y Gate de Verificación

Nunca improvises integraciones externas de memoria ni avances etapas con fallos ocultos.

## 1. Protocolo Pre-Código para Tecnologías y APIs Externas

Antes de escribir la primera línea de integración (Supabase, Cloudflare, Vercel, Firebase, WordPress, MercadoPago, Google APIs, Dokploy, Next.js, Flutter, Stripe, etc.):

1. **Inspecciona MCPs activos en tu entorno:**
   - Si estás conectado a **Supabase / Cloudflare / Firebase / Postgres / Chrome DevTools / Context7 / Next DevTools / Figma**, úsalos como fuente de verdad de esquema, despliegue, logs y documentación vigente.
   - Verifica cuentas/perfiles activos antes de correr comandos de proveedor.
2. **Busca Skills vigentes en `skills.sh` / Marketplace:**
   ```bash
   npx --yes skills find <tecnologia>
   # Ejemplos: mercadopago | wordpress | cloudflare | supabase | firebase | nextjs | dokploy
   ```
   - Aplica técnicas útiles del stack respetando siempre la jerarquía de `AGENTS.md` (sin conflictos con gobernanza ni seguridad).
3. **Verifica la versión real instalada:** Lee `package.json`, `go.mod`, `pubspec.yaml`, `composer.json` o scripts locales antes de usar APIs o flags de CLI.

---

## 2. Gate Único (`scripts/verify-all.sh`)

Puedes copiar la plantilla incluida en [`templates/verify-all.sh`](../../../templates/verify-all.sh) (o generarla automáticamente con `bootstrap.sh --with-templates`) y descomentar las líneas exactas del stack del proyecto.

---

## 3. Checklist Rápido de Cierre al 100%

- [ ] `scripts/verify-all.sh` terminó con código `0` (lint, typecheck strict, tests, build).
- [ ] Si hubo Auth / Multi-tenant / Pagos: tests de Anti-IDOR, payload tamper y webhook duplicado pasando.
- [ ] Cero secretos en código (`.env` ignorado) ni datos fake en cuentas autenticadas.
- [ ] Si aplica Serverless: pooler/caché configurados y comentarios `// SCALE-PATH(VPS):` agregados donde haya atajos del proveedor.
- [ ] Si aplica VPS/Docker/Dokploy: `/healthz` real + `SIGTERM` limpio + migraciones incrementales con seeds demo separados.
- [ ] Si aplica UI: verificado en **Claro y Oscuro OLED**, contraste AA (`≥4.5:1`), **Safe Areas**, cabeceras sin cortes y revisión **Goldfish** (contexto limpio / navegador) sin errores.
