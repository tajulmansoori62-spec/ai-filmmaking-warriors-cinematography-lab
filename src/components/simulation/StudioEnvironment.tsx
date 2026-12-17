import { sceneOf } from '../../data/presets';
import { useSim } from '../../state/store';
// Sound stage: concrete floor, acoustic walls, cyclorama, lighting truss and production props.
import { useEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { mats } from '../../three/materials';
import { Anchor, Selectable, Strut } from '../../three/helpers';
import { sceneRefs } from '../../three/registry';

type V3 = [number, number, number];

function cycGeometry(width: number, floorFront: number, floorBack: number, radius: number, height: number) {
  // profile in (z, y)
  const prof: [number, number][] = [];
  prof.push([floorFront, 0]);
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * (Math.PI / 2);
    prof.push([floorBack - Math.sin(a) * radius, radius - Math.cos(a) * radius]);
  }
  prof.push([floorBack - radius, height]);
  // cumulative length for v
  const lens = [0];
  for (let i = 1; i < prof.length; i++) lens.push(lens[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const total = lens[lens.length - 1];
  const xs = 2;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < prof.length; i++) {
    for (let j = 0; j < xs; j++) {
      const x = -width / 2 + (j * width) / (xs - 1);
      pos.push(x, prof[i][1] + 0.004, prof[i][0]);
      uv.push(j / (xs - 1), lens[i] / total);
    }
  }
  for (let i = 0; i < prof.length - 1; i++) {
    const a = i * xs, b = (i + 1) * xs;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function Truss({ z, y = 7, length = 18 }: { z: number; y?: number; length?: number }) {
  const m = mats();
  const s = 0.3;
  const inst = useRef<THREE.InstancedMesh>(null!);
  const count = Math.floor(length / s) * 4;
  useEffect(() => {
    const dummy = new THREE.Object3D();
    let k = 0;
    const n = Math.floor(length / s);
    const corners: [number, number][] = [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]];
    for (let i = 0; i < n; i++) {
      for (let f = 0; f < 4; f++) {
        const c0 = corners[f], c1 = corners[(f + 1) % 4];
        const x0 = -length / 2 + i * s, x1 = x0 + s;
        const flip = i % 2 === 0;
        const a = new THREE.Vector3(x0, y + (flip ? c0[1] : c1[1]), z + (flip ? c0[0] : c1[0]));
        const b = new THREE.Vector3(x1, y + (flip ? c1[1] : c0[1]), z + (flip ? c1[0] : c0[0]));
        const d = new THREE.Vector3().subVectors(b, a);
        dummy.position.copy(a).addScaledVector(d, 0.5);
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        dummy.scale.set(1, d.length(), 1);
        dummy.updateMatrix();
        inst.current.setMatrixAt(k++, dummy.matrix);
      }
    }
    inst.current.count = k;
    inst.current.instanceMatrix.needsUpdate = true;
  }, [z, y, length]);
  return (
    <group>
      {[[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]].map(([dz, dy], i) => (
        <mesh key={i} position={[0, y + dy, z + dz]} rotation={[0, 0, Math.PI / 2]} material={m.truss}>
          <cylinderGeometry args={[0.024, 0.024, length, 8]} />
        </mesh>
      ))}
      <instancedMesh ref={inst} args={[undefined, undefined, count]} material={m.truss}>
        <cylinderGeometry args={[0.009, 0.009, 1, 6]} />
      </instancedMesh>
    </group>
  );
}

export function ParCan({ pos, target }: { pos: V3; target: V3 }) {
  const m = mats();
  const quat = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...pos);
    o.lookAt(new THREE.Vector3(...target));
    return o.quaternion.clone();
  }, []);
  return (
    <group position={pos} quaternion={quat}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.11, 0.09, 0.32, 20]} />
      </mesh>
      <mesh position={[0, 0, 0.161]} material={m.parLens}>
        <circleGeometry args={[0.1, 20]} />
      </mesh>
    </group>
  );
}

