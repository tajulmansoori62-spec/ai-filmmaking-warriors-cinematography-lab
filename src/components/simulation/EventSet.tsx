// Camera Framing Lab venue: an evening film-festival event built inside the sound stage.
// Stage with LED screen and lighting truss behind the group, a crowd barrier, festoon (string) lights
// over the audience area, speaker stacks and front-of-house lights that light the faces.
import { useMemo } from 'react';
import * as THREE from 'three';
import { useSim } from '../../state/store';
import { sceneOf } from '../../data/presets';
import { mats } from '../../three/materials';
import { Anchor, Selectable, Strut } from '../../three/helpers';
import { ParCan, Truss } from './StudioEnvironment';

type V3 = [number, number, number];

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

let cache: ReturnType<typeof build> | null = null;
function build() {
  const screen = canvasTex(1024, 544, (g) => {
    const bg = g.createRadialGradient(512, 300, 40, 512, 272, 620);
    bg.addColorStop(0, '#d46a39');
    bg.addColorStop(0.45, '#7a2e16');
    bg.addColorStop(1, '#1a0c08');
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 544);
    // light rays
    g.globalAlpha = 0.12;
    g.fillStyle = '#f2e4c9';
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.moveTo(512, 560);
      const a = -Math.PI / 2 + (i - 6.5) * 0.17;
      g.lineTo(512 + Math.cos(a - 0.03) * 900, 560 + Math.sin(a - 0.03) * 900);
      g.lineTo(512 + Math.cos(a + 0.03) * 900, 560 + Math.sin(a + 0.03) * 900);
      g.fill();
    }
    g.globalAlpha = 1;
    // film strips top and bottom
    for (const y of [26, 486]) {
      g.fillStyle = '#120806';
      g.fillRect(0, y, 1024, 32);
      g.fillStyle = '#d9a66b';
      for (let x = 10; x < 1024; x += 34) g.fillRect(x, y + 9, 18, 14);
    }
    g.textAlign = 'center';
    g.fillStyle = '#faf3e7';
    g.font = '700 30px Georgia, serif';
    g.fillText('W E L C O M E   T O', 512, 150);
    g.font = '700 124px Georgia, serif';
    g.fillText('CINE NIGHT', 512, 280);
    g.fillStyle = '#d9a66b';
    g.font = '600 40px Georgia, serif';
    g.fillText('FILM FESTIVAL  ·  2026', 512, 352);
    g.fillStyle = '#f2e4c9';
    g.font = '500 26px Arial, sans-serif';
    g.fillText('LIGHTS  ·  CAMERA  ·  ACTION', 512, 420);
  });
  const banner = canvasTex(512, 128, (g) => {
    g.fillStyle = '#24130f';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#d9a66b';
    g.lineWidth = 4;
    g.strokeRect(8, 8, 496, 112);
    g.fillStyle = '#d46a39';
    g.font = '700 54px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('CINE NIGHT', 256, 84);
  });
  return {
    screen: new THREE.MeshStandardMaterial({ map: screen, emissiveMap: screen, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.15, roughness: 0.4 }),
    banner: new THREE.MeshStandardMaterial({ map: banner, roughness: 0.85, side: THREE.DoubleSide }),
    stageTop: new THREE.MeshStandardMaterial({ color: '#2a1c16', roughness: 0.55, metalness: 0.05 }),
    skirt: new THREE.MeshStandardMaterial({ color: '#120a08', roughness: 0.95 }),
    speaker: new THREE.MeshStandardMaterial({ color: '#161210', roughness: 0.7 }),
    grille: new THREE.MeshStandardMaterial({ color: '#2b2522', roughness: 0.9, metalness: 0.2 }),
    barrier: new THREE.MeshStandardMaterial({ color: '#8d8a86', roughness: 0.35, metalness: 0.85 }),
    bulb: new THREE.MeshStandardMaterial({ color: '#ffe2b0', emissive: new THREE.Color('#ffb85e'), emissiveIntensity: 3.2 }),
    wire: new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.8 }),
    pole: new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 0.5, metalness: 0.6 }),
  };
}

const STAGE_Z0 = -4.2; // front edge
const STAGE_D = 3.0;
const STAGE_W = 9.2;
const STAGE_H = 0.8;
const STAGE_ZC = STAGE_Z0 - STAGE_D / 2;

/** Festoon strands: [z, sag]. Poles stand at x = ±6.2. */
const STRANDS: [number, number][] = [[-2.6, 0.55], [0.2, 0.7], [3.0, 0.7], [5.8, 0.6]];
const POLE_X = 6.2;
const POLE_H = 3.9;

