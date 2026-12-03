/**
 * Interface sounds: a small, opt-in layer. Nothing is preloaded and no AudioContext exists until
 * someone turns sound on and interacts with the page, so it is quiet by default and stays within
 * autoplay rules. The choice is remembered in this browser and shared between open tabs.
 */
import { storage } from "./storage";

const STORAGE_KEY = "ll-sound-effects";

type Voice = { frequency: number; offset?: number; duration: number; volume: number; type?: OscillatorType; bend?: number };
export type SoundName = "activate" | "navigate" | "toggleOn" | "toggleOff";

const LIBRARY: Record<SoundName, Voice[]> = {
  activate: [
    { frequency: 520, duration: 0.045, volume: 0.09, type: "triangle", bend: 0.84 },
    { frequency: 780, offset: 0.018, duration: 0.05, volume: 0.045, type: "sine", bend: 0.92 },
  ],
  navigate: [
    { frequency: 440, duration: 0.045, volume: 0.075, type: "sine", bend: 1.18 },
    { frequency: 660, offset: 0.022, duration: 0.055, volume: 0.045, type: "sine", bend: 1.04 },
  ],
  toggleOn: [
    { frequency: 420, duration: 0.06, volume: 0.09, type: "sine", bend: 1.28 },
    { frequency: 640, offset: 0.035, duration: 0.075, volume: 0.055, type: "triangle", bend: 1.08 },
  ],
  toggleOff: [
    { frequency: 620, duration: 0.055, volume: 0.075, type: "sine", bend: 0.82 },
    { frequency: 430, offset: 0.03, duration: 0.065, volume: 0.045, type: "triangle", bend: 0.9 },
  ],
};

let enabled = false;
let loaded = false;
let context: AudioContext | null = null;
let master: GainNode | null = null;
const listeners = new Set<() => void>();

function audio(): AudioContext | null {
  if (context) return context;
  const Constructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructor) return null;
  try {
    context = new Constructor();
    master = context.createGain();
    const compressor = context.createDynamicsCompressor();
    master.gain.value = 0.18;
    compressor.threshold.value = -18;
    compressor.knee.value = 10;
    compressor.ratio.value = 8;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.15;
    master.connect(compressor);
    compressor.connect(context.destination);
  } catch {
    context = null;
    master = null;
  }
  return context;
}

function voice(ctx: AudioContext, output: GainNode, { frequency, offset = 0, duration, volume, type = "sine", bend = 1 }: Voice) {
  const start = ctx.currentTime + offset;
  const end = start + duration;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, frequency * bend), end);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.008, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  oscillator.connect(gain);
  gain.connect(output);
  oscillator.start(start);
  oscillator.stop(end + 0.01);
}

export function playSound(name: SoundName = "activate"): boolean {
  if (!enabled || document.hidden) return false;
  const ctx = audio();
  if (!ctx || !master) return false;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const scale = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.72 : 1;
  LIBRARY[name].forEach((part) => voice(ctx, master!, { ...part, duration: part.duration * scale, volume: part.volume * scale }));
  return true;
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  enabled = storage.getItem(STORAGE_KEY) === "on";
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
  if (event.key === STORAGE_KEY) setSoundEnabled(event.newValue === "on", false);
}
