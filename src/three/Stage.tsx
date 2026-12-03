"use client";

import { View } from "@react-three/drei";
import { advance, Canvas, extend, useFrame, type ThreeToJSXElements } from "@react-three/fiber";
import { useEffect, useState } from "react";
import * as THREE from "three/webgpu";
import { gsap } from "@/motion/gsap";
import { stage } from "./stage-store";

declare module "@react-three/fiber" {
  // The WebGPU build's classes (node materials and all) as JSX elements.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface ThreeElements extends ThreeToJSXElements<typeof THREE> {}
}
extend(THREE as never);

export type RendererInfo = { backend: "webgpu" | "webgl2" | "none" };
export const rendererInfo: RendererInfo = { backend: "none" };

/**
 * drei's View places itself with WebGLRenderer's bottom-left viewport origin; WebGPURenderer counts
 * from the top-left (on both of its backends). Convert, so views land on their slots.
 */
function bottomLeftOrigin(renderer: THREE.WebGPURenderer) {
  const size = new THREE.Vector2();
  const flip = (y: number, height: number) => renderer.getSize(size).y - y - height;
  const setViewport = renderer.setViewport.bind(renderer);
  const setScissor = renderer.setScissor.bind(renderer);
  renderer.setViewport = ((x: number | THREE.Vector4, y?: number, width?: number, height?: number, minDepth?: number, maxDepth?: number) =>
    typeof x === "number" ? setViewport(x, flip(y!, height!), width!, height!, minDepth, maxDepth) : setViewport(x)) as typeof renderer.setViewport;
  renderer.setScissor = ((x: number | THREE.Vector4, y?: number, width?: number, height?: number) =>
    typeof x === "number" ? setScissor(x, flip(y!, height!), width!, height!) : setScissor(x)) as typeof renderer.setScissor;
}

/**
 * No shadows. (Passed as an object: R3F's default asks for "soft" shadows, a type WebGPURenderer
 * dropped, and it logs a warning about it.)
 */
const NO_SHADOWS = { enabled: false };

/** Views draw at this priority or later (a drei View's `index`). */
export const VIEW_PRIORITY = 2;

/**
 * Clears the whole canvas at the start of each frame; every view then draws its own scissored area.
 * (With views rendering at a priority, R3F no longer renders, and so no longer clears, by itself.)
 */
function ClearFrame() {
  useFrame(({ gl }) => {
    gl.setScissorTest(false);
    gl.clear();
  }, VIEW_PRIORITY - 1);
  return null;
}

/*
 * Frames come from GSAP's ticker, right after Lenis has moved the page, so a view drawn into this
 * fixed canvas always lines up with its slot in the same frame (a separate rAF loop lagged a frame
 * behind the scroll and the 3D seemed to swim).
 */
function useTickerFrames(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    let cleared = true;
    const tick = () => {
      if (stage.anyVisible) {
        cleared = false;
        advance(performance.now());
      } else if (!cleared) {
        cleared = true;
        advance(performance.now()); // one last frame leaves the canvas empty
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [ready]);
}

/**
 * The site's one 3D canvas: fixed over the page (under the header and menus), with drei Views
 * drawing into the slots that ask for 3D. WebGPU where the browser has it, WebGL 2 otherwise
 * (three's WebGPURenderer falls back on its own); shaders are written in TSL so they run on both.
 */
export default function Stage() {
  const [ready, setReady] = useState(false);
  useTickerFrames(ready);

  return (
    <Canvas
      className="ll-stage"
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex: "var(--ll-z-stage, 30)" as unknown as number }}
      frameloop="never"
      shadows={NO_SHADOWS}
      flat
      dpr={[1, 2]}
      gl={async (props) => {
        const renderer = new THREE.WebGPURenderer({ ...(props as object), alpha: true, antialias: true });
        await renderer.init();
        rendererInfo.backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? "webgpu" : "webgl2";
        renderer.setClearColor(0x000000, 0);
        bottomLeftOrigin(renderer);
        return renderer as never;
      }}
      onCreated={({ gl }) => {
        gl.autoClear = true;
        setReady(true);
      }}
    >
      <ClearFrame />
      <View.Port />
    </Canvas>
  );
}
