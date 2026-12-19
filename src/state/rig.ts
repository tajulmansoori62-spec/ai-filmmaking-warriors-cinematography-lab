// Virtual cinema camera state + controller logic (outside React for 60fps updates).
import gsap from 'gsap';
import * as THREE from 'three';
import { useSim } from './store';
import { NEUTRAL, PRESET_MAP, type Preset, type Vec3 } from '../data/presets';

// time-based animation even on slow machines (no lag smoothing)
gsap.ticker.lagSmoothing(0);

export const SENSOR_W = 24.89; // Super35 16:9 (mm)
export const SENSOR_H = 14.0;
export const ASPECT = SENSOR_W / SENSOR_H;
export const F_STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
export const FOCAL_MIN = 16;
export const FOCAL_MAX = 135;
export const FOCUS_MIN = 0.3;
export const FOCUS_MAX = 60;
export const TRIPOD_MIN_Y = 0.68;
export const TRIPOD_MAX_Y = 2.6;
export const HEAD_OFFSET = 0.13; // optical centre above the head's tilt axis

export interface RigValues {
  x: number;
  y: number;
  z: number;
  yaw: number; // radians
  pitch: number;
  roll: number;
  focal: number;
  focus: number;
  fStop: number;
}

export const rig: RigValues = { x: 0, y: 1.6, z: 3.6, yaw: 0, pitch: 0, roll: 0, focal: 35, focus: 3.6, fStop: 4 };

export const fovFromFocal = (f: number) => THREE.MathUtils.radToDeg(2 * Math.atan(SENSOR_H / (2 * f)));
export const hFovFromFocal = (f: number) => THREE.MathUtils.radToDeg(2 * Math.atan(SENSOR_W / (2 * f)));

/** Exposure (EV) relative to f/4, with 50% auto-ISO compensation so the image stays readable. */
export const exposureEV = (n: number) => Math.log2((4 / n) ** 2) * 0.5;

export function lookAngles(pos: Vec3, target: Vec3) {
  const dx = target[0] - pos[0];
  const dy = target[1] - pos[1];
  const dz = target[2] - pos[2];
  const h = Math.hypot(dx, dz);
  const yaw = h < 1e-4 ? 0 : Math.atan2(-dx, -dz);
  const pitch = Math.atan2(dy, h);
  return { yaw, pitch, dist: Math.hypot(dx, dy, dz) };
}

const EYE: Vec3 = [0, 1.632, 0.09];
export function presetValues(p: { position: Vec3; target: Vec3; focal: number; fStop: number; roll?: number; focus?: number }): RigValues {
  const a = lookAngles(p.position, p.target);
  // focus on the actor's eyes whenever the camera is aimed at the actor
  const onSubject = Math.abs(p.target[0]) < 0.4 && Math.abs(p.target[2]) < 0.4;
  const eyeDist = Math.hypot(p.position[0] - EYE[0], p.position[1] - EYE[1], p.position[2] - EYE[2]);
  return {
    x: p.position[0],
    y: p.position[1],
    z: p.position[2],
    yaw: a.yaw,
    pitch: a.pitch,
    roll: THREE.MathUtils.degToRad(p.roll ?? 0),
    focal: p.focal,
    focus: p.focus ?? (onSubject ? eyeDist : a.dist),
    fStop: p.fStop,
  };
}

// ---------------------------------------------------------------------------
// Observer (workspace) camera hook-up, filled in by the 3D scene.
export const observer: {
  camera: THREE.PerspectiveCamera | null;
  controls: { target: THREE.Vector3; update: () => void } | null;
  tween: gsap.core.Tween | null;
} = { camera: null, controls: null, tween: null };

const SUBJECT_CENTER0 = new THREE.Vector3(0, 1.2, 0);

/** Moves the workspace camera to a 3/4 side view that shows both the cinema camera and the subject. */
export function frameObserver(v: RigValues, duration = 1.8, center?: [number, number, number]) {
  const cam = observer.camera;
  const ctl = observer.controls;
  if (!cam || !ctl) return;
  const SUBJECT_CENTER = center ? new THREE.Vector3(...center) : SUBJECT_CENTER0;
  const camPos = new THREE.Vector3(v.x, v.y, v.z);
  const mid = camPos.clone().lerp(SUBJECT_CENTER, 0.5);
  const span = camPos.distanceTo(SUBJECT_CENTER);
  const dir = new THREE.Vector3().subVectors(SUBJECT_CENTER, camPos);
  dir.y = 0;
  if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
  dir.normalize();
  const side = new THREE.Vector3(-dir.z, 0, dir.x); // perpendicular, to the camera's left side
  const dist = Math.max(4.2, span * 1.25);
  const pos = mid
    .clone()
    .addScaledVector(side, -dist * 0.55)
    .addScaledVector(dir, -dist * 0.85)
    .add(new THREE.Vector3(0, Math.max(2.4, dist * 0.7), 0));
  const target = mid.clone();
  target.y = Math.min(target.y, Math.max(1.1, v.y * 0.6));
  observer.tween?.kill();
  const state = { t: 0 };
  const p0 = cam.position.clone();
  const t0 = ctl.target.clone();
  observer.tween = gsap.to(state, {
    t: 1,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      cam.position.lerpVectors(p0, pos, state.t);
      ctl.target.lerpVectors(t0, target, state.t);
      ctl.update();
    },
    onComplete: () => {
      observer.tween = null;
    },
  });
}

