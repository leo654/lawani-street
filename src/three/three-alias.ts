/*
 * What `import "three"` resolves to in the site's bundle (see next.config.ts): three's WebGPU build,
 * which also renders with WebGL 2 where WebGPU is missing. React Three Fiber and drei import "three";
 * without this the bundle would carry three.js twice.
 */
export * from "three/webgpu";

/**
 * React Three Fiber only makes a WebGLRenderer when its canvas is not handed a renderer. The stage
 * always hands it a WebGPURenderer (src/three/Stage.tsx).
 */
export class WebGLRenderer {
  constructor() {
    throw new Error("The site's 3D renders with WebGPURenderer (src/three/Stage.tsx).");
  }
}
