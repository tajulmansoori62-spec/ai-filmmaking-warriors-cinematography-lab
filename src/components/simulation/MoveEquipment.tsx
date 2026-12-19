// Camera Movement Lab equipment: track rails + dolly, studio pedestal, camera crane, jib, drone,
// the camera-path trajectory and (in a synchronised comparison) a translucent "ghost" rig doing the
// other movement at the same time. Everything follows `rig` / the ghost rig every frame.
import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { rig, HEAD_OFFSET, type RigValues } from '../../state/rig';
import { moveRt } from '../../state/moves';
import { MOVE_MAP, eyeAt, type Equip, type MoveDef, type MoveId } from '../../data/movements';
import { mats } from '../../three/materials';
import { WorkspaceOnly } from '../../three/helpers';
import { useSim, effVis } from '../../state/store';
import type { Vec3 } from '../../data/presets';

type Which = 'main' | 'ghost';
interface Kit {
  metal: THREE.Material;
  dark: THREE.Material;
  rubber: THREE.Material;
  accent: THREE.Material;
  body: THREE.Material;
  wood: THREE.Material;
}

const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const tA = new THREE.Vector3();
const tB = new THREE.Vector3();

/** Place a unit box / cylinder (length along `axis`) between two points. */
function stretch(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, axis = Y) {
  tA.subVectors(b, a);
  const len = Math.max(tA.length(), 1e-4);
  o.position.copy(a).addScaledVector(tA, 0.5);
  o.quaternion.setFromUnitVectors(axis, tA.normalize());
  if (axis === Y) o.scale.set(1, len, 1);
  else o.scale.set(1, 1, len);
}

function rigOf(which: Which): RigValues | null {
  if (which === 'main') return moveRt.id ? rig : null;
  return moveRt.ghost?.rig ?? null;
}
function moveOf(which: Which): { id: MoveId; variant: string } | null {
  if (which === 'main') return moveRt.id ? { id: moveRt.id, variant: moveRt.variant } : null;
  return moveRt.ghost ? { id: moveRt.ghost.id, variant: moveRt.ghost.variant } : null;
}

/** Re-renders when the movement / variant of this rig changes (rare), not every frame. */
function useMoveKey(which: Which) {
  const [key, setKey] = useState('');
  useFrame(() => {
    const m = moveOf(which);
    const k = m ? `${m.id}|${m.variant}` : '';
    if (k !== key) setKey(k);
  });
  if (!key) return null;
  const [id, variant] = key.split('|') as [MoveId, string];
  return { def: MOVE_MAP[id], variant, key };
}

/** Camera head xz under the optical centre, and the height where a mount meets the camera. */
function mountPoint(r: RigValues) {
  return { x: r.x, z: r.z, top: r.y - HEAD_OFFSET - 0.06 };
}

// ---------------------------------------------------------------------------- rails + dolly
function railLine(def: MoveDef, v: string): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 80; i++) {
    const p = def.sample(i / 80, v).pos;
    const q = new THREE.Vector3(p[0], 0, p[2]);
    if (!pts.length || pts[pts.length - 1].distanceTo(q) > 0.05) pts.push(q);
  }
  if (pts.length < 2) return pts;
  // extend both ends a little so the dolly never runs off the track
  const a = pts[0].clone().sub(pts[1]).normalize().multiplyScalar(0.7).add(pts[0]);
  const n = pts.length;
  const b = pts[n - 1].clone().sub(pts[n - 2]).normalize().multiplyScalar(0.7).add(pts[n - 1]);
  return [a, ...pts, b];
}