function festoonPoints() {
  const pts: V3[] = [];
  for (const [z, sag] of STRANDS) {
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = -POLE_X + t * POLE_X * 2;
      pts.push([x, POLE_H - 0.1 - sag * 4 * t * (1 - t), z]);
    }
  }
  return pts;
}

function Festoon() {
  const m = useMemo(() => (cache ??= build()), []);
  const pts = useMemo(festoonPoints, []);
  const bulbs = useMemo(() => {
    const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), m.bulb, pts.length);
    const d = new THREE.Object3D();
    pts.forEach((p, i) => {
      d.position.set(p[0], p[1] - 0.07, p[2]);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  }, [m, pts]);
  const segs: [V3, V3][] = [];
  for (let s = 0; s < STRANDS.length; s++) for (let i = 0; i < 26; i++) segs.push([pts[s * 27 + i], pts[s * 27 + i + 1]]);
  return (
    <Selectable id="festoon-lights">
      <primitive object={bulbs} />
      {segs.map(([a, b], i) => (
        <Strut key={i} a={a} b={b} r={0.006} material={m.wire} segments={5} />
      ))}
      {STRANDS.map(([z]) =>
        [-POLE_X, POLE_X].map((x) => <Strut key={`${x}${z}`} a={[x, 0, z]} b={[x, POLE_H + 0.1, z]} r={0.035} material={m.pole} />),
      )}
      {/* warm practical glow under the strands */}
      {STRANDS.map(([z]) => (
        <pointLight key={z} position={[0, 2.9, z]} intensity={5} distance={9} decay={2} color="#ffb870" />
      ))}
      <Anchor id="festoon-lights" position={[-3.2, 3.5, 0.2]} />
    </Selectable>
  );
}

