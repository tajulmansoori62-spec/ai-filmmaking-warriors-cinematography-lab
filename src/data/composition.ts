// Composition Lab: an outdoor park set (lake + horizon, pillars, staircase, curved path, railway) and
// the practical modes that teach composition with the real cinema camera.
// World: y up. The lake horizon lies towards -Z. Meera (main subject) usually stands near the origin.

import type { Vec3 } from './presets';

export type CompPose = 'stand' | 'wave' | 'talk' | 'cheer' | 'sit' | 'walk';
export type LightLook = 'golden' | 'dim' | 'harsh' | 'warm';
export type LineType = 'horizontal' | 'vertical' | 'diagonal' | 'curved' | 'converging';
export type BreathKind = 'head' | 'look' | 'lead';
export type CompModeId =
  | 'comp-basics'
  | 'comp-thirds'
  | 'comp-center'
  | 'comp-breathing'
  | 'comp-lines'
  | 'comp-depth'
  | 'comp-fourth'
  | 'comp-story';

export interface PersonSpot {
  x: number;
  z: number;
  /** ground height under the feet (stairs / terrace), default 0 */
  y?: number;
  /** degrees around Y, 0 = facing +Z (towards the usual camera side) */
  rot: number;
  pose: CompPose;
}

export interface CompVariant {
  id: string;
  label: string;
  /** one-line Hinglish explanation shown under the live view */
  text: string;
  cam: { position: Vec3; target?: Vec3; focal: number; fStop: number; focus?: number; roll?: number };
  /** Where Meera's eyes land in the frame (NDC: -1 left / bottom, +1 right / top). Solved by aiming the camera. */
  frame?: { u: number; v: number; horizonV?: number };
  meera: PersonSpot;
  arjun?: PersonSpot;
  light?: LightLook;
  /** gazebo (background layer) position */
  bg?: [number, number];
  /** extra set dressing switched on for this shot */
  props?: ('leaves' | 'flowers' | 'pole' | 'headPole')[];
  line?: LineType;
  breath?: BreathKind;
  fourthBroken?: boolean;
}

export interface CompMode {
  id: CompModeId;
  title: string;
  short: string;
  grid: boolean;
  variants: CompVariant[];
}

// ---------------------------------------------------------------------------
// Set layout (shared by the 3D set and the guide overlay)
export const SHORE_Z = -16.6;
export const LAKE_FAR_Z = -172;
export const BENCH: { x: number; z: number } = { x: -3.2, z: -4.6 }; // faces the lake (-Z)
export const RAIL_X = -9.5;
export const RAIL_GAUGE = 1.435;
export const RAIL_TOP = 0.46;
export const RAIL_Z0 = 14;
export const RAIL_Z1 = -170;
export const COLONNADE = { xIn: 9.6, xOut: 12.4, z0: 2, z1: -12, step: 2, h: 4.4, r: 0.22 };
export const STAIRS = { x0: -20.2, x1: -17.2, z0: 1.2, z1: -6.0, rise: 3.0, steps: 14 };
export const PLAYGROUND: [number, number] = [3.4, -5.6];
export const GAZEBO_DEFAULT: [number, number] = [2.4, -9.2];
export const DEPTH_FG: [number, number] = [-0.38, 2.95];
/** Curved park path (xz control points), from the camera side to the lake shore. */
export const PATH_POINTS: [number, number][] = [
  [3.0, 12],
  [2.6, 7],
  [1.3, 3.2],
  [-0.4, 0.9],
  [-1.6, -2.2],
  [-1.7, -5.4],
  [-0.4, -9.2],
  [1.0, -12.6],
  [0.6, SHORE_Z + 0.4],
];
export const PATH_WIDTH = 1.5;

export const EYE_STAND = 1.55; // Meera's eye height standing (metres)
export const EYE_SIT_DROP = 0.43; // how much lower the eyes are when she sits on the bench

const M0: PersonSpot = { x: 0, z: 0, rot: 0, pose: 'stand' };
const seated: PersonSpot = { x: BENCH.x, z: BENCH.z + 0.04, rot: 180, pose: 'sit' };
const third = 1 / 3;

