/**
 * The coffee cup as a three.js scene: a camera that frames it exactly as the drawn version did, the
 * meshes, and the spin (idle turn, drag, fling, scroll boost).
 */
import * as THREE from "three/webgpu";
import type { Scope } from "@/motion/scope";
import { buildCupLines, buildCupMaterials, buildCupShape, cupColours, drawSleeve, setLetteringTexture } from "./parts";
import { CAMERA_DISTANCE, PITCH, projectedBounds, SILHOUETTE, SPIN_SECONDS, TAU } from "./profile";

const COS_P = Math.cos(PITCH);
const SIN_P = Math.sin(PITCH);
/** The camera looks down by PITCH at half the cup's height, from CAMERA_DISTANCE away. */
const CAMERA = { y: 0.5 * COS_P * COS_P + CAMERA_DISTANCE * SIN_P, z: CAMERA_DISTANCE * COS_P - 0.5 * COS_P * SIN_P };
const TARGET = { y: 0.5 * COS_P * COS_P, z: -0.5 * COS_P * SIN_P };
const PAD = 0.07; // space round the cup, as a share of its box

export class CupModel {
  readonly scene = new THREE.Group();
  readonly camera = new THREE.PerspectiveCamera(30, 1, CAMERA_DISTANCE - 2.5, CAMERA_DISTANCE + 2.5);
  /** CSS pixels per cup unit at the cup's middle. */
  scale = 1;
  private readonly spin = new THREE.Group();
  private readonly shape = buildCupShape();
  private readonly colours = cupColours();
  private readonly materials = buildCupMaterials(this.colours, this.shape, CAMERA);
  private readonly bounds = projectedBounds(this.shape.points);
  private readonly sleeveCanvas = document.createElement("canvas");
  private texture: THREE.CanvasTexture | null = null;
  private lines: THREE.Mesh[] = [];
  private line = 0;
  private size = { width: 0, height: 0, dpr: 1 };

  constructor() {
    const { shape, materials: m } = this;
    const add = (geometry: THREE.BufferGeometry | null, material: THREE.Material, order = 0) => {
      if (!geometry) return;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      this.spin.add(mesh);
    };
    add(shape.wall, m.wall);
    shape.lid.forEach((geometry) => add(geometry, m.ink));
    add(shape.band?.geometry ?? null, m.band);
    add(shape.lidTop, m.ink);
    add(shape.wellFloor, m.wellFloor);
    add(shape.wellWall, m.wellWall);
    add(shape.vent, m.paper);
    add(shape.hull, m.hull);
    add(shape.lettering, m.lettering, 1);
    this.scene.add(this.spin);
    this.camera.position.set(0, CAMERA.y, CAMERA.z);
    this.camera.lookAt(0, TARGET.y, TARGET.z);
  }

  /**
   * Frames the cup in a box of `width` × `height` CSS pixels, as the drawn cup was framed, for a
   * canvas drawn at `dpr` device pixels per CSS pixel.
   */
  layout(width: number, height: number, dpr: number) {
    const { size } = this;
    if (width < 1 || height < 1 || (width === size.width && height === size.height && dpr === size.dpr)) return;
    this.size = { width, height, dpr };
    const { bounds, camera } = this;
    this.scale = Math.min((width * (1 - PAD * 2)) / bounds.width, (height * (1 - PAD * 2)) / bounds.height);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * CAMERA_DISTANCE * this.scale)));
    camera.aspect = width / height;
    // a lens shift, so the cup's projected box (not its axis) sits in the middle
    camera.setViewOffset(width, height, 0, bounds.middle * this.scale, width, height);
    camera.updateProjectionMatrix();

    // Line weights as drawn: the outline is a stroke SILHOUETTE base lines wide, centred on the edge.
    const line = Math.max(1.4 / this.scale, bounds.width * 0.0085);
    this.materials.outline.value = (line * SILHOUETTE) / 2;
    this.materials.half.value = ((line * SILHOUETTE) / 2) * this.scale * dpr;
    if (Math.abs(line - this.line) > this.line * 0.03) {
      this.line = line;
      this.lines.forEach((mesh) => {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      });
      const { rings, lidEdge } = buildCupLines(this.shape.points, line, this.materials.outline.value);
      this.lines = [...rings.map((geometry) => new THREE.Mesh(geometry, this.materials.ink)), new THREE.Mesh(lidEdge, this.materials.inkBothSides)];
      this.lines.forEach((mesh) => {
        mesh.frustumCulled = false;
        this.spin.add(mesh);
      });
    }
  }

  setColours(ink: string, paper: string) {
    this.colours.ink.value.set(ink);
    this.colours.paper.value.set(paper);
  }

  /** Prints the sleeve lettering (again, once the typeface has loaded). */
  setSleeve(text: string, family: string) {
    if (!drawSleeve(this.sleeveCanvas, text, this.shape.points, this.shape.sleeve, family)) return;
    if (this.texture) {
      this.texture.needsUpdate = true;
      return;
    }
    this.texture = new THREE.CanvasTexture(this.sleeveCanvas);
    this.texture.anisotropy = 8;
    setLetteringTexture(this.materials, this.texture);
  }

  /** Turns the cup to `theta` radians. */
  turn(theta: number) {
    this.spin.rotation.y = theta;
  }

  dispose() {
    this.spin.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) (node as THREE.Mesh).geometry.dispose();
    });
    const m = this.materials;
    [m.paper, m.ink, m.inkBothSides, m.hull, m.wall, m.wellFloor, m.wellWall, m.band, m.lettering].forEach((material) => material.dispose());
    this.texture?.dispose();
  }
}

