/** The cup's geometry and materials: lathed wall and lid, the sunken sip well, the vent, sleeve rings and lettering. */
import { abs, atan, clamp, dFdx, dFdy, dot, float, fwidth, length, mix, normalLocal, normalView, positionLocal, positionViewDirection, positionWorld, smoothstep, texture, uniform, vec2 } from "three/tsl";
import * as THREE from "three/webgpu";
import { buildProfile, TOP_Y, W_RING, type ProfilePoint } from "./profile";

const SEGMENTS = 160;
const WELL_Z = -0.004; // the sip opening sits a hair towards the back of the lid
const WELL_R = 0.278;
const DEPTH = 0.032; // how far the opening's floor is sunk
const LIFT = 0.0008; // keeps flat details off the surface they lie on

const lathe = (points: ProfilePoint[], scale = 1) =>
  new THREE.LatheGeometry(
    points.map(([r, h]) => new THREE.Vector2(r * scale, h)),
    SEGMENTS,
  );

/** A flat shape drawn in the lid's (x, z) plane, lying at height `y` and facing up. */
function flat(shape: THREE.Shape, y: number) {
  const geometry = new THREE.ShapeGeometry(shape, SEGMENTS / 2); // circles get SEGMENTS points, as the lathes
  geometry.rotateX(-Math.PI / 2); // the shape's (x, y) becomes (x, -z)
  geometry.translate(0, y, 0);
  return geometry;
}

function circle<T extends THREE.Path>(path: T, cx: number, cz: number, r: number): T {
  path.absarc(cx, -cz, r, 0, Math.PI * 2, false);
  return path;
}

/** A rounded slot: two half circles joined by straight sides, its long axis turned by `rotation`. */
function pill(cx: number, cz: number, half: number, radius: number, rotation: number) {
  const shape = new THREE.Shape();
  const co = Math.cos(rotation);
  const si = Math.sin(rotation);
  const n = 12;
  for (let side = 0; side < 2; side++) {
    for (let k = 0; k <= n; k++) {
      const a = (side ? Math.PI / 2 : -Math.PI / 2) + (k / n) * Math.PI;
      const ex = (side ? -1 : 1) * (half - radius) + radius * Math.cos(a);
      const ez = radius * Math.sin(a);
      const x = cx + ex * co - ez * si;
      const z = cz + ex * si + ez * co;
      if (side === 0 && k === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    }
  }
  return shape;
}

function ring(radius: number, tube: number, y: number, z = 0) {
  const geometry = new THREE.TorusGeometry(radius, tube, 12, SEGMENTS);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, y, z);
  return geometry;
}

/** Outward normal (radial, vertical) of each profile segment. */
const segmentNormal = (a: ProfilePoint, b: ProfilePoint): [number, number] => {
  const dr = b[0] - a[0];
  const dh = b[1] - a[1];
  const length = Math.hypot(dr, dh) || 1;
  return [dh / length, -dr / length];
};

/**
 * The parts that never change: built once from the profile. The lid is ink except the flange's top
 * face (`band`), the thin white arc seen under the lid.
 */