// ---------------------------------------------------------------------------
export const COMP_MODES: CompMode[] = [
  {
    id: 'comp-basics',
    title: 'Composition Basics',
    short: 'BASICS',
    grid: false,
    variants: [
      {
        id: 'poor',
        label: 'Poor',
        text: 'Poor: subject edge par kat raha hai, horizon tedha hai aur pole sir se nikalta dikh raha hai. Nazar confuse hoti hai.',
        cam: { position: [-1.1, 1.95, 4.4], focal: 28, fStop: 5.6, roll: 7 },
        frame: { u: 0.8, v: -0.5 },
        meera: { ...M0, rot: -10 },
        props: ['pole'],
        bg: [2.4, -9.2],
      },
      {
        id: 'balanced',
        label: 'Balanced',
        text: 'Balanced: horizon seedha, Meera left third par, aur uske saamne khaali jagah. Frame saaf aur aaramdayak lagta hai.',
        cam: { position: [0.6, 1.55, 4.6], focal: 35, fStop: 5.6 },
        frame: { u: -third, v: third },
        meera: { ...M0, rot: 18 },
      },
      {
        id: 'cinematic',
        label: 'Cinematic',
        text: 'Cinematic: low angle, long lens, foreground mein blur leaves aur golden backlight. Wahi scene ab kahani jaisa feel hota hai.',
        cam: { position: [1.3, 1.32, 3.6], focal: 85, fStop: 2, focus: 3.85 },
        frame: { u: -third, v: 0.3 },
        meera: { ...M0, rot: 24 },
        props: ['leaves'],
      },
      {
        id: 'size-wide',
        label: 'Wide (Shot Size)',
        text: 'Same subject, different Shot Size: wide lens se Meera chhoti aur park bada dikhta hai.',
        cam: { position: [0.6, 1.5, 7.6], focal: 24, fStop: 5.6 },
        frame: { u: -third, v: 0.15 },
        meera: { ...M0, rot: 18 },
      },
      {
        id: 'size-close',
        label: 'Close (Shot Size)',
        text: 'Same subject, different Shot Size: 85mm lens se sirf chehra aur kandhe. Placement wahi hai.',
        cam: { position: [0.6, 1.55, 4.6], focal: 85, fStop: 2.8, focus: 4.62 },
        frame: { u: -third, v: third },
        meera: { ...M0, rot: 18 },
      },
      {
        id: 'place-left',
        label: 'Placed Left',
        text: 'Same Shot Size, different placement: Meera left third par, saamne khaali jagah.',
        cam: { position: [0.6, 1.55, 4.6], focal: 35, fStop: 5.6 },
        frame: { u: -third, v: third },
        meera: { ...M0, rot: 18 },
      },
      {
        id: 'place-right',
        label: 'Placed Right',
        text: 'Same Shot Size, different placement: Meera right third par. Frame ka balance badal gaya.',
        cam: { position: [0.6, 1.55, 4.6], focal: 35, fStop: 5.6 },
        frame: { u: third, v: third },
        meera: { ...M0, rot: -18 },
      },
      {
        id: 'bg-busy',
        label: 'Busy Background',
        text: 'Same subject + placement, different background: gazebo aur ek pole theek Meera ke sir ke peeche. Background bhara hua aur distracting lagta hai.',
        cam: { position: [0.6, 1.55, 4.6], focal: 35, fStop: 8 },
        frame: { u: -third, v: third },
        meera: { ...M0, rot: 18 },
        bg: [-0.9, -6.2],
        props: ['headPole'],
      },
      {
        id: 'bg-clean',
        label: 'Clean Background',
        text: 'Same subject + placement, different background: gazebo side mein hata diya aur background soft (shallow focus). Sirf Meera par nazar jaati hai.',
        cam: { position: [0.6, 1.55, 4.6], focal: 35, fStop: 1.4 },
        frame: { u: -third, v: third },
        meera: { ...M0, rot: 18 },
        bg: [7.5, -9.5],
      },
    ],
  },
  {
    id: 'comp-thirds',
    title: 'Rule of Thirds Lab',
    short: 'THIRDS',
    grid: true,
    variants: [
      {
        id: 'left',
        label: 'Left Intersection',
        text: 'Meera ki aankhein upper-left intersection par. Right side ki khaali jagah frame ko balance karti hai.',
        cam: { position: [0.3, 1.5, 5.4], focal: 40, fStop: 4 },
        frame: { u: -third, v: third },
        meera: { ...M0, rot: 20 },
      },
      {
        id: 'center',
        label: 'Center',
        text: 'Center placement: subject bilkul beech mein. Direct hai, par thoda static lag sakta hai.',
        cam: { position: [0.3, 1.5, 5.4], focal: 40, fStop: 4 },
        frame: { u: 0, v: 0.12 },
        meera: { ...M0, rot: 0 },
      },
      {
        id: 'right',
        label: 'Right Intersection',
        text: 'Meera ki aankhein upper-right intersection par. Ab left side ki jagah kahani ka hissa ban jaati hai.',
        cam: { position: [0.3, 1.5, 5.4], focal: 40, fStop: 4 },
        frame: { u: third, v: third },
        meera: { ...M0, rot: -20 },
      },
      {
        id: 'horizon-upper',
        label: 'Horizon Upper Third',
        text: 'Horizon upper third line par: zameen aur path zyada dikhte hain, frame grounded feel hota hai.',
        cam: { position: [0.4, 1.35, 10.5], focal: 24, fStop: 5.6 },
        frame: { u: -third, v: 0, horizonV: third },
        meera: { ...M0, rot: 20 },
      },
      {
        id: 'horizon-lower',
        label: 'Horizon Lower Third',
        text: 'Horizon lower third line par: sky zyada dikhta hai, frame khula aur hawa-dar lagta hai.',
        cam: { position: [0.4, 1.35, 10.5], focal: 24, fStop: 5.6 },
        frame: { u: -third, v: 0, horizonV: -third },
        meera: { ...M0, rot: 20 },
      },
    ],
  },
  {
    id: 'comp-center',
    title: 'Center vs Off-Center Lab',
    short: 'CENTER',
    grid: true,
    variants: [
      {
        id: 'center',
        label: 'Center',
        text: 'Center Composition: Meera bilkul beech mein. Stability, symmetry aur seedha attention.',
        cam: { position: [0, 1.5, 4.6], focal: 35, fStop: 4 },
        frame: { u: 0, v: 0.18 },
        meera: { ...M0 },
      },
      {
        id: 'off',
        label: 'Off-Center',
        text: 'Off-Center Composition: Meera left mein, right side mein playground dikhta hai. Natural look aur kahani ke liye jagah.',
        cam: { position: [0, 1.5, 4.6], focal: 35, fStop: 4 },
        frame: { u: -0.42, v: 0.18 },
        meera: { ...M0, rot: 28 },
      },
    ],
  },
  {
    id: 'comp-breathing',
    title: 'Breathing Space Lab',
    short: 'SPACE',
    grid: false,
    variants: [
      { id: 'head-good', label: 'Headroom: Good', breath: 'head', text: 'Good Headroom: sir ke upar thodi si jagah. Photo natural lagti hai.', cam: { position: [0.15, 1.5, 2.7], focal: 50, fStop: 2.8 }, frame: { u: 0, v: 0.5 }, meera: { ...M0 } },
      { id: 'head-little', label: 'Headroom: Too Little', breath: 'head', text: 'Too little Headroom: sir frame ke top se takra raha hai. Uncomfortable aur cramped.', cam: { position: [0.15, 1.5, 2.7], focal: 50, fStop: 2.8 }, frame: { u: 0, v: 0.7 }, meera: { ...M0 } },
      { id: 'head-much', label: 'Headroom: Too Much', breath: 'head', text: 'Too much Headroom: sir ke upar bahut khaali jagah. Character chhota aur "girta hua" lagta hai.', cam: { position: [0.15, 1.5, 2.7], focal: 50, fStop: 2.8 }, frame: { u: 0, v: -0.18 }, meera: { ...M0 } },
      { id: 'look-good', label: 'Look Room: Good', breath: 'look', text: 'Good Look Room: Meera right dekh rahi hai, aur right side mein khaali jagah hai.', cam: { position: [0.15, 1.5, 2.9], focal: 50, fStop: 2.8 }, frame: { u: -0.36, v: 0.36 }, meera: { ...M0, rot: 58 } },
      { id: 'look-little', label: 'Look Room: Too Little', breath: 'look', text: 'Too little Look Room: Meera frame ke edge ki taraf dekh rahi hai. Nazar deewar se takrati hai.', cam: { position: [0.15, 1.5, 2.9], focal: 50, fStop: 2.8 }, frame: { u: 0.5, v: 0.36 }, meera: { ...M0, rot: 58 } },
      { id: 'look-much', label: 'Look Room: Too Much', breath: 'look', text: 'Too much Look Room: Meera bilkul edge par, peeche ki taraf se kat rahi hai. Frame unbalanced.', cam: { position: [0.15, 1.5, 2.9], focal: 50, fStop: 2.8 }, frame: { u: -0.78, v: 0.36 }, meera: { ...M0, rot: 58 } },
      { id: 'lead-good', label: 'Lead Room: Good', breath: 'lead', text: 'Good Lead Room: Meera right ki taraf chal rahi hai, aur aage chalne ki jagah hai.', cam: { position: [0.2, 1.45, 4.6], focal: 35, fStop: 4 }, frame: { u: -0.4, v: 0.3 }, meera: { ...M0, rot: 90, pose: 'walk' } },
      { id: 'lead-little', label: 'Lead Room: Too Little', breath: 'lead', text: 'Too little Lead Room: chalne ki direction mein jagah nahi. Lagta hai woh frame se takra jayegi.', cam: { position: [0.2, 1.45, 4.6], focal: 35, fStop: 4 }, frame: { u: 0.55, v: 0.3 }, meera: { ...M0, rot: 90, pose: 'walk' } },
      { id: 'lead-much', label: 'Lead Room: Too Much', breath: 'lead', text: 'Too much Lead Room: Meera peeche ke edge par chipki hai. Frame khaali aur ajeeb lagta hai.', cam: { position: [0.2, 1.45, 4.6], focal: 35, fStop: 4 }, frame: { u: -0.86, v: 0.3 }, meera: { ...M0, rot: 90, pose: 'walk' } },
    ],
  },
  {
    id: 'comp-lines',
    title: 'Leading Lines Lab',
    short: 'LINES',
    grid: false,
    variants: [
      {
        id: 'horizontal',
        label: 'Horizontal',
        line: 'horizontal',
        text: 'Horizontal Lines: lake ka horizon, shoreline aur railing left se right jaate hain. Peace aur calmness.',
        cam: { position: [-0.9, 2.5, -11], target: [0.4, 1.2, -40], focal: 28, fStop: 5.6 },
        frame: { u: third, v: -0.3, horizonV: third },
        meera: { x: 1.6, z: SHORE_Z + 0.75, rot: 175, pose: 'stand' },
      },
      {
        id: 'vertical',
        label: 'Vertical',
        line: 'vertical',
        text: 'Vertical Lines: oonche pillars upar-neeche jaate hain. Height, power aur authority.',
        cam: { position: [7.0, 1.05, -4.7], focal: 24, fStop: 5.6 },
        frame: { u: 0.08, v: 0.05 },
        meera: { x: 11, z: -5.2, rot: -90, pose: 'stand' },
      },
      {
        id: 'diagonal',
        label: 'Diagonal',
        line: 'diagonal',
        text: 'Diagonal Lines: seedhiyaan aur railing ek corner se doosre corner tak. Energy aur movement.',
        cam: { position: [-12.6, 1.45, 5.0], focal: 28, fStop: 5.6 },
        frame: { u: 0.3, v: 0.3 },
        meera: { x: -18.7, z: -2.14, y: 1.5, rot: 25, pose: 'stand' },
      },
      {
        id: 'curved',
        label: 'Curved',
        line: 'curved',
        text: 'Curved Lines: ghumaavdaar path nazar ko dheere se Meera tak le jaata hai. Softness aur elegance.',
        cam: { position: [2.6, 3.6, 11.5], focal: 28, fStop: 5.6 },
        frame: { u: -0.05, v: -0.12 },
        meera: { x: -1.65, z: -6.4, rot: 160, pose: 'stand' },
      },
      {
        id: 'converging',
        label: 'Converging',
        line: 'converging',
        text: 'Converging Lines: railway tracks door jaakar ek point par milte dikhte hain. Depth aur direction.',
        cam: { position: [RAIL_X + 0.05, 1.35, 12.5], target: [RAIL_X, 1.0, -30], focal: 28, fStop: 5.6 },
        frame: { u: 0.08, v: -0.05, horizonV: -0.05 },
        meera: { x: RAIL_X + 1.3, z: -2.5, rot: 180, pose: 'stand' },
      },
    ],
  },
  {
    id: 'comp-depth',
    title: 'Visual Depth Lab',
    short: 'DEPTH',
    grid: false,
    variants: [
      {
        id: 'layers',
        label: '3 Layers',
        text: 'Foreground (flowers) + Midground (Meera) + Background (gazebo, trees, lake). Teeno layers se frame mein depth aati hai.',
        cam: { position: [0.35, 1.45, 4.9], focal: 40, fStop: 4, focus: 4.95 },
        frame: { u: 0.12, v: 0.3 },
        meera: { ...M0, rot: -8 },
        bg: GAZEBO_DEFAULT,
      },
      {
        id: 'flat',
        label: 'Flat (No Depth)',
        text: 'Flat frame: foreground hata diya aur camera seedha saamne. Layers kam, scene flat lagta hai.',
        cam: { position: [0, 1.5, 4.9], focal: 40, fStop: 5.6 },
        frame: { u: 0, v: 0.3 },
        meera: { ...M0 },
        bg: [7.5, -9.5],
      },
    ],
  },
  {
    id: 'comp-fourth',
    title: 'Fourth Wall Lab',
    short: '4TH WALL',
    grid: false,
    variants: [
      {
        id: 'maintained',
        label: 'Fourth Wall Maintained',
        text: 'Fourth Wall Maintained: Meera sirf Arjun se baat kar rahi hai. Camera ko ignore karti hai, jaise woh wahan hai hi nahi.',
        cam: { position: [0.1, 1.52, 3.7], target: [0.05, 1.45, 0], focal: 35, fStop: 4 },
        meera: { x: -0.42, z: 0, rot: 78, pose: 'talk' },
        arjun: { x: 0.55, z: -0.12, rot: -98, pose: 'stand' },
      },
      {
        id: 'broken',
        label: 'Fourth Wall Broken',
        fourthBroken: true,
        text: 'Fourth Wall Break: Meera camera ki taraf mudkar seedha audience se baat karti hai. Direct eye contact.',
        cam: { position: [0.1, 1.52, 3.7], target: [0.05, 1.45, 0], focal: 35, fStop: 4 },
        meera: { x: -0.42, z: 0, rot: 0, pose: 'talk' },
        arjun: { x: 0.55, z: -0.12, rot: -98, pose: 'stand' },
      },
    ],
  },
  {
    id: 'comp-story',
    title: 'Visual Storytelling Lab',
    short: 'STORY',
    grid: false,
    variants: [
      {
        id: 'loneliness',
        label: 'Loneliness',
        light: 'dim',
        text: 'Loneliness: wide frame, Meera chhoti, aas-paas bahut negative space. Akelapan feel hota hai.',
        cam: { position: [0.6, 2.1, 3.6], focal: 28, fStop: 5.6 },
        frame: { u: -third, v: -third },
        meera: seated,
      },
      {
        id: 'anxiety',
        label: 'Anxiety',
        light: 'harsh',
        text: 'Anxiety: bahut tight frame, sir ke upar aur saamne jagah nahi, halka tilt. Pressure aur tension.',
        cam: { position: [-3.05, 1.12, -6.75], focal: 85, fStop: 2, focus: 2.12, roll: -6 },
        frame: { u: 0.3, v: 0.55 },
        meera: seated,
      },
      {
        id: 'hope',
        label: 'Hope',
        light: 'golden',
        text: 'Hope: railing aur railway ki lines nazar ko door lake aur golden light tak le jaati hain, jahan Meera kisi ka wait kar rahi hai. Uske aage khuli jagah.',
        cam: { position: [-0.4, 1.25, -2.6], focal: 28, fStop: 5.6 },
        frame: { u: -third, v: -0.1 },
        meera: seated,
      },
      {
        id: 'peace',
        label: 'Peace',
        light: 'warm',
        text: 'Peace: balanced frame, foreground flowers, natural depth aur soft warm light. Scene shaant lagta hai.',
        cam: { position: [-0.4, 1.25, -8.6], focal: 40, fStop: 2.8 },
        frame: { u: -third, v: 0.18 },
        meera: seated,
        props: ['flowers'],
      },
      {
        id: 'basic',
        label: 'Basic Prompt',
        light: 'golden',
        text: 'Basic Prompt jaisa result: sab kuch dikh raha hai, par koi emotion ya soch-samajhkar kiya arrangement nahi.',
        cam: { position: [-3.2, 1.3, -9.4], focal: 35, fStop: 5.6 },
        frame: { u: 0, v: 0 },
        meera: seated,
      },
    ],
  },
];