function DirectorChair({ position, rotY }: { position: V3; rotY: number }) {
  const m = mats();
  const legs: [V3, V3][] = [
    [[-0.26, 0, -0.22], [0.26, 0.62, 0.22]],
    [[0.26, 0, -0.22], [-0.26, 0.62, 0.22]],
    [[-0.26, 0, 0.22], [0.26, 0.62, -0.22]],
    [[0.26, 0, 0.22], [-0.26, 0.62, -0.22]],
  ];
  return (
    <Selectable id="director-chair">
      <group position={position} rotation={[0, rotY, 0]}>
        {/* X-legs (side view) */}
        {legs.map(([a, b], i) => (
          <Strut key={i} a={[a[0] * (i < 2 ? 1 : 1), a[1], a[2]]} b={[b[0] * 0 + a[0], b[1], b[2]]} r={0.018} material={m.woodLight} />
        ))}
        {/* arm rests & posts */}
        {[-0.27, 0.27].map((x) => (
          <group key={x}>
            <Strut a={[x, 0.62, -0.22]} b={[x, 1.05, -0.24]} r={0.017} material={m.woodLight} />
            <mesh position={[x, 0.8, 0.0]} material={m.woodLight} castShadow>
              <boxGeometry args={[0.05, 0.03, 0.5]} />
            </mesh>
            <Strut a={[x, 0.62, 0.22]} b={[x, 0.8, 0.22]} r={0.015} material={m.woodLight} />
          </group>
        ))}
        {/* seat */}
        <mesh position={[0, 0.62, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.chairCanvas} receiveShadow castShadow>
          <planeGeometry args={[0.52, 0.42]} />
        </mesh>
        {/* backrest */}
        <mesh position={[0, 0.94, -0.235]} material={m.chairCanvas} castShadow>
          <planeGeometry args={[0.54, 0.2]} />
        </mesh>
      </group>
    </Selectable>
  );
}

function Clapperboard({ position, rot }: { position: V3; rot: V3 }) {
  const m = mats();
  return (
    <Selectable id="clapperboard">
      <group position={position} rotation={rot}>
        <mesh material={m.clapper} castShadow>
          <boxGeometry args={[0.28, 0.22, 0.012]} />
        </mesh>
        <mesh position={[0, 0.125, 0.0]} material={m.clapperStripes} castShadow>
          <boxGeometry args={[0.28, 0.035, 0.014]} />
        </mesh>
        <mesh position={[0.005, 0.162, 0.0]} rotation={[0, 0, 0.22]} material={m.clapperStripes} castShadow>
          <boxGeometry args={[0.28, 0.035, 0.014]} />
        </mesh>
        <Anchor id="clapperboard" position={[0, 0.2, 0]} />
      </group>
    </Selectable>
  );
}

function SideTable() {
  const m = mats();
  return (
    <group position={[0.95, 0, 0.35]}>
      <Selectable id="side-table">
        <mesh position={[0, 0.725, 0]} material={m.woodDark} castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.03, 48]} />
        </mesh>
        <mesh position={[0, 0.36, 0]} material={m.woodDark} castShadow>
          <cylinderGeometry args={[0.03, 0.045, 0.7, 20]} />
        </mesh>
        <mesh position={[0, 0.02, 0]} material={m.woodDark} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.2, 0.04, 32]} />
        </mesh>
      </Selectable>
      <Selectable id="pocket-watch">
        {/* letter */}
        <mesh position={[0.08, 0.7415, 0.05]} rotation={[-Math.PI / 2, 0, 0.35]} material={m.paper} receiveShadow>
          <planeGeometry args={[0.14, 0.19]} />
        </mesh>
        {/* pocket watch (centre at x=0.92, z=0.38 in world) */}
        <group position={[-0.03, 0.748, 0.03]} rotation={[0, 0.4, 0]}>
          <mesh material={m.gold} castShadow>
            <cylinderGeometry args={[0.027, 0.027, 0.012, 48]} />
          </mesh>
          <mesh position={[0, 0.0062, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.watchFace}>
            <circleGeometry args={[0.0235, 48]} />
          </mesh>
          <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gold}>
            <torusGeometry args={[0.0245, 0.0018, 8, 48]} />
          </mesh>
          <mesh position={[0, 0, -0.031]} rotation={[Math.PI / 2, 0, 0]} material={m.gold}>
            <cylinderGeometry args={[0.004, 0.004, 0.008, 12]} />
          </mesh>
          <mesh position={[0, 0, -0.038]} rotation={[0, 0, 0]} material={m.gold}>
            <torusGeometry args={[0.006, 0.0012, 6, 16]} />
          </mesh>
          {/* chain */}
          {Array.from({ length: 14 }).map((_, i) => (
            <mesh key={i} position={[Math.sin(i * 0.35) * 0.03 + i * 0.004, -0.004, -0.045 - i * 0.008]} rotation={[Math.PI / 2, 0, i % 2 ? 0 : Math.PI / 2]} material={m.gold}>
              <torusGeometry args={[0.003, 0.0008, 4, 10]} />
            </mesh>
          ))}
        </group>
        {/* key */}
        <group position={[0.1, 0.744, -0.1]} rotation={[0, -0.6, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={m.brass} castShadow>
            <torusGeometry args={[0.012, 0.003, 8, 20]} />
          </mesh>
          <mesh position={[0.035, 0, 0]} material={m.brass} castShadow>
            <boxGeometry args={[0.05, 0.004, 0.005]} />
          </mesh>
          <mesh position={[0.055, 0, 0.006]} material={m.brass}>
            <boxGeometry args={[0.008, 0.004, 0.01]} />
          </mesh>
        </group>
        <Anchor id="pocket-watch" position={[-0.03, 0.77, 0.03]} />
      </Selectable>
    </group>
  );
}

