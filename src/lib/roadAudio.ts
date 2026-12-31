/**
 * Sintetizador acústico procedimental de autos pasando por ruta y autopista serena.
 * - 0 KB de archivos MP3 externos, flujo continuo no repetitivo.
 * - Base suave de ruta abierta + pasadas estéreo con efecto Doppler realista
 *   (rodamiento de neumáticos en asfalto + cuerpo aerodinámico izquierdo↔derecho).
 * - Respeta autoplay del navegador: solo inicia tras interacción explícita del usuario.
 */

type AudioListener = (active: boolean) => void;

interface RoadGraph {
  ctx: AudioContext;
  masterGain: GainNode;
  ambientLowpass: BiquadFilterNode;
  presenceGain: GainNode;
  pinkBuffer: AudioBuffer;
  brownBuffer: AudioBuffer;
  ambientSources: AudioBufferSourceNode[];
}

let graph: RoadGraph | null = null;
let active = false;
let currentPresence = 0;
let stopTimer: number | null = null;
let passByTimer: number | null = null;
let lastDirection = 1;
const listeners = new Set<AudioListener>();

function notify() {
  listeners.forEach((fn) => fn(active));
}

/**
 * Crea un AudioBuffer estéreo con crossfade limpio en los extremos.
 */
function createSeamlessNoiseBuffer(
  ctx: AudioContext,
  durationSec: number,
  mode: 'brown' | 'pink',
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const fadeSamples = Math.floor(sampleRate * 1.2);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(length + fadeSamples);

    if (mode === 'brown') {
      let last = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.022 * white) / 1.022;
        raw[i] = last * 3.0;
      }
    } else {
      // Filtro rosa de Paul Kellet (-3 dB/octava) ideal para rodamiento de cubiertas sobre asfalto
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.1;
        b6 = white * 0.115926;
      }
    }

    const out = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      if (i < fadeSamples) {
        const t = i / fadeSamples;
        const fadeIn = Math.sin(t * Math.PI * 0.5);
        const fadeOut = Math.cos(t * Math.PI * 0.5);
        out[i] = raw[i] * fadeIn + raw[length + i] * fadeOut;
      } else {
        out[i] = raw[i];
      }
    }
  }

  return buffer;
}

function buildGraph(): RoadGraph | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const brownBuffer = createSeamlessNoiseBuffer(ctx, 12, 'brown');
  const pinkBuffer = createSeamlessNoiseBuffer(ctx, 10, 'pink');

  // --- Capa base: murmullo sereno de ruta abierta a lo lejos ---
  const bedSrc = ctx.createBufferSource();
  bedSrc.buffer = brownBuffer;
  bedSrc.loop = true;

  const ambientLowpass = ctx.createBiquadFilter();
  ambientLowpass.type = 'lowpass';
  ambientLowpass.frequency.value = 185;
  ambientLowpass.Q.value = 0.65;

  const bedGain = ctx.createGain();
  bedGain.gain.value = 0.24;

  // Brisa muy tenue de ruta en horizonte
  const breezeSrc = ctx.createBufferSource();
  breezeSrc.buffer = pinkBuffer;
  breezeSrc.loop = true;

  const breezeBand = ctx.createBiquadFilter();
  breezeBand.type = 'bandpass';
  breezeBand.frequency.value = 460;
  breezeBand.Q.value = 0.7;

  const breezeGain = ctx.createGain();
  breezeGain.gain.value = 0.032;

  // Tope terciopelo general: evita frecuencias estridentes en cualquier parlante
  const velvetCap = ctx.createBiquadFilter();
  velvetCap.type = 'lowpass';
  velvetCap.frequency.value = 2650;
  velvetCap.Q.value = 0.5;

  const presenceGain = ctx.createGain();
  presenceGain.gain.value = 1;

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;

  bedSrc.connect(ambientLowpass).connect(bedGain).connect(velvetCap);
  breezeSrc.connect(breezeBand).connect(breezeGain).connect(velvetCap);
  velvetCap.connect(presenceGain).connect(masterGain).connect(ctx.destination);

  bedSrc.start();
  breezeSrc.start();

  return {
    ctx,
    masterGain,
    ambientLowpass,
    presenceGain,
    pinkBuffer,
    brownBuffer,
    ambientSources: [bedSrc, breezeSrc],
  };
}