export const COMP_MAP = Object.fromEntries(COMP_MODES.map((m) => [m.id, m])) as Record<CompModeId, CompMode>;
export const isCompMode = (id: string | null): id is CompModeId => !!id && id in COMP_MAP;
export const variantOf = (mode: CompModeId, vid: string) => COMP_MAP[mode].variants.find((v) => v.id === vid) ?? COMP_MAP[mode].variants[0];

/** Default mode-level state used by the store. */
export interface CompState {
  variant: string;
  meera: PersonSpot;
  arjun: PersonSpot | null;
  light: LightLook;
  bg: [number, number];
  props: string[];
  frame: { u: number; v: number; horizonV?: number } | null;
  /** depth lab: forward/back offsets (m, + = towards the camera) */
  fgZ: number;
  mgZ: number;
  bgZ: number;
  fourthBroken: boolean;
  grid: boolean;
  guides: boolean;
}

export function compStateFor(mode: CompModeId, vid?: string, keep?: Partial<CompState>): CompState {
  const v = variantOf(mode, vid ?? COMP_MAP[mode].variants[0].id);
  return {
    variant: v.id,
    meera: { ...v.meera },
    arjun: v.arjun ? { ...v.arjun } : null,
    light: v.light ?? 'golden',
    bg: v.bg ?? GAZEBO_DEFAULT,
    props: v.props ?? [],
    frame: v.frame ? { ...v.frame } : null,
    fgZ: 0,
    mgZ: 0,
    bgZ: 0,
    fourthBroken: !!v.fourthBroken,
    grid: keep?.grid ?? COMP_MAP[mode].grid,
    guides: keep?.guides ?? true,
  };
}

