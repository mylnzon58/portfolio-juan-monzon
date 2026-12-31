# Ingeniería de Renderizado y Optimización Free-Tier Stress-Proof

Principio rector: **no desperdicies CPU, memoria, invocaciones serverless, conexiones DB ni egress.** Lo que corre rápido y holgado en Free Tier (Supabase, Vercel, Cloudflare, Firebase) vuela cuando escala a VPS/Dokploy.

## 1. Presupuesto de Free Tier (Serverless / Edge)

- **Cero Waterfalls en Data Fetching:** Nunca hagas fetches secuenciales evitables; paraleliza lecturas independientes (`Promise.all` / goroutines / futures) y consolida consultas relacionadas.
- **Pooling de Conexiones Obligatorio:** En Serverless usa siempre Transaction Pooler (`pgbouncer` / Supabase port `6543` / Cloudflare Hyperdrive) o driver HTTP stateless. Prohibido abrir conexiones TCP crudas por request sin pool.
- **Caché Estratégica por Capa:**
  - Datos públicos o semi-estáticos: **`Cache-Control: public, s-maxage=..., stale-while-revalidate=...`**, Edge Cache o ISR antes que pegar a la DB en cada visita.
  - Datos privados frecuentes: caché breve en cliente (SWR / TanStack Query con `staleTime` sensato) evitando refetch agresivo en cada foco de ventana.
- **Cero Polling/WebSockets Ociosos:** Usa Realtime/SSE solo donde el negocio lo exija, implementa backoff exponencial ante desconexión y **pausa subscripciones en segundo plano** (`visibilitychange` / lifecycle pause).
- **Dieta de Egress y Storage:** Imágenes comprimidas (`WebP`/`AVIF`), tamaños máximos en uploads validados en edge/servidor y paginación por cursor estricta (nunca devolver listas sin `LIMIT`).

---

## 2. Optimización Específica por Contexto de Renderizado

### A. Next.js / Full-Stack SSR & Edge
- **Estático/SSG o ISR** para landing de ventas, catálogo público, blog y fichas SEO (costo casi cero en servidor, respuesta inmediata).
- **React Server Components (RSC)** por defecto: manda `"use client"` solo a las islas interactivas (formularios, toggles, gráficos); nunca envíes SDKs pesados al bundle del navegador.
- **Streaming con `<Suspense>`** cuando haya bloques lentos para que el Hero y CTA pinten al instante.
- **Server Actions / API Routes** cortas, validando payload con esquema estricto y usando el menor runtime necesario.

### B. SPA (React / Vite / Vue) + Cloudflare / API Externa
- **Code Splitting por ruta** (`lazy` / imports dinámicos) para mantener el bundle inicial ligero.
- Virtualiza listas >50–100 filas; evita re-renders globales (estado local o stores granulares en lugar de contextos gigantes que re-pintan toda la app).

### C. Mobile Nativo / Multiplataforma (Flutter / Android / iOS)
- **Presupuesto de Frame (60–120 Hz):** Cero alocaciones de objetos/paints dentro de `onDraw` o `build()`; pre-asigna colores, shaders y paths.
- Listas con reciclado real (`ListView.builder` / `RecyclerView`) e imágenes decodificadas al tamaño exacto de vista.
- Libera `SensorManager`, `Visualizer`, audio y timers en `onPause`/`dispose`.

### D. WordPress / Headless / APIs Externas (MercadoPago, Google APIs)
- En WordPress: cero plugins inflados si se resuelve con CPT/hook limpio o theme ligero, transientes/caché de página en consultas repetidas y sanitización `esc_html`/`wp_nonce` en todo endpoint.
- En APIs externas: timeouts explícitos, caché de tokens OAuth hasta su expiración real y retries acotados con backoff solo en errores transitorios (`429`/`5xx`).

