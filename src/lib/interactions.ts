import { initLiveMetrics } from './liveMetrics';
import {
  setOceanPresence,
  subscribeOceanAudio,
  toggleOceanAudio,
} from './oceanAudio';

let showcaseCleanup: (() => void) | null = null;
let oceanMediaCleanup: (() => void) | null = null;
let oceanAudioCleanup: (() => void) | null = null;

function initSpotlightsAndTilt() {
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !window.matchMedia('(hover: hover)').matches
  ) {
    return;
  }

  // Halo especular + sutil micro-inclinación física 3D en tarjetas
  document
    .querySelectorAll<HTMLElement>('[data-spotlight-scope] .atelier-card')
    .forEach((card) => {
      if (card.dataset.spotlightBound === 'true') return;
      card.dataset.spotlightBound = 'true';
      const isTilt = card.hasAttribute('data-tilt-card');

      card.addEventListener(
        'pointermove',
        (event) => {
          const rect = card.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          card.style.setProperty('--mx', `${x}px`);
          card.style.setProperty('--my', `${y}px`);

          if (isTilt) {
            const nx = (x / rect.width - 0.5) * 2;
            const ny = (y / rect.height - 0.5) * 2;
            card.style.transform = `perspective(1100px) translateY(-4px) rotateX(${(-ny * 1.8).toFixed(2)}deg) rotateY(${(nx * 1.8).toFixed(2)}deg)`;
          }
        },
        { passive: true },
      );

      if (isTilt) {
        card.addEventListener('pointerleave', () => {
          card.style.transform = '';
        });
      }
    });

  // Botones magnéticos sutiles
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((btn) => {
    if (btn.dataset.magBound === 'true') return;
    btn.dataset.magBound = 'true';

    btn.addEventListener(
      'pointermove',
      (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      },
      { passive: true },
    );

    btn.addEventListener('pointerleave', () => {
      btn.style.transform = '';
    });
  });
}

function initRemisesShowcase() {
  showcaseCleanup?.();
  showcaseCleanup = null;

  const root = document.querySelector<HTMLElement>('[data-remises-showcase]');
  if (!root) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-showcase-slide]'));
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-showcase-tab]'));
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-showcase-toggle]');
  const captionEl = root.querySelector<HTMLElement>('[data-showcase-caption]');
  const progressEl = root.querySelector<HTMLElement>('[data-showcase-progress]');

  let activeId = slides[0]?.dataset.showcaseSlide ?? '';
  let userPaused = reducedMotion;
  let inView = false;

  const syncPlayback = () => {
    slides.forEach((slide) => {
      const isActive = slide.dataset.showcaseSlide === activeId;
      const vid = slide.querySelector<HTMLVideoElement>('[data-showcase-video]');
      if (!vid) return;
      if (isActive && !userPaused && inView && !document.hidden) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-pressed', String(userPaused));
      toggleBtn.setAttribute(
        'aria-label',
        userPaused ? 'Reproducir video de Remises Next' : 'Pausar video de Remises Next',
      );
      toggleBtn.querySelector('[data-sc-pause]')?.classList.toggle('hidden', userPaused);
      toggleBtn.querySelector('[data-sc-play]')?.classList.toggle('hidden', !userPaused);
    }
  };

  const setSlide = (nextId: string) => {
    activeId = nextId;
    slides.forEach((slide) => {
      const isActive = slide.dataset.showcaseSlide === activeId;
      slide.classList.toggle('opacity-100', isActive);
      slide.classList.toggle('z-10', isActive);
      slide.classList.toggle('opacity-0', !isActive);
      slide.classList.toggle('z-0', !isActive);
      slide.classList.toggle('pointer-events-none', !isActive);
      if (isActive && captionEl && slide.dataset.slideCaption) {
        captionEl.textContent = slide.dataset.slideCaption;
      }
    });
    tabs.forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.showcaseTab === activeId));
    });
    if (progressEl) progressEl.style.width = '0%';
    syncPlayback();
  };

  tabs.forEach((tab) => {
    if (tab.dataset.tabBound === 'true') return;
    tab.dataset.tabBound = 'true';
    tab.addEventListener('click', () => {
      if (tab.dataset.showcaseTab) setSlide(tab.dataset.showcaseTab);
    });
  });

  if (toggleBtn && toggleBtn.dataset.toggleBound !== 'true') {
    toggleBtn.dataset.toggleBound = 'true';
    toggleBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      syncPlayback();
    });
  }

  slides.forEach((slide) => {
    const vid = slide.querySelector<HTMLVideoElement>('[data-showcase-video]');
    if (!vid || vid.dataset.progBound === 'true') return;
    vid.dataset.progBound = 'true';
    vid.addEventListener('timeupdate', () => {
      if (slide.dataset.showcaseSlide !== activeId || !progressEl || !vid.duration) return;
      const pct = Math.min(100, (vid.currentTime / vid.duration) * 100);
      progressEl.style.width = `${pct.toFixed(1)}%`;
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      inView = entries[0]?.isIntersecting ?? false;
      syncPlayback();
    },
    { threshold: 0.25 },
  );
  observer.observe(root);

  const onVis = () => syncPlayback();
  document.addEventListener('visibilitychange', onVis);

  syncPlayback();

  showcaseCleanup = () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', onVis);
  };
}