const BASE = TAU / SPIN_SECONDS; // idle speed, rad/s
const HOVER_SLOW = 0.3; // idle speed while a mouse is on the cup, so the lettering can be read
const SETTLE = 1.1; // seconds for a fling to ease back to the idle speed
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/**
 * Drag the cup to spin it (mouse, touch or pen); a flick keeps turning, then eases back to the idle
 * spin. A mouse on the cup slows it down; scrolling the page speeds it up (and reverses it scrolling
 * up). With reduced motion the cup stays still and can still be dragged.
 */
export function bindCupMotion(root: HTMLElement, cup: CupModel, scope: Scope) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  let theta = -0.55;
  let omega = BASE;
  let hovering = false;
  let dragging = false;
  let dragId = -1;
  let dragX = 0;
  let dragT = 0;
  let dragVel = 0;
  let scrollVel = 0;
  let scrollBoost = 0;
  let lastY = window.scrollY;
  let scrollT = performance.now();
  let leaving = false;
  let last = 0;
  cup.turn(theta);

  // Leaving the page: the curtain is closing over everything, so the cup stops.
  scope.on(window, "ll:page-leave", () => (leaving = true));
  scope.on(window, "pageshow", (event) => {
    if (event.persisted) leaving = false;
  });

  root.setAttribute("data-cup-interactive", "");
  if (fine.matches) root.setAttribute("data-cursor", "Spin");
  scope.add(() => {
    root.removeAttribute("data-cup-interactive");
    root.removeAttribute("data-cursor");
    root.classList.remove("is-dragging");
  });

  const release = (event?: PointerEvent) => {
    if (!dragging || (event && event.pointerId !== dragId)) return;
    dragging = false;
    root.classList.remove("is-dragging");
    try {
      root.releasePointerCapture(dragId);
    } catch {
      // already released
    }
    const held = performance.now() - dragT > 90; // held still before letting go: no fling
    omega = held || reduce.matches ? 0 : clamp(dragVel, -14, 14);
  };
  scope.on(root, "pointerdown", (event) => {
    if (dragging || (event.pointerType === "mouse" && event.button !== 0)) return;
    dragging = true;
    dragId = event.pointerId;
    dragX = event.clientX;
    dragT = performance.now();
    dragVel = 0;
    omega = 0;
    root.classList.add("is-dragging");
    try {
      root.setPointerCapture(event.pointerId);
    } catch {
      // not capturable
    }
  });
  scope.on(root, "pointermove", (event) => {
    if (!dragging || event.pointerId !== dragId) return;
    const now = performance.now();
    const seconds = Math.max(now - dragT, 1) / 1000;
    const turn = (event.clientX - dragX) / (0.375 * cup.scale); // radians: the front of the cup follows the pointer
    theta += turn;
    cup.turn(theta);
    dragVel += (turn / seconds - dragVel) * 0.35;
    dragX = event.clientX;
    dragT = now;
  });
  scope.on(root, "pointerup", release);
  scope.on(root, "pointercancel", release);
  scope.on(root, "lostpointercapture", release);
  scope.on(root, "dragstart", (event) => event.preventDefault());
  scope.on(root, "pointerenter", (event) => {
    if (event.pointerType === "mouse") hovering = true;
  });
  scope.on(root, "pointerleave", () => (hovering = false));
  scope.on(
    window,
    "scroll",
    () => {
      const now = performance.now();
      const y = window.scrollY;
      scrollVel += ((y - lastY) / (Math.max(now - scrollT, 8) / 1000) - scrollVel) * 0.4;
      lastY = y;
      scrollT = now;
    },
    { passive: true },
  );

  /** Advances the spin to `now` (called for every frame the cup is drawn). */
  return function step(now: number) {
    const gap = last ? (now - last) / 1000 : 0;
    last = now;
    if (gap > 0.25) {
      // back on screen after a while: start from the idle spin, not from an old scroll
      scrollVel = 0;
      scrollBoost = 0;
    }
    if (leaving || reduce.matches) return;
    const dt = Math.min(gap, 0.05);
    if (!dragging) omega += (BASE * (hovering ? HOVER_SLOW : 1) - omega) * (1 - Math.exp(-dt / SETTLE));
    scrollVel *= Math.exp(-dt / 0.12); // reads zero again once the page stops moving
    scrollBoost += (clamp(scrollVel * 0.0022, -7, 7) - scrollBoost) * (1 - Math.exp(-dt / 0.12));
    if (!dragging) {
      theta += (omega + scrollBoost) * dt;
      cup.turn(theta);
    }
  };
}
