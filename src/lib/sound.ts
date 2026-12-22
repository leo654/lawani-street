/**
 * Interface sound: one short, quiet click on every click, on desktop screens (992px and wider).
 * On by default; a visitor who turns it off stays off (remembered in this browser, shared between
 * open tabs). Nothing is preloaded: the click is synthesised, and no AudioContext exists until the
 * first click, so it stays within browsers' autoplay rules.
 */
import { storage } from "./storage";

const STORAGE_KEY = "ll-sound-effects";

/** Sound plays at this width and up, where the header shows the sound control. */
export const SOUND_MEDIA = "(min-width: 992px)";

/** Overall level: quiet, under the page rather than on top of it (peaks near -20 dBFS). */
const LEVEL = 0.8;

let enabled = true;
let loaded = false;
let context: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
const listeners = new Set<() => void>();

function audio(): AudioContext | null {
  if (context) return context;
  const Constructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructor) return null;
  try {
    context = new Constructor({ latencyHint: "interactive" });
    master = context.createGain();
    master.gain.value = LEVEL;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 6;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.001;
    compressor.release.value = 0.08;
    master.connect(compressor);
    compressor.connect(context.destination);
    // 40ms of white noise, made once: the body of every click
    noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.04), context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  } catch {
    context = null;
    master = null;
    noise = null;
  }
  return context;
}

/** A gain that rises in `attack` seconds to `peak` and falls away over `decay`. */
function envelope(ctx: AudioContext, start: number, peak: number, attack: number, decay: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
  return gain;
}

/**
 * The click: a bright, very short snap of band-passed noise (the contact), a small pitched tick
 * under it that drops as it fades (the body), and a soft low knock for weight. About 40ms in all.
 */
function click(ctx: AudioContext, output: GainNode, scale: number) {
  const now = ctx.currentTime + 0.002;

  if (noise) {
    const snap = ctx.createBufferSource();
    snap.buffer = noise;
    snap.playbackRate.value = 0.94 + Math.random() * 0.12; // never quite the same twice
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 3400;
    band.Q.value = 0.9;
    const air = ctx.createBiquadFilter();
    air.type = "highpass";
    air.frequency.value = 900;
    const gain = envelope(ctx, now, 0.9 * scale, 0.0008, 0.018);
    snap.connect(band).connect(air).connect(gain).connect(output);
    snap.start(now);
    snap.stop(now + 0.04);
  }

  const tick = ctx.createOscillator();
  tick.type = "triangle";
  tick.frequency.setValueAtTime(1850, now);
  tick.frequency.exponentialRampToValueAtTime(1150, now + 0.03);
  const tickGain = envelope(ctx, now, 0.22 * scale, 0.001, 0.028);
  tick.connect(tickGain).connect(output);
  tick.start(now);
  tick.stop(now + 0.04);

  const knock = ctx.createOscillator();
  knock.type = "sine";
  knock.frequency.setValueAtTime(190, now);
  knock.frequency.exponentialRampToValueAtTime(120, now + 0.025);
  const knockGain = envelope(ctx, now, 0.18 * scale, 0.002, 0.022);
  knock.connect(knockGain).connect(output);
  knock.start(now);
  knock.stop(now + 0.035);
}

/** Whether a click would be heard here: sound on, and a desktop-width screen. */
export function soundAvailable(): boolean {
  return soundEnabled() && window.matchMedia(SOUND_MEDIA).matches;
}

export function playSound(): boolean {
  if (!soundAvailable() || document.hidden) return false;
  const ctx = audio();
  if (!ctx || !master) return false;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const scale = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.72 : 1;
  click(ctx, master, scale);
  return true;
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  enabled = storage.getItem(STORAGE_KEY) !== "off";
}

export function soundEnabled(): boolean {
  load();
  return enabled;
}

export function setSoundEnabled(next: boolean, persist = true): void {
  load();
  enabled = next;
  if (persist) storage.setItem(STORAGE_KEY, next ? "on" : "off");
  listeners.forEach((listener) => listener());
  window.dispatchEvent(new CustomEvent("lawani:soundchange", { detail: { enabled } }));
}

export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Another tab changed the setting. */
export function syncSoundFromStorage(event: StorageEvent): void {
  if (event.key === STORAGE_KEY) setSoundEnabled(event.newValue !== "off", false);
}
