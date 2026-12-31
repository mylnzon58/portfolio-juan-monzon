export const FALLBACK_ORIGIN = 'https://juan-monzon.mylnzon58.workers.dev';

/**
 * Prefija rutas relativas con `import.meta.env.BASE_URL` de forma idempotente
 * para soportar Cloudflare Workers ("/") y GitHub Pages ("/nombre-repo/").
 */
export function withBase(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith('#') || path.startsWith('mailto:')) {
    return path;
  }

  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const trimmedBase = normalizedBase.slice(0, -1);

  if (trimmedBase && (path === trimmedBase || path.startsWith(normalizedBase))) {
    return path;
  }

  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${normalizedPath}`;
}

/**
 * Construye una URL absoluta canónica combinando `site` con la ruta solicitada.
 */
export function toAbsoluteUrl(
  path: string,
  site: URL | undefined,
  fallbackOrigin: string = FALLBACK_ORIGIN,
): string {
  const origin = site ? site.origin : fallbackOrigin;
  return new URL(withBase(path), origin).toString();
}
