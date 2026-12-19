// Realistic actors (Microsoft Rocketbox avatars, MIT licence): glTF geometry + skeleton, JPG/PNG textures.
// The T-pose skeleton is posed into a relaxed standing pose at load time; a light idle breath runs per frame.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Pose } from '../../data/framing';
import { Anchor, Selectable } from '../../three/helpers';
import { useSim } from '../../state/store';
import { asset } from '../../assetUrl';
import { sceneOf } from '../../data/presets';
import { isMoveId, type CastPose } from '../../data/movements';
import { moveRt } from '../../state/moves';

type V3 = [number, number, number];

const texLoader = new THREE.TextureLoader();
function tex(url: string, srgb: boolean) {
  const t = texLoader.load(asset(url));
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Rotate a bone (in world space) so the direction from it to `child` points along `dir`. */
function aimBone(bone: THREE.Bone, child: THREE.Object3D, dir: THREE.Vector3) {
  bone.updateWorldMatrix(true, true);
  const a = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
  const b = new THREE.Vector3().setFromMatrixPosition(child.matrixWorld);
  const cur = b.sub(a);
  if (!(cur.lengthSq() > 1e-12) || !(dir.lengthSq() > 1e-12)) return; // degenerate (or NaN): keep the pose
  cur.normalize();
  const delta = new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize());
  const worldQ = new THREE.Quaternion();
  bone.getWorldQuaternion(worldQ);
  const parentQ = new THREE.Quaternion();
  bone.parent!.getWorldQuaternion(parentQ);
  const q = parentQ.invert().multiply(delta.multiply(worldQ));
  if (!Number.isFinite(q.x + q.y + q.z + q.w)) return;
  bone.quaternion.copy(q);
  bone.updateWorldMatrix(false, true);
}

export interface ActorSpec {
  url: string; // glTF / GLB in the public folder
  tex: string; // texture prefix, e.g. models/actor/m004_
  height: number; // metres, top of head
}

export type PreparedActor = ReturnType<typeof prepareActor>;
const prepared = new WeakMap<GLTF, PreparedActor>();

/** Materials, scale and poses are set up once per loaded model (shared by every component that uses it). */
export function getPrepared(gltf: GLTF, spec: ActorSpec) {
  let p = prepared.get(gltf);
  if (!p) {
    p = prepareActor(gltf, spec);
    prepared.set(gltf, p);
  }
  return p;
}

function usePreparedActor(spec: ActorSpec) {
  // glTF converted once from the Rocketbox FBX; textures are loaded separately below.
  const gltf = useLoader(GLTFLoader, asset(spec.url));
  return useMemo(() => getPrepared(gltf, spec), [gltf, spec]);
}

