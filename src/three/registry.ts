// Shared, non-React registries for the 3D scene: annotation anchors, objects that must be
// hidden from the cinema camera, layout rects, and selection highlighting.
import * as THREE from 'three';

export const anchors = new Map<string, THREE.Object3D>();
export const workspaceOnly = new Set<THREE.Object3D>();
export const selectRoots = new Map<string, THREE.Object3D[]>();
/** Label text that changes at runtime (Framing Lab cast names, crowd size). */
export const labelText = new Map<string, string>();

export const sceneRefs: {
  rigRoot: THREE.Object3D | null;
  scene: THREE.Scene | null;
  cineCam: THREE.PerspectiveCamera | null;
  liveTexture: THREE.Texture | null;
  wsCam: THREE.PerspectiveCamera | null;
} = { rigRoot: null, scene: null, cineCam: null, liveTexture: null, wsCam: null };

export type Rect = { x: number; y: number; w: number; h: number };
/** Called after each rendered frame with the workspace camera + rect (used by annotations). */
export const frameHooks: { afterRender: ((cam: THREE.PerspectiveCamera, ws: Rect | null) => void) | null } = { afterRender: null };

export const renderFlags = { hideHelpers: false };

/** Called every frame right after the cinema camera is updated (composition guides project with it). */
export const liveHooks = new Set<(cam: THREE.PerspectiveCamera) => void>();

export const layout: {
  stage: HTMLElement | null;
  workspace: HTMLElement | null;
  preview: HTMLElement | null;
  labelLayer: HTMLElement | null;
} = { stage: null, workspace: null, preview: null, labelLayer: null };

export function registerSelectable(id: string, obj: THREE.Object3D) {
  obj.userData.selectId = id;
  const list = selectRoots.get(id) ?? [];
  list.push(obj);
  selectRoots.set(id, list);
  return () => {
    const l = selectRoots.get(id);
    if (!l) return;
    const i = l.indexOf(obj);
    if (i >= 0) l.splice(i, 1);
  };
}

/** Walks up from a hit object to the nearest selectable ancestor. */
export function findSelectId(o: THREE.Object3D | null): string | null {
  while (o) {
    if (o.userData?.selectId) return o.userData.selectId as string;
    o = o.parent;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Highlight: per-mesh material clones get an orange emissive glow.
const HIGHLIGHT = new THREE.Color('#d46a39');
type Saved = { mat: THREE.MeshStandardMaterial; emissive: THREE.Color; intensity: number };
let highlighted: Saved[] = [];
let currentId: string | null = null;

function ownMaterial(mesh: THREE.Mesh): THREE.MeshStandardMaterial | null {
  const m = mesh.material as THREE.Material;
  if (!m || Array.isArray(mesh.material)) return null;
  if (!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return null;
  if (!mesh.userData.__ownMat) {
    mesh.material = m.clone();
    mesh.userData.__ownMat = true;
  }
  return mesh.material as THREE.MeshStandardMaterial;
}

export function setHighlight(id: string | null) {
  if (id === currentId) return;
  clearHighlight();
  currentId = id;
  if (!id) return;
  const roots = selectRoots.get(id) ?? [];
  roots.forEach((root) =>
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      // don't let a nested selectable's highlight bleed into a different id
      const owner = findSelectId(mesh);
      if (owner !== id) return;
      const mat = ownMaterial(mesh);
      if (!mat) return;
      highlighted.push({ mat, emissive: mat.emissive.clone(), intensity: mat.emissiveIntensity });
      mat.emissive.copy(HIGHLIGHT);
      mat.emissiveIntensity = 0.55;
    }),
  );
}

export function clearHighlight() {
  highlighted.forEach((s) => {
    s.mat.emissive.copy(s.emissive);
    s.mat.emissiveIntensity = s.intensity;
  });
  highlighted = [];
  currentId = null;
}

/** Pulse while selected (workspace) and switch glow off during the cinema-camera pass. */
export function setHighlightPulse(v: number | null) {
  highlighted.forEach((s) => {
    if (v === null) {
      s.mat.emissive.copy(s.emissive);
      s.mat.emissiveIntensity = s.intensity;
    } else {
      s.mat.emissive.copy(HIGHLIGHT);
      s.mat.emissiveIntensity = v;
    }
  });
}

export function relativeRect(el: HTMLElement | null, base: DOMRect) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return null;
  return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
}
