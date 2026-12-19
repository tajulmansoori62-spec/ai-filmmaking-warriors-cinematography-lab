// Camera Movement Lab: every movement is a function of normalised time t (0..1) that returns the camera
// (position, aim, lens) and the cast (position, facing, walk phase). Played in the outdoor park set,
// where the lamp post (foreground) and gazebo / trees / lake (background) make parallax easy to see.
import { pathCenter } from './composition';
import type { Vec3 } from './presets';

export type MoveId =
  | 'mv-pan' | 'mv-tilt' | 'mv-zoom' | 'mv-dolly' | 'mv-truck' | 'mv-pedestal'
  | 'mv-tracking' | 'mv-arc' | 'mv-dollyzoom' | 'mv-crane' | 'mv-jib' | 'mv-drone';
export type Equip = 'tripod' | 'dolly' | 'pedestal' | 'crane' | 'jib' | 'drone';

export interface CastPose { x: number; z: number; rot: number; walk?: number }
export interface MoveSample {
  pos: Vec3;
  target: Vec3;
  focal: number;
  fStop: number;
  /** Main actor. */
  a: CastPose;
  /** Second actor (null = off set). */
  b: CastPose | null;
}
export interface MoveVariant { id: string; label: string }
export interface MoveDef {
  id: MoveId;
  title: string;
  short: string;
  equip: Equip;
  /** Rails under the dolly (built from the camera path). */
  rails?: boolean;
  /** Crane / jib pivot (top of the post) and arm length. */
  pivot?: Vec3;
  arm?: number;
  variants: MoveVariant[];
  duration: number;
  /** linear = constant speed (walking), otherwise eased. */
  linear?: boolean;
  sample: (t: number, v: string) => MoveSample;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const DEG = Math.PI / 180;

/** Main actor (Rocketbox m004) eye: 1.63 m, 9 cm in front of the body axis. */
export const EYE_H = 1.63;
export const EYE_B = 1.55; // second actor
export function eyeAt(p: CastPose, h = EYE_H): Vec3 {
  return [p.x + Math.sin(p.rot * DEG) * 0.09, h, p.z + Math.cos(p.rot * DEG) * 0.09];
}

const A0: CastPose = { x: 0, z: 0, rot: 0 };
// two characters for Pan / Truck: the camera travels from B (left) to A (right)
const A2: CastPose = { x: 0, z: 0, rot: -18 };
const B2: CastPose = { x: -3.0, z: -0.3, rot: 28 };
const rev = (v: string, fwd: string) => (t: number) => (v === fwd ? t : 1 - t);

// ---- park path, arc-length parametrised (for the follow shot)
const PATH = (() => {
  const c = pathCenter(220);
  const acc = [0];
  for (let i = 1; i < c.length; i++) acc.push(acc[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  return { c, acc, len: acc[acc.length - 1] };
})();
function pathAt(d: number): { x: number; z: number; dx: number; dz: number } {
  const { c, acc } = PATH;
  d = Math.max(0, Math.min(PATH.len - 0.001, d));
  let i = 1;
  while (i < acc.length - 1 && acc[i] < d) i++;
  const f = (d - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]);
  const x = lerp(c[i - 1][0], c[i][0], f), z = lerp(c[i - 1][1], c[i][1], f);
  const len = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]) || 1;
  return { x, z, dx: (c[i][0] - c[i - 1][0]) / len, dz: (c[i][1] - c[i - 1][1]) / len };
}
/** distance along the path where the follow shot starts (just before the lamp-post bend) */
const FOLLOW_D0 = (() => {
  let best = 0, bd = 1e9;
  for (let d = 0; d < PATH.len; d += 0.05) {
    const p = pathAt(d);
    const e = Math.hypot(p.x - 1.3, p.z - 3.2);
    if (e < bd) { bd = e; best = d; }
  }
  return best;
})();
const STRIDE = 1.45; // metres per full walk cycle
const walkPhase = (dist: number) => (dist / STRIDE) * Math.PI * 2;
const rotOf = (dx: number, dz: number) => Math.atan2(dx, dz) / DEG;

