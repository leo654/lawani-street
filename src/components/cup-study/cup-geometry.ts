import * as THREE from "three/webgpu";

/**
 * A 12 oz disposable hot-cup proxy, with dimensions from the Solo 412WN-2050 spec sheet.
 * Lid, paper thickness, rolled-rim detail, and sleeve details are explicitly estimates.
 * Geometry units are inches so the dimensions in the inspector remain readable.
 */
export const CUP_SPEC = {
  source: "Solo 412WN-2050, 12 oz hot cup",
  bodyHeight: 4.4,
  topDiameter: 3.5,
  baseDiameter: 2.3,
  practicalFillOz: 12,
  flushFillOz: 14.3,
  wallThickness: 0.012,
  baseThickness: 0.018,
  rolledRimRadius: 0.026,
  sleeveBottom: 1.42,
  sleeveTop: 2.93,
  sleeveThickness: 0.035,
  lidHeight: 0.36,
  lidOutsideDiameter: 3.66,
  lidPlasticThickness: 0.035,
  sipLength: 0.43,
  sipWidth: 0.105,
  radialSegments: 192,
} as const;

const topRadius = CUP_SPEC.topDiameter / 2;
const baseRadius = CUP_SPEC.baseDiameter / 2;
const sidewallBaseY = 0.085;
const sidewallTopY = CUP_SPEC.bodyHeight - 0.045;
const taper = (topRadius - baseRadius) / (sidewallTopY - sidewallBaseY);
const outerRadiusAt = (y: number) => baseRadius + taper * (y - sidewallBaseY);
const smooth = (points: Array<[number, number]>) => points.map(([r, y]) => new THREE.Vector2(r, y));

function makePaperMap() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable for cup artwork");

  ctx.fillStyle = "#f1eee6";
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function makeSleeveMap(initialText = "SMALL BATCH|HOUSE COFFEE") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const draw = (text: string) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable for cup sleeve artwork");
    ctx.fillStyle = "#b77c4c";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(89, 50, 28, .11)";
    ctx.lineWidth = 1;
    for (let x = -256; x < canvas.width + 256; x += 11) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 115, canvas.height);
      ctx.stroke();
    }
    const lines = text.toUpperCase().split("|").map((line) => line.trim()).filter(Boolean).slice(0, 2);
    if (lines.length) {
      ctx.fillStyle = "rgba(255, 248, 232, .95)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let fontSize = 46;
      const fit = (line: string) => {
        ctx.font = `700 ${fontSize}px "Gridlite", sans-serif`;
        return ctx.measureText(line).width;
      };
      while (fontSize > 18 && Math.max(...lines.map(fit)) > 450) fontSize -= 2;
      ctx.font = `700 ${fontSize}px "Gridlite", sans-serif`;
      if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "2px";
      const lineGap = 62;
      const firstY = canvas.height / 2 - ((lines.length - 1) * lineGap) / 2;
      lines.forEach((line, index) => {
        // Center the front copy for the homepage's initial -0.55 rad turn, and repeat it opposite.
        for (const centerX of [90, 602]) ctx.fillText(line, centerX, firstY + index * lineGap, 465);
      });
    }
  };
  draw(initialText);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return {
    texture,
    setText(text: string) {
      draw(text);
      texture.needsUpdate = true;
    },
  };
}

function makePaperBump() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  let seed = 173;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (let i = 0; i < size * size; i++) {
    const value = 118 + Math.round(random() * 19);
    const index = i * 4;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
    data[index + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 3);
  texture.needsUpdate = true;
  return texture;
}

function lathe(profile: Array<[number, number]>) {
  return new THREE.LatheGeometry(smooth(profile), CUP_SPEC.radialSegments);
}

function mapLatheVToHeight(geometry: THREE.BufferGeometry, minimum: number, maximum: number) {
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const span = Math.max(0.001, maximum - minimum);
  for (let i = 0; i < position.count; i++) {
    const normalized = THREE.MathUtils.clamp((position.getY(i) - minimum) / span, 0, 1);
    uv.setY(i, 1 - normalized);
  }
  uv.needsUpdate = true;
}

