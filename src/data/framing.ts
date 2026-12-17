// Camera Framing Lab: the cast of realistic actors and how each framing preset arranges them.
// All actors are Microsoft Rocketbox avatars (MIT licence). The event venue (stage + LED screen) sits
// behind the group at z < -4; the group stands around the origin and faces +Z (towards the camera).

export interface AvatarSpec {
  key: string;
  name: string;
  /** glTF / GLB file (public folder). */
  url: string;
  /** Texture path prefix: `${tex}body_color.jpg`, `${tex}head_color.jpg`, ... */
  tex: string;
  /** Top of head, metres. */
  height: number;
}

export const AVATARS: AvatarSpec[] = [
  { key: 'actor', name: 'Arjun', url: 'models/actor/actor.gltf.json', tex: 'models/actor/m004_', height: 1.77 },
  { key: 'actress', name: 'Meera', url: 'models/actress/actress.gltf.json', tex: 'models/actress/f007_', height: 1.66 },
  { key: 'm04', name: 'Kabir', url: 'models/cast/m04/m04.gltf.json', tex: 'models/cast/m04/', height: 1.78 },
  { key: 'f01', name: 'Priya', url: 'models/cast/f01/f01.gltf.json', tex: 'models/cast/f01/', height: 1.63 },
  { key: 'm06', name: 'Rohan', url: 'models/cast/m06/m06.gltf.json', tex: 'models/cast/m06/', height: 1.75 },
  { key: 'f17', name: 'Neha', url: 'models/cast/f17/f17.gltf.json', tex: 'models/cast/f17/', height: 1.62 },
  { key: 'm08', name: 'Vikram', url: 'models/cast/m08/m08.gltf.json', tex: 'models/cast/m08/', height: 1.8 },
  { key: 'f03', name: 'Sana', url: 'models/cast/f03/f03.gltf.json', tex: 'models/cast/f03/', height: 1.65 },
  { key: 'm15', name: 'Aman', url: 'models/cast/m15/m15.gltf.json', tex: 'models/cast/m15/', height: 1.72 },
];
export const AVATAR_MAP: Record<string, AvatarSpec> = Object.fromEntries(AVATARS.map((a) => [a.key, a]));

export type Pose = 'stand' | 'wave' | 'talk' | 'cheer' | 'sit' | 'walk';

export interface CastMember {
  id: string;
  avatar: string;
  x: number;
  z: number;
  /** Degrees around Y. 0 = facing +Z (the camera side). */
  rot: number;
  pose: Pose;
  visible: boolean;
  /** POV owner: seen in the workspace, never by the cinema camera (the camera is his eyes). */
  pov?: boolean;
  /** Short role shown in the info card. */
  role: string;
}

type Spot = [avatar: string, x: number, z: number, rot: number, pose: Pose, role: string];
const cast = (spots: Spot[], pov?: string): CastMember[] =>
  spots.map(([avatar, x, z, rot, pose, role], i) => ({ id: `p${i + 1}`, avatar, x, z, rot, pose, role, visible: true, pov: avatar === pov }));

// Two people talking face to face (same arrangement for OTS, Dirty Single and Clean Single).
const CONVERSATION: Spot[] = [
  ['actor', 0, 0, 0, 'talk', 'Main character: camera inka chehra dikhata hai'],
  ['actress', -0.3, 1.18, 166, 'stand', 'Saamne wali character: camera ke paas, peeth camera ki taraf'],
];

/** Who stands where for every Camera Framing Lab preset. */
export const FRAMING_LAYOUTS: Record<string, CastMember[]> = {
  'fr-single': cast([['actor', 0, 0, 0, 'stand', 'Akela character: poora attention isi par']]),
  'two-shot': cast([
    ['actor', -0.38, 0, 16, 'talk', 'Pehla character: dost se baat kar raha hai'],
    ['actress', 0.38, 0.04, -18, 'stand', 'Doosra character: baat sun rahi hai'],
  ]),
  'three-shot': cast([
    ['m04', -0.8, 0.16, 22, 'stand', 'Teen dosto mein se ek'],
    ['actor', 0, 0, 0, 'talk', 'Beech wala dost: baat kar raha hai'],
    ['actress', 0.78, 0.14, -22, 'stand', 'Teen dosto mein se ek'],
  ]),
  'four-shot': cast([
    ['m06', -1.14, 0.24, 18, 'stand', 'Family member'],
    ['actress', -0.38, 0.02, 6, 'stand', 'Family member'],
    ['actor', 0.38, 0, -6, 'stand', 'Family member'],
    ['f01', 1.12, 0.22, -18, 'wave', 'Family member: hath hila rahi hai'],
  ]),
  'five-shot': cast([
    ['f17', -1.46, 0.36, 22, 'stand', 'Team member'],
    ['m04', -0.74, 0.1, 10, 'stand', 'Team member'],
    ['actor', 0, 0, 0, 'talk', 'Team leader: beech mein'],
    ['actress', 0.74, 0.1, -10, 'stand', 'Team member'],
    ['m06', 1.46, 0.36, -22, 'wave', 'Team member'],
  ]),
  'crowd-shot': [],
  'pov-shot': cast(
    [
      ['actress', 0, 0, 0, 'wave', 'Dost: seedha "tumhari" aankhon mein dekh kar hath hila rahi hai'],
      ['actor', 0.04, 1.32, 180, 'stand', 'POV character: camera inki aankhein hai, isliye live view mein yeh nahi dikhte'],
    ],
    'actor',
  ),
  'fr-ots': cast(CONVERSATION),
  'dirty-single': cast(CONVERSATION),
  'fr-clean-single': cast(CONVERSATION),
};

export const CROWD_DEFAULT = 72;
export const CROWD_MIN = 20;
export const CROWD_MAX = 120;
export const CROWD_STEP = 8;

/** Small deterministic random generator so the crowd looks the same every time. */
function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface CrowdSpot {
  avatar: string;
  x: number;
  z: number;
  rot: number;
  scale: number;
  pose: Pose;
}

/** Crowd at the event, facing the stage (-Z). Rows fill from the stage barrier backwards. */
export function crowdSpots(count: number): CrowdSpot[] {
  const r = rand(7);
  const out: CrowdSpot[] = [];
  for (let row = 0; out.length < count && row < 20; row++) {
    const z = -3.05 + row * 0.74;
    const half = 3.3 + row * 0.32;
    const n = Math.floor((half * 2) / 0.66);
    for (let i = 0; i <= n && out.length < count; i++) {
      const x = -half + (i / n) * half * 2 + (r() - 0.5) * 0.26 + (row % 2 ? 0.2 : 0);
      const k = Math.floor(r() * AVATARS.length);
      const p = r();
      out.push({
        avatar: AVATARS[k].key,
        x,
        z: z + (r() - 0.5) * 0.24,
        rot: 180 + (r() - 0.5) * 40 - x * 3,
        scale: 0.95 + r() * 0.09,
        pose: p < 0.2 ? 'cheer' : p < 0.32 ? 'wave' : 'stand',
      });
    }
  }
  return out;
}