function AppleBoxes() {
  const m = mats();
  const box = (pos: V3, size: V3, rotY = 0) => (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh material={m.woodLight} castShadow receiveShadow>
        <boxGeometry args={size} />
      </mesh>
      <mesh position={[0, 0, size[2] / 2 + 0.001]} material={m.darkMatte}>
        <planeGeometry args={[size[0] * 0.25, size[1] * 0.3]} />
      </mesh>
    </group>
  );
  return (
    <Selectable id="apple-box">
      <group position={[-1.7, 0, -1.1]} rotation={[0, 0.5, 0]}>
        {box([0, 0.1, 0], [0.51, 0.2, 0.3])}
        {box([0.02, 0.3, 0], [0.51, 0.2, 0.3], 0.1)}
        {box([0, 0.45, 0.02], [0.51, 0.1, 0.3], -0.08)}
        <Anchor id="apple-box" position={[0, 0.55, 0]} />
      </group>
    </Selectable>
  );
}

function CStand() {
  const m = mats();
  const x = 2.6, z = -0.9;
  return (
    <Selectable id="c-stand">
      <group>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return <Strut key={i} a={[x, 0.08 + i * 0.03, z]} b={[x + Math.sin(a) * 0.45, 0.02 + i * 0.03, z + Math.cos(a) * 0.45]} r={0.01} material={m.chrome} />;
        })}
        <Strut a={[x, 0.05, z]} b={[x, 1.9, z]} r={0.014} material={m.chrome} />
        <Strut a={[x - 0.2, 1.85, z]} b={[x - 1.1, 2.2, z + 0.35]} r={0.009} material={m.chrome} />
        <mesh position={[x, 1.85, z]} material={m.blackMetal}>
          <cylinderGeometry args={[0.035, 0.035, 0.05, 16]} />
        </mesh>
        <mesh position={[x - 1.15, 2.2, z + 0.37]} rotation={[0, 0.6, 0.15]} material={m.flag} castShadow>
          <boxGeometry args={[0.6, 0.45, 0.01]} />
        </mesh>
        <Anchor id="c-stand" position={[x - 1.15, 2.5, z + 0.37]} />
      </group>
    </Selectable>
  );
}

