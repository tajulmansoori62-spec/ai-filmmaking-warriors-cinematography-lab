// Composition Lab set: an outdoor lakeside park at golden hour. Every element exists to teach composition:
// lake horizon (horizontal lines), pillars (vertical), staircase (diagonal), winding path (curved),
// railway tracks (converging), bench (storytelling), playground (off-center space), gazebo (background layer).
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSim, effVis } from '../../state/store';
import { sceneOf } from '../../data/presets';
import {
  BENCH,
  COLONNADE,
  DEPTH_FG,
  LAKE_FAR_Z,
  PATH_WIDTH,
  PLAYGROUND,
  RAIL_GAUGE,
  RAIL_TOP,
  RAIL_X,
  RAIL_Z0,
  RAIL_Z1,
  SHORE_Z,
  STAIRS,
  pathCenter,
  type LightLook,
} from '../../data/composition';
import { make, rng } from '../../three/textures';
import { Anchor, Selectable, Strut, WorkspaceOnly } from '../../three/helpers';

type V3 = [number, number, number];

// ---------------------------------------------------------------------------- textures + materials
function noiseTex(key: string, base: [number, number, number], spread: number, repeat: [number, number], speck = 0.5, size = 512) {
  return make(
    key,
    size,
    size,
    (g, w, h) => {
      const r = rng(key.length * 97 + 13);
      g.fillStyle = `rgb(${base.join(',')})`;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < w * h * speck * 0.08; i++) {
        const k = (r() - 0.5) * spread;
        g.fillStyle = `rgba(${Math.round(base[0] + k)},${Math.round(base[1] + k * 0.9)},${Math.round(base[2] + k * 0.6)},${0.35 + r() * 0.5})`;
        const s = 1 + r() * 3;
        g.fillRect(r() * w, r() * h, s, s * (0.6 + r()));
      }
    },
    { repeat },
  );
}