export const MOVES: MoveDef[] = [
  {
    id: 'mv-pan', title: 'Pan Left / Right', short: 'PAN', equip: 'tripod', duration: 5,
    variants: [{ id: 'right', label: 'Pan Right' }, { id: 'left', label: 'Pan Left' }],
    sample: (t, v) => {
      const k = rev(v, 'right')(t);
      return { pos: [-1.0, 1.62, 4.8], target: lerp3(eyeAt(B2, EYE_B), eyeAt(A2), k), focal: 40, fStop: 4, a: A2, b: B2 };
    },
  },
  {
    id: 'mv-tilt', title: 'Tilt Up / Down', short: 'TILT', equip: 'tripod', duration: 4.5,
    variants: [{ id: 'up', label: 'Tilt Up' }, { id: 'down', label: 'Tilt Down' }],
    sample: (t, v) => {
      const k = rev(v, 'up')(t);
      return { pos: [0.35, 1.45, 3.6], target: lerp3([0, 0.1, 0.12], [0, 1.62, 0.06], k), focal: 32, fStop: 4, a: A0, b: null };
    },
  },
  {
    id: 'mv-zoom', title: 'Zoom In / Out', short: 'ZOOM', equip: 'tripod', duration: 5,
    variants: [{ id: 'in', label: 'Zoom In' }, { id: 'out', label: 'Zoom Out' }],
    sample: (t, v) => {
      const k = rev(v, 'in')(t);
      // geometric focal change looks even on screen
      return { pos: [0.25, 1.6, 8.6], target: eyeAt(A0), focal: 35 * Math.pow(115 / 35, k), fStop: 4, a: A0, b: null };
    },
  },
  {
    id: 'mv-dolly', title: 'Dolly In / Out', short: 'DOLLY', equip: 'dolly', rails: true, duration: 5.5,
    variants: [{ id: 'in', label: 'Dolly In' }, { id: 'out', label: 'Dolly Out' }],
    sample: (t, v) => {
      const k = rev(v, 'in')(t);
      return { pos: [0.25, 1.6, lerp(8.6, 2.6, k)], target: eyeAt(A0), focal: 35, fStop: 4, a: A0, b: null };
    },
  },
  {
    id: 'mv-truck', title: 'Truck Left / Right', short: 'TRUCK', equip: 'dolly', rails: true, duration: 5,
    variants: [{ id: 'right', label: 'Truck Right' }, { id: 'left', label: 'Truck Left' }],
    sample: (t, v) => {
      const k = rev(v, 'right')(t);
      const x = lerp(-3.0, 0.0, k);
      // the camera keeps pointing straight ahead: only its position changes
      return { pos: [x, 1.62, 4.8], target: [x, 1.5, 0], focal: 40, fStop: 4, a: A2, b: B2 };
    },
  },
  {
    id: 'mv-pedestal', title: 'Pedestal Up / Down', short: 'PED', equip: 'pedestal', duration: 5,
    variants: [{ id: 'up', label: 'Pedestal Up' }, { id: 'down', label: 'Pedestal Down' }],
    sample: (t, v) => {
      const k = rev(v, 'up')(t);
      const y = lerp(0.7, 2.05, k);
      // lens stays level: the whole camera rises, it does not rotate
      return { pos: [0.35, y, 3.6], target: [0.35, y, -10], focal: 32, fStop: 4, a: A0, b: null };
    },
  },
  {
    id: 'mv-tracking', title: 'Tracking / Follow Shot', short: 'TRACK', equip: 'dolly', rails: true, duration: 6.6, linear: true,
    variants: [{ id: 'follow', label: 'Follow (behind)' }, { id: 'side', label: 'Side Tracking (Truck + Track)' }],
    sample: (t, v) => {
      if (v === 'side') {
        const x = lerp(-4.2, 3.4, t);
        const a: CastPose = { x, z: 0.4, rot: 90, walk: walkPhase(x + 4.2) };
        return { pos: [x - 0.25, 1.6, 4.5], target: [x + 0.25, 1.45, 0.4], focal: 40, fStop: 4, a, b: null };
      }
      const d = FOLLOW_D0 + t * 8;
      const p = pathAt(d);
      const a: CastPose = { x: p.x, z: p.z, rot: rotOf(p.dx, p.dz), walk: walkPhase(t * 8) };
      const c = pathAt(d - 3.1);
      return { pos: [c.x, 1.72, c.z], target: [p.x + p.dx * 0.6, 1.42, p.z + p.dz * 0.6], focal: 35, fStop: 4, a, b: null };
    },
  },
  {
    id: 'mv-arc', title: 'Arc Shot', short: 'ARC', equip: 'dolly', rails: true, duration: 6,
    variants: [{ id: 'right', label: 'Arc Right' }, { id: 'left', label: 'Arc Left' }],
    sample: (t, v) => {
      const k = rev(v, 'right')(t);
      const th = lerp(-66, 34, k) * DEG;
      const R = 3.2;
      return { pos: [Math.sin(th) * R, 1.6, 0.09 + Math.cos(th) * R], target: eyeAt(A0), focal: 45, fStop: 2.8, a: A0, b: null };
    },
  },
  {
    id: 'mv-dollyzoom', title: 'Dolly Zoom (Vertigo)', short: 'VERTIGO', equip: 'dolly', rails: true, duration: 6,
    variants: [{ id: 'in', label: 'Dolly In + Zoom Out' }, { id: 'out', label: 'Dolly Out + Zoom In' }],
    sample: (t, v) => {
      const k = rev(v, 'in')(t);
      const z = lerp(8.8, 2.9, k);
      const eye = eyeAt(A0);
      const d0 = Math.hypot(8.8 - eye[2], 1.6 - eye[1]);
      const d = Math.hypot(z - eye[2], 1.6 - eye[1]);
      // focal length proportional to distance: the subject keeps the same size, the background changes
      return { pos: [0.25, 1.6, z], target: eye, focal: 100 * (d / d0), fStop: 4, a: A0, b: null };
    },
  },
  {
    id: 'mv-crane', title: 'Crane Up / Down', short: 'CRANE', equip: 'crane', pivot: [0.3, 2.1, 10.6], arm: 7.0, duration: 7,
    variants: [{ id: 'up', label: 'Crane Up' }, { id: 'down', label: 'Crane Down' }],
    sample: (t, v) => {
      const k = rev(v, 'up')(t);
      const e = lerp(-1, 55, k) * DEG;
      const tip: Vec3 = [0.3, 2.1 + Math.sin(e) * 7, 10.6 - Math.cos(e) * 7];
      return { pos: [tip[0], tip[1] - 0.42, tip[2]], target: lerp3(eyeAt(A0), [0, 0.6, -3.5], k), focal: 28, fStop: 5.6, a: A0, b: null };
    },
  },
  {
    id: 'mv-jib', title: 'Jib Up / Down', short: 'JIB', equip: 'jib', pivot: [0.3, 1.45, 5.0], arm: 2.5, duration: 5,
    variants: [{ id: 'up', label: 'Jib Up' }, { id: 'down', label: 'Jib Down' }],
    sample: (t, v) => {
      const k = rev(v, 'up')(t);
      const e = lerp(-16, 40, k) * DEG;
      const tip: Vec3 = [0.3, 1.45 + Math.sin(e) * 2.5, 5.0 - Math.cos(e) * 2.5];
      return { pos: [tip[0], tip[1] - 0.32, tip[2]], target: lerp3([0, 1.35, 0.05], [0, 0.9, -3.5], k), focal: 28, fStop: 4, a: A0, b: null };
    },
  },
  {
    id: 'mv-drone', title: 'Drone Movement', short: 'DRONE', equip: 'drone', duration: 9,
    variants: [{ id: 'pullback', label: 'Pull Back + Rise' }, { id: 'flyover', label: 'Fly Over (Reveal)' }],
    sample: (t, v) => {
      if (v === 'flyover') {
        return { pos: lerp3([0.1, 2.0, 9.5], [0.1, 15, -15], t), target: lerp3(eyeAt(A0), [0, 0, -70], Math.min(1, t * 1.25)), focal: 24, fStop: 5.6, a: A0, b: null };
      }
      return { pos: lerp3([0.2, 1.75, 3.0], [0.2, 24, 30], t * t * (1.4 - 0.4 * t)), target: lerp3(eyeAt(A0), [0, 0, -6], t), focal: 24, fStop: 5.6, a: A0, b: null };
    },
  },
];

