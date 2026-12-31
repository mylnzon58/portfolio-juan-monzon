import type { APIRoute } from 'astro';

export const prerender = false;

const GITHUB_USER = 'mylnzon58';
const OPENVSX_EXT = 'mylnzon58/gravoz';
const CACHE_TTL_SECONDS = 1800; // 30 minutos en Edge y navegador
const STALE_TTL_SECONDS = 3600; // 1 hora stale-while-revalidate
const UPSTREAM_TIMEOUT_MS = 4500;

export interface LiveMetricsPayload {
  updatedAt: string;
  gravoz?: {
    downloads: number;
    rating?: number;
    version?: string;
  };
  github?: {
    publicRepos: number;
    totalStars: number;
    repos: Record<string, number>;
  };
}

interface OpenVsxApiResponse {
  downloadCount?: unknown;
  averageRating?: unknown;
  version?: unknown;
}

interface GitHubRepoApiItem {
  name?: unknown;
  stargazers_count?: unknown;
}

async function fetchOpenVsx(): Promise<LiveMetricsPayload['gravoz'] | undefined> {
  const res = await fetch(`https://open-vsx.org/api/${OPENVSX_EXT}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'portfolio-juan-monzon/1.0',
    },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

  if (!res.ok) {
    console.warn(
      JSON.stringify({ event: 'metrics_upstream_error', source: 'open-vsx', status: res.status }),
    );
    return undefined;
  }

  const data: OpenVsxApiResponse = await res.json();
  if (typeof data.downloadCount !== 'number' || !Number.isFinite(data.downloadCount)) {
    return undefined;
  }

  return {
    downloads: Math.max(0, Math.floor(data.downloadCount)),
    rating:
      typeof data.averageRating === 'number' && Number.isFinite(data.averageRating)
        ? Number(data.averageRating.toFixed(1))
        : undefined,
    version: typeof data.version === 'string' ? data.version : undefined,
  };
}

async function fetchGitHub(): Promise<LiveMetricsPayload['github'] | undefined> {
  const res = await fetch(
    `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&type=owner`,
    {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'portfolio-juan-monzon/1.0',
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    },
  );

  if (!res.ok) {
    console.warn(
      JSON.stringify({ event: 'metrics_upstream_error', source: 'github', status: res.status }),
    );
    return undefined;
  }

  const raw: unknown = await res.json();
  if (!Array.isArray(raw)) return undefined;

  const repos: Record<string, number> = {};
  let totalStars = 0;

  for (const item of raw as GitHubRepoApiItem[]) {
    if (typeof item.name !== 'string') continue;
    const stars =
      typeof item.stargazers_count === 'number' && Number.isFinite(item.stargazers_count)
        ? Math.max(0, Math.floor(item.stargazers_count))
        : 0;
    totalStars += stars;
    if (stars > 0) {
      repos[item.name.toLowerCase()] = stars;
    }
  }

  return {
    publicRepos: raw.length,
    totalStars,
    repos,
  };
}

function getDefaultEdgeCache(): Cache | undefined {
  if (typeof caches === 'undefined') return undefined;
  const candidate: unknown = Reflect.get(caches, 'default');
  if (
    candidate !== null &&
    typeof candidate === 'object' &&
    'match' in candidate &&
    'put' in candidate &&
    typeof candidate.match === 'function' &&
    typeof candidate.put === 'function'
  ) {
    return candidate as Cache;
  }
  return undefined;
}

export const GET: APIRoute = async ({ request, locals }) => {
  const runtime = locals.runtime;
  const edgeCache = getDefaultEdgeCache();
  const normalizedUrl = new URL('/api/metrics.json', request.url).toString();
  const cacheKey = new Request(normalizedUrl, { method: 'GET' });

  if (edgeCache) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const [openVsxRes, githubRes] = await Promise.allSettled([fetchOpenVsx(), fetchGitHub()]);

  const payload: LiveMetricsPayload = {
    updatedAt: new Date().toISOString(),
  };

  if (openVsxRes.status === 'fulfilled' && openVsxRes.value) {
    payload.gravoz = openVsxRes.value;
  }
  if (githubRes.status === 'fulfilled' && githubRes.value) {
    payload.github = githubRes.value;
  }

  const hasData = Boolean(payload.gravoz || payload.github);
  const response = new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': hasData
        ? `public, max-age=${CACHE_TTL_SECONDS}, s-maxage=${CACHE_TTL_SECONDS}, stale-while-revalidate=${STALE_TTL_SECONDS}`
        : 'no-store',
    },
  });

  if (hasData && edgeCache && runtime?.ctx) {
    runtime.ctx.waitUntil(edgeCache.put(cacheKey, response.clone()));
  }

  return response;
};
