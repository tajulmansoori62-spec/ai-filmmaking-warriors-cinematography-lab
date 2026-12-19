// Camera Movement Lab controller. A movement is played by tweening a normalised time t (0..1) and
// writing the sampled camera + cast into `rig` / `moveRt` every frame. Any manual input stops it
// (runDemoTimeline), and the camera stays where it is so the student can take over.
import gsap from 'gsap';
import * as THREE from 'three';
import { useSim } from './store';
import {
  rig, runDemoTimeline, stopAuto, takeManual, lookAngles, observer, presetHooks, currentTimeline, type RigValues,
} from './rig';
import { MOVE_MAP, PAIR_MAP, eyeAt, isMoveId, type CastPose, type MoveDef, type MoveId, type MoveSample } from '../data/movements';
import type { Vec3 } from '../data/presets';

/** Live runtime (read every frame by the cast, equipment and UI). */
export const moveRt = {
  /** movement shown in the Live Camera View */
  id: null as MoveId | null,
  variant: '',
  t: 0,
  a: { x: 0, z: 0, rot: 0 } as CastPose,
  b: null as CastPose | null,
  /** the other rig of a synchronised comparison (workspace only) */
  ghost: null as null | { id: MoveId; variant: string; rig: RigValues },
};

function toRig(s: MoveSample, out: RigValues) {
  const a = lookAngles(s.pos, s.target);
  const eye = eyeAt(s.a);
  out.x = s.pos[0];
  out.y = s.pos[1];
  out.z = s.pos[2];
  out.yaw = a.yaw;
  out.pitch = a.pitch;
  out.roll = 0;
  out.focal = s.focal;
  out.fStop = s.fStop;
  out.focus = Math.hypot(s.pos[0] - eye[0], s.pos[1] - eye[1], s.pos[2] - eye[2]);
}

function applyMain(def: MoveDef, v: string, t: number) {
  const s = def.sample(t, v);
  toRig(s, rig);
  moveRt.id = def.id;
  moveRt.variant = v;
  moveRt.t = t;
  moveRt.a = s.a;
  moveRt.b = s.b;
}

const ghostRig: RigValues = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, focal: 35, focus: 3, fStop: 4 };
function applyGhost(t: number) {
  const g = moveRt.ghost;
  if (!g) return;
  toRig(MOVE_MAP[g.id].sample(t, g.variant), g.rig);
}

/** The movement(s) the current UI state asks for. */
function plan(): { main: [MoveId, string]; other: [MoveId, string] | null; sync: boolean } | null {
  const s = useSim.getState();
  const id = s.presetId;
  if (!isMoveId(id) || !s.move) return null;
  const pair = s.move.pair ? PAIR_MAP[s.move.pair] : null;
  if (!pair) return { main: [id, s.move.variant], other: null, sync: false };
  const main = s.move.live === 'a' ? pair.a : pair.b;
  const other = s.move.live === 'a' ? pair.b : pair.a;
  return { main, other, sync: pair.sync };
}

function setRigModeFor(def: MoveDef) {
  useSim.getState().setRigMode(def.equip === 'tripod' ? 'tripod' : 'free');
}

/** Frame the workspace camera on the whole movement (camera path + subject). */
export function frameMove(defs: [MoveDef, string][], duration = 1.6) {
  const cam = observer.camera, ctl = observer.controls;
  if (!cam || !ctl) return;
  const box = new THREE.Box3();
  const p = new THREE.Vector3();
  for (const [d, v] of defs) {
    for (let i = 0; i <= 12; i++) {
      const s = d.sample(i / 12, v);
      box.expandByPoint(p.set(...s.pos));
      box.expandByPoint(p.set(s.a.x, 1.7, s.a.z));
      box.expandByPoint(p.set(s.a.x, 0, s.a.z));
      if (s.b) box.expandByPoint(p.set(s.b.x, 1.6, s.b.z));
      if (d.pivot) box.expandByPoint(p.set(d.pivot[0], 0, d.pivot[2] + 1.6));
    }
  }
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const r = Math.max(3.2, Math.hypot(size.x, size.y, size.z) * 0.62);
  const dist = r / Math.tan((cam.fov * Math.PI) / 360) * 0.95;
  // 3/4 view from the camera's left side, a little above
  // high 3/4 view from the camera's left: looks over the park trees
  const dir = new THREE.Vector3(-0.5, 0.82, 0.62).normalize();
  const target = center.clone();
  target.y = Math.min(target.y, 2.2);
  const pos = target.clone().addScaledVector(dir, dist);
  pos.y = Math.max(pos.y, 6.5);
  observer.tween?.kill();
  const st = { t: 0 };
  const p0 = cam.position.clone();
  const t0 = ctl.target.clone();
  observer.tween = gsap.to(st, {
    t: 1,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      cam.position.lerpVectors(p0, pos, st.t);
      ctl.target.lerpVectors(t0, target, st.t);
      ctl.update();
    },
    onComplete: () => {
      observer.tween = null;
    },
  });
}

/** Put everything at time t without animating (scrubbing, stills, switching variant). */
export function seekMove(t: number, opts: { manual?: boolean } = {}) {
  const pl = plan();
  if (!pl) return;
  if (opts.manual !== false) takeManual();
  const def = MOVE_MAP[pl.main[0]];
  setRigModeFor(def);
  applyMain(def, pl.main[1], t);
  moveRt.ghost = pl.other && pl.sync ? { id: pl.other[0], variant: pl.other[1], rig: ghostRig } : null;
  applyGhost(t);
}

