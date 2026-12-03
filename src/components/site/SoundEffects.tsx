"use client";

import { useEffect } from "react";
import { playSound, syncSoundFromStorage } from "@/lib/sound";

const CONTROL = "a[href], button:not(:disabled), input[type='button']:not(:disabled), input[type='submit']:not(:disabled), input[type='reset']:not(:disabled), [role='button'], [role='link'], summary";

/** When sound is on, links and buttons give a soft click (the toggle plays its own). */
export default function SoundEffects() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const control = event.target instanceof Element ? event.target.closest(CONTROL) : null;
      if (!control || control.matches("[data-ll-sound-toggle]") || control.getAttribute("aria-disabled") === "true") return;
      playSound(control.matches("a[href]") ? "navigate" : "activate");
    };
    document.addEventListener("click", onClick);
    window.addEventListener("storage", syncSoundFromStorage);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("storage", syncSoundFromStorage);
    };
  }, []);
  return null;
}
