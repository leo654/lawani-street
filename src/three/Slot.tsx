"use client";

import { View } from "@react-three/drei";
import { useEffect, useRef, type ReactNode } from "react";
import { VIEW_PRIORITY } from "./Stage";
import { registerSlot } from "./stage-store";

/**
 * A place on the page where the shared 3D canvas draws: a drei View tracking this element, which the
 * stage keeps rendering while it is on screen.
 */
export default function Slot({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    return element ? registerSlot(element) : undefined;
  }, []);
  return (
    <View ref={ref as never} className={className} index={VIEW_PRIORITY} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {children}
    </View>
  );
}