export function buildCupShape() {
  const { points, lidRadius } = buildProfile();
  const lidStart = points.findIndex((p) => p[2] === -1);

  let bandFrom = -1;
  let bandTo = -1;
  for (let i = lidStart; i < points.length - 1; i++) {
    if (segmentNormal(points[i], points[i + 1])[1] > 0.5) {
      if (bandFrom < 0) bandFrom = i;
      bandTo = i + 1;
    } else if (bandFrom >= 0) break;
  }
  const lid =
    bandFrom > 0 ? [lathe(points.slice(lidStart - 1, bandFrom + 1)), lathe(points.slice(bandTo))] : [lathe(points.slice(lidStart - 1))];
  const band = bandFrom > 0 ? lathe(points.slice(bandFrom, bandTo + 1)) : null;

  // The lid top, with the sip opening cut out of it; under the opening, a shallow well.
  const top = new THREE.Shape();
  top.absarc(0, 0, lidRadius, 0, Math.PI * 2, false);
  top.holes.push(circle(new THREE.Path(), 0, WELL_Z, WELL_R));
  // The well's wall stops a hair under the lid top: sharing its plane, it would show through it.
  const wellWall = new THREE.CylinderGeometry(WELL_R, WELL_R, DEPTH - LIFT * 2, SEGMENTS, 1, true);
  wellWall.translate(0, TOP_Y - DEPTH / 2 - LIFT, WELL_Z);
  // The vent: a small slot beside the opening, slanted along the rim.
  const ventAngle = 0.58;
  const ventRadius = WELL_R + 0.056;
  const vent = pill(ventRadius * Math.cos(ventAngle), ventRadius * Math.sin(ventAngle), 0.055, 0.0115, ventAngle + Math.PI / 2);

  // The sleeve: the longest stretch of wall between its two eased edges, where the lettering goes.
  let sleeve = -1;
  let longest = 0;
  for (let i = 0; i < lidStart - 1; i++) {
    const span = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    if (span > longest && points[i + 1][1] > points[i][1]) {
      longest = span;
      sleeve = i;
    }
  }

  return {
    points,
    sleeve,
    band: band && { geometry: band, outer: points[bandFrom], inner: points[bandTo] },
    wall: lathe(points.slice(0, lidStart)),
    lid,
    lidTop: flat(top, TOP_Y),
    wellFloor: flat(circle(new THREE.Shape(), 0, WELL_Z, WELL_R), TOP_Y - DEPTH),
    wellWall,
    vent: flat(vent, TOP_Y + LIFT),
    lettering: sleeve >= 0 ? lathe([points[sleeve], points[sleeve + 1]], 1.0015) : null,
    hull: lathe(hullProfile(points, lidStart)),
  };
}

/**
 * The outline is the cup's closed silhouette pushed out along its normals and drawn from behind. Where
 * the wall meets the flange's underside the profile turns a sharp inward corner; pushed out there, the
 * shell would hang below the flange as a skirt, so the shell cuts across that corner instead.
 */
function hullProfile(points: ProfilePoint[], lidStart: number): ProfilePoint[] {
  const [r, h] = points[lidStart - 1];
  const below = points[lidStart - 2];
  const cut = 0.02;
  const t = cut / (h - below[1]);
  return [
    ...points.slice(0, lidStart - 1),
    [r + (below[0] - r) * t, h - cut, 0],
    ...points.slice(lidStart),
    [0, TOP_Y, 0],
  ];
}
export type CupShape = ReturnType<typeof buildCupShape>;

/**
 * The lines whose weight follows the base line width (`line`, in cup units; the outline shell is
 * `outline` thick): the rings round the sleeve, and the stroke along the bottom of the lid. The lid's
 * underside turns away from the camera, so the shell behind it would leave a sliver of wall between
 * the lid and its outline; instead the lid's lower corner gets its own shell, seen from both sides.
 */
export function buildCupLines(points: ProfilePoint[], line: number, outline: number) {
  const rings = points.filter((p) => p[2] > 0).map(([r, h, weight]) => ring(r, (line * (weight || W_RING)) / 2, h));
  const lidStart = points.findIndex((p) => p[2] === -1);
  const corner: THREE.Vector2[] = [];
  for (let i = lidStart; i < points.length - 1; i++) {
    const before = segmentNormal(points[i - 1], points[i]);
    const after = segmentNormal(points[i], points[i + 1]);
    const nr = before[0] + after[0];
    const nh = before[1] + after[1];
    const length = Math.hypot(nr, nh) || 1;
    corner.push(new THREE.Vector2(points[i][0] + (nr / length) * outline, points[i][1] + (nh / length) * outline));
    if (after[1] >= 0) break; // the corner faces out, no longer down
  }
  const lidEdge = new THREE.LatheGeometry(corner, SEGMENTS);
  return { rings, lidEdge };
}