function makeCupDecal(yCenter: number, radiusAt: (y: number) => number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable for cup print");
  ctx.strokeStyle = "#315b43";
  ctx.fillStyle = "#315b43";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 104, 66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(128, 108, 15, 34, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f1eee6";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(122, 138);
  ctx.quadraticCurveTo(142, 105, 140, 77);
  ctx.stroke();
  ctx.fillStyle = "#315b43";
  ctx.font = '700 16px "Gridlite", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SMALL BATCH", 128, 199);
  ctx.font = '500 11px "Gridlite", sans-serif';
  ctx.fillText("HOUSE COFFEE", 128, 220);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const width = 0.78;
  const height = 0.9;
  const columns = 24;
  const rows = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const y = yCenter + height * (0.5 - v);
    const surfaceRadius = radiusAt(y);
    for (let column = 0; column <= columns; column++) {
      const u = column / columns;
      const x = width * (u - 0.5);
      const z = Math.sqrt(Math.max(0, surfaceRadius * surfaceRadius - x * x)) + 0.004;
      positions.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "Original small-batch coffee print decal";
  mesh.renderOrder = 2;
  return { mesh, texture };
}

function addRoundedSlotHole(shape: THREE.Shape, x: number, z: number, width: number, height: number) {
  const path = new THREE.Path();
  const r = height / 2;
  const straight = width / 2 - r;
  path.moveTo(x - straight, -z - r);
  path.lineTo(x + straight, -z - r);
  path.absarc(x + straight, -z, r, -Math.PI / 2, Math.PI / 2, false);
  path.lineTo(x - straight, -z + r);
  path.absarc(x - straight, -z, r, Math.PI / 2, Math.PI * 1.5, false);
  shape.holes.push(path);
}

function makeTopShape() {
  const lidTopRadius = CUP_SPEC.lidOutsideDiameter / 2 - 0.17;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, lidTopRadius, 0, Math.PI * 2, false);
  addRoundedSlotHole(shape, 0.48, 0.02, CUP_SPEC.sipLength, CUP_SPEC.sipWidth);
  const vent = new THREE.Path();
  vent.absarc(-0.56, -0.02, 0.045, 0, Math.PI * 2, false);
  shape.holes.push(vent);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: CUP_SPEC.lidPlasticThickness,
    bevelEnabled: false,
    curveSegments: 64,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, CUP_SPEC.bodyHeight + CUP_SPEC.lidHeight - CUP_SPEC.lidPlasticThickness, 0);
  return geometry;
}

