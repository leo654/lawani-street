"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three/webgpu";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildCupModel, CUP_SPEC } from "./cup-geometry";
import styles from "./CupLab.module.css";

type ViewName = "threeQuarter" | "front" | "side" | "top" | "lid" | "base";
type Camera = THREE.PerspectiveCamera | THREE.OrthographicCamera;

const VIEW_LIST: Array<{ id: ViewName; label: string }> = [
  { id: "threeQuarter", label: "3/4 VIEW" },
  { id: "front", label: "FRONT" },
  { id: "side", label: "SIDE" },
  { id: "top", label: "TOP" },
  { id: "lid", label: "LID DETAIL" },
  { id: "base", label: "BASE DETAIL" },
];

function makeStudioEnvironment() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable for studio environment");
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#c9c5bd");
  gradient.addColorStop(0.35, "#f0ece3");
  gradient.addColorStop(0.62, "#aaa79f");
  gradient.addColorStop(1, "#77756f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(255,255,255,.94)";
  ctx.fillRect(95, 95, 170, 66);
  ctx.fillRect(620, 72, 210, 92);
  ctx.fillRect(420, 255, 76, 18);
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

async function createViewer(host: HTMLDivElement, initialView: ViewName) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d5d2ca");
  scene.environmentIntensity = 0.34;

  const renderer = new THREE.WebGPURenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  await renderer.init();
  if (!host.isConnected) {
    renderer.dispose();
    throw new Error("Cup viewer was removed before the renderer finished starting");
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute("aria-label", "Interactive 3D view of a 12 ounce disposable hot coffee cup");
  renderer.domElement.className = styles.canvas;
  host.appendChild(renderer.domElement);

  const environment = makeStudioEnvironment();
  scene.environment = environment;

  const key = new THREE.DirectionalLight(0xfff2dc, 2.8);
  key.position.set(-4.5, 8.4, 6.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -1;
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 5;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xd9e5ef, 1.05);
  fill.position.set(5.5, 5.2, 1.8);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.75);
  rim.position.set(1.5, 6.4, -5.6);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xf7f2e7, 0x706a60, 0.68));

  const ground = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(10, 0),
        new THREE.Vector2(14, 0.04),
        new THREE.Vector2(16, 0.35),
        new THREE.Vector2(17.2, 1.3),
        new THREE.Vector2(18, 3.2),
        new THREE.Vector2(18, 10),
        new THREE.Vector2(18, 24),
      ],
      96,
    ),
    new THREE.MeshStandardMaterial({ color: "#d5d2ca", roughness: 0.96, metalness: 0, side: THREE.DoubleSide }),
  );
  ground.name = "Continuous studio cyclorama";
  ground.receiveShadow = true;
  scene.add(ground);

  const cup = buildCupModel();
  cup.group.position.y = 0;
  cup.group.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  scene.add(cup.group);

  let camera!: Camera;
  let controls: OrbitControls | null = null;
  let frustumHeight = 5.55;

  const configureCamera = (view: ViewName): Camera => {
    const aspect = Math.max(0.25, host.clientWidth / Math.max(1, host.clientHeight));
    const bodyTarget = new THREE.Vector3(0, CUP_SPEC.bodyHeight * 0.53, 0);
    const camera = view === "threeQuarter" || view === "lid" || view === "base"
      ? new THREE.PerspectiveCamera(view === "threeQuarter" ? 31 : 39, aspect, 0.05, 80)
      : new THREE.OrthographicCamera(-1, 1, 1, -1, 0.05, 80);

    let target = bodyTarget;
    let position = new THREE.Vector3(7.6, 6.1, 9.3);
    frustumHeight = 5.55;
    camera.up.set(0, 1, 0);

    if (view === "front") position = new THREE.Vector3(0, bodyTarget.y, 15);
    if (view === "side") position = new THREE.Vector3(15, bodyTarget.y, 0);
    if (view === "top") {
      target = new THREE.Vector3(0, CUP_SPEC.bodyHeight + CUP_SPEC.lidHeight - 0.04, 0);
      position = new THREE.Vector3(0, target.y + 12, 0);
      camera.up.set(0, 0, -1);
      frustumHeight = 4.15;
    }
    if (view === "lid") {
      target = new THREE.Vector3(0, CUP_SPEC.bodyHeight + CUP_SPEC.lidHeight - 0.1, 0);
      position = new THREE.Vector3(4.3, target.y + 2.2, 6.3);
      frustumHeight = 2.65;
    }
    if (view === "base") {
      target = new THREE.Vector3(0, 0.03, 0);
      position = new THREE.Vector3(2.3, -1.8, 4.2);
      camera.up.set(0, 0, 1);
      frustumHeight = 2.25;
    }

    camera.position.copy(position);
    camera.lookAt(target);
    if (camera instanceof THREE.OrthographicCamera) {
      const half = frustumHeight / 2;
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
    }
    camera.updateProjectionMatrix();
    return camera;
  };

  const setView = (view: ViewName) => {
    controls?.dispose();
    ground.visible = view !== "base";
    camera = configureCamera(view);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = true;
    controls.minDistance = view === "lid" || view === "base" ? 1.25 : 3.1;
    controls.maxDistance = 22;
    controls.target.set(0, CUP_SPEC.bodyHeight * 0.53, 0);
    if (view === "top") controls.target.set(0, CUP_SPEC.bodyHeight + CUP_SPEC.lidHeight - 0.04, 0);
    if (view === "lid") controls.target.set(0, CUP_SPEC.bodyHeight + CUP_SPEC.lidHeight - 0.1, 0);
    if (view === "base") controls.target.set(0, 0.03, 0);
    controls.update();
  };

  setView(initialView);
  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.aspect = width / height;
    } else {
      const half = frustumHeight / 2;
      const aspect = width / height;
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
    }
    camera.updateProjectionMatrix();
  };

  const render = () => {
    controls?.update();
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(render);
  const observer = new ResizeObserver(resize);
  observer.observe(host);

  return {
    report: cup.report,
    setView,
    async savePng() {
      controls?.update();
      renderer.render(scene, camera);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const blob = await new Promise<Blob>((resolve, reject) => {
        renderer.domElement.toBlob((result) => (result ? resolve(result) : reject(new Error("PNG export failed"))), "image/png");
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "12-oz-cup-study.png";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    dispose() {
      observer.disconnect();
      renderer.setAnimationLoop(null);
      controls?.dispose();
      cup.dispose();
      ground.geometry.dispose();
      (ground.material as THREE.Material).dispose();
      environment.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

type Viewer = Awaited<ReturnType<typeof createViewer>>;

export default function CupLab() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const [activeView, setActiveView] = useState<ViewName>("threeQuarter");
  const [qualityOpen, setQualityOpen] = useState(false);
  const [viewerError, setViewerError] = useState("");
  const [exportStatus, setExportStatus] = useState("SAVE PNG");
  const [report, setReport] = useState<ReturnType<typeof buildCupModel>["report"] | null>(null);

  useEffect(() => {
    const host = viewportRef.current;
    if (!host) return;
    let disposed = false;
    let viewer: Viewer | null = null;
    void createViewer(host, "threeQuarter")
      .then((created) => {
        if (disposed) {
          created.dispose();
          return;
        }
        viewer = created;
        viewerRef.current = created;
        setReport(created.report);
      })
      .catch((error: unknown) => {
        if (!disposed) setViewerError(error instanceof Error ? error.message : "The 3D viewer could not start.");
      });
    return () => {
      disposed = true;
      viewer?.dispose();
      viewerRef.current = null;
    };
  }, []);

  const chooseView = (view: ViewName) => {
    setActiveView(view);
    viewerRef.current?.setView(view);
  };

  const saveImage = async () => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    try {
      await viewer.savePng();
      setExportStatus("PNG SAVED");
      window.setTimeout(() => setExportStatus("SAVE PNG"), 2200);
    } catch {
      setExportStatus("EXPORT FAILED");
      window.setTimeout(() => setExportStatus("SAVE PNG"), 2500);
    }
  };

  return (
    <main id="main-content" className={styles.lab}>
      <header className={styles.topbar}>
        <Link className={styles.back} href="/" prefetch={false}>← <span>BACK TO SITE</span></Link>
        <span className={styles.topbarMark}>LL—OBJECT STUDY / 01</span>
        <span className={styles.status}><i /> LIVE 3D MODEL</span>
        <button className={styles.exportButton} type="button" onClick={saveImage} disabled={!report} aria-live="polite">{exportStatus} ↗</button>
      </header>

      <section className={styles.workspace} aria-labelledby="study-title">
        <aside className={styles.sidebar}>
          <p className={styles.eyebrow}>PRECISION CUP STUDY&nbsp; / &nbsp;12 OZ</p>
          <h1 id="study-title">HOT CUP<br />RECONSTRUCTION</h1>
          <p className={styles.intro}>A dimension-led disposable coffee cup proxy, built as separate paper, sleeve, and snap-lid components.</p>

          <div className={styles.specBlock}>
            <div className={styles.blockHead}><span>REFERENCE SPEC</span><span>01</span></div>
            <dl className={styles.specList}>
              <div><dt>BODY HEIGHT</dt><dd>4.40 IN · 111.8 MM</dd></div>
              <div><dt>TOP DIAMETER</dt><dd>3.50 IN · 88.9 MM</dd></div>
              <div><dt>BASE DIAMETER</dt><dd>2.30 IN · 58.4 MM</dd></div>
              <div><dt>PRACTICAL FILL</dt><dd>12 OZ · 355 ML</dd></div>
            </dl>
            <p className={styles.sourceNote}>Verified against a 12 oz Solo paper hot cup specification. This is a dimensional proxy, not a Starbucks manufacturer drawing.</p>
          </div>

          <button className={styles.qaToggle} type="button" onClick={() => setQualityOpen((open) => !open)} aria-expanded={qualityOpen}>
            <span>DIMENSIONS &amp; QA</span><span>{qualityOpen ? "−" : "+"}</span>
          </button>
          {qualityOpen && (
            <div className={styles.qaPanel}>
              <h2>ESTIMATED DETAIL</h2>
              <p>Wall 0.012 in · base 0.018 in · lid 0.36 in · lid diameter 3.66 in · sip slot 0.43 × 0.105 in.</p>
              <h2>GEOMETRY CHECK</h2>
              <ul>
                <li><span>FINITE MESH DATA</span><b>{report?.geometry.finiteMeshData ? "PASS" : "…"}</b></li>
                <li><span>OVERALL HEIGHT</span><b>{report?.geometry.lidAndBodyBoundsMatch ? "PASS" : "…"}</b></li>
                <li><span>SHELL DIAMETERS</span><b>{report?.geometry.topInterfaceMatches ? "PASS" : "…"}</b></li>
                <li><span>WALL THICKNESS</span><b>{report?.geometry.paperWallProfileMatches ? "PASS" : "…"}</b></li>
                <li><span>LID OVERHANG</span><b>{report?.geometry.lidOverhangMatches ? "PASS" : "…"}</b></li>
                <li><span>MOLDED OPENINGS</span><b>{report?.geometry.moldedOpeningWalls ? "PASS" : "…"}</b></li>
                <li><span>VERTEX COUNT</span><b>{report?.geometry.vertices.toLocaleString() ?? "…"}</b></li>
              </ul>
              <a href="https://fergusonprod.a.bigcontent.io/v1/static/7005443_6036951_specification" target="_blank" rel="noreferrer">OPEN DIMENSION SOURCE ↗</a>
            </div>
          )}

          <div className={styles.sidebarFoot}>
            <span>UNBRANDED STUDY</span>
            <span>R0.1 / 2026</span>
          </div>
        </aside>

        <div className={styles.stageColumn}>
          <div ref={viewportRef} className={styles.viewport}>
            {viewerError && <p className={styles.error}>{viewerError}</p>}
            <div className={styles.renderBadge}><span>12 OZ</span><i /> DIMENSIONAL PROXY</div>
            <div className={styles.hint}>DRAG TO ORBIT&nbsp; · &nbsp;SCROLL TO ZOOM</div>
          </div>
          <div className={styles.controls}>
            <div className={styles.viewLabel}>INSPECTION VIEW</div>
            <nav className={styles.viewNav} aria-label="Cup camera views">
              {VIEW_LIST.map((view) => (
                <button key={view.id} type="button" className={activeView === view.id ? styles.selected : ""} onClick={() => chooseView(view.id)} aria-pressed={activeView === view.id}>
                  {view.label}
                </button>
              ))}
            </nav>
            <div className={styles.renderInfo}>
              {report ? `${report.geometry.widthIn} × ${report.geometry.heightIn} × ${report.geometry.depthIn} IN · ${report.geometry.vertices.toLocaleString()} VERTICES` : "BUILDING MODEL…"}
            </div>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>12 OZ DISPOSABLE HOT CUP / GEOMETRY PROXY</span>
        <span>MEASURED CUP SHELL · ESTIMATED LID &amp; MATERIAL DETAILS</span>
      </footer>
    </main>
  );
}
