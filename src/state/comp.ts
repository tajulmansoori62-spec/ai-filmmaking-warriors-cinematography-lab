// Composition Lab controller: applies a lab variant (people, light, props, camera) and re-frames the
// real cinema camera so the subject lands exactly where the lesson wants it (thirds, center, headroom...).
import gsap from 'gsap';
import * as THREE from 'three';
import { useSim } from './store';
import {
  animateRig,
  ASPECT,
  extraStops,
  fovFromFocal,
  frameObserver,
  lookAngles,
  presetHooks,
  rig,
  runDemoTimeline,
  takeManual,
  TRIPOD_MAX_Y,
  TRIPOD_MIN_Y,
  type RigValues,
} from './rig';
import { COMP_MAP, EYE_SIT_DROP, EYE_STAND, compStateFor, isCompMode, variantOf, type CompModeId, type CompState, type CompVariant, type PersonSpot } from '../data/composition';
import type { Vec3 } from '../data/presets';

/** Runtime measurements from the loaded model (filled in by the 3D cast). */
export const compRuntime = { eyeStand: EYE_STAND, eyeSitDrop: EYE_SIT_DROP, headTop: 0.17 };

const DEG = Math.PI / 180;

export function eyeOf(p: PersonSpot, mgZ = 0): Vec3 {
  const sit = p.pose === 'sit';
  const y = (p.y ?? 0) + (sit ? compRuntime.eyeStand - compRuntime.eyeSitDrop : compRuntime.eyeStand);
  // eyes sit ~9 cm in front of the body axis
  const f = 0.09;
  return [p.x + Math.sin(p.rot * DEG) * f, y, p.z + mgZ + Math.cos(p.rot * DEG) * f];
}

const tmpCam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 500);
tmpCam.rotation.order = 'YXZ';
const tmpV = new THREE.Vector3();

/** Yaw / pitch that put world point P at frame position (u, v). With horizonV the tilt puts the horizon there. */
export function solveAim(pos: Vec3, P: Vec3, u: number, v: number, focal: number, roll = 0, horizonV?: number) {
  const vfov = fovFromFocal(focal) * DEG;
  const tanV = Math.tan(vfov / 2);
  const tanH = tanV * ASPECT;
  const a = lookAngles(pos, P);
  let yaw = a.yaw;
  let pitch = horizonV !== undefined ? -Math.atan(horizonV * tanV) : a.pitch;
  tmpCam.fov = vfov / DEG;
  tmpCam.updateProjectionMatrix();
  for (let i = 0; i < 14; i++) {
    tmpCam.position.set(pos[0], pos[1], pos[2]);
    tmpCam.rotation.set(pitch, yaw, roll * DEG, 'YXZ');
    tmpCam.updateMatrixWorld();
    tmpV.set(P[0], P[1], P[2]).project(tmpCam);
    const ex = tmpV.x - u;
    const ey = tmpV.y - v;
    if (Math.abs(ex) < 1e-4 && (horizonV !== undefined || Math.abs(ey) < 1e-4)) break;
    yaw -= Math.atan(ex * tanH) * 0.95;
    if (horizonV === undefined) pitch += Math.atan(ey * tanV) * 0.95;
  }
  return { yaw, pitch };
}

function targetValues(v: CompVariant, st: CompState): RigValues {
  const c = v.cam;
  const pos = c.position;
  const eye = eyeOf(st.meera, st.mgZ);
  let yaw: number, pitch: number;
  if (st.frame) {
    ({ yaw, pitch } = solveAim(pos, eye, st.frame.u, st.frame.v, c.focal, c.roll ?? 0, st.frame.horizonV));
  } else {
    const t = c.target ?? eye;
    ({ yaw, pitch } = lookAngles(pos, t));
  }
  const dist = Math.hypot(pos[0] - eye[0], pos[1] - eye[1], pos[2] - eye[2]);
  return { x: pos[0], y: pos[1], z: pos[2], yaw, pitch, roll: (c.roll ?? 0) * DEG, focal: c.focal, focus: c.focus ?? dist, fStop: c.fStop };
}

const needsFree = (v: RigValues) => v.y < TRIPOD_MIN_Y || v.y > TRIPOD_MAX_Y;

function currentMode(): CompModeId | null {
  const id = useSim.getState().presetId;
  return isCompMode(id) ? id : null;
}

/** Switch to a variant of the current (or given) mode and move the camera there. */
export function applyVariant(mode: CompModeId, vid: string, opts: { instant?: boolean; duration?: number } = {}) {
  const s = useSim.getState();
  const prev = s.comp;
  const st = compStateFor(mode, vid, prev ? { grid: prev.grid, guides: prev.guides } : undefined);
  useSim.setState({ comp: st });
  const v = variantOf(mode, vid);
  const tv = targetValues(v, st);
  if (opts.instant) {
    Object.assign(rig, tv);
    s.setRigMode(needsFree(tv) ? 'free' : 'tripod');
    return;
  }
  const dur = opts.duration ?? 1.6;
  frameObserver(tv, dur, eyeOf(st.meera));
  animateRig(tv, dur, needsFree(tv) ? 'free' : 'tripod');
}