function leafTex() {
  return make('leaf-card', 256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 34; i++) {
      const x = 30 + r() * (w - 60), y = 30 + r() * (h - 60);
      const a = r() * Math.PI;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      const c = 60 + r() * 50;
      g.fillStyle = `rgb(${Math.round(c * 0.9)},${Math.round(c * 1.2)},${Math.round(c * 0.35)})`;
      g.beginPath();
      g.ellipse(0, 0, 30 + r() * 14, 11 + r() * 6, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
}

let M: ReturnType<typeof buildMats> | null = null;
function buildMats() {
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  return {
    grass: std({ map: noiseTex('park-grass', [92, 98, 44], 60, [70, 70], 0.9), roughness: 0.95 }),
    gravel: std({ map: noiseTex('park-gravel', [168, 140, 104], 70, [1, 14], 1.2, 256), roughness: 0.92 }),
    sand: std({ map: noiseTex('park-sand', [176, 150, 112], 40, [40, 2], 0.8, 256), roughness: 0.95 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#b8977c', roughness: 0.3, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#8a6248', emissiveIntensity: 0.45 }),
    farShore: std({ color: '#6a5a40', roughness: 1 }),
    stone: std({ map: noiseTex('park-stone', [196, 180, 156], 40, [2, 2], 0.6, 256), roughness: 0.82 }),
    stoneDark: std({ map: noiseTex('park-stone-d', [140, 124, 104], 40, [2, 2], 0.6, 256), roughness: 0.85 }),
    ballast: std({ map: noiseTex('park-ballast', [112, 100, 90], 80, [2, 80], 1.4, 256), roughness: 0.95 }),
    sleeper: std({ color: '#4a3424', roughness: 0.9 }),
    rail: std({ color: '#8c8279', metalness: 0.9, roughness: 0.35 }),
    wood: std({ color: '#7a4d2c', roughness: 0.75 }),
    woodDark: std({ color: '#4c2f1d', roughness: 0.8 }),
    iron: std({ color: '#1f1c1a', metalness: 0.6, roughness: 0.5 }),
    bark: std({ map: noiseTex('park-bark', [78, 58, 42], 50, [1, 3], 1, 128), roughness: 0.95 }),
    leaves: [
      std({ color: '#55602a', roughness: 0.9 }),
      std({ color: '#6b6a2c', roughness: 0.9 }),
      std({ color: '#4a5626', roughness: 0.9 }),
      std({ color: '#7d6a2e', roughness: 0.9 }),
    ],
    leafCard: std({ map: leafTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }),
    roof: std({ color: '#5a2e1c', roughness: 0.7 }),
    redPaint: std({ color: '#a8432a', roughness: 0.55, metalness: 0.2 }),
    goldPaint: std({ color: '#c99a4a', roughness: 0.5, metalness: 0.4 }),
    lampGlow: std({ color: '#ffd9a6', emissive: '#ffb066', emissiveIntensity: 2.2 }),
    petals: ['#e4572e', '#f0c35a', '#f2e4c9', '#c2402a', '#e98b3a'].map((c) => std({ color: c, roughness: 0.6 })),
    pot: std({ color: '#9c5a37', roughness: 0.85 }),
  };
}
const mats = () => (M ??= buildMats());

// ---------------------------------------------------------------------------- sky + fog
function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { sunDir: { value: new THREE.Vector3(-0.42, 0.13, -0.9).normalize() } },
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `varying vec3 vDir; uniform vec3 sunDir;
          void main(){
            float h = clamp(vDir.y, -0.2, 1.0);
            vec3 horizon = vec3(1.0, 0.66, 0.40);
            vec3 mid = vec3(0.86, 0.54, 0.36);
            vec3 top = vec3(0.52, 0.34, 0.26);
            vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
            col = mix(col, top, smoothstep(0.18, 0.85, h));
            col = mix(col, vec3(0.62, 0.42, 0.30), smoothstep(0.0, -0.15, h));
            float s = max(dot(normalize(vDir), sunDir), 0.0);
            col += vec3(1.0, 0.72, 0.42) * pow(s, 18.0) * 0.55 + vec3(1.0, 0.9, 0.7) * pow(s, 900.0) * 3.0;
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[185, 48, 24]} />
    </mesh>
  );
}

function ParkFog() {
  const { scene } = useThree();
  useEffect(() => {
    const prevBg = scene.background;
    scene.fog = new THREE.Fog('#dba477', 45, 230);
    return () => {
      scene.fog = null;
      scene.background = prevBg;
    };
  }, [scene]);
  return null;
}

// ---------------------------------------------------------------------------- lights
const LOOKS: Record<LightLook, { sun: number; sunColor: string; hemi: number; fill: number; sunPos: V3 }> = {
  golden: { sun: 3.4, sunColor: '#ffc78e', hemi: 1.5, fill: 0.9, sunPos: [-38, 14, -60] },
  dim: { sun: 1.1, sunColor: '#e8a878', hemi: 0.75, fill: 0.35, sunPos: [-40, 8, -64] },
  harsh: { sun: 4.6, sunColor: '#fff0dc', hemi: 0.6, fill: 0.15, sunPos: [-18, 34, 8] },
  warm: { sun: 3.0, sunColor: '#ffb878', hemi: 1.7, fill: 1.2, sunPos: [-36, 12, -58] },
};

function ParkLights() {
  const look = useSim((s) => s.comp?.light ?? 'golden');
  const sun = useRef<THREE.DirectionalLight>(null!);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);
  const col = useMemo(() => new THREE.Color(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    const L = LOOKS.golden;
    sun.current.position.set(...L.sunPos);
    sun.current.target.position.set(0, 0, -2);
    sun.current.target.updateMatrixWorld();
  }, []);
  useFrame((_, dt) => {
    const L = LOOKS[look];
    const k = Math.min(1, dt * 3);
    sun.current.intensity += (L.sun - sun.current.intensity) * k;
    sun.current.color.lerp(col.set(L.sunColor), k);
    sun.current.position.lerp(pos.set(...L.sunPos), k);
    hemi.current.intensity += (L.hemi - hemi.current.intensity) * k;
    fill.current.intensity += (L.fill - fill.current.intensity) * k;
  });
  return (
    <group>
      <directionalLight
        ref={sun}
        intensity={3.4}
        color="#ffc78e"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <hemisphereLight ref={hemi} args={['#ffe2c0', '#6a5434', 1.5]} />
      <directionalLight ref={fill} position={[6, 6, 18]} intensity={0.9} color="#ffe2c6" />
    </group>
  );
}

// ---------------------------------------------------------------------------- ground, lake, path
function Ground() {
  const m = mats();
  const path = useMemo(() => {
    const c = pathCenter(140);
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let acc = 0;
    c.forEach((p, i) => {
      const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz) || 1;
      dx /= len;
      dz /= len;
      if (i > 0) acc += Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]);
      const h = PATH_WIDTH / 2;
      pos.push(p[0] - dz * h, 0.012, p[1] + dx * h, p[0] + dz * h, 0.012, p[1] - dx * h);
      uv.push(0, acc / 2, 1, acc / 2);
      if (i > 0) {
        const k = i * 2;
        idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  const groundD = 170 - SHORE_Z;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, SHORE_Z + groundD / 2]} material={m.grass} receiveShadow>
        <planeGeometry args={[340, groundD]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.03, SHORE_Z - 0.6]} material={m.sand} receiveShadow>
        <planeGeometry args={[340, 1.4]} />
      </mesh>
      <Selectable id="lake-horizon">
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.06, (SHORE_Z - 1.1 + LAKE_FAR_Z) / 2]} material={m.water} receiveShadow>
          <planeGeometry args={[340, SHORE_Z - 1.1 - LAKE_FAR_Z]} />
        </mesh>
        <mesh position={[0, 0.5, LAKE_FAR_Z - 1]} material={m.farShore}>
          <boxGeometry args={[340, 1.2, 3]} />
        </mesh>
        <Anchor id="lake-horizon" position={[-4, 1.6, SHORE_Z - 4]} />
      </Selectable>
      <Selectable id="curved-path">
        <mesh geometry={path} material={m.gravel} receiveShadow />
        <Anchor id="curved-path" position={[2.0, 0.3, 6.5]} />
      </Selectable>
      {/* lakeside railing (horizontal lines) */}
      <group>
        <Strut a={[-6, 1.0, SHORE_Z + 0.3]} b={[6, 1.0, SHORE_Z + 0.3]} r={0.035} material={m.woodDark} />
        <Strut a={[-6, 0.55, SHORE_Z + 0.3]} b={[6, 0.55, SHORE_Z + 0.3]} r={0.025} material={m.woodDark} />
        {Array.from({ length: 9 }, (_, i) => -6 + i * 1.5).map((x) => (
          <Strut key={x} a={[x, 0, SHORE_Z + 0.3]} b={[x, 1.06, SHORE_Z + 0.3]} r={0.045} material={m.woodDark} />
        ))}
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------- railway (converging lines)
function Railway() {
  const m = mats();
  const len = RAIL_Z0 - RAIL_Z1;
  const zc = (RAIL_Z0 + RAIL_Z1) / 2;
  const sleepers = useMemo(() => {
    const n = Math.floor(len / 0.65);
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.14, 0.24), m.sleeper, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(RAIL_X, 0.33, RAIL_Z0 - 0.3 - i * 0.65);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }, [len, m.sleeper]);
  return (
    <Selectable id="railway">
      <mesh position={[RAIL_X, 0.13, zc]} material={m.ballast} receiveShadow castShadow>
        <boxGeometry args={[3.4, 0.3, len]} />
      </mesh>
      <primitive object={sleepers} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[RAIL_X + (s * RAIL_GAUGE) / 2, RAIL_TOP - 0.06, zc]} material={m.rail} castShadow>
          <boxGeometry args={[0.075, 0.12, len]} />
        </mesh>
      ))}
      <Anchor id="railway" position={[RAIL_X, 1.0, 7]} />
    </Selectable>
  );
}

// ---------------------------------------------------------------------------- colonnade (vertical lines)
function Colonnade() {
  const m = mats();
  const C = COLONNADE;
  const zs: number[] = [];
  for (let z = C.z0; z >= C.z1; z -= C.step) zs.push(z);
  const len = C.z0 - C.z1 + 1.2;
  const zc = (C.z0 + C.z1) / 2;
  return (
    <Selectable id="colonnade">
      <mesh position={[(C.xIn + C.xOut) / 2, 0.06, zc]} material={m.stoneDark} receiveShadow>
        <boxGeometry args={[C.xOut - C.xIn + 1.4, 0.12, len]} />
      </mesh>
      {[C.xIn, C.xOut].map((x) =>
        zs.map((z) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            <mesh position={[0, 0.2, 0]} material={m.stone} castShadow receiveShadow>
              <boxGeometry args={[0.62, 0.2, 0.62]} />
            </mesh>
            <mesh position={[0, C.h / 2, 0]} material={m.stone} castShadow receiveShadow>
              <cylinderGeometry args={[C.r * 0.92, C.r, C.h - 0.4, 24]} />
            </mesh>
            <mesh position={[0, C.h - 0.12, 0]} material={m.stone} castShadow>
              <boxGeometry args={[0.6, 0.22, 0.6]} />
            </mesh>
          </group>
        )),
      )}
      {[C.xIn, C.xOut].map((x) => (
        <mesh key={x} position={[x, C.h + 0.15, zc]} material={m.stone} castShadow>
          <boxGeometry args={[0.55, 0.32, len]} />
        </mesh>
      ))}
      {zs.map((z) => (
        <mesh key={z} position={[(C.xIn + C.xOut) / 2, C.h + 0.4, z]} material={m.woodDark} castShadow>
          <boxGeometry args={[C.xOut - C.xIn + 0.9, 0.16, 0.2]} />
        </mesh>
      ))}
      <Anchor id="colonnade" position={[C.xIn, C.h + 0.8, -3]} />
    </Selectable>
  );
}

// ---------------------------------------------------------------------------- staircase (diagonal lines)
function Staircase() {
  const m = mats();
  const S = STAIRS;
  const run = (S.z0 - S.z1) / S.steps;
  const rise = S.rise / S.steps;
  const w = S.x1 - S.x0;
  const xc = (S.x0 + S.x1) / 2;
  return (
    <Selectable id="staircase">
      {Array.from({ length: S.steps }, (_, i) => {
        const h = (i + 1) * rise;
        return (
          <mesh key={i} position={[xc, h / 2, S.z0 - (i + 0.5) * run]} material={i % 2 ? m.stone : m.stoneDark} castShadow receiveShadow>
            <boxGeometry args={[w, h, run]} />
          </mesh>
        );
      })}
      {/* terrace at the top */}
      <mesh position={[xc, S.rise / 2, S.z1 - 3]} material={m.stoneDark} castShadow receiveShadow>
        <boxGeometry args={[w + 4, S.rise, 6]} />
      </mesh>
      <mesh position={[xc, S.rise + 0.02, S.z1 - 3]} rotation-x={-Math.PI / 2} material={m.grass} receiveShadow>
        <planeGeometry args={[w + 4, 6]} />
      </mesh>
      {/* railings */}
      {[S.x0 - 0.05, S.x1 + 0.05].map((x) => (
        <group key={x}>
          <Strut a={[x, 1.0, S.z0]} b={[x, S.rise + 1.0, S.z1]} r={0.03} material={m.iron} />
          {Array.from({ length: 8 }, (_, i) => {
            const t = i / 7;
            const z = S.z0 + (S.z1 - S.z0) * t;
            const y = S.rise * t;
            return <Strut key={i} a={[x, y, z]} b={[x, y + 1.0, z]} r={0.02} material={m.iron} />;
          })}
        </group>
      ))}
      <Anchor id="staircase" position={[xc, S.rise + 1.6, S.z1 + 1]} />
    </Selectable>
  );
}

// ---------------------------------------------------------------------------- bench, playground, gazebo, lamps
function Bench() {
  const m = mats();
  const { x, z } = BENCH;
  return (
    <Selectable id="park-bench">
      <group position={[x, 0, z]}>
        {[-0.24, -0.12, 0, 0.12].map((dz) => (
          <mesh key={dz} position={[0, 0.46, dz - 0.06]} material={m.wood} castShadow receiveShadow>
            <boxGeometry args={[1.8, 0.04, 0.1]} />
          </mesh>
        ))}
        {[0.62, 0.76].map((y) => (
          <mesh key={y} position={[0, y, 0.2 + (y - 0.62) * 0.18]} rotation-x={-0.18} material={m.wood} castShadow>
            <boxGeometry args={[1.8, 0.1, 0.035]} />
          </mesh>
        ))}
        {[-0.8, 0.8].map((lx) => (
          <group key={lx} position={[lx, 0, 0]}>
            <mesh position={[0, 0.22, -0.24]} material={m.iron} castShadow>
              <boxGeometry args={[0.05, 0.44, 0.05]} />
            </mesh>
            <mesh position={[0, 0.42, 0.18]} material={m.iron} castShadow>
              <boxGeometry args={[0.05, 0.84, 0.05]} />
            </mesh>
            <mesh position={[0, 0.62, -0.06]} material={m.iron} castShadow>
              <boxGeometry args={[0.05, 0.04, 0.48]} />
            </mesh>
          </group>
        ))}
        <Anchor id="park-bench" position={[0.9, 1.1, 0]} />
      </group>
    </Selectable>
  );
}

function Playground() {
  const m = mats();
  const [px, pz] = PLAYGROUND;
  return (
    <Selectable id="playground">
      <group position={[px, 0, pz]}>
        {[-1.3, 1.3].map((x) => (
          <group key={x}>
            <Strut a={[x, 2.3, 0]} b={[x - 0.15, 0, 0.75]} r={0.045} material={m.redPaint} />
            <Strut a={[x, 2.3, 0]} b={[x - 0.15, 0, -0.75]} r={0.045} material={m.redPaint} />
          </group>
        ))}
        <Strut a={[-1.4, 2.3, 0]} b={[1.4, 2.3, 0]} r={0.05} material={m.redPaint} />
        {[-0.6, 0.6].map((x) => (
          <group key={x}>
            <Strut a={[x - 0.2, 2.28, 0]} b={[x - 0.2, 0.5, 0]} r={0.008} material={m.iron} />
            <Strut a={[x + 0.2, 2.28, 0]} b={[x + 0.2, 0.5, 0]} r={0.008} material={m.iron} />
            <mesh position={[x, 0.49, 0]} material={m.woodDark} castShadow>
              <boxGeometry args={[0.48, 0.04, 0.2]} />
            </mesh>
          </group>
        ))}
        {/* slide */}
        <group position={[2.6, 0, 0.4]}>
          <Strut a={[0, 0, -0.25]} b={[0, 1.6, -0.25]} r={0.035} material={m.goldPaint} />
          <Strut a={[0.5, 0, -0.25]} b={[0.5, 1.6, -0.25]} r={0.035} material={m.goldPaint} />
          <mesh position={[0.25, 1.6, -0.25]} material={m.woodDark} castShadow>
            <boxGeometry args={[0.62, 0.06, 0.5]} />
          </mesh>
          <mesh position={[0.25, 0.85, 1.05]} rotation-x={0.95} material={m.redPaint} castShadow>
            <boxGeometry args={[0.5, 0.04, 2.1]} />
          </mesh>
        </group>
        <Anchor id="playground" position={[0.5, 2.7, 0]} />
      </group>
    </Selectable>
  );
}

function LampPost({ position, h = 3.3 }: { position: V3; h?: number }) {
  const m = mats();
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} material={m.iron} castShadow>
        <cylinderGeometry args={[0.045, 0.07, h, 12]} />
      </mesh>
      <mesh position={[0, h + 0.18, 0]} material={m.lampGlow}>
        <sphereGeometry args={[0.16, 16, 12]} />
      </mesh>
      <mesh position={[0, h + 0.38, 0]} material={m.iron}>
        <coneGeometry args={[0.22, 0.18, 12]} />
      </mesh>
    </group>
  );
}

// stable fallbacks (outside the Composition Lab the park has no comp state)
const GAZEBO_FALLBACK: [number, number] = [2.4, -9.2];
const NO_PROPS: never[] = [];

function Gazebo() {
  const m = mats();
  const bg = useSim((s) => s.comp?.bg ?? GAZEBO_FALLBACK);
  const bgZ = useSim((s) => s.comp?.bgZ ?? 0);
  const R = 2.1;
  return (
    <Selectable id="depth-bg">
      <group position={[bg[0], 0, bg[1] + bgZ]}>
        <mesh position={[0, 0.12, 0]} material={m.stone} castShadow receiveShadow>
          <cylinderGeometry args={[R + 0.25, R + 0.35, 0.24, 6]} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * R, 1.45, Math.sin(a) * R]} material={m.wood} castShadow>
              <cylinderGeometry args={[0.07, 0.08, 2.5, 10]} />
            </mesh>
          );
        })}
        <mesh position={[0, 2.85, 0]} material={m.woodDark} castShadow>
          <cylinderGeometry args={[R + 0.35, R + 0.35, 0.18, 6]} />
        </mesh>
        <mesh position={[0, 3.6, 0]} material={m.roof} castShadow>
          <coneGeometry args={[R + 0.6, 1.35, 6]} />
        </mesh>
        <LampPost position={[-R - 1.1, 0, 0.6]} />
        <LampPost position={[R + 1.1, 0, 0.6]} />
        <Anchor id="depth-bg" position={[0, 4.6, 0]} />
      </group>
    </Selectable>
  );
}

// ---------------------------------------------------------------------------- trees + foliage
function Tree({ position, s = 1, seed = 1 }: { position: V3; s?: number; seed?: number }) {
  const m = mats();
  const blobs = useMemo(() => {
    const r = rng(seed * 31 + 7);
    return Array.from({ length: 7 }, () => ({
      p: [(r() - 0.5) * 2.4, 3.6 + r() * 2.2, (r() - 0.5) * 2.4] as V3,
      rad: 1.0 + r() * 0.9,
      mat: m.leaves[Math.floor(r() * m.leaves.length)],
      sc: [1, 0.75 + r() * 0.3, 1] as V3,
    }));
  }, [seed, m.leaves]);
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const r = rng(seed + 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.85 + r() * 0.3;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 1.9, 0]} material={m.bark} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.28, 3.8, 10]} />
      </mesh>
      {blobs.map((b, i) => (
        <mesh key={i} geometry={geo} position={b.p} scale={[b.rad * b.sc[0], b.rad * b.sc[1], b.rad * b.sc[2]]} material={b.mat} castShadow receiveShadow />
      ))}
    </group>
  );
}

const TREES: [V3, number][] = [
  [[-5.8, 0, -8.2], 1.0],
  [[-6.6, 0, -13.2], 1.15],
  [[4.6, 0, -13.4], 1.05],
  [[7.0, 0, -9.6], 0.95],
  [[-7.2, 0, 5.4], 1.1],
  [[6.4, 0, 8.6], 1.2],
  [[-4.6, 0, 13.5], 1.0],
  [[15.5, 0, 6.5], 1.25],
  [[16.5, 0, -10.5], 1.1],
  [[-13.2, 0, 11.5], 1.1],
  [[-24, 0, -12.5], 1.3],
  [[-12.5, 0, -14.2], 0.9],
  [[22, 0, -14], 1.3],
];

function Flowers({ position, n = 26, h = 0.75, seed = 3 }: { position: V3; n?: number; h?: number; seed?: number }) {
  const m = mats();
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({
      x: (r() - 0.5) * 0.7,
      z: (r() - 0.5) * 0.7,
      hh: h * (0.55 + r() * 0.5),
      c: m.petals[Math.floor(r() * m.petals.length)],
      lean: (r() - 0.5) * 0.25,
    }));
  }, [n, h, seed, m.petals]);
  return (
    <group position={position}>
      {items.map((f, i) => (
        <group key={i} position={[f.x, 0, f.z]} rotation-z={f.lean}>
          <mesh position={[0, f.hh / 2, 0]} material={m.leaves[0]}>
            <cylinderGeometry args={[0.006, 0.008, f.hh, 5]} />
          </mesh>
          <mesh position={[0, f.hh, 0]} material={f.c}>
            <sphereGeometry args={[0.045, 10, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.16, 0]} scale={[1, 0.45, 1]} material={m.leaves[2]} castShadow>
        <sphereGeometry args={[0.42, 14, 10]} />
      </mesh>
    </group>
  );
}

function ForegroundPlanter() {
  const m = mats();
  const show = useSim((s) => s.presetId === 'comp-depth' && s.comp?.variant !== 'flat');
  const fgZ = useSim((s) => s.comp?.fgZ ?? 0);
  return (
    <Selectable id="depth-fg" visible={show}>
      <group position={[DEPTH_FG[0], 0, DEPTH_FG[1] + fgZ]}>
        <mesh position={[0, 0.3, 0]} material={m.pot} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.26, 0.6, 20]} />
        </mesh>
        <Flowers position={[0, 0.55, 0]} n={34} h={0.55} seed={11} />
        <Anchor id="depth-fg" position={[0, 1.35, 0]} />
      </group>
    </Selectable>
  );
}

function LeafCards({ position, seed = 4 }: { position: V3; seed?: number }) {
  const m = mats();
  const cards = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 9 }, () => ({ p: [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3, (r() - 0.5) * 0.2] as V3, rot: [r() * 3, r() * 3, r() * 3] as V3, s: 0.22 + r() * 0.12 }));
  }, [seed]);
  return (
    <group position={position}>
      {cards.map((c, i) => (
        <mesh key={i} position={c.p} rotation={c.rot} material={m.leafCard}>
          <planeGeometry args={[c.s, c.s]} />
        </mesh>
      ))}
    </group>
  );
}

function VariantProps() {
  const props = useSim((s) => s.comp?.props ?? NO_PROPS);
  return (
    <group>
      {props.includes('leaves') && <group scale={0.55}><LeafCards position={[1.15 / 0.55, 1.24 / 0.55, 2.73 / 0.55]} /></group>}
      {props.includes('flowers') && <Flowers position={[-0.83, 0, -7.45]} n={40} h={0.95} seed={21} />}
      {props.includes('pole') && <LampPost position={[1.5, 0, -6.0]} h={3.6} />}
      {props.includes('headPole') && <LampPost position={[-0.42, 0, -3.6]} h={3.4} />}
    </group>
  );
}

/** Imaginary fourth wall between the characters and the camera (workspace only). */
function FourthWall() {
  const on = useSim((s) => s.presetId === 'comp-fourth');
  const broken = useSim((s) => !!s.comp?.fourthBroken);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#d46a39', transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }), []);
  const edge = useMemo(() => new THREE.LineBasicMaterial({ color: '#e6884e' }), []);
  const frame = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(3.2, 2.4)), []);
  useEffect(() => {
    mat.opacity = broken ? 0.05 : 0.14;
  }, [broken, mat]);
  const annot = useSim((st) => effVis(st).annotations);
  if (!on || !annot) return null;
  return (
    <WorkspaceOnly>
      <group position={[0.05, 1.2, 1.75]}>
        <mesh material={mat}>
          <planeGeometry args={[3.2, 2.4]} />
        </mesh>
        <lineSegments geometry={frame} material={edge} />
        <Anchor id="fourth-wall" position={[1.4, 1.3, 0]} />
      </group>
    </WorkspaceOnly>
  );
}

// ---------------------------------------------------------------------------- set
export function ParkSet() {
  const on = useSim((s) => sceneOf(s.presetId) === 'park');
  if (!on) return null;
  return (
    <group>
      <ParkFog />
      <Sky />
      <ParkLights />
      <Ground />
      <Railway />
      <Colonnade />
      <Staircase />
      <Bench />
      <Playground />
      <Gazebo />
      <ForegroundPlanter />
      <VariantProps />
      <FourthWall />
      <Selectable id="park-trees">
        {TREES.map(([p, s], i) => (
          <Tree key={i} position={p} s={s} seed={i + 1} />
        ))}
        <Anchor id="park-trees" position={[-5.8, 6.8, -8.2]} />
      </Selectable>
      <Flowers position={[-4.6, 0, -3.2]} n={22} h={0.55} seed={7} />
      <Flowers position={[0.6, 0, -3.0]} n={18} h={0.5} seed={8} />
      <LampPost position={[-2.4, 0, 3.4]} />
    </group>
  );
}
