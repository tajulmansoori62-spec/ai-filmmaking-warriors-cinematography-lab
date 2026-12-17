// Raycast-based 3D object picking (mouse, trackpad and touch via Pointer Events).
// Picking never touches the camera rig or the observer camera.
import * as THREE from 'three';
import { findSelectId, sceneRefs } from '../../three/registry';
import { useSim } from '../../state/store';

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function visibleChain(o: THREE.Object3D) {
  let p: THREE.Object3D | null = o;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return true;
}
function isInside(o: THREE.Object3D, root: THREE.Object3D | null) {
  let p: THREE.Object3D | null = o;
  while (p) {
    if (p === root) return true;
    p = p.parent;
  }
  return false;
}

export function pickAt(clientX: number, clientY: number, el: HTMLElement, which: 'workspace' | 'live'): string | null {
  const scene = sceneRefs.scene;
  const cam = which === 'workspace' ? sceneRefs.wsCam : sceneRefs.cineCam;
  if (!scene || !cam) return null;
  const r = el.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, cam);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const h of hits) {
    const o = h.object;
    if (!(o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh) continue;
    if (!visibleChain(o)) continue;
    // the cinema camera can't see (or click) itself
    if (which === 'live' && isInside(o, sceneRefs.rigRoot)) continue;
    return findSelectId(o);
  }
  return null;
}

/** Pointer handlers that turn a short tap/click (not a drag) into a selection. */
export function makeTapSelect(which: 'workspace' | 'live') {
  let down: { x: number; y: number; t: number; id: number } | null = null;
  return {
    onPointerDown(e: React.PointerEvent<HTMLElement>) {
      down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    },
    onPointerUp(e: React.PointerEvent<HTMLElement>) {
      if (!down || down.id !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const dt = performance.now() - down.t;
      down = null;
      const s = useSim.getState();
      if (!s.interaction || moved > 6 || dt > 600) return;
      const id = pickAt(e.clientX, e.clientY, e.currentTarget, which);
      s.select(id);
    },
    onPointerCancel() {
      down = null;
    },
  };
}