/**
 * Dispara una pasada realista de auto en ruta con rodamiento de neumáticos + Doppler estéreo.
 */
function triggerCarPassBy(g: RoadGraph, intensity = 1) {
  if (!active || g.ctx.state !== 'running') return;

  const now = g.ctx.currentTime + 0.04;
  const duration = 3.2 + Math.random() * 1.9; // 3.2 a 5.1 s por pasada
  const peakTime = now + duration * (0.44 + Math.random() * 0.12);
  const endTime = now + duration;

  // Alterna dirección izquierda→derecha y derecha→izquierda
  const dir = Math.random() < 0.72 ? -lastDirection : lastDirection;
  lastDirection = dir;

  const panner = typeof g.ctx.createStereoPanner === 'function' ? g.ctx.createStereoPanner() : null;
  if (panner) {
    panner.pan.setValueAtTime(-0.88 * dir, now);
    panner.pan.linearRampToValueAtTime(0, peakTime);
    panner.pan.linearRampToValueAtTime(0.88 * dir, endTime);
    panner.connect(g.presenceGain);
  }
  const dest: AudioNode = panner ?? g.presenceGain;

  // 1) Rodamiento de cubiertas sobre asfalto (bandpass con barrido Doppler suave)
  const tireSrc = g.ctx.createBufferSource();
  tireSrc.buffer = g.pinkBuffer;
  tireSrc.loop = true;

  const tireFilter = g.ctx.createBiquadFilter();
  tireFilter.type = 'bandpass';
  const startFreq = 1050 + Math.random() * 450;
  const peakFreq = 1550 + Math.random() * 550;
  const endFreq = 460 + Math.random() * 180;
  tireFilter.frequency.setValueAtTime(startFreq, now);
  tireFilter.frequency.exponentialRampToValueAtTime(peakFreq, peakTime - 0.12);
  tireFilter.frequency.exponentialRampToValueAtTime(endFreq, endTime);
  tireFilter.Q.value = 0.82;

  const tireGain = g.ctx.createGain();
  const peakTireAmp = (0.14 + Math.random() * 0.08) * intensity;
  tireGain.gain.setValueAtTime(0.0001, now);
  tireGain.gain.exponentialRampToValueAtTime(peakTireAmp, peakTime);
  tireGain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  tireSrc.connect(tireFilter).connect(tireGain).connect(dest);

  // 2) Cuerpo aerodinámico y motor lejano (ruido browniano + armónico cálido Doppler)
  const bodySrc = g.ctx.createBufferSource();
  bodySrc.buffer = g.brownBuffer;
  bodySrc.loop = true;

  const bodyFilter = g.ctx.createBiquadFilter();
  bodyFilter.type = 'bandpass';
  const basePitch = 145 + Math.random() * 55;
  bodyFilter.frequency.setValueAtTime(basePitch * 1.28, now);
  bodyFilter.frequency.exponentialRampToValueAtTime(basePitch * 1.12, peakTime - 0.08);
  bodyFilter.frequency.exponentialRampToValueAtTime(basePitch * 0.74, endTime);
  bodyFilter.Q.value = 1.35;

  const bodyGain = g.ctx.createGain();
  const peakBodyAmp = (0.26 + Math.random() * 0.1) * intensity;
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.exponentialRampToValueAtTime(peakBodyAmp, peakTime);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  bodySrc.connect(bodyFilter).connect(bodyGain).connect(dest);

  const offsetPink = Math.random() * 5;
  const offsetBrown = Math.random() * 5;
  tireSrc.start(now, offsetPink);
  bodySrc.start(now, offsetBrown);
  tireSrc.stop(endTime + 0.08);
  bodySrc.stop(endTime + 0.08);

  tireSrc.onended = () => {
    tireSrc.disconnect();
    bodySrc.disconnect();
    tireFilter.disconnect();
    bodyFilter.disconnect();
    tireGain.disconnect();
    bodyGain.disconnect();
    panner?.disconnect();
  };
}