function Rails({ line, kit }: { line: THREE.Vector3[]; kit: Kit }) {
  const geo = useMemo(() => {
    if (line.length < 2) return null;
    const off = (s: number) =>
      line.map((p, i) => {
        const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
        const d = b.clone().sub(a).normalize();
        return new THREE.Vector3(p.x - d.z * s, 0.065, p.z + d.x * s);
      });
    const mk = (pts: THREE.Vector3[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), Math.max(16, pts.length * 2), 0.022, 8, false);
    // sleepers every 0.6 m along the track
    const curve = new THREE.CatmullRomCurve3(line, false, 'centripetal');
    const len = curve.getLength();
    const sleepers: { p: THREE.Vector3; yaw: number }[] = [];
    for (let d = 0; d <= len; d += 0.6) {
      const u = d / len;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      sleepers.push({ p, yaw: Math.atan2(t.x, t.z) });
    }
    return { l: mk(off(0.31)), r: mk(off(-0.31)), sleepers };
  }, [line]);
  if (!geo) return null;
  return (
    <group>
      <mesh geometry={geo.l} material={kit.metal} castShadow />
      <mesh geometry={geo.r} material={kit.metal} castShadow />
      {geo.sleepers.map((s, i) => (
        <mesh key={i} position={[s.p.x, 0.02, s.p.z]} rotation={[0, s.yaw, 0]} material={kit.wood} castShadow receiveShadow>
          <boxGeometry args={[0.82, 0.04, 0.09]} />
        </mesh>
      ))}
    </group>
  );
}