function DollyTrack() {
  const m = mats();
  const x = 5.2;
  return (
    <Selectable id="dolly-track">
      <group position={[x, 0, 3.2]}>
        {[-0.3, 0.3].map((dx) => (
          <mesh key={dx} position={[dx, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.chrome} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 4.8, 12]} />
          </mesh>
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} position={[0, 0.02, -2.3 + i * 0.575]} material={m.woodDark} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.04, 0.09]} />
          </mesh>
        ))}
        {/* dolly */}
        <group position={[0, 0.1, 0.6]}>
          <RoundedBox args={[0.75, 0.12, 0.9]} radius={0.02} position={[0, 0.06, 0]} material={m.caseShell} castShadow />
          {[[-0.3, -0.35], [0.3, -0.35], [-0.3, 0.35], [0.3, 0.35]].map(([dx, dz], i) => (
            <mesh key={i} position={[dx, -0.02, dz]} rotation={[0, 0, Math.PI / 2]} material={m.rubber}>
              <cylinderGeometry args={[0.05, 0.05, 0.04, 16]} />
            </mesh>
          ))}
          <Strut a={[0, 0.12, -0.3]} b={[0, 1.0, -0.45]} r={0.012} material={m.chrome} />
          <Strut a={[-0.25, 1.0, -0.45]} b={[0.25, 1.0, -0.45]} r={0.012} material={m.rubber} />
        </group>
        <Anchor id="dolly-track" position={[0, 0.3, -1.5]} />
      </group>
    </Selectable>
  );
}

function VideoVillage() {
  const m = mats();
  const screenMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff' }), []);
  const ref = useRef<THREE.Mesh>(null!);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (sceneRefs.liveTexture && screenMat.map !== sceneRefs.liveTexture) {
        screenMat.map = sceneRefs.liveTexture;
        screenMat.needsUpdate = true;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [screenMat]);
  const x = -4.3, z = 4.4;
  return (
    <group>
      <Selectable id="video-village">
        <group position={[x, 0, z]} rotation={[0, -0.75 + Math.PI, 0]}>
          <Strut a={[0, 0.02, 0]} b={[0, 1.35, 0]} r={0.02} material={m.blackMetal} />
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2;
            return <Strut key={i} a={[0, 0.35, 0]} b={[Math.sin(a) * 0.4, 0.02, Math.cos(a) * 0.4]} r={0.011} material={m.blackMetal} />;
          })}
          <group position={[0, 1.5, 0]}>
            <RoundedBox args={[0.6, 0.36, 0.05]} radius={0.01} material={m.plastic} castShadow />
            <mesh ref={ref} position={[0, 0, -0.026]} rotation={[0, Math.PI, 0]} material={screenMat}>
              <planeGeometry args={[0.56, 0.315]} />
            </mesh>
          </group>
          <Anchor id="video-village" position={[0, 1.75, 0]} />
        </group>
      </Selectable>
      <DirectorChair position={[-4.95, 0, 5.15]} rotY={Math.PI - 0.75} />
      <Clapperboard position={[-4.95, 0.75, 5.12]} rot={[-0.35, Math.PI - 0.75, 0]} />
      <Anchor id="director-chair" position={[-4.95, 1.1, 5.15]} />
    </group>
  );
}

function FlightCases() {
  const m = mats();
  const c = (pos: V3, size: V3, rotY: number, key: number) => (
    <group key={key} position={pos} rotation={[0, rotY, 0]}>
      <RoundedBox args={size} radius={0.015} position={[0, size[1] / 2, 0]} material={m.caseShell} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, size[1] * (0.5 + s * 0.48), 0]} material={m.caseEdge}>
          <boxGeometry args={[size[0] + 0.01, 0.02, size[2] + 0.01]} />
        </mesh>
      ))}
      <mesh position={[0, size[1] * 0.6, size[2] / 2 + 0.006]} material={m.orangeAccent}>
        <boxGeometry args={[size[0] * 0.5, 0.04, 0.01]} />
      </mesh>
    </group>
  );
  return (
    <group>
      {c([-8.5, 0, -3.5], [1.1, 0.7, 0.6], 0.1, 1)}
      {c([-8.4, 0.7, -3.5], [0.9, 0.45, 0.55], 0.05, 2)}
      {c([-7.2, 0, -4.2], [0.7, 0.9, 0.6], -0.3, 3)}
      {c([8.5, 0, -2.5], [1.2, 0.6, 0.7], -0.2, 4)}
      {c([9.0, 0, 6.5], [0.8, 1.0, 0.6], 0.4, 5)}
    </group>
  );
}

