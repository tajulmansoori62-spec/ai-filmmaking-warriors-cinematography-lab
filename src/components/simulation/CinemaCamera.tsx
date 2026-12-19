// Procedural professional cinema camera on a fluid-head tripod. Driven every frame by `rig`.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { mats } from '../../three/materials';
import { ringMarkings } from '../../three/textures';
import { Anchor, Selectable, placeBetween } from '../../three/helpers';
import { sceneRefs } from '../../three/registry';
import { rig, HEAD_OFFSET, F_STOPS } from '../../state/rig';
import { useSim } from '../../state/store';

const X90: [number, number, number] = [Math.PI / 2, 0, 0];

const FOCUS_LABELS = ['0.3', '0.5', '0.7', '1', '1.5', '2', '3', '5', '10', '∞'];
const FOCUS_VALUES = [0.3, 0.5, 0.7, 1, 1.5, 2, 3, 5, 10, 40];
const ZOOM_LABELS = ['16', '24', '35', '50', '70', '100', '135'];
const ZOOM_VALUES = [16, 24, 35, 50, 70, 100, 135];
const IRIS_LABELS = F_STOPS.map((f) => (f < 10 ? f.toString() : f.toFixed(0)));

function fracIndex(v: number, arr: number[]) {
  if (v <= arr[0]) return 0;
  for (let i = 0; i < arr.length - 1; i++) {
    if (v <= arr[i + 1]) return i + Math.log(v / arr[i]) / Math.log(arr[i + 1] / arr[i]);
  }
  return arr.length - 1;
}
/** ring rotation so that the current value sits under the index mark (top). */
function ringAngle(v: number, arr: number[]) {
  const n = arr.length;
  const u = 0.25 + (0.5 * fracIndex(v, arr)) / (n - 1);
  return Math.PI - 2 * Math.PI * u;
}

function LensRing({ z, len, r, map, rotRef }: { z: number; len: number; r: number; map: THREE.Texture; rotRef: React.MutableRefObject<THREE.Group | null> }) {
  const m = mats();
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map, metalness: 0.35, roughness: 0.55 }), [map]);
  return (
    <group ref={rotRef} position={[0, 0, z]}>
      <mesh rotation={X90} material={mat} castShadow>
        <cylinderGeometry args={[r, r, len, 64, 1]} />
      </mesh>
      {/* gear teeth band */}
      <mesh rotation={X90} position={[0, 0, len * 0.32]} material={m.gear}>
        <cylinderGeometry args={[r + 0.003, r + 0.003, len * 0.3, 90, 1]} />
      </mesh>
    </group>
  );
}

function Barrel({ z0, z1, r0, r1, mat }: { z0: number; z1: number; r0: number; r1?: number; mat: THREE.Material }) {
  const len = Math.abs(z1 - z0);
  return (
    <mesh rotation={X90} position={[0, 0, (z0 + z1) / 2]} material={mat} castShadow>
      {/* rotation maps +Y to +Z, so radiusTop sits at the larger z (rear) */}
      <cylinderGeometry args={[r0, r1 ?? r0, len, 48, 1]} />
    </mesh>
  );
}