function Dolly({ which, line, kit }: { which: Which; line: THREE.Vector3[]; kit: Kit }) {
  const cart = useRef<THREE.Group>(null!);
  const col = useRef<THREE.Mesh>(null!);
  const cap = useRef<THREE.Mesh>(null!);
  useFrame(() => {
    const r = rigOf(which);
    if (!r || !cart.current) return;
    const m = mountPoint(r);
    // orientation = track direction at the nearest point
    let best = 0, bd = 1e9;
    for (let i = 0; i < line.length; i++) {
      const d = (line[i].x - m.x) ** 2 + (line[i].z - m.z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    const a = line[Math.max(0, best - 1)] ?? line[0], b = line[Math.min(line.length - 1, best + 1)] ?? line[0];
    const yaw = a && b ? Math.atan2(b.x - a.x, b.z - a.z) : 0;
    cart.current.position.set(m.x, 0, m.z);
    cart.current.rotation.set(0, yaw, 0);
    stretch(col.current, tB.set(m.x, 0.25, m.z), new THREE.Vector3(m.x, Math.max(0.3, m.top - 0.05), m.z));
    cap.current.position.set(m.x, Math.max(0.3, m.top - 0.03), m.z);
  });
  return (
    <group>
      <group ref={cart}>
        <mesh position={[0, 0.17, 0]} material={kit.body} castShadow receiveShadow>
          <boxGeometry args={[0.74, 0.1, 0.92]} />
        </mesh>
        {[[-0.31, -0.36], [0.31, -0.36], [-0.31, 0.36], [0.31, 0.36]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.1, z]} rotation={[0, 0, Math.PI / 2]} material={kit.rubber} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.05, 18]} />
          </mesh>
        ))}
        {/* push bar */}
        <mesh position={[0, 0.65, -0.46]} material={kit.dark} castShadow>
          <boxGeometry args={[0.04, 0.9, 0.04]} />
        </mesh>
        <mesh position={[0, 1.1, -0.46]} rotation={[0, 0, Math.PI / 2]} material={kit.rubber}>
          <cylinderGeometry args={[0.02, 0.02, 0.5, 10]} />
        </mesh>
        <mesh position={[0.3, 0.24, 0.38]} material={kit.accent}>
          <boxGeometry args={[0.12, 0.03, 0.05]} />
        </mesh>
      </group>
      {/* riser column up to the camera */}
      <mesh ref={col} material={kit.metal} castShadow>
        <cylinderGeometry args={[0.05, 0.065, 1, 16]} />
      </mesh>
      <mesh ref={cap} material={kit.dark} castShadow>
        <cylinderGeometry args={[0.11, 0.09, 0.06, 20]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------- pedestal
function Pedestal({ which, kit }: { which: Which; kit: Kit }) {
  const base = useRef<THREE.Group>(null!);
  const col = useRef<THREE.Mesh>(null!);
  const inner = useRef<THREE.Mesh>(null!);
  const ring = useRef<THREE.Mesh>(null!);
  useFrame(() => {
    const r = rigOf(which);
    if (!r || !base.current) return;
    const m = mountPoint(r);
    base.current.position.set(m.x, 0, m.z);
    // outer column fixed height, inner column telescopes
    stretch(col.current, tB.set(m.x, 0.16, m.z), new THREE.Vector3(m.x, Math.min(0.55, m.top), m.z));
    stretch(inner.current, tB.set(m.x, 0.3, m.z), new THREE.Vector3(m.x, Math.max(0.35, m.top - 0.04), m.z));
    ring.current.position.set(m.x, Math.max(0.35, m.top - 0.14), m.z);
  });
  return (
    <group>
      <group ref={base}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh position={[0, 0.12, 0.26]} material={kit.dark} castShadow>
                <boxGeometry args={[0.12, 0.08, 0.52]} />
              </mesh>
              <mesh position={[0, 0.06, 0.5]} rotation={[0, 0, Math.PI / 2]} material={kit.rubber} castShadow>
                <cylinderGeometry args={[0.06, 0.06, 0.06, 16]} />
              </mesh>
            </group>
          );
        })}
        <mesh position={[0, 0.16, 0]} material={kit.body} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.12, 24]} />
        </mesh>
      </group>
      <mesh ref={col} material={kit.body} castShadow>
        <cylinderGeometry args={[0.13, 0.15, 1, 24]} />
      </mesh>
      <mesh ref={inner} material={kit.metal} castShadow>
        <cylinderGeometry args={[0.075, 0.075, 1, 20]} />
      </mesh>
      {/* steering ring */}
      <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]} material={kit.accent} castShadow>
        <torusGeometry args={[0.3, 0.018, 10, 40]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------- crane / jib
function ArmRig({ which, def, kit, big }: { which: Which; def: MoveDef; kit: Kit; big: boolean }) {
  const P = useMemo(() => new THREE.Vector3(...(def.pivot as Vec3)), [def]);
  const arm = useRef<THREE.Mesh>(null!);
  const rear = useRef<THREE.Mesh>(null!);
  const weight = useRef<THREE.Mesh>(null!);
  const head = useRef<THREE.Mesh>(null!);
  const yoke = useRef<THREE.Group>(null!);
  const w = big ? 0.2 : 0.09;
  const rearLen = big ? 3.0 : 0.95;
  useFrame(() => {
    const r = rigOf(which);
    if (!r || !arm.current) return;
    const tip = new THREE.Vector3(r.x, r.y + (big ? 0.42 : 0.32), r.z);
    const u = tip.clone().sub(P).normalize();
    stretch(arm.current, P, tip, Z);
    const back = P.clone().addScaledVector(u, -rearLen);
    stretch(rear.current, P, back, Z);
    weight.current.position.copy(back);
    weight.current.quaternion.setFromUnitVectors(Z, u);
    stretch(head.current, tip, new THREE.Vector3(r.x, r.y + 0.1, r.z));
    yoke.current.rotation.set(0, Math.atan2(u.x, u.z), 0);
  });
  return (
    <group>
      {/* base + post */}
      <group position={[P.x, 0, P.z]}>
        <group ref={yoke}>
          {big ? (
            <>
              <mesh position={[0, 0.28, 0]} material={kit.body} castShadow receiveShadow>
                <boxGeometry args={[1.3, 0.24, 1.8]} />
              </mesh>
              {[[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]].map(([x, z], i) => (
                <mesh key={i} position={[x, 0.16, z]} rotation={[0, 0, Math.PI / 2]} material={kit.rubber} castShadow>
                  <cylinderGeometry args={[0.16, 0.16, 0.12, 20]} />
                </mesh>
              ))}
              <mesh position={[0, (P.y + 0.4) / 2, 0]} material={kit.dark} castShadow>
                <cylinderGeometry args={[0.12, 0.16, P.y - 0.4, 18]} />
              </mesh>
            </>
          ) : (
            <>
              {[0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
                const foot = new THREE.Vector3(Math.sin(a) * 0.62, 0.02, Math.cos(a) * 0.62);
                const top = new THREE.Vector3(0, P.y - 0.22, 0);
                const mid = foot.clone().add(top).multiplyScalar(0.5);
                const len = foot.distanceTo(top);
                const q = new THREE.Quaternion().setFromUnitVectors(Y, top.clone().sub(foot).normalize());
                return (
                  <mesh key={i} position={mid} quaternion={q} material={kit.dark} castShadow>
                    <cylinderGeometry args={[0.018, 0.024, len, 10]} />
                  </mesh>
                );
              })}
              <mesh position={[0, P.y - 0.14, 0]} material={kit.body} castShadow>
                <cylinderGeometry args={[0.08, 0.1, 0.18, 16]} />
              </mesh>
            </>
          )}
          <mesh position={[0, P.y, 0]} rotation={[0, 0, Math.PI / 2]} material={kit.accent} castShadow>
            <cylinderGeometry args={[big ? 0.13 : 0.06, big ? 0.13 : 0.06, big ? 0.42 : 0.2, 18]} />
          </mesh>
        </group>
      </group>
      <mesh ref={arm} material={kit.metal} castShadow>
        <boxGeometry args={[w, w * 1.15, 1]} />
      </mesh>
      <mesh ref={rear} material={kit.metal} castShadow>
        <boxGeometry args={[w * 0.9, w, 1]} />
      </mesh>
      <mesh ref={weight} material={kit.dark} castShadow>
        <boxGeometry args={big ? [0.55, 0.55, 0.45] : [0.22, 0.24, 0.18]} />
      </mesh>
      {/* remote head bracket down to the camera */}
      <mesh ref={head} material={kit.dark} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1, 10]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------- drone
function Drone({ which, kit }: { which: Which; kit: Kit }) {
  const g = useRef<THREE.Group>(null!);
  const props = useRef<(THREE.Mesh | null)[]>([]);
  const strut = useRef<THREE.Mesh>(null!);
  useFrame((_, dt) => {
    const r = rigOf(which);
    if (!r || !g.current) return;
    g.current.position.set(r.x, r.y + 0.55, r.z);
    g.current.rotation.set(0, r.yaw, 0);
    props.current.forEach((p, i) => p && (p.rotation.y += dt * (i % 2 ? -38 : 38)));
    stretch(strut.current, new THREE.Vector3(r.x, r.y + 0.48, r.z), new THREE.Vector3(r.x, r.y + 0.12, r.z));
  });
  return (
    <group>
      <group ref={g}>
        <mesh material={kit.body} castShadow>
          <boxGeometry args={[0.34, 0.12, 0.42]} />
        </mesh>
        <mesh position={[0, 0.08, 0]} material={kit.dark}>
          <cylinderGeometry args={[0.12, 0.14, 0.06, 20]} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
          const x = Math.sin(a) * 0.68, z = Math.cos(a) * 0.68;
          return (
            <group key={i}>
              <mesh position={[x / 2, 0, z / 2]} rotation={[0, a, 0]} material={kit.dark} castShadow>
                <boxGeometry args={[0.05, 0.04, 0.68]} />
              </mesh>
              <mesh position={[x, 0.04, z]} material={kit.metal} castShadow>
                <cylinderGeometry args={[0.045, 0.05, 0.1, 14]} />
              </mesh>
              <mesh ref={(el) => (props.current[i] = el)} position={[x, 0.1, z]} material={kit.accent}>
                <boxGeometry args={[0.58, 0.008, 0.05]} />
              </mesh>
            </group>
          );
        })}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 0.2, -0.22, 0]} material={kit.dark}>
              <boxGeometry args={[0.025, 0.34, 0.025]} />
            </mesh>
            <mesh position={[s * 0.2, -0.39, 0]} rotation={[Math.PI / 2, 0, 0]} material={kit.dark}>
              <cylinderGeometry args={[0.015, 0.015, 0.6, 8]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* gimbal */}
      <mesh ref={strut} material={kit.dark} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 1, 10]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------- ghost camera (comparison)