function prepareActor(gltf: GLTF, spec: ActorSpec) {
  {
    const root = gltf.scene;
    // --- materials: physically based, with normal maps and alpha-tested hair/lashes
    const p = spec.tex;
    const body = new THREE.MeshStandardMaterial({ map: tex(`${p}body_color.jpg`, true), normalMap: tex(`${p}body_normal.jpg`, false), roughness: 0.78, metalness: 0 });
    const head = new THREE.MeshStandardMaterial({ map: tex(`${p}head_color.jpg`, true), normalMap: tex(`${p}head_normal.jpg`, false), roughness: 0.52, metalness: 0 });
    head.normalScale.set(0.8, 0.8);
    let hairMat: THREE.MeshStandardMaterial | null = null;
    const hair = () => (hairMat ??= new THREE.MeshStandardMaterial({ map: tex(`${p}opacity_color.png`, true), roughness: 0.6, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide }));
    root.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = list.map((mat) => (/head/i.test(mat.name) ? head : /opacity/i.test(mat.name) ? hair() : body));
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
    });

    // --- scale to the requested height (FBX units are centimetres)
    const box = new THREE.Box3().setFromObject(root);
    const s = spec.height / (box.max.y - box.min.y);
    root.scale.setScalar(s);
    root.updateMatrixWorld(true);

    // --- relaxed standing pose: arms down beside the body, elbows slightly bent
    const bone = (n: string) => root.getObjectByName(n) as THREE.Bone | undefined;
    const sides: ['L' | 'R', number][] = [['L', 1], ['R', -1]];
    const aim = (from: string, to: string, d: [number, number, number]) => {
      const a = bone(from), b = bone(to);
      if (a && b) aimBone(a, b, new THREE.Vector3(...d));
    };
    for (const [side, sx] of sides) {
      aim(`Bip01_${side}_UpperArm`, `Bip01_${side}_Forearm`, [0.16 * sx, -1, 0.02]);
      aim(`Bip01_${side}_Forearm`, `Bip01_${side}_Hand`, [0.06 * sx, -1, 0.2]);
    }
    root.updateMatrixWorld(true);

    const bones: THREE.Bone[] = [];
    root.traverse((o) => { if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone); });
    const snap = () => bones.map((b) => b.quaternion.clone());
    const stand = snap();
    const pelvis = new THREE.Vector3();
    bone('Bip01_Pelvis')?.getWorldPosition(pelvis);

    // --- seated pose (restaurant): thighs forward, shins down, forearms resting on the table
    for (const [side, sx] of sides) {
      aim(`Bip01_${side}_Thigh`, `Bip01_${side}_Calf`, [0.1 * sx, -0.06, 1]);
      aim(`Bip01_${side}_Calf`, `Bip01_${side}_Foot`, [0.02 * sx, -1, 0.12]);
      aim(`Bip01_${side}_UpperArm`, `Bip01_${side}_Forearm`, [0.12 * sx, -1, 0.42]);
      aim(`Bip01_${side}_Forearm`, `Bip01_${side}_Hand`, [-0.32 * sx, 0.05, 1]);
    }
    root.updateMatrixWorld(true);
    const sit = snap();
    bones.forEach((b, i) => b.quaternion.copy(stand[i]));
    root.updateMatrixWorld(true);
    /** How far the body must drop so the hips rest on a 0.47 m seat. */
    const seatDrop = pelvis.y - 0.56;
    const setPose = (seated: boolean) => {
      const q = seated ? sit : stand;
      bones.forEach((b, i) => b.quaternion.copy(q[i]));
    };

    const headBone = bone('Bip01_Head');
    const spine = bone('Bip01_Spine1');
    const headPos = new THREE.Vector3();
    headBone?.getWorldPosition(headPos);
    (window as unknown as { __actors?: number }).__actors = ((window as unknown as { __actors?: number }).__actors ?? 0) + 1;
    return { root, spine, spineRest: spine?.quaternion.clone(), headPos, setPose, seatDrop, stand };
  }
}

