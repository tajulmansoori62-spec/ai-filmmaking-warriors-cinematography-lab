// Diner set for the Camera Framing lessons (Single Shot vs Clean Single).
// Built like a real film set: two wall flats with sunlit blinds, a leather booth, a table and a chair.
// The main actor sits in the booth at the origin facing +Z; the second actor sits across the table.
// Flats do not cast shadows, so the studio lights outside the set still reach the actors.
import { useMemo } from 'react';
import * as THREE from 'three';
import { useSim } from '../../state/store';
import { sceneOf } from '../../data/presets';
import { mats } from '../../three/materials';
import { Anchor, Selectable, Strut } from '../../three/helpers';

type V3 = [number, number, number];

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

let cache: ReturnType<typeof buildMaterials> | null = null;
function useRestaurantMaterials() {
  return useMemo(() => (cache ??= buildMaterials()), []);
}

function buildMaterials() {
  {
    const checker = canvasTex(256, 256, (g) => {
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          g.fillStyle = (x + y) % 2 ? '#2e211b' : '#d8c4a2';
          g.fillRect(x * 128, y * 128, 128, 128);
        }
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.lineWidth = 3;
      for (let i = 0; i <= 256; i += 128) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
      }
    }, [8, 8]);
    // Venetian blinds with warm daylight behind them.
    const blinds = canvasTex(64, 512, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#fff1d6');
      grad.addColorStop(1, '#f5c58c');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 512);
      for (let y = 0; y < 512; y += 16) {
        g.fillStyle = 'rgba(120,80,50,0.55)';
        g.fillRect(0, y + 11, 64, 4);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(0, y, 64, 2);
      }
    }, [1, 1]);
    const tuft = canvasTex(256, 256, (g) => {
      g.fillStyle = '#8e3a24';
      g.fillRect(0, 0, 256, 256);
      // vertical channel stitching, like a diner booth
      for (let x = 0; x < 256; x += 64) {
        const gr = g.createLinearGradient(x, 0, x + 64, 0);
        gr.addColorStop(0, 'rgba(40,10,5,0.55)');
        gr.addColorStop(0.18, 'rgba(255,190,150,0.12)');
        gr.addColorStop(0.5, 'rgba(255,200,160,0.22)');
        gr.addColorStop(0.82, 'rgba(255,190,150,0.08)');
        gr.addColorStop(1, 'rgba(40,10,5,0.55)');
        g.fillStyle = gr;
        g.fillRect(x, 0, 64, 256);
      }
    }, [3, 1]);
    const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
    return {
      floor: std({ map: checker, roughness: 0.35, metalness: 0 }),
      wall: std({ color: '#8c5a3a', roughness: 0.9 }),
      wainscot: std({ color: '#4a2b1c', roughness: 0.55 }),
      trim: std({ color: '#d9a66b', roughness: 0.4, metalness: 0.3 }),
      blinds: std({ map: blinds, emissiveMap: blinds, emissive: '#ffe6c8', emissiveIntensity: 0.85, roughness: 1 }),
      leather: new THREE.MeshPhysicalMaterial({ map: tuft, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
      leatherPlain: new THREE.MeshPhysicalMaterial({ color: '#8e3a24', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
      tableTop: new THREE.MeshPhysicalMaterial({ color: '#23201c', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
      ceramic: new THREE.MeshPhysicalMaterial({ color: '#f4ece0', roughness: 0.2, clearcoat: 1 }),
      coffee: std({ color: '#2a140a', roughness: 0.1 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0.9, thickness: 0.02, transparent: true, opacity: 0.45 }),
      sugar: std({ color: '#efe6d6', roughness: 0.9 }),
      leaf: std({ color: '#3d4a1e', roughness: 0.7, side: THREE.DoubleSide }),
      flower: std({ color: '#d98a2a', roughness: 0.6 }),
      pot: std({ color: '#e9dcc6', roughness: 0.5 }),
      matchbox: std({ color: '#d9a32a', roughness: 0.6 }),
      bulb: std({ color: '#fff3dc', emissive: '#ffd6a0', emissiveIntensity: 4 }),
    };
  }
}

function Box({ p, s, m, shadow = true }: { p: V3; s: V3; m: THREE.Material; shadow?: boolean }) {
  return (
    <mesh position={p} material={m} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

function Mug({ p, rot = 0 }: { p: V3; rot?: number }) {
  const r = useRestaurantMaterials();
  return (
    <group position={p} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.045, 0]} material={r.ceramic} castShadow>
        <cylinderGeometry args={[0.04, 0.036, 0.09, 28, 1, true]} />
      </mesh>
      <mesh position={[0, 0.003, 0]} material={r.ceramic}>
        <cylinderGeometry args={[0.036, 0.036, 0.006, 28]} />
      </mesh>
      <mesh position={[0, 0.078, 0]} rotation={[-Math.PI / 2, 0, 0]} material={r.coffee}>
        <circleGeometry args={[0.038, 28]} />
      </mesh>
      <mesh position={[0.05, 0.048, 0]} material={r.ceramic} castShadow>
        <torusGeometry args={[0.022, 0.006, 8, 20]} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={r.ceramic} receiveShadow>
        <circleGeometry args={[0.075, 32]} />
      </mesh>
    </group>
  );
}

export function RestaurantSet() {
  const on = useSim((s) => sceneOf(s.presetId) === 'restaurant');
  const r = useRestaurantMaterials();
  const m = mats();
  if (!on) return null;
  const TOP = 0.75; // table height
  return (
    <Selectable id="restaurant-set">
      {/* floor */}
      <mesh position={[0.3, 0.004, 0.45]} rotation={[-Math.PI / 2, 0, 0]} material={r.floor} receiveShadow>
        <planeGeometry args={[3.6, 3.4]} />
      </mesh>

      {/* back wall flat (behind the booth) with a sunlit window */}
      <group position={[0.15, 0, -0.82]}>
        <Box p={[0, 0.48, 0]} s={[2.5, 0.96, 0.08]} m={r.wainscot} shadow={false} />
        <Box p={[0, 0.97, 0.045]} s={[2.5, 0.04, 0.02]} m={r.trim} shadow={false} />
        <Box p={[0, 2.45, 0]} s={[2.5, 0.3, 0.08]} m={r.wall} shadow={false} />
        <Box p={[-1.05, 1.62, 0]} s={[0.4, 1.36, 0.08]} m={r.wall} shadow={false} />
        <Box p={[1.05, 1.62, 0]} s={[0.4, 1.36, 0.08]} m={r.wall} shadow={false} />
        <mesh position={[0, 1.62, 0.005]} material={r.blinds}>
          <planeGeometry args={[1.7, 1.36]} />
        </mesh>
        <Box p={[0, 1.62, 0.05]} s={[0.04, 1.36, 0.03]} m={r.wainscot} shadow={false} />
      </group>

      {/* side wall flat (window end of the table) */}
      <group position={[-1.12, 0, 0.1]} rotation={[0, Math.PI / 2, 0]}>
        <Box p={[0, 0.48, 0]} s={[1.9, 0.96, 0.08]} m={r.wainscot} shadow={false} />
        <Box p={[0, 0.97, 0.045]} s={[1.9, 0.04, 0.02]} m={r.trim} shadow={false} />
        <Box p={[0, 2.45, 0]} s={[1.9, 0.3, 0.08]} m={r.wall} shadow={false} />
        <mesh position={[0, 1.62, 0.005]} material={r.blinds}>
          <planeGeometry args={[1.9, 1.36]} />
        </mesh>
      </group>

      {/* booth (main actor sits here) */}
      <group position={[-0.12, 0, 0]}>
        <Box p={[0, 0.21, 0.02]} s={[1.9, 0.42, 0.5]} m={m.woodDark} />
        <Box p={[0, 0.45, 0.03]} s={[1.9, 0.1, 0.52]} m={r.leatherPlain} />
        <mesh position={[0, 0.88, -0.3]} rotation={[-0.08, 0, 0]} material={r.leather} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.8, 0.2]} />
        </mesh>
        <Box p={[0, 0.6, -0.42]} s={[1.9, 1.2, 0.08]} m={m.woodDark} shadow={false} />
        <Box p={[0, 1.3, -0.33]} s={[1.94, 0.05, 0.22]} m={m.woodDark} />
      </group>

      {/* table */}
      <Box p={[-0.2, TOP - 0.02, 0.66]} s={[1.75, 0.04, 0.72]} m={r.tableTop} />
      <Box p={[-0.2, TOP - 0.045, 0.66]} s={[1.77, 0.012, 0.74]} m={m.chrome} />
      <Strut a={[-0.15, 0.04, 0.66]} b={[-0.15, TOP - 0.05, 0.66]} r={0.04} material={m.chrome} />
      <mesh position={[-0.15, 0.02, 0.66]} material={m.chrome} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.28, 0.03, 40]} />
      </mesh>

      {/* table props */}
      <Mug p={[0.2, TOP, 0.47]} rot={2.6} />
      <Mug p={[0.02, TOP, 0.88]} rot={-0.6} />
      <group position={[-0.82, TOP, 0.62]}>
        <mesh position={[0, 0.07, 0]} material={r.glass}>
          <cylinderGeometry args={[0.04, 0.045, 0.14, 24]} />
        </mesh>
        <mesh position={[0, 0.045, 0]} material={r.sugar}>
          <cylinderGeometry args={[0.038, 0.043, 0.085, 24]} />
        </mesh>
        <mesh position={[0, 0.15, 0]} material={m.chrome}>
          <cylinderGeometry args={[0.03, 0.042, 0.03, 24]} />
        </mesh>
        <Box p={[0.12, 0.05, 0.05]} s={[0.1, 0.1, 0.05]} m={m.chrome} />
      </group>
      <Box p={[-0.35, TOP + 0.008, 0.5]} s={[0.055, 0.016, 0.036]} m={r.matchbox} />
      <mesh position={[-0.52, TOP + 0.002, 0.52]} rotation={[-Math.PI / 2, 0, 0.3]} material={m.paper} receiveShadow>
        <planeGeometry args={[0.12, 0.17]} />
      </mesh>

      {/* chair for the second actor */}
      <group position={[0.04, 0, 1.4]}>
        <Box p={[0, 0.45, 0]} s={[0.46, 0.05, 0.44]} m={r.leatherPlain} />
        {[[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].map(([x, z], i) => (
          <Strut key={i} a={[x, 0, z]} b={[x, 0.43, z]} r={0.018} material={m.chrome} />
        ))}
        <Strut a={[-0.2, 0.43, 0.2]} b={[-0.2, 0.92, 0.22]} r={0.016} material={m.chrome} />
        <Strut a={[0.2, 0.43, 0.2]} b={[0.2, 0.92, 0.22]} r={0.016} material={m.chrome} />
        <Box p={[0, 0.8, 0.22]} s={[0.44, 0.22, 0.04]} m={r.leatherPlain} />
      </group>

      {/* corner plant */}
      <group position={[0.95, 0, -0.55]}>
        <mesh position={[0, 0.25, 0]} material={r.pot} castShadow>
          <cylinderGeometry args={[0.17, 0.13, 0.5, 28]} />
        </mesh>
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          const h = 0.75 + ((i * 37) % 10) / 22;
          return (
            <group key={i} position={[0, 0.5, 0]} rotation={[0, a, 0.35 + (i % 3) * 0.12]}>
              <mesh position={[0, h / 2, 0]} material={r.leaf} castShadow>
                <planeGeometry args={[0.05, h]} />
              </mesh>
              {i % 3 === 0 && (
                <mesh position={[0, h, 0]} material={r.flower}>
                  <sphereGeometry args={[0.035, 10, 8]} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      {/* pendant lamp over the table (a practical light) */}
      <group position={[-0.15, 0, 0.66]}>
        <Strut a={[0, 2.6, 0]} b={[0, 2.05, 0]} r={0.006} material={m.blackMetal} />
        <mesh position={[0, 1.98, 0]} material={m.blackMetal} castShadow>
          <cylinderGeometry args={[0.04, 0.2, 0.16, 32, 1, true]} />
        </mesh>
        <mesh position={[0, 1.92, 0]} material={r.bulb}>
          <sphereGeometry args={[0.045, 16, 12]} />
        </mesh>
        <pointLight position={[0, 1.88, 0]} intensity={5} distance={4} decay={2} color="#ffc07a" />
      </group>
      {/* window daylight spilling onto the booth */}
      <pointLight position={[-0.9, 1.7, 0.4]} intensity={1.5} distance={3} decay={2} color="#ffd9a8" />

      <Anchor id="restaurant-set" position={[0.95, 1.6, -0.55]} />
    </Selectable>
  );
}
