"use client";

import type { DependencyList } from "react";
import { gsap, useGSAP } from "./gsap";
import { Scope } from "./scope";

export type MotionScope = Scope & {
  /** Runs `fn` inside this component's GSAP context, so what it creates is reverted on unmount. */
  gsap: <T>(fn: () => T) => T;
};

/**
 * Sets up imperative motion for a component: GSAP animations, ScrollTriggers, listeners,
 * observers and timers created through the scope are all torn down when the component unmounts.
 */
export function useMotion(setup: (scope: MotionScope) => void, dependencies: DependencyList = []): void {
  useGSAP(
    () => {
      const scope = new Scope() as MotionScope;
      const context = gsap.context(() => {});
      scope.gsap = <T,>(fn: () => T): T => {
        let result!: T;
        context.add(() => {
          result = fn();
        });
        return result;
      };
      scope.gsap(() => setup(scope));
      return () => {
        scope.dispose();
        context.revert();
      };
    },
    { dependencies: [...dependencies], revertOnUpdate: true },
  );
}