export function CinemaCamera() {
  const m = mats();
  const rigMode = useSim((s) => s.rigMode);
  const rigRoot = useRef<THREE.Group>(null!);
  const headPivot = useRef<THREE.Group>(null!);
  const tiltPivot = useRef<THREE.Group>(null!);
  const rollPivot = useRef<THREE.Group>(null!);
  const tripodBase = useRef<THREE.Group>(null!);
  const headParts = useRef<THREE.Group>(null!);
  const column = useRef<THREE.Mesh>(null!);
  const spider = useRef<THREE.Group>(null!);
  const upperLegs = useRef<(THREE.Mesh | null)[]>([]);
  const lowerLegs = useRef<(THREE.Mesh | null)[]>([]);
  const feet = useRef<(THREE.Mesh | null)[]>([]);
  const spreaders = useRef<(THREE.Mesh | null)[]>([]);
  const focusRing = useRef<THREE.Group | null>(null);
  const zoomRing = useRef<THREE.Group | null>(null);
  const irisRing = useRef<THREE.Group | null>(null);
  const screenMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: true }), []);

  const tex = useMemo(
    () => ({
      focus: ringMarkings('focus', FOCUS_LABELS, '#e9b04b'),
      zoom: ringMarkings('zoom', ZOOM_LABELS, '#d46a39'),
      iris: ringMarkings('iris', IRIS_LABELS, '#e9b04b'),
    }),
    [],
  );

  useEffect(() => {
    sceneRefs.rigRoot = rigRoot.current;
    return () => {
      if (sceneRefs.rigRoot === rigRoot.current) sceneRefs.rigRoot = null;
    };
  }, []);

  const euler = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const off = useMemo(() => new THREE.Vector3(), []);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const c = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    euler.set(rig.pitch, rig.yaw, rig.roll, 'YXZ');
    q.setFromEuler(euler);
    off.set(0, HEAD_OFFSET, 0).applyQuaternion(q);
    // head pivot (tilt axis) = optical centre minus rotated offset
    const hx = rig.x - off.x, hy = rig.y - off.y, hz = rig.z - off.z;
    headPivot.current.position.set(hx, hy, hz);
    headPivot.current.rotation.set(0, rig.yaw, 0);
    tiltPivot.current.rotation.set(rig.pitch, 0, 0);
    rollPivot.current.rotation.set(0, 0, rig.roll);

    // lens rings follow the real values
    if (focusRing.current) focusRing.current.rotation.z = ringAngle(rig.focus, FOCUS_VALUES);
    if (zoomRing.current) zoomRing.current.rotation.z = ringAngle(rig.focal, ZOOM_VALUES);
    if (irisRing.current) irisRing.current.rotation.z = ringAngle(rig.fStop, F_STOPS);

    if (sceneRefs.liveTexture && screenMat.map !== sceneRefs.liveTexture) {
      screenMat.map = sceneRefs.liveTexture;
      screenMat.needsUpdate = true;
    }

    // tripod legs
    const st = useSim.getState();
    const tripodVisible = st.rigMode === 'tripod' && st.showEquipment;
    tripodBase.current.visible = tripodVisible;
    headParts.current.visible = tripodVisible;
    if (!tripodVisible) return;
    tripodBase.current.position.set(hx, 0, hz);
    const top = Math.max(0.3, hy - 0.125);
    const legTop = Math.min(top, 1.5);
    const colLen = top - legTop;
    column.current.visible = colLen > 0.005;
    column.current.position.y = legTop + colLen / 2;
    column.current.scale.y = Math.max(colLen, 0.001);
    spider.current.position.y = legTop;
    const foot = THREE.MathUtils.clamp(legTop * 0.42, 0.22, 0.62);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + Math.PI / 6 + rig.yaw * 0; // legs don't pan
      const cx = Math.sin(ang), cz = Math.cos(ang);
      a.set(cx * 0.055, legTop - 0.02, cz * 0.055);
      c.set(cx * foot, 0.03, cz * foot);
      b.lerpVectors(a, c, 0.52);
      const up = upperLegs.current[i], lo = lowerLegs.current[i], ft = feet.current[i], sp = spreaders.current[i];
      if (up) placeBetween(up, a, b);
      if (lo) placeBetween(lo, b, c);
      if (ft) ft.position.set(c.x, 0.018, c.z);
      if (sp) {
        a.set(0, 0.06, 0);
        b.set(c.x * 0.86, 0.06, c.z * 0.86);
        placeBetween(sp, a, b);
      }
    }
  });

  return (
    <group ref={rigRoot}>
      {/* ---------------- TRIPOD LEGS ---------------- */}
      <Selectable id="tripod">
        <group ref={tripodBase}>
          <group ref={spider}>
            <mesh material={m.alu} castShadow>
              <cylinderGeometry args={[0.075, 0.07, 0.05, 24]} />
            </mesh>
            {[0, 1, 2].map((i) => {
              const ang = (i / 3) * Math.PI * 2 + Math.PI / 6;
              return (
                <mesh key={i} position={[Math.sin(ang) * 0.065, -0.005, Math.cos(ang) * 0.065]} material={m.blackMetal}>
                  <boxGeometry args={[0.035, 0.05, 0.035]} />
                </mesh>
              );
            })}
            <Anchor id="tripod" position={[0, -0.35, 0]} />
          </group>
          <mesh ref={column} material={m.alu} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 1, 16]} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <group key={i}>
              <mesh ref={(el) => (upperLegs.current[i] = el)} material={m.carbon} castShadow>
                <cylinderGeometry args={[0.017, 0.017, 1, 12]} />
              </mesh>
              <mesh ref={(el) => (lowerLegs.current[i] = el)} material={m.carbon} castShadow>
                <cylinderGeometry args={[0.012, 0.013, 1, 12]} />
              </mesh>
              <mesh ref={(el) => (feet.current[i] = el)} material={m.rubber} castShadow>
                <cylinderGeometry args={[0.022, 0.026, 0.036, 12]} />
              </mesh>
              <mesh ref={(el) => (spreaders.current[i] = el)} material={m.alu} castShadow>
                <cylinderGeometry args={[0.007, 0.007, 1, 8]} />
              </mesh>
            </group>
          ))}
        </group>
      </Selectable>

      {/* ---------------- HEAD + CAMERA ---------------- */}
      <group ref={headPivot}>
        <group ref={headParts}>
          <Selectable id="tripod-head">
            {/* bowl */}
            <mesh position={[0, -0.112, 0]} material={m.alu} castShadow>
              <cylinderGeometry args={[0.06, 0.07, 0.03, 32]} />
            </mesh>
            <Selectable id="pan-control">
              <mesh position={[0, -0.075, 0]} material={m.anodizedLight} castShadow>
                <cylinderGeometry args={[0.058, 0.06, 0.05, 32]} />
              </mesh>
              {/* pan lock + pan drag knob */}
              <mesh position={[0.068, -0.075, 0]} rotation={[0, 0, Math.PI / 2]} material={m.orangeAccent}>
                <cylinderGeometry args={[0.014, 0.014, 0.02, 16]} />
              </mesh>
              <mesh position={[-0.066, -0.075, 0.01]} rotation={[0, 0, Math.PI / 2]} material={m.knurl}>
                <cylinderGeometry args={[0.012, 0.012, 0.016, 16]} />
              </mesh>
              <Anchor id="pan-control" position={[0.08, -0.075, 0]} />
            </Selectable>
            <Anchor id="tripod-head" position={[-0.07, -0.03, 0.02]} />
          </Selectable>
        </group>

        <group ref={tiltPivot}>
          <group visible={rigMode === 'tripod'}>
            <Selectable id="tilt-control">
              <RoundedBox args={[0.11, 0.075, 0.11]} radius={0.012} position={[0, -0.01, 0]} material={m.anodizedLight} castShadow />
              {/* tilt drum + counterbalance dials on both sides */}
              <mesh position={[0.062, -0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={m.knurl}>
                <cylinderGeometry args={[0.03, 0.03, 0.022, 32]} />
              </mesh>
              <mesh position={[0.075, -0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={m.orangeAccent}>
                <cylinderGeometry args={[0.018, 0.018, 0.008, 24]} />
              </mesh>
              <mesh position={[-0.062, -0.01, 0]} rotation={[0, 0, Math.PI / 2]} material={m.knurl}>
                <cylinderGeometry args={[0.026, 0.026, 0.02, 32]} />
              </mesh>
              {/* sliding plate */}
              <mesh position={[0, 0.035, 0]} material={m.blackMetal} castShadow>
                <boxGeometry args={[0.085, 0.014, 0.17]} />
              </mesh>
              <Anchor id="tilt-control" position={[0.09, -0.01, 0]} />
            </Selectable>
            <Selectable id="tripod-handle">
              <Handle />
              <Anchor id="tripod-handle" position={[-0.13, -0.15, 0.5]} />
            </Selectable>
          </group>

          <group ref={rollPivot}>
            <group position={[0, HEAD_OFFSET, 0]}>
              <CameraBody screenMat={screenMat} tex={tex} focusRing={focusRing} zoomRing={zoomRing} irisRing={irisRing} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

function Handle() {
  const m = mats();
  const ref = useRef<THREE.Mesh>(null!);
  const grip = useRef<THREE.Mesh>(null!);
  useEffect(() => {
    const a = new THREE.Vector3(-0.07, -0.005, 0.04);
    const b = new THREE.Vector3(-0.13, -0.15, 0.5);
    placeBetween(ref.current, a, b);
    const g0 = new THREE.Vector3().lerpVectors(a, b, 0.72);
    placeBetween(grip.current, g0, b);
  }, []);
  return (
    <>
      <mesh ref={ref} material={m.steel} castShadow>
        <cylinderGeometry args={[0.009, 0.009, 1, 12]} />
      </mesh>
      <mesh ref={grip} material={m.rubber} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 1, 16]} />
      </mesh>
      <mesh position={[-0.07, -0.005, 0.04]} material={m.blackMetal}>
        <sphereGeometry args={[0.018, 16, 12]} />
      </mesh>
    </>
  );
}

function CameraBody({
  screenMat,
  tex,
  focusRing,
  zoomRing,
  irisRing,
}: {
  screenMat: THREE.MeshBasicMaterial;
  tex: { focus: THREE.Texture; zoom: THREE.Texture; iris: THREE.Texture };
  focusRing: React.MutableRefObject<THREE.Group | null>;
  zoomRing: React.MutableRefObject<THREE.Group | null>;
  irisRing: React.MutableRefObject<THREE.Group | null>;
}) {
  const m = mats();
  return (
    <group>
      {/* ---------------- BODY ---------------- */}
      <Selectable id="camera-body">
        <RoundedBox args={[0.15, 0.16, 0.22]} radius={0.014} smoothness={4} position={[0, 0, 0.03]} material={m.anodized} castShadow receiveShadow />
        {/* side panels / vents / nameplate */}
        <mesh position={[0.0758, -0.005, 0.06]} rotation={[0, Math.PI / 2, 0]} material={m.vent}>
          <planeGeometry args={[0.1, 0.1]} />
        </mesh>
        <mesh position={[0.0758, 0.058, -0.01]} rotation={[0, Math.PI / 2, 0]} material={m.nameplate}>
          <planeGeometry args={[0.12, 0.03]} />
        </mesh>
        <mesh position={[-0.0758, -0.03, 0.05]} rotation={[0, -Math.PI / 2, 0]} material={m.plastic}>
          <planeGeometry args={[0.12, 0.06]} />
        </mesh>
        {/* side buttons */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[-0.078, -0.03, 0.01 + i * 0.026]} rotation={[0, 0, Math.PI / 2]} material={i === 0 ? m.orangeAccent : m.gunmetal}>
            <cylinderGeometry args={[0.007, 0.007, 0.006, 16]} />
          </mesh>
        ))}
        {/* top handle */}
        <mesh position={[0, 0.1, -0.02]} material={m.blackMetal} castShadow>
          <boxGeometry args={[0.02, 0.04, 0.02]} />
        </mesh>
        <mesh position={[0, 0.1, 0.1]} material={m.blackMetal} castShadow>
          <boxGeometry args={[0.02, 0.04, 0.02]} />
        </mesh>
        <RoundedBox args={[0.03, 0.03, 0.2]} radius={0.01} position={[0, 0.13, 0.04]} material={m.rubber} castShadow />
        {/* tally lamp */}
        <mesh position={[0.05, 0.082, -0.075]} material={m.tally}>
          <boxGeometry args={[0.014, 0.006, 0.01]} />
        </mesh>
        {/* V-mount battery */}
        <RoundedBox args={[0.11, 0.13, 0.05]} radius={0.008} position={[0, -0.005, 0.168]} material={m.plastic} castShadow />
        <mesh position={[0, 0.04, 0.1935]} material={m.orangeAccent}>
          <boxGeometry args={[0.11, 0.008, 0.002]} />
        </mesh>
        {/* EVF */}
        <mesh position={[-0.05, 0.06, 0.2]} rotation={X90} material={m.anodizedLight} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.08, 24]} />
        </mesh>
        <mesh position={[-0.05, 0.06, 0.255]} rotation={X90} material={m.rubber}>
          <cylinderGeometry args={[0.03, 0.024, 0.035, 24, 1, true]} />
        </mesh>
        {/* baseplate + 15mm rods */}
        <mesh position={[0, -0.09, 0.03]} material={m.blackMetal} castShadow>
          <boxGeometry args={[0.12, 0.02, 0.24]} />
        </mesh>
        {[-0.03, 0.03].map((x) => (
          <mesh key={x} position={[x, -0.098, -0.14]} rotation={X90} material={m.steel} castShadow>
            <cylinderGeometry args={[0.0075, 0.0075, 0.42, 12]} />
          </mesh>
        ))}
        {/* matte box */}
        <group position={[0, 0, -0.395]}>
          <mesh position={[0, -0.075, 0.03]} material={m.blackMetal}>
            <boxGeometry args={[0.08, 0.02, 0.03]} />
          </mesh>
          <mesh position={[0, 0.085, -0.02]} material={m.anodized} castShadow>
            <boxGeometry args={[0.22, 0.006, 0.1]} />
          </mesh>
          <mesh position={[0, -0.075, -0.02]} material={m.anodized} castShadow>
            <boxGeometry args={[0.22, 0.006, 0.1]} />
          </mesh>
          <mesh position={[0.11, 0.005, -0.02]} material={m.anodized} castShadow>
            <boxGeometry args={[0.006, 0.16, 0.1]} />
          </mesh>
          <mesh position={[-0.11, 0.005, -0.02]} material={m.anodized} castShadow>
            <boxGeometry args={[0.006, 0.16, 0.1]} />
          </mesh>
          {/* french flag */}
          <mesh position={[0, 0.088, -0.12]} rotation={[-0.12, 0, 0]} material={m.anodized} castShadow>
            <boxGeometry args={[0.22, 0.004, 0.11]} />
          </mesh>
          {/* bellows */}
          <mesh position={[0, 0, 0.045]} rotation={X90} material={m.rubber}>
            <cylinderGeometry args={[0.095, 0.075, 0.04, 4, 1, true]} />
          </mesh>
        </group>
        <Anchor id="camera-body" position={[0.02, 0.15, 0.08]} />
      </Selectable>

      {/* ---------------- LENS ---------------- */}
      <Selectable id="cinema-lens">
        <Barrel z0={-0.08} z1={-0.1} r0={0.056} mat={m.steel} />
        <Barrel z0={-0.1} z1={-0.13} r0={0.049} mat={m.anodized} />
        <Barrel z0={-0.15} z1={-0.17} r0={0.051} mat={m.anodized} />
        <Barrel z0={-0.21} z1={-0.23} r0={0.053} mat={m.anodized} />
        <Barrel z0={-0.275} z1={-0.345} r0={0.058} r1={0.066} mat={m.anodized} />
        {/* index line */}
        <mesh position={[0, 0.0535, -0.19]} material={m.orangeAccent}>
          <boxGeometry args={[0.003, 0.003, 0.11]} />
        </mesh>
        {/* orange accent ring */}
        <mesh position={[0, 0, -0.3]} material={m.orangeAccent}>
          <torusGeometry args={[0.0615, 0.0022, 8, 64]} />
        </mesh>
        {/* front element */}
        <mesh position={[0, 0, -0.343]} rotation={[0, Math.PI, 0]} material={m.lensGlass}>
          <circleGeometry args={[0.052, 48]} />
        </mesh>
        <mesh position={[0, 0, -0.344]} material={m.blackMetal}>
          <torusGeometry args={[0.058, 0.006, 8, 64]} />
        </mesh>
        <Anchor id="cinema-lens" position={[0, 0.07, -0.31]} />

        <Selectable id="aperture-ring">
          <LensRing z={-0.14} len={0.02} r={0.054} map={tex.iris} rotRef={irisRing} />
          <Anchor id="aperture-ring" position={[0, -0.056, -0.14]} />
        </Selectable>
        <Selectable id="zoom-ring">
          <LensRing z={-0.19} len={0.04} r={0.059} map={tex.zoom} rotRef={zoomRing} />
          <Anchor id="zoom-ring" position={[-0.06, 0.02, -0.19]} />
        </Selectable>
        <Selectable id="focus-ring">
          <LensRing z={-0.2525} len={0.045} r={0.063} map={tex.focus} rotRef={focusRing} />
          {/* follow focus unit on the rods */}
          <RoundedBox args={[0.035, 0.05, 0.04]} radius={0.005} position={[0.085, -0.07, -0.252]} material={m.anodizedLight} castShadow />
          <mesh position={[0.106, -0.07, -0.252]} rotation={[0, 0, Math.PI / 2]} material={m.knurl}>
            <cylinderGeometry args={[0.022, 0.022, 0.012, 32]} />
          </mesh>
          <mesh position={[0.065, -0.045, -0.252]} rotation={X90} material={m.gear}>
            <cylinderGeometry args={[0.012, 0.012, 0.014, 20]} />
          </mesh>
          <Anchor id="focus-ring" position={[0, -0.066, -0.255]} />
        </Selectable>
      </Selectable>

      {/* ---------------- MONITOR ---------------- */}
      <Selectable id="camera-monitor">
        <mesh position={[-0.095, 0.105, 0.03]} rotation={[0, 0, 0.5]} material={m.blackMetal}>
          <cylinderGeometry args={[0.008, 0.008, 0.09, 10]} />
        </mesh>
        <group position={[-0.18, 0.15, 0.03]} rotation={[0, 0.35, 0]}>
          <RoundedBox args={[0.19, 0.122, 0.026]} radius={0.006} material={m.plastic} castShadow />
          <mesh position={[0, 0, 0.0135]} material={screenMat}>
            <planeGeometry args={[0.172, 0.0967]} />
          </mesh>
          {/* sun hood */}
          <mesh position={[0, 0.064, 0.04]} material={m.rubber}>
            <boxGeometry args={[0.19, 0.003, 0.055]} />
          </mesh>
          <mesh position={[0.096, 0.0, 0.04]} material={m.rubber}>
            <boxGeometry args={[0.003, 0.125, 0.055]} />
          </mesh>
          <mesh position={[-0.096, 0.0, 0.04]} material={m.rubber}>
            <boxGeometry args={[0.003, 0.125, 0.055]} />
          </mesh>
          <Anchor id="camera-monitor" position={[0, 0.07, 0]} />
        </group>
      </Selectable>
    </group>
  );
}