/** Play the current movement (or comparison) from the start. */
export function playMove(opts: { reframe?: boolean } = {}) {
  const pl = plan();
  if (!pl) return;
  const s = useSim.getState();
  const speed = s.move?.speed ?? 1;
  const def = MOVE_MAP[pl.main[0]];
  moveRt.ghost = pl.other && pl.sync ? { id: pl.other[0], variant: pl.other[1], rig: ghostRig } : null;
  if (opts.reframe !== false) frameMove(pl.other ? [[def, pl.main[1]], [MOVE_MAP[pl.other[0]], pl.other[1]]] : [[def, pl.main[1]]]);

  // glide to the first frame, hold, then run the movement
  const start = { ...rig };
  const first: RigValues = { ...rig };
  toRig(def.sample(0, pl.main[1]), first);
  const firstCast = def.sample(0, pl.main[1]);
  const dYaw = Math.atan2(Math.sin(first.yaw - start.yaw), Math.cos(first.yaw - start.yaw));
  const far = Math.hypot(first.x - start.x, first.y - start.y, first.z - start.z) > 0.05 || Math.abs(dYaw) > 0.02 || Math.abs(first.focal - start.focal) > 0.5;
  stopAuto();
  setRigModeFor(def);
  moveRt.id = def.id;
  moveRt.variant = pl.main[1];
  moveRt.a = firstCast.a;
  moveRt.b = firstCast.b;
  applyGhost(0);

  const tl = runDemoTimeline((tl) => {
    if (far) {
      const g = { k: 0 };
      tl.to(g, {
        k: 1,
        duration: 1.1,
        ease: 'power2.inOut',
        onUpdate: () => {
          rig.x = start.x + (first.x - start.x) * g.k;
          rig.y = start.y + (first.y - start.y) * g.k;
          rig.z = start.z + (first.z - start.z) * g.k;
          rig.yaw = start.yaw + dYaw * g.k;
          rig.pitch = start.pitch + (first.pitch - start.pitch) * g.k;
          rig.roll = start.roll * (1 - g.k);
          rig.focal = start.focal + (first.focal - start.focal) * g.k;
          rig.focus = start.focus + (first.focus - start.focus) * g.k;
          rig.fStop = first.fStop;
        },
      });
    }
    tl.to({}, { duration: far ? 0.5 : 0.25 });
    const runOne = (id: MoveId, v: string, withGhost: boolean) => {
      const d = MOVE_MAP[id];
      const st = { t: 0 };
      tl.call(() => {
        setRigModeFor(d);
        applyMain(d, v, 0);
      });
      tl.to(st, {
        t: 1,
        duration: d.duration,
        ease: d.linear ? 'none' : 'sine.inOut',
        onUpdate: () => {
          applyMain(d, v, st.t);
          if (withGhost) applyGhost(st.t);
        },
      });
    };
    runOne(def.id, pl.main[1], true);
    if (pl.other && !pl.sync) {
      // sequential comparison (Tracking vs Truck): second movement after a short pause
      tl.to({}, { duration: 0.9 });
      runOne(pl.other[0], pl.other[1], false);
    }
  });
  tl.timeScale(speed);
}

export function setMoveSpeed(speed: number) {
  useSim.getState().setMove({ speed });
  currentTimeline()?.timeScale(speed);
}

export function setMoveVariant(v: string) {
  useSim.getState().setMove({ variant: v, pair: null, live: 'a' });
  playMove();
}

export function setMovePair(pair: string | null) {
  const s = useSim.getState();
  if (!s.move) return;
  if (!pair) {
    s.setMove({ pair: null, live: 'a' });
    moveRt.ghost = null;
    playMove();
    return;
  }
  const p = PAIR_MAP[pair];
  // the selected movement stays the live one when it is part of the pair
  const live: 'a' | 'b' = p.b[0] === s.presetId && p.a[0] !== s.presetId ? 'b' : 'a';
  const main = live === 'a' ? p.a : p.b;
  useSim.setState({ presetId: main[0], move: { ...s.move, pair, live, variant: main[1] } });
  playMove();
}

export function setMoveLive(live: 'a' | 'b') {
  const s = useSim.getState();
  if (!s.move?.pair) return;
  const p = PAIR_MAP[s.move.pair];
  const main = live === 'a' ? p.a : p.b;
  useSim.setState({ presetId: main[0], move: { ...s.move, live, variant: main[1] } });
  playMove({ reframe: false });
}

export function resetMove() {
  seekMove(0);
}

/** Paths for drawing: camera positions over the movement. */
export function cameraPath(id: MoveId, v: string, n = 64): Vec3[] {
  const d = MOVE_MAP[id];
  return Array.from({ length: n + 1 }, (_, i) => d.sample(i / n, v).pos);
}

// technique menu / slide buttons
presetHooks.list.push((id) => {
  if (!isMoveId(id)) return false;
  playMove();
  return true;
});

// leaving the lab: clear the runtime so the studio cast goes back to normal
useSim.subscribe((s, prev) => {
  if (s.presetId !== prev.presetId && !isMoveId(s.presetId)) {
    moveRt.id = null;
    moveRt.ghost = null;
  }
});