function Stage() {
  const m = useMemo(() => (cache ??= build()), []);
  const sm = mats();
  const screenZ = STAGE_Z0 - STAGE_D + 0.35;
  return (
    <Selectable id="event-stage">
      {/* deck + black skirt */}
      <mesh position={[0, STAGE_H - 0.03, STAGE_ZC]} material={m.stageTop} receiveShadow castShadow>
        <boxGeometry args={[STAGE_W, 0.06, STAGE_D]} />
      </mesh>
      <mesh position={[0, (STAGE_H - 0.06) / 2, STAGE_ZC]} material={m.skirt} receiveShadow>
        <boxGeometry args={[STAGE_W - 0.04, STAGE_H - 0.06, STAGE_D - 0.04]} />
      </mesh>
      {/* steps */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[3.6, ((i + 1) * STAGE_H) / 4 / 2 + 0.0, STAGE_Z0 + 0.62 - i * 0.28]} material={m.stageTop} receiveShadow castShadow>
          <boxGeometry args={[1.2, ((i + 1) * STAGE_H) / 4, 0.28]} />
        </mesh>
      ))}
      {/* LED screen */}
      <mesh position={[0, STAGE_H + 2.05, screenZ - 0.06]} material={sm.blackMetal}>
        <boxGeometry args={[6.7, 3.65, 0.1]} />
      </mesh>
      <mesh position={[0, STAGE_H + 2.05, screenZ]} material={m.screen}>
        <planeGeometry args={[6.5, 3.45]} />
      </mesh>
      {[-3.1, 3.1].map((x) => (
        <Strut key={x} a={[x, STAGE_H, screenZ - 0.12]} b={[x, STAGE_H + 0.35, screenZ - 0.12]} r={0.05} material={sm.blackMetal} />
      ))}
      {/* podium */}
      <mesh position={[-2.2, STAGE_H + 0.55, STAGE_Z0 - 0.7]} material={m.speaker} castShadow>
        <boxGeometry args={[0.6, 1.1, 0.45]} />
      </mesh>
      <mesh position={[-2.2, STAGE_H + 0.75, STAGE_Z0 - 0.47]} material={m.banner}>
        <planeGeometry args={[0.56, 0.14]} />
      </mesh>
      {/* speaker stacks on the floor */}
      {[-5.25, 5.25].map((x) => (
        <group key={x} position={[x, 0, STAGE_Z0 + 0.1]}>
          {[0, 1].map((k) => (
            <group key={k} position={[0, 0.5 + k * 1.0, 0]}>
              <mesh material={m.speaker} castShadow receiveShadow>
                <boxGeometry args={[0.8, 0.98, 0.7]} />
              </mesh>
              <mesh position={[0, 0, 0.352]} material={m.grille}>
                <planeGeometry args={[0.7, 0.86]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* hanging banners on the truss towers */}
      {[-4.95, 4.95].map((x) => (
        <mesh key={x} position={[x, 3.2, STAGE_ZC + 0.32]} rotation={[0, 0, Math.PI / 2]} material={m.banner}>
          <planeGeometry args={[2.2, 0.55]} />
        </mesh>
      ))}
      <Anchor id="event-stage" position={[2.4, 4.4, screenZ]} />
    </Selectable>
  );
}

const BEAMS: { x: number; color: string }[] = [
  { x: -3.4, color: '#ffb066' },
  { x: -1.1, color: '#ff8a40' },
  { x: 1.1, color: '#ffc27a' },
  { x: 3.4, color: '#ff9a52' },
];

function StageLights() {
  const m = mats();
  const trussY = 5.6;
  const z = STAGE_ZC + 0.2;
  const targets = useMemo(() => BEAMS.map((b) => {
    const o = new THREE.Object3D();
    o.position.set(b.x * 0.4, 0.5, 1.2);
    return o;
  }), []);
  return (
    <Selectable id="stage-lights">
      <Truss z={z} y={trussY} length={10.6} />
      {[-5.15, 5.15].map((x) => (
        <group key={x}>
          {[[-0.15, -0.15], [0.15, -0.15], [0.15, 0.15], [-0.15, 0.15]].map(([dx, dz], i) => (
            <Strut key={i} a={[x + dx, 0, z + dz]} b={[x + dx, trussY, z + dz]} r={0.024} material={m.truss} />
          ))}
          <mesh position={[x, 0.03, z]} material={m.blackMetal}>
            <boxGeometry args={[0.7, 0.06, 0.7]} />
          </mesh>
        </group>
      ))}
      {[-4.2, -3.4, -2.5, -1.1, 0, 1.1, 2.5, 3.4, 4.2].map((x, i) => (
        <ParCan key={x} pos={[x, trussY - 0.32, z + 0.18]} target={[x * 0.5, 0, 1.5 + (i % 3) * 0.6]} />
      ))}
      {/* real lights: warm back/rim light from the stage over the heads of the group and the crowd */}
      {BEAMS.map((b, i) => (
        <group key={b.x}>
          <primitive object={targets[i]} />
          <spotLight position={[b.x, trussY - 0.4, z + 0.2]} target={targets[i]} angle={0.42} penumbra={0.7} intensity={95} decay={2} distance={0} color={b.color} />
        </group>
      ))}
      <Anchor id="stage-lights" position={[-3.4, trussY + 0.3, z]} />
    </Selectable>
  );
}

function Barrier() {
  const m = useMemo(() => (cache ??= build()), []);
  const z = STAGE_Z0 + 0.55;
  const panels = [-3.9, -2.6, -1.3, 0, 1.3, 2.6, 3.9];
  return (
    <group>
      {panels.map((x) => (
        <group key={x} position={[x, 0, z]}>
          <Strut a={[-0.62, 1.05, 0]} b={[0.62, 1.05, 0]} r={0.018} material={m.barrier} segments={8} />
          <Strut a={[-0.62, 0.22, 0]} b={[0.62, 0.22, 0]} r={0.018} material={m.barrier} segments={8} />
          {[-0.62, 0.62].map((dx) => (
            <Strut key={dx} a={[dx, 0, 0]} b={[dx, 1.05, 0]} r={0.02} material={m.barrier} segments={8} />
          ))}
          {[-0.42, -0.21, 0, 0.21, 0.42].map((dx) => (
            <Strut key={dx} a={[dx, 0.22, 0]} b={[dx, 1.05, 0]} r={0.008} material={m.barrier} segments={6} />
          ))}
          {/* feet */}
          {[-0.55, 0.55].map((dx) => (
            <Strut key={`f${dx}`} a={[dx, 0.02, -0.3]} b={[dx, 0.02, 0.3]} r={0.015} material={m.barrier} segments={6} />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Front-of-house lights: high and in front, so the faces of the group are lit like at a real event. */
function FrontOfHouse() {
  const t1 = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 1.2, -0.5);
    return o;
  }, []);
  return (
    <group>
      <primitive object={t1} />
      <spotLight position={[-3.2, 6.5, 9]} target={t1} angle={0.55} penumbra={1} intensity={380} decay={2} color="#ffe3c2" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0003} shadow-normalBias={0.02} />
      <spotLight position={[3.6, 6.2, 8.5]} target={t1} angle={0.6} penumbra={1} intensity={170} decay={2} color="#ffd2a4" />
      <hemisphereLight args={['#ffd9b4', '#2a140c', 0.35]} />
    </group>
  );
}

export function EventSet() {
  const on = useSim((s) => sceneOf(s.presetId) === 'event');
  if (!on) return null;
  return (
    <group>
      <Stage />
      <StageLights />
      <Barrier />
      <Festoon />
      <FrontOfHouse />
    </group>
  );
}