/**
 * 0 within `px` device pixels of where `value` crosses zero, 1 further away, judged from how fast the
 * value changes across the screen: lines drawn on a surface keep the same width however it is seen.
 * `rate` corrects the estimate for values that do not grow in step with the distance.
 */
function beyond(value: THREE.Node<"float">, px: THREE.Node<"float">, rate = 1) {
  const distance = value.div(length(vec2(dFdx(value), dFdy(value))).max(1e-6)).mul(rate);
  return smoothstep(px.sub(0.5), px.add(0.5), distance);
}

/** The angle round the cup, from the front, at which a profile vertex turns edge-on to a camera at (0, cy, cz). */
export function contourAngle(points: ProfilePoint[], i: number, cy: number, cz: number) {
  const a = segmentNormal(points[Math.max(i - 1, 0)], points[Math.max(i, 1)]);
  const b = segmentNormal(points[Math.min(i, points.length - 2)], points[Math.min(i + 1, points.length - 1)]);
  let nr = a[0] + b[0];
  let nh = a[1] + b[1];
  const nl = Math.hypot(nr, nh) || 1;
  nr /= nl;
  nh /= nl;
  if (nr < 1e-3) return Math.PI;
  const c = (nr * points[i][0] + nh * (points[i][1] - cy)) / (nr * cz);
  return c >= 1 ? 0 : Math.acos(Math.max(c, -1));
}

/** Colours shared by every material (linear, as three works in). */
export function cupColours() {
  return { ink: uniform(new THREE.Color(0x141414)), paper: uniform(new THREE.Color(0xefeee8)) };
}
export type CupColours = ReturnType<typeof cupColours>;

/**
 * The drawn cup's outlines are strokes centred on the edge. Here the outer half is the shell behind
 * the cup (`outline`, in cup units) and the inner half is inked onto the surfaces themselves, within
 * `half` device pixels of the edge.
 */
export function buildCupMaterials(colours: CupColours, shape: CupShape, camera: { y: number; z: number }) {
  const outline = uniform(0.01);
  const half = uniform(2);
  const paper = new THREE.MeshBasicNodeMaterial();
  paper.colorNode = colours.paper;
  const ink = new THREE.MeshBasicNodeMaterial();
  ink.colorNode = colours.ink;
  const inkBothSides = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  inkBothSides.colorNode = colours.ink;

  const hull = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide });
  hull.colorNode = colours.ink;
  hull.positionNode = positionLocal.add(normalLocal.mul(outline));

  // The wall, inked along the edge where it turns away from the camera. Near that edge the facing
  // (N·V) grows with the square root of the distance, so the plain estimate reads twice the distance.
  const wall = new THREE.MeshBasicNodeMaterial();
  wall.colorNode = mix(colours.ink, colours.paper, beyond(dot(normalView, positionViewDirection), half, 0.5));
  // The sunken well: the floor's edge is drawn, half on the floor and half up the wall.
  const wellFloor = new THREE.MeshBasicNodeMaterial();
  wellFloor.colorNode = mix(colours.ink, colours.paper, beyond(float(WELL_R).sub(length(positionLocal.xz.sub(vec2(0, WELL_Z)))), half));
  const wellWall = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  wellWall.colorNode = mix(colours.ink, colours.paper, beyond(positionLocal.y.sub(TOP_Y - DEPTH), half));

  // The white arc under the lid is widest at the front and thins to a point towards each side, as
  // drawn: at the sides the true face would show as a notch in the outline.
  const band = new THREE.MeshBasicNodeMaterial();
  if (shape.band) {
    const { outer, inner } = shape.band;
    const iOuter = shape.points.indexOf(outer);
    const iInner = shape.points.indexOf(inner);
    const reachOuter = contourAngle(shape.points, iOuter, camera.y, camera.z);
    const reachInner = contourAngle(shape.points, iInner, camera.y, camera.z);
    const across = clamp(length(positionLocal.xz).sub(inner[0]).div(outer[0] - inner[0]), 0, 1); // 0 inner edge, 1 outer
    const around = abs(atan(positionWorld.x, positionWorld.z)); // 0 at the front
    const reach = mix(float(reachInner), float(reachOuter), across);
    const linear = clamp(float(1).sub(around.div(reach)).div(0.6), 0, 1);
    const taper = linear.mul(linear).mul(float(3).sub(linear.mul(2)));
    // Antialiased by hand: the white strip covers `taper` of the band's width, and a pixel covers
    // `step` of it; where the strip is thinner than a pixel it fades instead of breaking into dots.
    const step = fwidth(across).max(1e-4);
    const edge = taper.mul(0.5).sub(abs(across.sub(0.5))).div(step).add(0.5);
    const white = clamp(edge, 0, 1).min(clamp(taper.div(step), 0, 1));
    band.colorNode = mix(colours.ink, colours.paper, white);
  } else {
    band.colorNode = colours.ink;
  }

  const lettering = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  lettering.colorNode = colours.ink;
  return { paper, ink, inkBothSides, hull, wall, wellFloor, wellWall, band, lettering, outline, half };
}
export type CupMaterials = ReturnType<typeof buildCupMaterials>;

