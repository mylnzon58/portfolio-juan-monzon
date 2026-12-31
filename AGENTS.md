<!-- BEGIN AGENT-FOUNDATION -->
# Agent Foundation Directives

Directivas base agnósticas de tecnología. Lee `skills/project-kickstart/SKILL.md` (o `.agents/skills/project-kickstart/SKILL.md` si fue inyectado) al arrancar proyectos nuevos, integrar APIs externas o auditar arquitectura/UI.

## 0. Triage de Negocio, Stack, MCPs y `skills.sh`
- **No activar todo por defecto:** Si el proyecto arranca de cero, pregunta primero lo esencial antes de diseñar de más:
  1. **Idea de negocio y objetivo real** (landing de ventas, SaaS multi-tenant, app móvil, herramienta interna, etc.) — activa **solo los módulos necesarios** (no agregues multi-tenancy, colas o pagos si el proyecto no los usa).
  2. **Stack y despliegue inicial:** Free Tier **Serverless** (Supabase, Vercel, Cloudflare, Firebase) o **VPS / Docker / Dokploy**.
  3. **Integraciones:** MercadoPago, Google APIs, WordPress, Stripe, mapas, notificaciones, etc.
- **Descubrimiento obligatorio pre-código:** Revisa primero los **MCP conectados** y busca skills vigentes (`npx --yes skills find <tech>` en `skills.sh` o Marketplace) antes de programar APIs externas.

## 1. Gobernanza (ALWAYS / ASK FIRST / NEVER)
- **ALWAYS:** Pregunta ante ambigüedades de negocio o conflictos con código existente; si está claro, ve directo al código sin relleno. Corre lint, typecheck, tests y build (`scripts/verify-all.sh`) antes de cerrar.
- **ASK FIRST (permiso único por ejecución):** `git commit`, `git push`, instalar dependencias externas o migraciones destructivas en DB.
- **NEVER:** `git commit`, `git push`, `git rebase` o `git reset --hard` autónomos; cero secretos en código (`.env`).

## 2. Arquitectura, Código Limpio y Refactor Quirúrgico
- **División estricta de responsabilidades (SOLID / KISS / POLA / DRY):**
  - **Responsabilidad única (`domain` / `application` / `infrastructure` / `interface`):** UI solo pinta y captura eventos; controladores solo validan I/O; casos de uso solo orquestan; dominio jamás importa SDKs ni SQL.
  - **Cero redundancias (DRY):** Antes de crear un helper, tabla o componente nuevo, reutiliza lo existente o extrae una única función/módulo parametrizado. Prohibido duplicar lógica o copiar bloques con ligeras variantes.
  - **KISS y POLA (Principio de Mínimo Asombro):** Funciones cortas con retornos tempranos y poca anidación; nombres literales y predecibles; cero efectos secundarios ocultos ni "magia" implícita.
- **Refactorizar sin destruir ni dejar código muerto:** Cuando trabajes sobre proyectos existentes, mejora sobre los archivos reales en lugar de crear copias paralelas (`v2`, `New...`, `_backup`) o rehacer todo desde cero si no hace falta. Mantén intactos los flujos, botones y endpoints existentes y **elimina en el mismo cambio** todo archivo, variable, import o ruta obsoleta.
- **Free-Tier Stress-Proof -> VPS / Dokploy (`Ports & Adapters` + `// SCALE-PATH(VPS):`):** Desacopla DB, Auth, Storage, Colas y Realtime detrás de puertos propios. Diseña para **no saturar Free Tiers** (Supabase/Vercel/Cloudflare: zero waterfalls, pooling HTTP/transaction, caché Edge/CDN, pausa de sockets/polling en segundo plano, assets WebP/AVIF): *si vuela sin saturar en Free Tier, volará en un VPS con Docker/Dokploy*. Documenta atajos Serverless con `// SCALE-PATH(VPS): <plan>`.
- **Operación y DB limpia:** `/healthz` verificando DB + apagado limpio `SIGTERM`. Migraciones incrementales versionadas (jamás editar una aplicada en prod), índices compuestos por `(tenant_id, ...)` cuando haya multi-tenancy, seeds demo separados de migraciones prod, snapshots inmutables en comprobantes y cero hardcoding de precios/reglas.

## 3. Seguridad, Doble Validación y Tests Críticos (OWASP)
- Validación JSON estricta en **ambos lados**: cliente (UX + tipado fuerte TS/schema) y **servidor autoritativo** (lista blanca/strict, precios y permisos siempre desde DB).
- Anti-IDOR (`tenant_id` + RLS), XSS/SQLi, rate limiting, `x-request-id` en logs sin filtrar stack traces, limpieza total de cachés al cerrar sesión y **cero datos falsos en cuentas reales**.
- Pagos: idempotencia + `SELECT ... FOR UPDATE` + firma HMAC de webhook + confirmación síncrona API + reconciliación. Si hay Auth/Multi-tenant/Pagos, exige tests de: (1) Anti-IDOR entre tenants, (2) rechazo de campos manipulados y (3) webhook duplicado idempotente.

## 4. UI / UX de Ventas, Optimización por Contexto y Estética No-IA
- Tema Claro (`#F5F5F7` / `#FFFFFF`) por defecto + toggle accesible hacia **OLED puro** (`#000000` / `#1C1C1E`), 1 acento funcional, cifras `tabular-nums`. Prohibido "AI slop" (tarjetas anidadas, zinc genérico, sombras sucias, wireframes duros).
- **Contraste AA (`≥4.5:1`) obligatorio** en texto legible/botones (`text_tertiary` solo en hints secundarios/deshabilitados).
- **Ventas / Ley de Hick / Fitts:** mínimo 1 acción principal clara por pantalla, regla 3 clics, botones `≥44px` + `whitespace-nowrap`, tooltips, Safe Areas (`WindowInsets`/`safe-area-inset`), reorganización real en horizontal/desktop, SEO/OpenGraph si es web pública y optimización de renderizado acorde al stack (RSC/SSG/ISR en Next, 120Hz en móvil).

## 5. Subagentes y Cierre (`Elephant-Goldfish` sin Conflictos)
- **Elephant (Plan) -> Especialistas (Render/Backend/CRO sin solapar archivos) -> Goldfish QA (revisión en contexto limpio + navegador/dispositivo antes de entregar).** Cualquier skill externa (`gstack`, `skills.sh`) se subordina a estas reglas de gobernanza, seguridad y diseño para evitar conflictos.
<!-- END AGENT-FOUNDATION -->
