"use client";

import { useEffect } from "react";
import { playSound, syncSoundFromStorage } from "@/lib/sound";

/**
 * When sound is on, every click on the page gives a short click, wherever it lands, on desktop
 * screens (sound.ts). The sound control itself is the exception: it plays its own.
 */
export default function SoundEffects() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-ll-sound-toggle]")) return;
      playSound();
    };
    document.addEventListener("click", onClick, { capture: true, passive: true });
    window.addEventListener("storage", syncSoundFromStorage);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("storage", syncSoundFromStorage);
    };
  }, []);
  return null;
}