/** World-space polylines the Leading Lines guide highlights (also used by the Hope treatment). */
export function linePolylines(type: LineType): Vec3[][] {
  switch (type) {
    case 'horizontal':
      return [
        [[-150, 0.6, LAKE_FAR_Z + 2], [150, 0.6, LAKE_FAR_Z + 2]],
        [[-9, 0.05, SHORE_Z], [9, 0.05, SHORE_Z]],
        [[-6, 1.0, SHORE_Z + 0.3], [6, 1.0, SHORE_Z + 0.3]],
      ];
    case 'vertical': {
      const out: Vec3[][] = [];
      for (let z = COLONNADE.z0; z >= COLONNADE.z1; z -= COLONNADE.step) out.push([[COLONNADE.xIn - COLONNADE.r, 0.2, z], [COLONNADE.xIn - COLONNADE.r, COLONNADE.h, z]]);
      return out;
    }
    case 'diagonal': {
      const { x0, x1, z0, z1, rise } = STAIRS;
      return [
        [[x1 + 0.05, 1.0, z0], [x1 + 0.05, rise + 1.0, z1]],
        [[x0 - 0.05, 1.0, z0], [x0 - 0.05, rise + 1.0, z1]],
        [[x1, 0.02, z0], [x1, rise + 0.02, z1]],
      ];
    }
    case 'curved':
      return pathEdges();
    case 'converging':
      return [
        [[RAIL_X - RAIL_GAUGE / 2, RAIL_TOP, RAIL_Z0 - 1], [RAIL_X - RAIL_GAUGE / 2, RAIL_TOP, RAIL_Z1]],
        [[RAIL_X + RAIL_GAUGE / 2, RAIL_TOP, RAIL_Z0 - 1], [RAIL_X + RAIL_GAUGE / 2, RAIL_TOP, RAIL_Z1]],
      ];
  }
}

/** Catmull-Rom sampled centre line of the path. */
export function pathCenter(samples = 80): [number, number][] {
  const p = PATH_POINTS;
  const out: [number, number][] = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / (samples - 1)) * (p.length - 1);
    const k = Math.min(p.length - 2, Math.floor(t));
    const f = t - k;
    const p0 = p[Math.max(0, k - 1)], p1 = p[k], p2 = p[k + 1], p3 = p[Math.min(p.length - 1, k + 2)];
    const cr = (a: number, b: number, c: number, d: number) =>
      0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
    out.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
  }
  return out;
}

export function pathEdges(): Vec3[][] {
  const c = pathCenter(60);
  const L: Vec3[] = [], R: Vec3[] = [];
  c.forEach((pt, i) => {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const h = PATH_WIDTH / 2;
    L.push([pt[0] - dz * h, 0.04, pt[1] + dx * h]);
    R.push([pt[0] + dz * h, 0.04, pt[1] - dx * h]);
  });
  return [L, R];
}
