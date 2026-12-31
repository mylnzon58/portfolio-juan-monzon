---
name: project-kickstart
description: >-
  Use this skill when starting a new project from scratch (triaging business idea & needed
  modules first), wiring MCPs/skills.sh (Supabase, Cloudflare, Vercel, Firebase, WordPress,
  MercadoPago, Google APIs, Dokploy), optimizing rendering & Free-Tier usage, enforcing OWASP
  double validation, or auditing with Elephant-Goldfish fresh-context QA.
---

# Project Kickstart — Playbook Adaptativo Agnóstico de Stack

Arranque rápido orientado al **negocio real**: pregunta primero qué se construye, activa solo los módulos necesarios, exprime el Free Tier sin saturarlo y deja escalado limpio hacia VPS/Dokploy.

## Regla 0 — Preguntas Breves antes de Diseñar de Más (Modo Elephant)
Si el usuario parte de cero y no ha definido alcance o stack, haz **una sola tanda corta** de preguntas concretas:
1. **¿Cuál es la idea de negocio y objetivo principal?** (ej. landing de ventas, SaaS multi-tenant, app móvil, catálogo/WordPress, bot/automatización).
2. **¿Qué stack y dónde arranca el deploy?** (Free Tier Serverless: Supabase / Vercel / Cloudflare / Firebase vs **VPS / Docker / Dokploy**).
3. **¿Qué capacidades reales necesita en v1?** (¿auth/cuentas?, ¿multi-tenant?, ¿pagos/MercadoPago?, ¿tiempo real?, ¿SEO público?). *Lo que no haga falta hoy no se complica; solo se deja la frontera limpia si escala después.*

---

## Ejecución por Etapas (Solo módulos activos, al 100%)

### Etapa 0 — Triage, MCPs, `skills.sh` y Arquitectura Mínima Viable
1. Revisa MCPs activos y busca skills vigentes con [MCP & `skills.sh` Discovery](./references/mcp-and-skills-discovery.md).
2. Si necesitas diseño estratégico, ingeniería de renderizado o QA de conversión, aplica [Roles `Elephant-Goldfish` y Especialistas sin Conflicto](./references/agent-roles-and-goldfish-qa.md).
3. Selecciona la arquitectura justa en [Serverless Free Tier a VPS/Dokploy](./references/architecture-serverless-to-vps.md) y define los **Puertos** necesarios en `domain/`.

### Etapa 1 — Contratos JSON Doble Lado, DB e Higiene (si aplica Backend/DB)
1. Define esquemas tipados estrictos en frontera (`interface/`) y aplica [Seguridad OWASP y Doble Validación](./references/security-owasp-double-validation.md).
2. Si hay DB: migraciones versionadas incrementales, índices `(tenant_id, ...)` si hay multi-tenancy, seeds demo separados de prod, `/healthz` + `SIGTERM` y `.env.example` completo.

### Etapa 2 — Backend, Código Limpio y Free-Tier Diet
1. Respeta estrictamente **SOLID, DRY, KISS, POLA** y división de responsabilidades definidos en [Arquitectura, Código Limpio y Refactor Quirúrgico](./references/architecture-serverless-to-vps.md): cero lógica duplicada, funciones cortas sin efectos ocultos y si refactorizas sobre un proyecto existente, **no destruyas flujos vivos ni dejes archivos o código muerto**.
2. Implementa casos de uso puros en `application/` + adaptadores en `infrastructure/` ([scale-path-adapter.ts](./examples/scale-path-adapter.ts)). Todo atajo específico del proveedor Serverless lleva `// SCALE-PATH(VPS): <plan>`.
3. Aplica las prácticas de ahorro de invocaciones/egress/conexiones de [Renderizado y Optimización Free Tier](./references/rendering-and-freetier-optimization.md).

### Etapa 3 — UI/UX de Ventas, Ley de Hick y Renderizado Óptimo
1. Construye bajo [UI/UX de Conversión y Estética No-IA](./references/ui-ux-conversion-design.md): Tema Claro por defecto + toggle **OLED puro (`#000000`)**, contraste AA (`≥4.5:1`), sin encierros innecesarios, `tabular-nums`, Fitts (`≥44px`, `whitespace-nowrap`), tooltips y Safe Areas.
2. Si es web comercial/landing: activa **Ley de Hick**, copy directo de ventas, SEO/OpenGraph y renderizado óptimo (SSG/ISR/RSC en Next.js según [guía de renderizado](./references/rendering-and-freetier-optimization.md)).

### Etapa 4 — Auditoría `Goldfish` (Contexto Limpio), Gate y Deploy
1. Corre `scripts/verify-all.sh` (0 errores de lint, tipos, tests y build). Si aplica Auth/Pagos/Multi-tenant, valida los **3 tests críticos** (Anti-IDOR, tamper, webhook idempotente).
2. Lanza revisión **Goldfish** (subagente en contexto limpio sin memoria previa + QA real en navegador/dispositivo): Claro vs OLED, Safe Areas, cero texto cortado, cero código muerto ni archivos temporales.
3. Pide permiso puntual antes de `git commit` / `git push` o deploy destructivo.
