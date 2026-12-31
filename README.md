# Portfolio — Juan José Monzón

Sitio personal 100% estático construido con **Astro 5**, **TypeScript estricto**, **Tailwind CSS v4**, **Content Collections (Zod)**, diseño dual **Claro / OLED puro** con atmósferas cromáticas separadas por cortes ondulados de olas marinas reales, sintetizador Web Audio de olas con resonancia de caracol, y gobernado con `agent-foundation` (`AGENTS.md` + `.agents/skills/project-kickstart`). Desplegado en **Cloudflare Workers** (`/`) y compatible con **GitHub Pages** (`SITE_BASE`).

## Desarrollo local y verificación

```bash
npm install
npm run dev
```

Gate único de calidad (higiene, `astro check`, `astro build` y `wrangler deploy --dry-run`):

```bash
bash scripts/verify-all.sh
```

Vista previa en runtime local de Cloudflare Workers:

```bash
npm run preview
```

## Cómo editar contenido (cero texto hardcodeado)

Todo el contenido, navegación, proyectos, escenas del hero, archivo en producción y metadatos viven en `src/content/` con validación Zod en [`src/content.config.ts`](src/content.config.ts):

- **Perfil, hero, entregas a medida, psicología UX/CRO, stack, sobre mí, redes y SEO:** `src/content/site/profile.json`.
- **Los 10 proyectos estructurados por categoría** (**Remises Next** en trabajo principal, **Anuncero.press** encabezando SaaS propios, y herramientas Open Source): archivos JSON en `src/content/projects/` ordenados por `order`.
- **Imágenes, video y audio:** imágenes optimizadas automáticamente a **AVIF/WebP** desde `src/assets/images/`, videos MP4 ligeros en `public/videos/` con caché Edge en `public/_headers`, y audio procedimental de olas (`src/lib/oceanAudio.ts`) sin archivos MP3 externos.

## Atribución de medios

- Material aéreo de olas marinas utilizado en transiciones onduladas y cierre nocturno (`public/videos/ocean-*.mp4`): derivado de *Aerial view of sand beach. Top view sea waves. Drone footage* por **Nature video, HD - 4K** vía Wikimedia Commons, bajo licencia **CC BY 3.0**.

## Despliegue

### Cloudflare Workers (producción activa)

- **URL en producción:** https://juan-monzon.mylnzon58.workers.dev/
- **Comando directo:**

```bash
npm run deploy
```

### GitHub Pages

La plantilla del workflow está en [`docs/github-pages-workflow.yml`](docs/github-pages-workflow.yml). Para validar localmente con subruta:

```bash
GITHUB_PAGES=true SITE_URL=https://mylnzon58.github.io SITE_BASE=/portfolio-juan-monzon npm run build
```