export const MOVE_MAP: Record<string, MoveDef> = Object.fromEntries(MOVES.map((m) => [m.id, m]));
export const isMoveId = (id: string | null | undefined): id is MoveId => !!id && id in MOVE_MAP;

/** Comparison pairs for the lab. sync = both rigs move together (the other one as a ghost in the workspace). */
export interface MovePair { id: string; title: string; a: [MoveId, string]; b: [MoveId, string]; sync: boolean }
export const MOVE_PAIRS: MovePair[] = [
  { id: 'pan-truck', title: 'Pan vs Truck', a: ['mv-pan', 'right'], b: ['mv-truck', 'right'], sync: true },
  { id: 'zoom-dolly', title: 'Zoom vs Dolly', a: ['mv-zoom', 'in'], b: ['mv-dolly', 'in'], sync: true },
  { id: 'tilt-pedestal', title: 'Tilt vs Pedestal', a: ['mv-tilt', 'up'], b: ['mv-pedestal', 'up'], sync: true },
  { id: 'track-truck', title: 'Tracking vs Truck', a: ['mv-tracking', 'follow'], b: ['mv-truck', 'right'], sync: false },
  { id: 'crane-jib', title: 'Crane vs Jib', a: ['mv-crane', 'up'], b: ['mv-jib', 'up'], sync: true },
  { id: 'drone-crane', title: 'Drone vs Crane', a: ['mv-drone', 'pullback'], b: ['mv-crane', 'up'], sync: true },
];
export const PAIR_MAP: Record<string, MovePair> = Object.fromEntries(MOVE_PAIRS.map((p) => [p.id, p]));
export const pairsOf = (id: MoveId) => MOVE_PAIRS.filter((p) => p.a[0] === id || p.b[0] === id);
