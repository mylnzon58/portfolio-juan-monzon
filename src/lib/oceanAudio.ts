/**
 * Sintetizador acústico procedimental de olas de mar con resonancia de caracol marino.
 * - 0 KB de archivos MP3 externos, loop infinito no repetitivo (LFOs no armónicos).
 * - Ruido browniano aterciopelado + formantes de cavidad de caracol (265 Hz y 520 Hz)
 *   + susurro suave de espuma en la cresta + deriva estéreo lenta.
 * - Respeta autoplay del navegador: solo arranca tras interacción explícita del usuario.
 */

type AudioListener = (active: boolean) => void;

interface OceanGraph {
  ctx: AudioContext;
  masterGain: GainNode;
  shellLowpass: BiquadFilterNode;
  presenceGain: GainNode;
  sources: AudioBufferSourceNode[];
  oscillators: OscillatorNode[];
}

let graph: OceanGraph | null = null;
let active = false;
let currentPresence = 0;
let stopTimer: number | null = null;
const listeners = new Set<AudioListener>();

function notify() {
  listeners.forEach((fn) => fn(active));
}

/**
 * Crea un AudioBuffer estéreo con crossfade en los extremos para loop sin costuras.
 */
function createSeamlessNoiseBuffer(
  ctx: AudioContext,
  durationSec: number,
  mode: 'brown' | 'pink',
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const fadeSamples = Math.floor(sampleRate * 1.5);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(length + fadeSamples);

    if (mode === 'brown') {
      let last = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        raw[i] = last * 3.1;
      }
    } else {
      // Filtro rosa de Paul Kellet (-3 dB/octava)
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
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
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

function buildGraph(): OceanGraph | null {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const brownBuf = createSeamlessNoiseBuffer(ctx, 14, 'brown');
  const pinkBuf = createSeamlessNoiseBuffer(ctx, 12, 'pink');

  // --- Capa 1: Cuerpo profundo del mar + resonancia cálida de caracol ---
  const brownSrc = ctx.createBufferSource();
  brownSrc.buffer = brownBuf;
  brownSrc.loop = true;

  const shellLowpass = ctx.createBiquadFilter();
  shellLowpass.type = 'lowpass';
  shellLowpass.frequency.value = 235;
  shellLowpass.Q.value = 0.72;

  // Resonancia acústica Helmholtz de caracol marino (cálida y envolvente)
  const conchBody = ctx.createBiquadFilter();
  conchBody.type = 'peaking';
  conchBody.frequency.value = 265;
  conchBody.Q.value = 1.65;
  conchBody.gain.value = 5.5;

  const conchAir = ctx.createBiquadFilter();
  conchAir.type = 'peaking';
  conchAir.frequency.value = 520;
  conchAir.Q.value = 1.8;
  conchAir.gain.value = 2.8;

  const swellGain = ctx.createGain();
  swellGain.gain.value = 0.52;

  // --- Capa 2: Susurro lejano de espuma al romper suavemente la ola ---
  const pinkSrc = ctx.createBufferSource();
  pinkSrc.buffer = pinkBuf;
  pinkSrc.loop = true;

  const foamBand = ctx.createBiquadFilter();
  foamBand.type = 'bandpass';
  foamBand.frequency.value = 1280;
  foamBand.Q.value = 0.88;

  const foamGain = ctx.createGain();
  foamGain.gain.value = 0.036;

  // --- Modulación orgánica lenta (2 LFOs no armónicos: nunca suena repetitivo) ---
  const lfoWave = ctx.createOscillator();
  lfoWave.type = 'sine';
  lfoWave.frequency.value = 0.088; // ~11.4 s por respiración oceánica

  const lfoWaveFreqAmt = ctx.createGain();
  lfoWaveFreqAmt.gain.value = 95;
  lfoWave.connect(lfoWaveFreqAmt).connect(shellLowpass.frequency);

  const lfoWaveGainAmt = ctx.createGain();
  lfoWaveGainAmt.gain.value = 0.18;
  lfoWave.connect(lfoWaveGainAmt).connect(swellGain.gain);

  const lfoFoamAmt = ctx.createGain();
  lfoFoamAmt.gain.value = 0.026;
  lfoWave.connect(lfoFoamAmt).connect(foamGain.gain);

  const lfoTide = ctx.createOscillator();
  lfoTide.type = 'sine';
  lfoTide.frequency.value = 0.053; // ~18.9 s marea secundaria

  const lfoTideFreqAmt = ctx.createGain();
  lfoTideFreqAmt.gain.value = 48;
  lfoTide.connect(lfoTideFreqAmt).connect(shellLowpass.frequency);

  const lfoTideFoamFreq = ctx.createGain();
  lfoTideFoamFreq.gain.value = 280;
  lfoTide.connect(lfoTideFoamFreq).connect(foamBand.frequency);

  // --- Panorámica estéreo lenta (efecto caracol vivo en auriculares) ---
  const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
  const oscillators: OscillatorNode[] = [lfoWave, lfoTide];

  if (panner) {
    const lfoPan = ctx.createOscillator();
    lfoPan.type = 'sine';
    lfoPan.frequency.value = 0.047;
    const lfoPanAmt = ctx.createGain();
    lfoPanAmt.gain.value = 0.18;
    lfoPan.connect(lfoPanAmt).connect(panner.pan);
    oscillators.push(lfoPan);
  }

  // Filtro terciopelo final: cero estridencia incluso en parlantes brillantes
  const velvetCap = ctx.createBiquadFilter();
  velvetCap.type = 'lowpass';
  velvetCap.frequency.value = 2850;
  velvetCap.Q.value = 0.5;

  const presenceGain = ctx.createGain();
  presenceGain.gain.value = 1;

  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;

  brownSrc.connect(shellLowpass).connect(conchBody).connect(conchAir).connect(swellGain);
  pinkSrc.connect(foamBand).connect(foamGain);

  if (panner) {
    swellGain.connect(panner);
    foamGain.connect(panner);
    panner.connect(velvetCap);
  } else {
    swellGain.connect(velvetCap);
    foamGain.connect(velvetCap);
  }

  velvetCap.connect(presenceGain).connect(masterGain).connect(ctx.destination);

  brownSrc.start();
  pinkSrc.start();
  oscillators.forEach((osc) => osc.start());

  return {
    ctx,
    masterGain,
    shellLowpass,
    presenceGain,
    sources: [brownSrc, pinkSrc],
    oscillators,
  };
}

export async function setOceanAudioActive(next: boolean): Promise<boolean> {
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
      graph.masterGain.gain.linearRampToValueAtTime(0.46, now + 1.65);
      active = true;
      setOceanPresence(currentPresence);
      notify();
      return true;
    } catch {
      active = false;
      notify();
      return false;
    }
  } else {
    active = false;
    notify();
    if (graph) {
      const g = graph;
      const now = g.ctx.currentTime;
      g.masterGain.gain.cancelScheduledValues(now);
      g.masterGain.gain.setValueAtTime(g.masterGain.gain.value, now);
      g.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
      stopTimer = window.setTimeout(() => {
        if (!active && g.ctx.state === 'running') {
          g.ctx.suspend().catch(() => {});
        }
      }, 680);
    }
    return false;
  }
}

export function toggleOceanAudio(): Promise<boolean> {
  return setOceanAudioActive(!active);
}

export function isOceanAudioActive(): boolean {
  return active;
}

/**
 * Modula suavemente la cercanía de las olas (0 = lectura tranquila, 1 = cruzando un corte de mar o el footer).
 */
export function setOceanPresence(level: number): void {
  const clamped = Math.min(1, Math.max(0, level));
  currentPresence = clamped;
  if (!graph || !active) return;

  const now = graph.ctx.currentTime;
  graph.shellLowpass.frequency.setTargetAtTime(235 + clamped * 90, now, 0.5);
  graph.presenceGain.gain.setTargetAtTime(1 + clamped * 0.2, now, 0.5);
}

export function subscribeOceanAudio(cb: AudioListener): () => void {
  listeners.add(cb);
  cb(active);
  return () => listeners.delete(cb);
}