/** Points the lettering material at a texture (its alpha is the ink). */
export function setLetteringTexture(materials: CupMaterials, map: THREE.Texture | null) {
  // a little extra weight: the dots of the typeface thin out when the texture is sampled down
  materials.lettering.opacityNode = map ? clamp(texture(map).a.mul(1.5), 0, 1) : float(0);
  materials.lettering.needsUpdate = true;
}

/**
 * The sleeve lettering ("Buy me|Coffee", "|" starts a line), printed twice half a turn apart, in white
 * on transparent: the material colours it. Texture pixels per unit are the same along and across the
 * sleeve, so the lettering is never stretched.
 */
export function drawSleeve(canvas: HTMLCanvasElement, text: string, points: ProfilePoint[], sleeve: number, family: string): boolean {
  const lines = text
    .toUpperCase()
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!lines.length || sleeve < 0) return false;
  const a = points[sleeve];
  const b = points[sleeve + 1];
  const tw = 2048;
  const th = Math.round(((b[1] - a[1]) * tw) / ((Math.PI * 2 * (a[0] + b[0])) / 2));
  canvas.width = tw;
  canvas.height = th;
  const g = canvas.getContext("2d")!;
  g.clearRect(0, 0, tw, th);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const setType = (px: number) => {
    g.font = `700 ${px}px ${family}`;
    if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${Math.round(px * 0.04)}px`;
  };
  const inkWidth = (s: string) => {
    const m = g.measureText(s);
    return (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width);
  };
  // The type starts at 150px and shrinks only if the widest line would run past its half of the
  // sleeve, or the lines past the sleeve's height, so any wording fits.
  let size = 150;
  const LEADING = 1.12;
  setType(size);
  const widest = Math.max(...lines.map(inkWidth));
  const cap = g.measureText("H").actualBoundingBoxAscent || size * 0.7;
  const stack = cap + (lines.length - 1) * size * LEADING;
  const fit = Math.min(1, (tw * 0.5 * 0.94) / (widest || 1), (th * 0.74) / stack);
  if (fit < 1) {
    size = Math.floor(size * fit);
    setType(size);
  }
  const pitch = size * LEADING;
  const y0 = th * 0.52 - (pitch * (lines.length - 1)) / 2;
  lines.forEach((line, n) => {
    g.fillText(line, tw * 0.25, y0 + n * pitch);
    g.fillText(line, tw * 0.75, y0 + n * pitch);
  });
  return true;
}
