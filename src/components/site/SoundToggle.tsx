"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { playSound, setSoundEnabled, soundEnabled, subscribeSound } from "@/lib/sound";

/*
 * The sound control's artwork: a bundle of fine waveform strands that meet at both ends. One strand
 * carries the big swell; the others cross it at smaller sizes and different speeds, which reads as a
 * ribbon turning in space.
 *   Sound on  → the swell opens and the strands drift through each other.
 *   Sound off → the strands lie straight, a hair apart, like a bundle of thread.
 */
const SAMPLES = 64;
const X0 = 10;
const WIDTH = 56;
const MID = 18;
const HEIGHT = 10;
// amp: share of the swell; freq: waves across the bundle; speed: drift rate; off: phase offset.
const STRANDS = [
  { lane: 0, amp: 1, freq: 1.25, speed: 1, off: 0, width: 1.15, alpha: 1 },
  { lane: -1.2, amp: 0.42, freq: 1.4, speed: -0.7, off: 1.9, width: 1, alpha: 0.9 },
  { lane: 1.2, amp: 0.62, freq: 0.9, speed: 0.55, off: 3.4, width: 0.8, alpha: 0.75 },
  { lane: -2.3, amp: 0.3, freq: 1.8, speed: 1.3, off: 0.8, width: 0.55, alpha: 0.6 },
  { lane: 2.3, amp: 0.22, freq: 1.2, speed: -1.1, off: 4.6, width: 0.45, alpha: 0.5 },
];

/** Bell envelope, slightly left of centre, pinned to zero at both ends. */
const bell = (u: number) => Math.exp(-Math.pow((u - 0.47) / 0.27, 2)) * Math.pow(Math.sin(Math.PI * u), 0.6);

function strandPath(strand: (typeof STRANDS)[number], k: number, time: number) {
  let d = "";
  for (let i = 0; i <= SAMPLES; i += 1) {
    const u = i / SAMPLES;
    const wave = Math.sin(Math.PI * 2 * strand.freq * u - time * strand.speed * 2.4 + strand.off);
    // A gentle shared tilt while playing; muted, the strands lie straight, a hair apart.
    const tilt = 2.2 * Math.cos(Math.PI * u) * (1 - bell(u)) * Math.min(1, k);
    const rest = strand.lane * (1 - Math.min(1, Math.max(0, k)));
    const y = MID - HEIGHT * strand.amp * bell(u) * k * wave - tilt * 0.5 + rest;
    d += `${i === 0 ? "M" : "L"}${(X0 + WIDTH * u).toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

/** The header's sound switch (home page). */
export default function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundEnabled, () => false);
  const paths = useRef<Array<SVGPathElement | null>>([]);
  const state = useRef({ amount: -1, velocity: 0, time: 0, last: 0, frame: 0 });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const s = state.current;
    const render = () => STRANDS.forEach((strand, i) => paths.current[i]?.setAttribute("d", strandPath(strand, Math.max(0, s.amount), s.time)));
    const tick = (now: number) => {
      s.frame = 0;
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 0.016;
      s.last = now;
      const target = on ? 1 : 0;
      s.velocity += ((target - s.amount) * (on ? 70 : 60) - s.velocity * (on ? 11 : 13)) * dt;
      s.amount += s.velocity * dt;
      if (!on && s.amount < 0) s.amount = 0;
      if (!reduced.matches) s.time += dt * (0.25 + 0.75 * Math.min(1, Math.max(0, s.amount)));
      render();
      const settled = Math.abs(target - s.amount) < 0.002 && Math.abs(s.velocity) < 0.01;
      if ((on && !reduced.matches) || !settled) {
        s.frame = requestAnimationFrame(tick);
      } else {
        s.amount = target;
        s.velocity = 0;
        s.last = 0;
        render();
      }
    };
    const wake = () => {
      if (!s.frame && !document.hidden) {
        s.last = 0;
        s.frame = requestAnimationFrame(tick);
      }
    };
    const onVisibility = () => {
      if (document.hidden && s.frame) {
        cancelAnimationFrame(s.frame);
        s.frame = 0;
      } else wake();
    };
    if (s.amount < 0) {
      s.amount = on ? 1 : 0;
      render();
    }
    wake();
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", wake);
    return () => {
      cancelAnimationFrame(s.frame);
      s.frame = 0;
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", wake);
    };
  }, [on]);

  return (
    <button
      className="ll-sound-toggle ll-sound-wave"
      type="button"
      // The name starts with the word on screen ("Mute" / "Sound on"), so voice control can use it (WCAG 2.5.3).
      aria-label={on ? "Sound on. Turn sound off." : "Mute. Turn sound on."}
      aria-pressed={on}
      data-sound-mode={on ? "on" : "off"}
      data-ll-sound-toggle=""
      data-ll-sound-wave=""
      onClick={() => {
        if (on) playSound("toggleOff");
        setSoundEnabled(!on);
        if (!on) playSound("toggleOn");
      }}
    >
      <svg className="ll-sound-wave__svg" viewBox="8 4 60 28" aria-hidden="true" focusable="false">
        <g className="ll-wave-strands" data-wave-strands="">
          {STRANDS.map((strand, i) => (
            <path
              key={i}
              className="ll-wave-strand"
              strokeWidth={String(strand.width)}
              style={{ "--strand-alpha": String(strand.alpha) } as React.CSSProperties}
              ref={(node) => {
                paths.current[i] = node;
              }}
            />
          ))}
        </g>
      </svg>
      <span className="ll-sound-wave__label" aria-hidden="true">
        <span className="ll-sound-wave__word ll-sound-wave__word--off">Mute</span>
        <span className="ll-sound-wave__word ll-sound-wave__word--on">Sound on</span>
      </span>
    </button>
  );
}
