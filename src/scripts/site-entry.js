/*
 * TEMPORARY: the drawn line-art cup, until the 3D cup (src/three/Cup.tsx) is signed off and replaces
 * it. Everything else now runs from src/motion and src/three.
 */
let cups = null;

/** Starts the cup on the page in view, and lets go of one left behind (called after each page change). */
export async function initialize() {
  // `?cup=3d` shows the React Three Fiber cup instead (src/three/Cup.tsx), for comparison.
  const cup3d = new URLSearchParams(location.search).get("cup") === "3d";
  const wanted = !cup3d && Boolean(document.querySelector("main[data-page~='home-index'] [data-cup-3d]"));
  if (!wanted && !cups) return;
  try {
    cups ??= import("./components/cup-3d.js");
    const { initCups } = await cups;
    initCups(wanted ? document : document.createDocumentFragment());
  } catch (error) {
    console.warn("Cup 3D failed to load:", error);
  }
}