function GhostCamera({ kit }: { kit: Kit }) {
  const g = useRef<THREE.Group>(null!);
  const legs = useRef<THREE.Group>(null!);
  const e = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  useFrame(() => {
    const r = moveRt.ghost?.rig;
    if (!r || !g.current) return;
    g.current.position.set(r.x, r.y, r.z);
    g.current.rotation.copy(e.set(r.pitch, r.yaw, 0, 'YXZ'));
    const tripod = moveRt.ghost && MOVE_MAP[moveRt.ghost.id].equip === 'tripod';
    legs.current.visible = !!tripod;
    legs.current.position.set(r.x, 0, r.z);
    legs.current.scale.set(1, Math.max(0.3, r.y - 0.2), 1);
  });
  return (
    <group>
      <group ref={g}>
        <mesh position={[0, 0, 0.12]} material={kit.body}>
          <boxGeometry args={[0.15, 0.17, 0.32]} />
        </mesh>
        <mesh position={[0, 0, -0.12]} rotation={[Math.PI / 2, 0, 0]} material={kit.accent}>
          <cylinderGeometry args={[0.055, 0.06, 0.22, 18]} />
        </mesh>
      </group>
      <group ref={legs}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
          const foot = new THREE.Vector3(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4);
          const top = new THREE.Vector3(0, 1, 0);
          const q = new THREE.Quaternion().setFromUnitVectors(Y, top.clone().sub(foot).normalize());
          return (
            <mesh key={i} position={foot.clone().add(top).multiplyScalar(0.5)} quaternion={q} material={kit.dark}>
              <cylinderGeometry args={[0.015, 0.015, foot.distanceTo(top), 8]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------- camera path (trajectory)
function pathPoints(def: MoveDef, v: string): { cam: THREE.Vector3[]; rotational: boolean; walk: THREE.Vector3[] } {
  const n = 72;
  const cam: THREE.Vector3[] = [];
  const walk: THREE.Vector3[] = [];
  let spread = 0;
  const p0 = def.sample(0, v).pos;
  for (let i = 0; i <= n; i++) {
    const s = def.sample(i / n, v);
    spread = Math.max(spread, Math.hypot(s.pos[0] - p0[0], s.pos[1] - p0[1], s.pos[2] - p0[2]));
    if (s.a.walk !== undefined) walk.push(new THREE.Vector3(s.a.x, 0.05, s.a.z));
  }
  const rotational = spread < 0.05;
  for (let i = 0; i <= n; i++) {
    const s = def.sample(i / n, v);
    if (!rotational) {
      cam.push(new THREE.Vector3(...s.pos));
    } else {
      // pan / tilt / zoom: draw where the lens points (zoom = the line grows with the focal length)
      const d = new THREE.Vector3(s.target[0] - s.pos[0], s.target[1] - s.pos[1], s.target[2] - s.pos[2]).normalize();
      const rad = def.id === 'mv-zoom' ? 0.6 + s.focal / 38 : 1.25;
      cam.push(new THREE.Vector3(...s.pos).addScaledVector(d, rad));
    }
  }
  return { cam, rotational, walk };
}

function MovePath({ which, def, variant }: { which: Which; def: MoveDef; variant: string }) {
  const grp = useRef<THREE.Group>(null!);
  const color = which === 'main' ? '#ff9a5a' : '#f2cf7a';
  const data = useMemo(() => {
    const { cam, walk } = pathPoints(def, variant);
    const curve = new THREE.CatmullRomCurve3(cam, false, 'centripetal');
    const tube = new THREE.TubeGeometry(curve, 120, which === 'main' ? 0.028 : 0.022, 8, false);
    const end = curve.getPointAt(1);
    const tan = curve.getTangentAt(1);
    const q = new THREE.Quaternion().setFromUnitVectors(Y, tan);
    const walkTube = walk.length > 2 ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3(walk), 80, 0.03, 6, false) : null;
    return { tube, end, q, start: cam[0], walkTube };
  }, [def, variant, which]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: true }), [color]);
  const walkMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f5e3c2', transparent: true, opacity: 0.55 }), []);
  useFrame(() => {
    if (grp.current) grp.current.visible = effVis(useSim.getState()).path;
  });
  return (
    <group ref={grp}>
      <mesh geometry={data.tube} material={mat} />
      <mesh position={data.end} quaternion={data.q} material={mat}>
        <coneGeometry args={[0.09, 0.26, 18]} />
      </mesh>
      <mesh position={data.start} material={mat}>
        <sphereGeometry args={[0.07, 16, 12]} />
      </mesh>
      {data.walkTube && <mesh geometry={data.walkTube} material={walkMat} />}
    </group>
  );
}

// ---------------------------------------------------------------------------- assembly
function kitFor(which: Which): Kit {
  const m = mats();
  if (which === 'main') return { metal: m.chrome, dark: m.blackMetal, rubber: m.rubber, accent: m.orangeAccent, body: m.caseShell, wood: m.woodDark };
  const g = ghostMat();
  const g2 = ghostMat2();
  return { metal: g, dark: g2, rubber: g2, accent: g, body: g, wood: g2 };
}
let _g: THREE.Material | null = null, _g2: THREE.Material | null = null;
const ghostMat = () => (_g ??= new THREE.MeshStandardMaterial({ color: '#f2cf7a', emissive: '#a8742c', emissiveIntensity: 0.5, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.5 }));
const ghostMat2 = () => (_g2 ??= new THREE.MeshStandardMaterial({ color: '#c9a25a', emissive: '#6b4a1c', emissiveIntensity: 0.4, transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.6 }));

function Equipment({ which, def, variant }: { which: Which; def: MoveDef; variant: string }) {
  const kit = useMemo(() => kitFor(which), [which]);
  const kind: Equip = def.equip;
  const line = useMemo(() => (def.rails ? railLine(def, variant) : []), [def, variant]);
  const showEq = useSim((s) => s.showEquipment);
  return (
    <group visible={showEq}>
      {def.rails && line.length > 1 && <Rails line={line} kit={kit} />}
      {kind === 'dolly' && <Dolly which={which} line={line} kit={kit} />}
      {kind === 'pedestal' && <Pedestal which={which} kit={kit} />}
      {kind === 'crane' && <ArmRig which={which} def={def} kit={kit} big />}
      {kind === 'jib' && <ArmRig which={which} def={def} kit={kit} big={false} />}
      {kind === 'drone' && <Drone which={which} kit={kit} />}
    </group>
  );
}

function RigSet({ which }: { which: Which }) {
  const mv = useMoveKey(which);
  if (!mv) return null;
  const body = (
    <>
      <Equipment key={`eq-${mv.key}`} which={which} def={mv.def} variant={mv.variant} />
      {which === 'ghost' && <GhostCamera kit={kitFor('ghost')} />}
    </>
  );
  return (
    <>
      {which === 'ghost' ? <WorkspaceOnly>{body}</WorkspaceOnly> : body}
      <WorkspaceOnly>
        <MovePath key={`p-${mv.key}`} which={which} def={mv.def} variant={mv.variant} />
      </WorkspaceOnly>
    </>
  );
}

/** Eye-line helper used by the tracking shot (unused export kept small). */
export const subjectEye = () => eyeAt(moveRt.a);

export function MoveEquipment() {
  return (
    <>
      <RigSet which="main" />
      <RigSet which="ghost" />
    </>
  );
}
