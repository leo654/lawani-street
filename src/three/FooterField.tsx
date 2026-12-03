"use client";

import { useState } from "react";
import { abs, clamp, exp, float, positionLocal, sin, smoothstep, time, uniform, uv, vec3, vec4 } from "three/tsl";
import * as THREE from "three/webgpu";
import { footerProgress } from "@/motion/features/footer";

const TAU = 6.28318;
/** The brand orange, as a display (sRGB) colour; node materials convert it back on output. */
const ORANGE = new THREE.Color().setRGB(1, 0.22, 0.055, THREE.SRGBColorSpace);

/** Faint orange ribbons that pulse slowly and shift with the scroll through the footer. */
function createFieldMaterial() {
  const scroll = uniform(0).onRenderUpdate(() => footerProgress.value);
  const p = uv();
  const pulse = float(0.5).add(float(0.5).mul(sin(time.mul(0.65).add(scroll.mul(TAU)))));
  const ribbon = sin(p.y.mul(7).add(p.x.mul(2.2)).add(scroll.mul(1.4)).mul(TAU).sub(time.mul(0.5)));
  const centre = float(0.48).add(float(0.12).mul(sin(p.x.mul(4).add(time.mul(0.18)))));
  const bands = smoothstep(0.78, 1.0, ribbon).mul(exp(abs(p.y.sub(centre)).mul(-12)));

  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false });
  // A full-view quad: the plane's corners are already in clip space.
  material.vertexNode = vec4(positionLocal.xy, 0, 1);
  material.colorNode = vec3(ORANGE.r, ORANGE.g, ORANGE.b);
  material.opacityNode = clamp(bands.mul(float(0.035).add(pulse.mul(0.015))), 0, 0.05);
  return material;
}

/**
 * The site footer's field, drawn behind the wordmark panel. Written in TSL, so the same shader runs
 * on WebGPU and on WebGL 2.
 */
export default function FooterField() {
  const [material] = useState(createFieldMaterial);
  return (
    <mesh material={material} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