export function stopObserverTween() {
  observer.tween?.kill();
  observer.tween = null;
}

// ---------------------------------------------------------------------------
// Automatic demo (GSAP) vs manual control. They never run at the same time.
let tween: gsap.core.Timeline | null = null;

export function isAnimating() {
  return tween !== null;
}

/** Extra short tweens (Composition Lab re-framing) that must stop when the user takes over. */
export const extraStops = new Set<() => void>();

export function stopAuto() {
  extraStops.forEach((f) => f());
  if (tween) {
    tween.kill();
    tween = null;
  }
  useSim.getState().setDemoRunning(false);
}

/** Called by every manual input. Cleanly stops any automatic animation first. */
export function takeManual() {
  extraStops.forEach((f) => f());
  if (tween) stopAuto();
  const s = useSim.getState();
  if (s.controlMode !== 'manual') s.setControlMode('manual');
}

function shortestAngle(from: number, to: number) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d;
}

export function animateRig(target: RigValues, duration: number, rigMode: 'tripod' | 'free', onDone?: () => void) {
  stopAuto();
  const s = useSim.getState();
  s.setControlMode('auto');
  s.setDemoRunning(true);
  // Free mode immediately if the destination needs it (tripod can't reach).
  if (rigMode === 'free') s.setRigMode('free');
  const dest = { ...target, yaw: shortestAngle(rig.yaw, target.yaw) };
  const tl = gsap.timeline({
    onComplete: () => {
      tween = null;
      useSim.getState().setRigMode(rigMode);
      useSim.getState().setDemoRunning(false);
      onDone?.();
    },
  });
  // Lens settles slightly after the move for a natural "operator" feel.
  tl.to(rig, { x: dest.x, y: dest.y, z: dest.z, yaw: dest.yaw, pitch: dest.pitch, duration, ease: 'power2.inOut' }, 0);
  tl.to(rig, { roll: dest.roll, duration: duration * 0.7, ease: 'power2.inOut' }, duration * 0.3);
  tl.to(rig, { focal: dest.focal, duration: duration * 0.8, ease: 'power1.inOut' }, duration * 0.15);
  tl.to(rig, { focus: dest.focus, fStop: dest.fStop, duration: duration * 0.6, ease: 'power1.inOut' }, duration * 0.4);
  tween = tl;
}

/** Runs a demo timeline as the one automatic animation (stopped by any manual input). */
export function runDemoTimeline(build: (tl: gsap.core.Timeline) => void): gsap.core.Timeline {
  stopAuto();
  const s = useSim.getState();
  s.setControlMode('auto');
  s.setDemoRunning(true);
  const tl = gsap.timeline({
    onComplete: () => {
      tween = null;
      useSim.getState().setDemoRunning(false);
    },
  });
  build(tl);
  tween = tl;
  return tl;
}

/** The running automatic animation (to change its speed). */
export function currentTimeline() {
  return tween;
}

/** Lab controllers (Composition, Camera Movement) can take over playPreset for their own ids. */
export const presetHooks: { list: ((id: string) => boolean)[] } = { list: [] };

function setRigInstant(v: RigValues) {
  Object.assign(rig, v);
}

export function neutralValues() {
  return presetValues(NEUTRAL);
}

/** Auto demo for a preset. fromNeutral = start from the neutral setup so the move is always visible. */
export function playPreset(id: string | null, opts: { fromNeutral?: boolean; duration?: number } = {}) {
  if (id && presetHooks.list.some((h) => h(id))) return;
  const p: Preset | undefined = id ? PRESET_MAP[id] : undefined;
  const target = p ? presetValues(p) : neutralValues();
  const mode = p ? p.rigMode : 'tripod';
  if (opts.fromNeutral) {
    stopAuto();
    setRigInstant(neutralValues());
    useSim.getState().setRigMode('tripod');
  }
  const dur = opts.duration ?? (opts.fromNeutral ? 2.6 : 1.8);
  frameObserver(target, dur);
  if (opts.fromNeutral) {
    // brief hold on the neutral position, then move
    stopAuto();
    const s = useSim.getState();
    s.setControlMode('auto');
    s.setDemoRunning(true);
    const hold = gsap.timeline({ onComplete: () => { tween = null; animateRig(target, dur, mode); } });
    hold.to({}, { duration: 0.6 });
    tween = hold;
  } else {
    animateRig(target, dur, mode);
  }
}

export function resetCamera() {
  stopAuto();
  useSim.getState().setControlMode('manual');
  const v = neutralValues();
  animateRig(v, 1.2, 'tripod', () => useSim.getState().setControlMode('manual'));
  frameObserver(v, 1.2);
}

