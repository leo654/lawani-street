/*
 * The coffee cup's shape: a profile (radius, height) turned round the vertical axis. Heights are in
 * cup heights (the base is at 0, the lid top at TOP_Y). Shared by the 3D cup and its line weights.
 */
export const TAU = Math.PI * 2;
export const PITCH = (17 * Math.PI) / 180; // the camera looks down at the cup
export const CAMERA_DISTANCE = 7.5; // in cup heights; small = stronger perspective
export const HEIGHT_SCALE = 1.12; // stretches the whole cup upwards
export const TOP_Y = HEIGHT_SCALE; // height of the lid top
export const W_RING = 2.4; // weight of the rings round the sleeve, relative to the base line width
export const SILHOUETTE = 2.4; // outline weight, relative to the base line width
export const SPIN_SECONDS = 11; // one full turn

/** A profile vertex: radius, height and a flag (a ring weight, -1 where the lid starts, or 0). */
export type ProfilePoint = [r: number, h: number, flag: number];

type Corner = [r: number, h: number, radius?: number, flag?: number | "drop"];

/*
 * A polyline whose corners are replaced by true tangent arcs. Each point is [r, h, radius, flag]: radius 0
 * keeps a sharp corner; the flag goes on the first vertex generated for the point. A final point flagged
 * "drop" only gives the last corner its outgoing direction and is removed afterwards.
 */
function roundPoly(points: Corner[], stepDegrees = 6): Array<[number, number, number | "drop"]> {
  const out: Array<[number, number, number | "drop"]> = [];
  const step = (stepDegrees * Math.PI) / 180;
  points.forEach((P, i) => {
    let rho = P[2] || 0;
    const flag = P[3] || 0;
    if (i === 0 || i === points.length - 1 || rho <= 0) {
      out.push([P[0], P[1], flag]);
      return;
    }
    const A = points[i - 1];
    const B = points[i + 1];
    const l1 = Math.hypot(P[0] - A[0], P[1] - A[1]);
    const l2 = Math.hypot(B[0] - P[0], B[1] - P[1]);
    const d1 = [(P[0] - A[0]) / l1, (P[1] - A[1]) / l1];
    const d2 = [(B[0] - P[0]) / l2, (B[1] - P[1]) / l2];
    const cross = d1[0] * d2[1] - d1[1] * d2[0];
    const turn = Math.atan2(Math.abs(cross), d1[0] * d2[0] + d1[1] * d2[1]);
    if (turn < 1e-4) {
      out.push([P[0], P[1], flag]);
      return;
    }
    let t = rho * Math.tan(turn / 2);
    const tmax = 0.5 * Math.min(l1, l2);
    if (t > tmax) {
      t = tmax;
      rho = t / Math.tan(turn / 2);
    }
    const sign = cross > 0 ? 1 : -1;
    const sx = P[0] - d1[0] * t;
    const sy = P[1] - d1[1] * t;
    const cx = sx - d1[1] * sign * rho;
    const cy = sy + d1[0] * sign * rho;
    const a0 = Math.atan2(sy - cy, sx - cx);
    const steps = Math.max(2, Math.ceil(turn / step));
    for (let k = 0; k <= steps; k++) {
      const angle = a0 + (sign * turn * k) / steps;
      out.push([cx + rho * Math.cos(angle), cy + rho * Math.sin(angle), k === 0 ? flag : 0]);
    }
  });
  if (out.length && out[out.length - 1][2] === "drop") out.pop();
  return out;
}

/** The cup's profile, base centre to lid rim. */
export function buildProfile(): { points: ProfilePoint[]; lidRadius: number } {
  const wall = (h: number) => 0.296 + 0.1266 * h; // one straight taper from base to lid
  const SB = 0.21; // sleeve bottom
  const ST = 0.592; // sleeve top
  const PROUD = 0.01; // the sleeve stands this far off the wall
  const BEVEL = 0.056; // its edges ease over this height
  const SR = 0.12;
  const LEAN = 0.3217; // the flange side leans in this much per unit of height
  const FB = 0.41 + LEAN * (0.895 - 0.8225); // where the flange side meets its underside

  const corners: Corner[] = [
    [0, 0, 0],
    [wall(0), 0, 0.06], // base: flat underside, generous rounded corner
    // sleeve: eased in and out, so the outline flows from wall to sleeve in one swell; the rings round the
    // cup sit on the middle of each easing
    [wall(SB), SB, SR],
    [wall(SB + BEVEL / 2) + PROUD / 2, SB + BEVEL / 2, 0, W_RING],
    [wall(SB + BEVEL) + PROUD, SB + BEVEL, SR],
    [wall(ST) + PROUD, ST, SR],
    [wall(ST + BEVEL / 2) + PROUD / 2, ST + BEVEL / 2, 0, W_RING],
    [wall(ST + BEVEL), ST + BEVEL, SR],
    [wall(0.8225), 0.8225, 0], // top of the wall, under the lid
    // lid: flange leaning in towards the top, then the collar, then the rim (-1 marks where the lid starts)
    [FB, 0.8225, 0.02, -1],
    [0.41, 0.895, 0.012], // outer top edge of the flange
    [0.388, 0.903, 0.012], // where the flange meets the collar
    [0.364, 1.0, 0.02], // lid rim
    [0.3, 1.0, 0, "drop"],
  ];
  const rounded = roundPoly(corners, 6);
  const lidRadius = rounded[rounded.length - 1][0];
  const points = rounded.map(([r, h, flag]) => [r, h * HEIGHT_SCALE, typeof flag === "number" ? flag : 0] as ProfilePoint);
  return { points, lidRadius };
}

/**
 * Where the cup lands on screen with a camera CAMERA_DISTANCE away, looking down by PITCH at half the
 * cup's height: the projected bounds (in cup units at the target plane) and their vertical middle.
 */
export function projectedBounds(points: ProfilePoint[]) {
  const cosP = Math.cos(PITCH);
  const sinP = Math.sin(PITCH);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [r, h] of points) {
    for (let k = 0; k < 24; k++) {
      const phi = (k / 24) * TAU;
      const x = r * Math.sin(phi);
      const z = r * Math.cos(phi);
      const y2 = h * cosP - z * sinP;
      const z2 = h * sinP + z * cosP;
      const s = CAMERA_DISTANCE / (CAMERA_DISTANCE - z2);
      const X = x * s;
      const Y = -(y2 - 0.5 * cosP) * s; // screen-down
      minX = Math.min(minX, X);
      maxX = Math.max(maxX, X);
      minY = Math.min(minY, Y);
      maxY = Math.max(maxY, Y);
    }
  }
  return { width: maxX - minX, height: maxY - minY, middle: (minY + maxY) / 2 };
}