/** Called for Composition presets by playPreset (technique select, slide buttons). */
presetHooks.list.push((id) => {
  if (!isCompMode(id)) return false;
  applyVariant(id, COMP_MAP[id].variants[0].id);
  return true;
});

export function resetComp() {
  const mode = currentMode();
  if (!mode) return;
  applyVariant(mode, COMP_MAP[mode].variants[0].id, { duration: 1.2 });
}

// ---------------------------------------------------------------------------
// Manual re-framing (subject placement in the frame). Keeps the camera where it is and pans / tilts.
let frameTween: gsap.core.Tween | null = null;
extraStops.add(() => {
  frameTween?.kill();
  frameTween = null;
});

function aimTo(st: CompState) {
  if (!st.frame) return;
  const pos: Vec3 = [rig.x, rig.y, rig.z];
  const { yaw, pitch } = solveAim(pos, eyeOf(st.meera, st.mgZ), st.frame.u, st.frame.v, rig.focal, rig.roll / DEG, st.frame.horizonV);
  frameTween?.kill();
  let dy = (yaw - rig.yaw) % (Math.PI * 2);
  if (dy > Math.PI) dy -= Math.PI * 2;
  if (dy < -Math.PI) dy += Math.PI * 2;
  frameTween = gsap.to(rig, { yaw: rig.yaw + dy, pitch, duration: 0.45, ease: 'power2.out', onComplete: () => { frameTween = null; } });
}

const clampF = (n: number) => Math.max(-0.92, Math.min(0.92, n));

/** Move where the subject sits in the frame (du, dv in NDC). */
export function nudgeFrame(du: number, dv: number) {
  const s = useSim.getState();
  const st = s.comp;
  if (!st) return;
  takeManual();
  const cur = st.frame ?? { u: 0, v: 0 };
  const frame = { u: clampF(cur.u + du), v: clampF(cur.v + dv), horizonV: dv !== 0 ? undefined : cur.horizonV };
  s.setComp({ frame });
  aimTo({ ...st, frame });
}

export function setFrame(u: number, v: number, horizonV?: number) {
  const s = useSim.getState();
  const st = s.comp;
  if (!st) return;
  takeManual();
  const frame = { u, v, horizonV };
  s.setComp({ frame });
  aimTo({ ...st, frame });
}

/** Look Room / Lead Room: turn the subject to face the other way and mirror her place in the frame. */
export function flipFacing() {
  const s = useSim.getState();
  const st = s.comp;
  if (!st) return;
  takeManual();
  const meera = { ...st.meera, rot: -st.meera.rot };
  const frame = st.frame ? { ...st.frame, u: -st.frame.u } : null;
  s.setComp({ meera, frame });
  aimTo({ ...st, meera, frame });
}

/** Depth lab: move a layer towards (+) or away from (-) the camera. */
export function moveLayer(layer: 'fg' | 'mg' | 'bg', dz: number) {
  const s = useSim.getState();
  const st = s.comp;
  if (!st) return;
  takeManual();
  const lim = { fg: [-2.2, 1.2], mg: [-3, 2.2], bg: [-8, 5] }[layer];
  const key = `${layer}Z` as 'fgZ' | 'mgZ' | 'bgZ';
  const next = Math.max(lim[0], Math.min(lim[1], st[key] + dz));
  s.setComp({ [key]: next } as Partial<CompState>);
  if (layer === 'mg') aimTo({ ...st, mgZ: next });
}

export function toggleFourthWall() {
  const s = useSim.getState();
  const mode = currentMode();
  if (mode !== 'comp-fourth' || !s.comp) return;
  applyVariant(mode, s.comp.fourthBroken ? 'maintained' : 'broken', { duration: 0.9 });
}

// ---------------------------------------------------------------------------
// Auto Demo: walks through every variant of the current mode with the real camera.
export function startCompDemo() {
  const mode = currentMode();
  if (!mode) return;
  const variants = COMP_MAP[mode].variants;
  const prev = useSim.getState().comp;
  runDemoTimeline((tl) => {
    variants.forEach((v) => {
      tl.call(() => {
        const st = compStateFor(mode, v.id, prev ? { grid: prev.grid, guides: prev.guides } : undefined);
        useSim.setState({ comp: st });
        const tv = targetValues(v, st);
        useSim.getState().setRigMode(needsFree(tv) ? 'free' : 'tripod');
        frameObserver(tv, 1.4, eyeOf(st.meera));
        // the next tween is created inside the running timeline so manual input stops everything
        tl.to(rig, { ...tv, yaw: rig.yaw + shortest(rig.yaw, tv.yaw), duration: 1.4, ease: 'power2.inOut' }, tl.time());
      });
      tl.to({}, { duration: 1.4 + 2.4 });
    });
  });
}

function shortest(from: number, to: number) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