/**
 * Reproduce únicamente los videos de olas visibles en pantalla y pausa fuera de vista o con reduced-motion.
 */
function initOceanVideos() {
  oceanMediaCleanup?.();
  oceanMediaCleanup = null;

  const videos = Array.from(document.querySelectorAll<HTMLVideoElement>('[data-ocean-video]'));
  if (videos.length === 0) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    videos.forEach((vid) => vid.pause());
    return;
  }

  const visibleSet = new Set<HTMLVideoElement>();

  const syncAll = () => {
    videos.forEach((vid) => {
      if (visibleSet.has(vid) && !document.hidden) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const vid = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) visibleSet.add(vid);
        else visibleSet.delete(vid);
      });
      syncAll();
    },
    { rootMargin: '220px 0px' },
  );

  videos.forEach((vid) => observer.observe(vid));

  const onVis = () => syncAll();
  document.addEventListener('visibilitychange', onVis);

  oceanMediaCleanup = () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    videos.forEach((vid) => vid.pause());
  };
}

/**
 * Conecta los botones de sonido de olas (header + footer) y modula cercanía al cruzar los cortes de mar.
 */
function initOceanAudioControls() {
  oceanAudioCleanup?.();
  oceanAudioCleanup = null;

  const buttons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-ocean-audio-toggle]'),
  );

  buttons.forEach((btn) => {
    if (btn.dataset.oceanAudioBound === 'true') return;
    btn.dataset.oceanAudioBound = 'true';
    btn.addEventListener('click', () => {
      void toggleOceanAudio();
    });
  });

  const unsubscribe = subscribeOceanAudio((isActive) => {
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isActive));
      btn.classList.toggle('is-active', isActive);
      const nextAria = isActive
        ? 'Silenciar sonido de olas efecto caracol'
        : 'Activar sonido tranquilo de olas efecto caracol';
      btn.setAttribute('aria-label', nextAria);
      btn.setAttribute('title', nextAria);

      const textEl = btn.querySelector<HTMLElement>('[data-ocean-audio-text]');
      if (textEl) {
        const label = isActive ? btn.dataset.audioLabelOn : btn.dataset.audioLabelOff;
        if (label) textEl.textContent = label;
      }
    });
  });

  const seams = Array.from(document.querySelectorAll<HTMLElement>('[data-ocean-seam]'));
  const ratios = new Map<Element, number>();

  const seamObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        ratios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
      });
      let maxRatio = 0;
      ratios.forEach((r) => {
        if (r > maxRatio) maxRatio = r;
      });
      setOceanPresence(Math.min(1, maxRatio * 1.4));
    },
    { threshold: [0, 0.15, 0.35, 0.6, 0.9] },
  );

  seams.forEach((seam) => seamObserver.observe(seam));

  oceanAudioCleanup = () => {
    unsubscribe();
    seamObserver.disconnect();
  };
}

function initLightbox() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-lightbox]');
  if (!dialog) return;
  const img = dialog.querySelector<HTMLImageElement>('[data-lightbox-img]');
  const caption = dialog.querySelector<HTMLElement>('[data-lightbox-caption]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-close]');

  if (dialog.dataset.lbBound !== 'true') {
    dialog.dataset.lbBound = 'true';
    closeBtn?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-lightbox-open]').forEach((btn) => {
    if (btn.dataset.lbOpenBound === 'true') return;
    btn.dataset.lbOpenBound = 'true';
    btn.addEventListener('click', () => {
      if (!img) return;
      img.src = btn.dataset.lightboxSrc ?? '';
      img.alt = btn.dataset.lightboxAlt ?? '';
      if (caption) caption.textContent = btn.dataset.lightboxTitle ?? '';
      dialog.showModal();
    });
  });
}

export function initPageInteractions() {
  initSpotlightsAndTilt();
  initRemisesShowcase();
  initOceanVideos();
  initOceanAudioControls();
  initLiveMetrics();
  initLightbox();
}

export function cleanupPageInteractions() {
  showcaseCleanup?.();
  showcaseCleanup = null;
  oceanMediaCleanup?.();
  oceanMediaCleanup = null;
  oceanAudioCleanup?.();
  oceanAudioCleanup = null;
}