function clearPassByScheduler() {
  if (passByTimer !== null) {
    window.clearTimeout(passByTimer);
    passByTimer = null;
  }
}

function scheduleNextPassBy() {
  clearPassByScheduler();
  if (!active || !graph) return;

  // Frecuencia orgánica: más fluida al pasar por los cortes de video de ruta
  const minMs = currentPresence > 0.35 ? 2100 : 3200;
  const spreadMs = currentPresence > 0.35 ? 2400 : 3400;
  const delayMs = minMs + Math.random() * spreadMs;

  passByTimer = window.setTimeout(() => {
    if (!active || !graph) return;
    if (!document.hidden) {
      const intensity = 0.85 + currentPresence * 0.35;
      triggerCarPassBy(graph, intensity);
    }
    scheduleNextPassBy();
  }, delayMs);
}

export async function setRoadAudioActive(next: boolean): Promise<boolean> {
  if (stopTimer !== null) {
    window.clearTimeout(stopTimer);
    stopTimer = null;
  }

  if (next) {
    if (!graph) {
      graph = buildGraph();
    }
    if (!graph) {
      active = false;
      notify();
      return false;
    }

    try {
      if (graph.ctx.state === 'suspended') {
        await graph.ctx.resume();
      }
      const now = graph.ctx.currentTime;
      graph.masterGain.gain.cancelScheduledValues(now);
      graph.masterGain.gain.setValueAtTime(Math.max(0.0001, graph.masterGain.gain.value), now);
      graph.masterGain.gain.linearRampToValueAtTime(0.54, now + 1.2);
      active = true;
      setRoadPresence(currentPresence);
      notify();

      // Primera pasada suave casi inmediata para feedback auditivo instantáneo
      const g = graph;
      window.setTimeout(() => {
        if (active && g === graph) triggerCarPassBy(g, 0.95);
      }, 380);
      scheduleNextPassBy();
      return true;
    } catch {
      active = false;
      notify();
      return false;
    }
  } else {
    active = false;
    clearPassByScheduler();
    notify();
    if (graph) {
      const g = graph;
      const now = g.ctx.currentTime;
      g.masterGain.gain.cancelScheduledValues(now);
      g.masterGain.gain.setValueAtTime(g.masterGain.gain.value, now);
      g.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.55);
      stopTimer = window.setTimeout(() => {
        if (!active && g.ctx.state === 'running') {
          g.ctx.suspend().catch(() => {});
        }
      }, 640);
    }
    return false;
  }
}

export function toggleRoadAudio(): Promise<boolean> {
  return setRoadAudioActive(!active);
}

export function isRoadAudioActive(): boolean {
  return active;
}

/**
 * Modula suavemente la cercanía del tránsito (0 = lectura calma, 1 = cruzando un corte de ruta/GPS o el footer).
 */
export function setRoadPresence(level: number): void {
  const clamped = Math.min(1, Math.max(0, level));
  currentPresence = clamped;
  if (!graph || !active) return;

  const now = graph.ctx.currentTime;
  graph.ambientLowpass.frequency.setTargetAtTime(185 + clamped * 115, now, 0.45);
  graph.presenceGain.gain.setTargetAtTime(1 + clamped * 0.28, now, 0.45);
}

export function subscribeRoadAudio(cb: AudioListener): () => void {
  listeners.add(cb);
  cb(active);
  return () => listeners.delete(cb);
}