// ---------------------------------------------------------------------------
// Manual inputs (keyboard + press-and-hold buttons)
export type Action =
  | 'forward' | 'backward' | 'left' | 'right' | 'up' | 'down'
  | 'panLeft' | 'panRight' | 'tiltUp' | 'tiltDown' | 'rollLeft' | 'rollRight'
  | 'zoomIn' | 'zoomOut' | 'focusNear' | 'focusFar';

const held = new Set<Action>();
let fast = false;

export function press(a: Action) {
  takeManual();
  held.add(a);
}
export function release(a: Action) {
  held.delete(a);
}
export function releaseAll() {
  held.clear();
}
export function setFast(b: boolean) {
  fast = b;
}
export function isHeld(a: Action) {
  return held.has(a);
}

export function clampRig() {
  const mode = useSim.getState().rigMode;
  if (mode === 'tripod') rig.y = THREE.MathUtils.clamp(rig.y, TRIPOD_MIN_Y, TRIPOD_MAX_Y);
  else rig.y = THREE.MathUtils.clamp(rig.y, 0.08, 30);
  rig.x = THREE.MathUtils.clamp(rig.x, -21, 21);
  rig.z = THREE.MathUtils.clamp(rig.z, -12, 30);
  rig.pitch = THREE.MathUtils.clamp(rig.pitch, -Math.PI / 2, Math.PI / 2);
  rig.roll = THREE.MathUtils.clamp(rig.roll, -Math.PI / 4, Math.PI / 4);
  rig.focal = THREE.MathUtils.clamp(rig.focal, FOCAL_MIN, FOCAL_MAX);
  rig.focus = THREE.MathUtils.clamp(rig.focus, FOCUS_MIN, FOCUS_MAX);
}

const fwd = new THREE.Vector3();
export function update(dt: number) {
  if (held.size === 0) return;
  dt = Math.min(dt, 0.05);
  const speed = (fast ? 3 : 1) * 1.4 * dt;
  const rot = (fast ? 2 : 1) * THREE.MathUtils.degToRad(38) * dt * Math.min(1, 50 / rig.focal + 0.3);
  fwd.set(-Math.sin(rig.yaw), 0, -Math.cos(rig.yaw));
  const right = { x: -fwd.z, z: fwd.x };
  if (held.has('forward')) { rig.x += fwd.x * speed; rig.z += fwd.z * speed; }
  if (held.has('backward')) { rig.x -= fwd.x * speed; rig.z -= fwd.z * speed; }
  if (held.has('right')) { rig.x += right.x * speed; rig.z += right.z * speed; }
  if (held.has('left')) { rig.x -= right.x * speed; rig.z -= right.z * speed; }
  if (held.has('up')) rig.y += speed * 0.7;
  if (held.has('down')) rig.y -= speed * 0.7;
  if (held.has('panLeft')) rig.yaw += rot;
  if (held.has('panRight')) rig.yaw -= rot;
  if (held.has('tiltUp')) rig.pitch += rot;
  if (held.has('tiltDown')) rig.pitch -= rot;
  if (held.has('rollLeft')) rig.roll += rot * 0.8;
  if (held.has('rollRight')) rig.roll -= rot * 0.8;
  if (held.has('zoomIn')) rig.focal *= Math.pow(1.7, dt * (fast ? 2 : 1));
  if (held.has('zoomOut')) rig.focal /= Math.pow(1.7, dt * (fast ? 2 : 1));
  if (held.has('focusNear')) rig.focus /= Math.pow(1.8, dt * (fast ? 2 : 1));
  if (held.has('focusFar')) rig.focus *= Math.pow(1.8, dt * (fast ? 2 : 1));
  clampRig();
}

/** Mouse drag on the live view: pan / tilt the cinema camera. */
export function dragRotate(dxPx: number, dyPx: number, viewHeightPx: number) {
  takeManual();
  const vfov = THREE.MathUtils.degToRad(fovFromFocal(rig.focal));
  const k = vfov / Math.max(200, viewHeightPx);
  rig.yaw += dxPx * k;
  rig.pitch += dyPx * k;
  clampRig();
}

export function zoomBy(factor: number) {
  takeManual();
  rig.focal *= factor;
  clampRig();
}

export function setFStop(n: number) {
  takeManual();
  rig.fStop = n;
}

export function stepFStop(dir: 1 | -1) {
  const i = F_STOPS.reduce((best, f, idx) => (Math.abs(f - rig.fStop) < Math.abs(F_STOPS[best] - rig.fStop) ? idx : best), 0);
  setFStop(F_STOPS[THREE.MathUtils.clamp(i + dir, 0, F_STOPS.length - 1)]);
}

export function focusOnSubject() {
  takeManual();
  const d = Math.hypot(rig.x - 0, rig.y - 1.63, rig.z - 0.08);
  rig.focus = THREE.MathUtils.clamp(d, FOCUS_MIN, FOCUS_MAX);
}

export function setRigModeSafely(mode: 'tripod' | 'free') {
  takeManual();
  useSim.getState().setRigMode(mode);
  clampRig();
}

export function startManual() {
  takeManual();
}
