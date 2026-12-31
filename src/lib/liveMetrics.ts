import { withBase } from './urls';

interface LiveMetricsResponse {
  updatedAt?: string;
  gravoz?: {
    downloads?: number;
    rating?: number;
    version?: string;
  };
  github?: {
    publicRepos?: number;
    totalStars?: number;
    repos?: Record<string, number>;
  };
}

let cachedPromise: Promise<LiveMetricsResponse | null> | null = null;

function fetchLiveMetrics(): Promise<LiveMetricsResponse | null> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = fetch(withBase('/api/metrics.json'), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(5000),
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const data: unknown = await res.json();
      if (!data || typeof data !== 'object') return null;
      return data as LiveMetricsResponse;
    })
    .catch(() => null);

  return cachedPromise;
}

function applyLiveMetrics(data: LiveMetricsResponse) {
  const gravozDownloads = data.gravoz?.downloads;
  const gravozRating = data.gravoz?.rating;

  if (typeof gravozDownloads === 'number' && gravozDownloads > 0) {
    const formatted = gravozDownloads.toLocaleString('es-AR');

    // Hero ledger (evita race condition con el contador animado de GSAP)
    document
      .querySelectorAll<HTMLElement>('[data-live-metric="gravoz-downloads"]')
      .forEach((el) => {
        el.dataset.liveFinal = formatted;
        el.dataset.countValue = formatted;
        if (el.dataset.countDone === 'true' || !el.dataset.countAnimating) {
          el.textContent = formatted;
        }
      });

    // Badge en la tarjeta de Gravoz AI
    const ratingSuffix =
      typeof gravozRating === 'number' && gravozRating >= 4.5
        ? ` · ${gravozRating.toFixed(1)}★`
        : '';

    document
      .querySelectorAll<HTMLElement>('[data-live-metric="gravoz-badge"]')
      .forEach((el) => {
        el.textContent = `${formatted} descargas${ratingSuffix}`;
      });

    document
      .querySelectorAll<HTMLElement>('[data-live-metric="gravoz-outcome"]')
      .forEach((el) => {
        const ratingNote =
          typeof gravozRating === 'number' && gravozRating >= 4.5
            ? ` (${gravozRating.toFixed(1)}★)`
            : '';
        el.textContent = `Alcanzó ${formatted} descargas${ratingNote} en Open VSX Store narrando planes y código con contexto del proyecto activo.`;
      });
  }

  // Estrellas reales de GitHub por repositorio (se muestran discretamente solo si stars >= 1)
  const repos = data.github?.repos;
  if (repos && typeof repos === 'object') {
    document.querySelectorAll<HTMLElement>('[data-live-github-repo]').forEach((el) => {
      const slug = el.dataset.liveGithubRepo?.toLowerCase();
      if (!slug) return;
      const stars = repos[slug];
      if (typeof stars === 'number' && stars >= 1) {
        const formatted = stars.toLocaleString('es-AR');
        el.textContent = `★ ${formatted}`;
        el.title = `${formatted} ${stars === 1 ? 'estrella' : 'estrellas'} en GitHub`;
        el.setAttribute('aria-label', el.title);
        el.classList.remove('hidden');
      }
    });
  }
}

export function initLiveMetrics(): void {
  void fetchLiveMetrics().then((data) => {
    if (data) applyLiveMetrics(data);
  });
}