/** A posed copy of a prepared actor (own skeleton, shared geometry + materials) for the Framing Lab cast and crowd. */
export function clonePerson(a: PreparedActor, pose: Pose) {
  const root = skeletonClone(a.root) as THREE.Object3D;
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  const bones: THREE.Bone[] = [];
  root.traverse((o) => { if ((o as THREE.Bone).isBone) bones.push(o as THREE.Bone); });
  bones.forEach((b, i) => a.stand[i] && b.quaternion.copy(a.stand[i]));
  root.updateMatrixWorld(true);
  const bone = (n: string) => root.getObjectByName(n) as THREE.Bone | undefined;
  const aim = (from: string, to: string, d: [number, number, number]) => {
    const x = bone(from), y = bone(to);
    if (x && y) aimBone(x, y, new THREE.Vector3(...d));
  };
  // directions are in the model's own space: it faces +Z, its left hand is on +X
  if (pose === 'wave') {
    aim('Bip01_R_UpperArm', 'Bip01_R_Forearm', [-0.55, 0.35, 0.3]);
    aim('Bip01_R_Forearm', 'Bip01_R_Hand', [-0.1, 1, 0.12]);
  } else if (pose === 'cheer') {
    aim('Bip01_R_UpperArm', 'Bip01_R_Forearm', [-0.25, 1, 0.1]);
    aim('Bip01_R_Forearm', 'Bip01_R_Hand', [-0.05, 1, 0.05]);
    aim('Bip01_L_UpperArm', 'Bip01_L_Forearm', [0.3, 0.9, 0.12]);
    aim('Bip01_L_Forearm', 'Bip01_L_Hand', [0.08, 1, 0.05]);
  } else if (pose === 'talk') {
    aim('Bip01_R_UpperArm', 'Bip01_R_Forearm', [-0.16, -1, 0.22]);
    aim('Bip01_R_Forearm', 'Bip01_R_Hand', [-0.25, 0.25, 1]);
  } else if (pose === 'sit') {
    // hips stay where the root is; the caller lowers the root by seatDrop onto a 0.47 m seat
    for (const [side, sx] of [['L', 1], ['R', -1]] as const) {
      aim(`Bip01_${side}_Thigh`, `Bip01_${side}_Calf`, [0.12 * sx, -0.06, 1]);
      aim(`Bip01_${side}_Calf`, `Bip01_${side}_Foot`, [0.02 * sx, -1, 0.1]);
      aim(`Bip01_${side}_UpperArm`, `Bip01_${side}_Forearm`, [0.1 * sx, -1, 0.32]);
      aim(`Bip01_${side}_Forearm`, `Bip01_${side}_Hand`, [-0.3 * sx, -0.4, 1]);
    }
  } else if (pose === 'walk') {
    aim('Bip01_L_Thigh', 'Bip01_L_Calf', [0.05, -1, 0.36]);
    aim('Bip01_L_Calf', 'Bip01_L_Foot', [0.03, -1, 0.06]);
    aim('Bip01_R_Thigh', 'Bip01_R_Calf', [-0.05, -1, -0.26]);
    aim('Bip01_R_Calf', 'Bip01_R_Foot', [-0.03, -1, -0.5]);
    aim('Bip01_L_UpperArm', 'Bip01_L_Forearm', [0.14, -1, -0.3]);
    aim('Bip01_R_UpperArm', 'Bip01_R_Forearm', [-0.14, -1, 0.32]);
    aim('Bip01_R_Forearm', 'Bip01_R_Hand', [-0.05, -1, 0.5]);
  }
  root.updateMatrixWorld(true);
  return root;
}

function useBreath(spine: THREE.Bone | undefined, rest: THREE.Quaternion | undefined, phase = 0) {
  const q = useRef(new THREE.Quaternion());
  const e = useRef(new THREE.Euler());
  useFrame(({ clock }) => {
    if (!spine || !rest) return;
    const t = clock.elapsedTime * 1.3 + phase;
    e.current.set(0, 0, Math.sin(t) * 0.006);
    spine.quaternion.copy(rest).multiply(q.current.setFromEuler(e.current));
  });
}

export const ACTOR: ActorSpec = { url: 'models/actor/actor.gltf.json', tex: 'models/actor/m004_', height: 1.77 };
export const ACTRESS: ActorSpec = { url: 'models/actress/actress.gltf.json', tex: 'models/actress/f007_', height: 1.66 };

/** In the Camera Framing Lab the event cast replaces the two studio actors. */
function useInEvent() {
  // the event venue and the Composition park have their own cast (the Movement Lab uses the studio actors)
  return useSim((s) => sceneOf(s.presetId) === 'event' || (sceneOf(s.presetId) === 'park' && !isMoveId(s.presetId)));
}

const DEG = Math.PI / 180;
const _q = new THREE.Quaternion();
const _d = new THREE.Vector3();
/** Procedural walk cycle on the Rocketbox skeleton (phase in radians, one stride per 2π). */
function walkPose(a: PreparedActor, phase: number) {
  a.setPose(false);
  const root = a.root;
  root.updateMatrixWorld(true);
  root.getWorldQuaternion(_q);
  const bone = (n: string) => root.getObjectByName(n) as THREE.Bone | undefined;
  const aim = (from: string, to: string, x: number, y: number, z: number) => {
    const b = bone(from), c = bone(to);
    if (b && c) aimBone(b, c, _d.set(x, y, z).normalize().applyQuaternion(_q));
  };
  const s = Math.sin(phase), c = Math.cos(phase);
  const swing = 0.42;
  aim('Bip01_L_Thigh', 'Bip01_L_Calf', 0.05, -1, swing * s);
  aim('Bip01_L_Calf', 'Bip01_L_Foot', 0.03, -1, swing * s - Math.max(0, c) * 0.6);
  aim('Bip01_R_Thigh', 'Bip01_R_Calf', -0.05, -1, -swing * s);
  aim('Bip01_R_Calf', 'Bip01_R_Foot', -0.03, -1, -swing * s - Math.max(0, -c) * 0.6);
  aim('Bip01_L_UpperArm', 'Bip01_L_Forearm', 0.16, -1, -0.32 * s);
  aim('Bip01_L_Forearm', 'Bip01_L_Hand', 0.06, -1, 0.3 - 0.2 * s);
  aim('Bip01_R_UpperArm', 'Bip01_R_Forearm', -0.16, -1, 0.32 * s);
  aim('Bip01_R_Forearm', 'Bip01_R_Hand', -0.06, -1, 0.3 + 0.2 * s);
}