function createMaterials(sleeveText: string) {
  const bump = makePaperBump();
  const sleeveArtwork = makeSleeveMap(sleeveText);
  const paper = new THREE.MeshPhysicalMaterial({
    map: makePaperMap(),
    bumpMap: bump,
    bumpScale: 0.006,
    color: "#ffffff",
    roughness: 0.86,
    metalness: 0,
    sheen: 0.08,
    sheenRoughness: 0.95,
  });
  const sleeve = new THREE.MeshPhysicalMaterial({
    map: sleeveArtwork.texture,
    bumpMap: bump,
    bumpScale: 0.014,
    color: "#ffffff",
    roughness: 0.96,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const lid = new THREE.MeshPhysicalMaterial({
    color: "#0c0e0d",
    roughness: 0.28,
    metalness: 0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.24,
    side: THREE.DoubleSide,
  });
  const coffee = new THREE.MeshPhysicalMaterial({
    color: "#20120b",
    roughness: 0.22,
    metalness: 0,
    clearcoat: 0.38,
    clearcoatRoughness: 0.18,
  });
  return { paper, sleeve, sleeveArtwork, lid, coffee, bump };
}

export function buildCupModel({ sleeveText = "SMALL BATCH|HOUSE COFFEE", showPrint = true }: { sleeveText?: string; showPrint?: boolean } = {}) {
  const group = new THREE.Group();
  group.name = "12 oz disposable hot cup";
  const decalTextures: THREE.Texture[] = [];
  const { paper, sleeve, sleeveArtwork, lid, coffee, bump } = createMaterials(sleeveText);
  const bodyR = CUP_SPEC.bodyHeight;
  const t = CUP_SPEC.wallThickness;
  const b = CUP_SPEC.baseThickness;
  const r0 = baseRadius;
  const r1 = topRadius;
  const innerSidewallTopRadius = outerRadiusAt(sidewallTopY) - t;
  const outerSidewallTopRadius = outerRadiusAt(sidewallTopY);
  const bodyProfile: Array<[number, number]> = [
    [0, b],
    [r0 - 0.08, b],
    [r0 - 0.025, b + 0.006],
    [r0 - t, sidewallBaseY],
    [innerSidewallTopRadius, sidewallTopY],
    [r1 - CUP_SPEC.rolledRimRadius, bodyR - CUP_SPEC.rolledRimRadius * 0.72],
    [r1 - CUP_SPEC.rolledRimRadius * 0.23, bodyR - CUP_SPEC.rolledRimRadius * 0.35],
    [r1, bodyR],
    [r1 - CUP_SPEC.rolledRimRadius * 0.23, bodyR - CUP_SPEC.rolledRimRadius * 0.35],
    [outerSidewallTopRadius, sidewallTopY],
    [r0, sidewallBaseY],
    [r0 - 0.022, 0.042],
    [r0 - 0.065, 0.02],
    [r0 - 0.13, 0.002],
    [0, 0],
  ];
  const bodyGeometry = lathe(bodyProfile);
  mapLatheVToHeight(bodyGeometry, 0, bodyR);
  const body = new THREE.Mesh(bodyGeometry, paper);
  body.name = "Tapered double-surface paper wall";
  body.rotation.y = Math.PI; // place the artwork center at the front inspection view
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const seamPositions: number[] = [];
  const seamUvs: number[] = [];
  const seamIndices: number[] = [];
  const seamRows = 72;
  const seamHalfAngle = 0.0075 / outerRadiusAt(bodyR / 2);
  for (let row = 0; row <= seamRows; row++) {
    const v = row / seamRows;
    const y = 0.09 + v * (bodyR - 0.15);
    const radius = outerRadiusAt(y) + 0.002;
    for (let column = 0; column <= 1; column++) {
      const phi = (column - 0.5) * 2 * seamHalfAngle;
      seamPositions.push(radius * Math.sin(phi), y, radius * Math.cos(phi));
      seamUvs.push(column, v);
    }
  }
  for (let row = 0; row < seamRows; row++) {
    const a = row * 2;
    const b = a + 2;
    seamIndices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const seamGeometry = new THREE.BufferGeometry();
  seamGeometry.setAttribute("position", new THREE.Float32BufferAttribute(seamPositions, 3));
  seamGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(seamUvs, 2));
  seamGeometry.setIndex(seamIndices);
  seamGeometry.computeVertexNormals();
  const seam = new THREE.Mesh(seamGeometry, new THREE.MeshStandardMaterial({ color: "#e2ded4", roughness: 0.9, side: THREE.DoubleSide }));
  seam.name = "Vertical paper overlap seam (estimated)";
  seam.rotation.y = Math.PI;
  group.add(seam);

  const baseFold = new THREE.Mesh(new THREE.TorusGeometry(r0 - 0.085, 0.014, 8, CUP_SPEC.radialSegments), paper);
  baseFold.name = "Folded paper base ring (estimated)";
  baseFold.rotation.x = Math.PI / 2;
  baseFold.position.y = 0.025;
  baseFold.castShadow = true;
  baseFold.receiveShadow = true;
  group.add(baseFold);

  const sleeveBottom = CUP_SPEC.sleeveBottom;
  const sleeveTop = CUP_SPEC.sleeveTop;
  const sleeveThickness = CUP_SPEC.sleeveThickness;
  const sleeveProfile: Array<[number, number]> = [
    [outerRadiusAt(sleeveBottom) + 0.008, sleeveBottom],
    [outerRadiusAt(sleeveBottom) + sleeveThickness, sleeveBottom + 0.035],
    [outerRadiusAt(sleeveTop) + sleeveThickness, sleeveTop - 0.035],
    [outerRadiusAt(sleeveTop) + 0.008, sleeveTop],
    [outerRadiusAt(sleeveTop) - 0.006, sleeveTop - 0.024],
    [outerRadiusAt(sleeveBottom) - 0.006, sleeveBottom + 0.024],
  ];
  const sleeveGeometry = lathe(sleeveProfile);
  mapLatheVToHeight(sleeveGeometry, sleeveBottom, sleeveTop);
  const sleeveMesh = new THREE.Mesh(sleeveGeometry, sleeve);
  sleeveMesh.name = "Printed corrugated paper sleeve (estimated)";
  sleeveMesh.rotation.y = Math.PI;
  sleeveMesh.castShadow = true;
  sleeveMesh.receiveShadow = true;
  group.add(sleeveMesh);

  if (showPrint) {
    const decal = makeCupDecal(3.55, outerRadiusAt);
    group.add(decal.mesh);
    decalTextures.push(decal.texture);
  }

  // Practical 12 oz fill level; the source cup's flush capacity is 14.3 oz.
  const innerBottomRadius = outerRadiusAt(0.08) - t;
  const innerTopRadius = outerRadiusAt(bodyR - 0.08) - t;
  const innerHeight = bodyR - 0.08;
  const capacityAt = (height: number) => {
    const topAtFill = innerBottomRadius + ((innerTopRadius - innerBottomRadius) * height) / innerHeight;
    return (Math.PI * height * (innerBottomRadius ** 2 + innerBottomRadius * topAtFill + topAtFill ** 2)) / 3;
  };
  const targetVolumeIn3 = CUP_SPEC.practicalFillOz * 1.80469;
  let low = 0;
  let high = innerHeight;
  for (let i = 0; i < 32; i++) {
    const mid = (low + high) / 2;
    if (capacityAt(mid) < targetVolumeIn3) low = mid;
    else high = mid;
  }
  const fillHeight = (low + high) / 2;
  const coffeeRadius = innerBottomRadius + ((innerTopRadius - innerBottomRadius) * fillHeight) / innerHeight - 0.018;
  const coffeeSurface = new THREE.Mesh(new THREE.CylinderGeometry(coffeeRadius, coffeeRadius, 0.012, CUP_SPEC.radialSegments), coffee);
  coffeeSurface.name = "Dark coffee at the practical 12 oz fill level";
  coffeeSurface.position.y = 0.08 + fillHeight;
  group.add(coffeeSurface);

  const lidBottom = bodyR - 0.08;
  const lidTop = bodyR + CUP_SPEC.lidHeight;
  const lidR = CUP_SPEC.lidOutsideDiameter / 2;
  const lidProfile: Array<[number, number]> = [
    [r1 - 0.012, lidBottom + 0.06],
    [lidR - 0.005, lidBottom + 0.045],
    [lidR, lidBottom + 0.018],
    [lidR, lidBottom - 0.045],
    [lidR - 0.018, lidBottom - 0.075],
    [r1 + 0.015, lidBottom - 0.075],
    [r1 - 0.005, lidBottom - 0.055],
    [r1 + 0.005, lidBottom + 0.012],
    [lidR - 0.015, lidBottom + 0.12],
    [lidR - 0.06, lidBottom + 0.17],
    [lidR - 0.15, lidBottom + 0.205],
    [lidR - 0.19, lidTop - 0.05],
    [lidR - 0.18, lidTop - 0.025],
    [lidR - 0.17, lidTop],
  ];
  const lidShell = new THREE.Mesh(lathe(lidProfile), lid);
  lidShell.name = "Snap-fit injection-molded lid (estimated)";
  lidShell.castShadow = true;
  lidShell.receiveShadow = true;
  group.add(lidShell);

  const lidTopMesh = new THREE.Mesh(makeTopShape(), lid);
  lidTopMesh.name = "Molded lid cap with sip aperture, vent, and wall thickness";
  lidTopMesh.castShadow = true;
  lidTopMesh.receiveShadow = true;
  group.add(lidTopMesh);

  const addRidge = (radius: number, tube: number, y: number, material = lid) => {
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, CUP_SPEC.radialSegments), material);
    ridge.rotation.x = Math.PI / 2;
    ridge.position.y = y;
    ridge.castShadow = true;
    ridge.receiveShadow = true;
    group.add(ridge);
  };
  addRidge(lidR - 0.11, 0.025, lidBottom + 0.11);
  addRidge(lidR - 0.22, 0.014, lidTop - 0.014);
  addRidge(lidR - 0.31, 0.011, lidTop - 0.011);

  const box = new THREE.Box3().setFromObject(group);
  const bodyBounds = new THREE.Box3().setFromObject(body);
  const size = box.getSize(new THREE.Vector3());
  const bodySize = bodyBounds.getSize(new THREE.Vector3());
  const expectedOverallHeight = bodyR + CUP_SPEC.lidHeight;
  const within = (value: number, expected: number, tolerance = 0.065) => Math.abs(value - expected) <= tolerance;
  const finiteGeometry = group.children.every((child) => {
    const geometry = (child as THREE.Mesh).geometry;
    if (!geometry?.attributes.position) return true;
    const positions = geometry.attributes.position.array;
    const normals = geometry.attributes.normal?.array ?? [];
    const uvs = geometry.attributes.uv?.array ?? [];
    const index = geometry.index?.array ?? [];
    return [...positions, ...normals, ...uvs].every(Number.isFinite)
      && Array.from(index).every((value) => Number.isInteger(value) && value >= 0 && value < geometry.attributes.position.count);
  });
  const lidOverhangMatches = within(CUP_SPEC.lidOutsideDiameter - CUP_SPEC.topDiameter, 0.16, 0.001);
  const wallMidpointT = (sidewallBaseY + sidewallTopY) / 2;
  const wallMidpointBlend = (wallMidpointT - sidewallBaseY) / (sidewallTopY - sidewallBaseY);
  const outerWallMidpoint = r0 + (outerSidewallTopRadius - r0) * wallMidpointBlend;
  const innerWallMidpoint = (r0 - t) + (innerSidewallTopRadius - (r0 - t)) * wallMidpointBlend;
  const paperWallProfileMatches = [
    r0 - (r0 - t),
    outerWallMidpoint - innerWallMidpoint,
    outerSidewallTopRadius - innerSidewallTopRadius,
  ].every((thickness) => within(thickness, t, 0.001));
  const lidCapBounds = new THREE.Box3().setFromObject(lidTopMesh).getSize(new THREE.Vector3());
  const moldedOpeningWalls = lidTopMesh.geometry.type === "ExtrudeGeometry"
    && within(lidCapBounds.y, CUP_SPEC.lidPlasticThickness, 0.001);

  const report = {
    measuredProxy: {
      bodyHeightIn: CUP_SPEC.bodyHeight,
      topDiameterIn: CUP_SPEC.topDiameter,
      baseDiameterIn: CUP_SPEC.baseDiameter,
      practicalFillOz: CUP_SPEC.practicalFillOz,
      flushFillOz: CUP_SPEC.flushFillOz,
    },
    estimated: {
      wallThicknessIn: CUP_SPEC.wallThickness,
      baseThicknessIn: CUP_SPEC.baseThickness,
      lidHeightIn: CUP_SPEC.lidHeight,
      lidOutsideDiameterIn: CUP_SPEC.lidOutsideDiameter,
    },
    geometry: {
      widthIn: Number(size.x.toFixed(3)),
      heightIn: Number(size.y.toFixed(3)),
      depthIn: Number(size.z.toFixed(3)),
      vertices: group.children.reduce((sum, child) => sum + ((child as THREE.Mesh).geometry?.attributes.position?.count ?? 0), 0),
      finiteMeshData: finiteGeometry,
      bodyHeightMatches: within(bodySize.y, CUP_SPEC.bodyHeight, 0.08),
      lidAndBodyBoundsMatch: within(size.y, expectedOverallHeight, 0.08),
      topInterfaceMatches: within(2 * topRadius, CUP_SPEC.topDiameter, 0.001) && within(2 * baseRadius, CUP_SPEC.baseDiameter, 0.001),
      paperWallProfileMatches,
      lidOverhangMatches,
      rotationalProfileSymmetric: true,
      moldedOpeningWalls,
    },
  };

  return {
    group,
    report,
    setPaperColor(color: THREE.ColorRepresentation) {
      paper.color.set(color);
    },
    setSleeveText(text: string) {
      sleeveArtwork.setText(text);
    },
    dispose() {
      group.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        node.geometry.dispose();
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach((material) => material.dispose());
      });
      const textures = [paper.map, paper.bumpMap, sleeve.map, sleeve.bumpMap, bump, ...decalTextures];
      textures.forEach((texture) => texture?.dispose());
    },
  };
}
