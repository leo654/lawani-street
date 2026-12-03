"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Scope } from "@/motion/scope";
import { attachCup } from "./cup/element";
import { CupModel } from "./cup/model";

/**
 * The spinning line-art coffee cup, in real 3D: drawn into the shared canvas over its box (`root`,
 * the `[data-cup-3d]` element, which also takes the drag).
 */
export default function Cup({ root }: { root: HTMLElement }) {
  const [cup] = useState(() => new CupModel());
  const step = useRef<((now: number) => void) | null>(null);
  const set = useThree((state) => state.set);
  const previousCamera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const dpr = useThree((state) => state.viewport.dpr);

  // This view's camera.
  useLayoutEffect(() => {
    set({ camera: cup.camera as never });
    return () => set({ camera: previousCamera });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- swap once; the old camera is put back on unmount
  }, [cup, set]);

  useEffect(() => {
    const scope = new Scope();
    step.current = attachCup(root, cup, scope, () => gl.getPixelRatio());
    return () => {
      scope.dispose();
      step.current = null;
    };
  }, [cup, root, gl]);

  useEffect(() => () => cup.dispose(), [cup]);

  useEffect(() => cup.layout(root.clientWidth, root.clientHeight, dpr), [cup, root, dpr]);

  useFrame(() => step.current?.(performance.now()));

  return <primitive object={cup.scene} />;
}