/** Places a studio actor where the Movement Lab wants it (position, facing, walk). */
function useMovePose(a: PreparedActor, g: React.MutableRefObject<THREE.Group>, pick: () => CastPose | null, base: () => { p: V3; r: number }) {
  const walking = useRef(false);
  useFrame(() => {
    const grp = g.current;
    if (!grp) return;
    const pose = moveRt.id ? pick() : null;
    if (pose) {
      grp.position.set(pose.x, 0, pose.z);
      grp.rotation.set(0, pose.rot * DEG, 0);
      if (pose.walk !== undefined) {
        grp.position.y = -0.022 * (1 - Math.cos(pose.walk * 2)) * 0.5;
        walkPose(a, pose.walk);
        walking.current = true;
      } else if (walking.current) {
        a.setPose(false);
        walking.current = false;
      }
      return;
    }
    if (walking.current) {
      a.setPose(false);
      walking.current = false;
    }
    const b = base();
    grp.position.set(...b.p);
    grp.rotation.set(0, b.r, 0);
  });
}

function useSeated(a: { setPose: (b: boolean) => void }) {
  const seated = useSim((s) => sceneOf(s.presetId) === 'restaurant');
  useEffect(() => a.setPose(seated), [a, seated]);
  return seated;
}

/** Main subject at the origin, facing +Z (towards the camera presets). Sits in the restaurant booth. */
export function MainActor() {
  const a = usePreparedActor(ACTOR);
  const seated = useSeated(a);
  useBreath(a.spine, a.spineRest);
  const event = useInEvent();
  const g = useRef<THREE.Group>(null!);
  useMovePose(a, g, () => moveRt.a, () => ({ p: seated ? [0, -a.seatDrop, 0] : [0, 0, 0], r: 0 }));
  return (
    <group ref={g} position={seated ? [0, -a.seatDrop, 0] : [0, 0, 0]} visible={!event}>
      <Selectable id="subject">
        <primitive object={a.root} />
        <Anchor id="subject" position={[0.14, 1.82, 0]} />
        <Anchor id="subject-eye" position={[0, 1.63, 0.09]} />
      </Selectable>
    </group>
  );
}

/** Second actor: faces the main actor (Over the Shoulder in the studio, across the table in the restaurant). */
export function SecondActor() {
  const on = useSim((s) => s.secondActor);
  const a = usePreparedActor(ACTRESS);
  const seated = useSeated(a);
  useBreath(a.spine, a.spineRest, 1.7);
  const g = useRef<THREE.Group>(null!);
  const event = useInEvent();
  const inMove = useSim((s) => isMoveId(s.presetId));
  useEffect(() => {
    g.current.visible = on && !event && !inMove;
  }, [on, event, inMove]);
  const pos: V3 = seated ? [0.04, -a.seatDrop, 1.32] : [-0.3, 0, 1.18];
  const rotY = seated ? Math.PI : Math.PI - 0.25;
  useMovePose(a, g, () => moveRt.b, () => ({ p: pos, r: rotY }));
  // in the Movement Lab the second actor is on set only when the movement needs her
  useFrame(() => {
    if (inMove && g.current) g.current.visible = !!moveRt.b;
  });
  return (
    <group ref={g} position={pos} rotation={[0, rotY, 0]}>
      <Selectable id="second-actor">
        <primitive object={a.root} />
        <Anchor id="second-actor" position={[-0.1, 1.7, 0]} />
      </Selectable>
    </group>
  );
}