function Cables() {
  const m = mats();
  const geos = useMemo(() => {
    const paths: V3[][] = [
      [[-2.15, 0.02, 2.05], [-2.4, 0.012, 0.5], [-3.2, 0.012, -1.5], [-4, 0.012, -3.2]],
      [[2.5, 0.02, 2.3], [2.9, 0.012, 0.8], [1.6, 0.012, -1.4], [-1.5, 0.012, -2.6], [-4, 0.012, -3.4]],
      [[1.3, 0.02, -2.3], [0, 0.012, -2.9], [-2.5, 0.012, -3.3], [-4, 0.012, -3.6]],
      [[-4.3, 0.02, 4.4], [-4.2, 0.012, 2], [-4.6, 0.012, -1], [-4.2, 0.012, -3.5]],
    ];
    return paths.map((p) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v))), 80, 0.012, 6));
  }, []);
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} material={m.cable} receiveShadow />
      ))}
      {/* power distro box */}
      <RoundedBox args={[0.5, 0.35, 0.35]} radius={0.02} position={[-4.1, 0.175, -3.6]} material={m.caseShell} castShadow />
      <mesh position={[-4.1, 0.25, -3.42]} material={m.tally}>
        <boxGeometry args={[0.05, 0.02, 0.01]} />
      </mesh>
    </group>
  );
}

export function StudioEnvironment() {
  const m = mats();
  const cyc = useMemo(() => cycGeometry(16, 3.5, -4, 2, 7.5), []);
  const W = 46, D = 42, H = 20, CZ = 4;
  const event = useSim((s) => sceneOf(s.presetId) === 'event');
  // the Composition Lab is outdoors: the studio building is struck there
  const park = useSim((s) => sceneOf(s.presetId) === 'park');
  return (
    <group visible={!park}>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, CZ]} material={m.floor} receiveShadow>
        <planeGeometry args={[W, D]} />
      </mesh>
      {/* walls */}
      <mesh position={[0, H / 2, CZ - D / 2]} material={m.wall} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[0, H / 2, CZ + D / 2]} rotation={[0, Math.PI, 0]} material={m.wall}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh position={[-W / 2, H / 2, CZ]} rotation={[0, Math.PI / 2, 0]} material={m.wall}>
        <planeGeometry args={[D, H]} />
      </mesh>
      <mesh position={[W / 2, H / 2, CZ]} rotation={[0, -Math.PI / 2, 0]} material={m.wall}>
        <planeGeometry args={[D, H]} />
      </mesh>
      <mesh position={[0, H, CZ]} rotation={[Math.PI / 2, 0, 0]} material={m.darkMatte}>
        <planeGeometry args={[W, D]} />
      </mesh>
      {/* practical warm strip lights on the walls */}
      {[-14, -5, 5, 14].map((x) => (
        <mesh key={x} position={[x, 5, CZ - D / 2 + 0.05]}>
          <boxGeometry args={[3, 0.08, 0.05]} />
          <meshStandardMaterial color="#ffb070" emissive="#ff9a50" emissiveIntensity={2.5} />
        </mesh>
      ))}
      {[-8, 2, 12].map((z) => (
        <mesh key={z} position={[-W / 2 + 0.05, 5, z]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[3, 0.08, 0.05]} />
          <meshStandardMaterial color="#ffb070" emissive="#ff9a50" emissiveIntensity={2.5} />
        </mesh>
      ))}
      {/* cyclorama */}
      <Selectable id="cyclorama" visible={!event}>
        <mesh geometry={cyc} material={m.cyc} receiveShadow />
        <Anchor id="cyclorama" position={[-5, 5, -5.9]} />
      </Selectable>
      {/* clean set: only what the lessons need */}
      <StudioProps />
    </group>
  );
}

/** The side table belongs to the studio lessons; the restaurant set has its own table. */
function StudioProps() {
  const studio = useSim((s) => sceneOf(s.presetId) === 'studio');
  return studio ? <SideTable /> : null;
}
