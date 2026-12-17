// Film lighting: Key (softbox), Fill (octabox), Back light (fresnel) on stands with real light sources.
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mats } from '../../three/materials';
import { useSim } from '../../state/store';
import { sceneOf } from '../../data/presets';
import { Anchor, Equipment, Selectable, Strut } from '../../three/helpers';

type V3 = [number, number, number];

function Stand({ base, height }: { base: V3; height: number }) {
  const m = mats();
  const [x, , z] = base;
  const legs = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    return [x + Math.sin(a) * 0.42, 0.02, z + Math.cos(a) * 0.42] as V3;
  });
  return (
    <Selectable id="light-stand">
      <Strut a={[x, 0.45, z]} b={[x, height, z]} r={0.016} material={m.blackMetal} />
      <Strut a={[x, 0.2, z]} b={[x, 0.45, z]} r={0.022} material={m.blackMetal} />
      {legs.map((l, i) => (
        <Strut key={i} a={[x, 0.42, z]} b={l} r={0.012} material={m.blackMetal} />
      ))}
      {/* sandbag over one leg */}
      <mesh position={[legs[0][0] * 0.5 + x * 0.5, 0.06, legs[0][2] * 0.5 + z * 0.5]} scale={[1, 0.6, 1]} material={m.sandbag} castShadow>
        <capsuleGeometry args={[0.07, 0.25, 6, 12]} />
      </mesh>
      {/* knuckles */}
      <mesh position={[x, 0.45, z]} material={m.chrome}>
        <cylinderGeometry args={[0.03, 0.03, 0.05, 16]} />
      </mesh>
      <mesh position={[x, height * 0.72, z]} material={m.chrome}>
        <cylinderGeometry args={[0.024, 0.024, 0.04, 16]} />
      </mesh>
    </Selectable>
  );
}

function useSpot(target: V3) {
  const ref = useRef<THREE.SpotLight>(null!);
  useEffect(() => {
    const l = ref.current;
    l.target.position.set(...target);
    l.target.updateMatrixWorld();
  }, [target[0], target[1], target[2]]);
  return ref;
}

function useLookAt(pos: V3, target: V3) {
  return useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...pos);
    o.lookAt(new THREE.Vector3(...target));
    return o.quaternion.clone();
  }, [pos.join(','), target.join(',')]);
}

/** The restaurant set is small and close to the lights: lights are dimmed there, like a gaffer would. */
function useDim() {
  return useSim((s) => { const sc = sceneOf(s.presetId); return sc === 'restaurant' ? 0.5 : sc === 'event' ? 0.4 : 1; });
}

export function KeyLight() {
  const dim = useDim();
  const m = mats();
  const base: V3 = [-2.15, 0, 2.05];
  const head: V3 = [-2.15, 2.25, 2.05];
  const target: V3 = [0, 1.45, 0];
  const quat = useLookAt(head, target);
  const spot = useSpot(target);
  return (
    <group>
      <Equipment>
      <Stand base={base} height={2.05} />
      <Selectable id="key-light">
        <group position={head} quaternion={quat}>
          {/* LED head + yoke */}
          <mesh position={[0, 0, -0.22]} material={m.blackMetal} castShadow>
            <boxGeometry args={[0.24, 0.24, 0.16]} />
          </mesh>
          <mesh position={[0, 0, -0.31]} material={m.vent}>
            <boxGeometry args={[0.2, 0.2, 0.02]} />
          </mesh>
          <mesh position={[0, -0.16, -0.22]} material={m.blackMetal}>
            <boxGeometry args={[0.04, 0.1, 0.04]} />
          </mesh>
          <Anchor id="key-light" position={[0, 0.42, 0]} />
        </group>
      </Selectable>
      <Selectable id="softbox">
        <group position={head} quaternion={quat}>
          <mesh rotation={[Math.PI / 2, Math.PI / 4, 0]} position={[0, 0, 0.06]} material={m.softboxFabric} castShadow>
            <cylinderGeometry args={[0.56, 0.12, 0.42, 4, 1, true]} />
          </mesh>
          <mesh position={[0, 0, 0.27]} material={m.diffuser}>
            <planeGeometry args={[0.78, 0.78]} />
          </mesh>
          <Anchor id="softbox" position={[0.42, -0.3, 0.27]} />
        </group>
      </Selectable>
      </Equipment>
      <spotLight
        ref={spot}
        position={[head[0] + 0.25, head[1] - 0.05, head[2] - 0.2]}
        angle={0.75}
        penumbra={1}
        intensity={52 * dim}
        distance={0}
        decay={2}
        color="#ffe4c4"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
      />
    </group>
  );
}

export function FillLight() {
  const dim = useDim();
  const m = mats();
  const base: V3 = [2.45, 0, 1.15];
  const head: V3 = [2.45, 1.6, 1.15];
  const target: V3 = [0, 1.5, 0];
  const quat = useLookAt(head, target);
  const spot = useSpot(target);
  return (
    <group>
      <Equipment>
      <Stand base={base} height={1.42} />
      <Selectable id="fill-light">
        <group position={head} quaternion={quat}>
          <mesh position={[0, 0, -0.2]} material={m.blackMetal} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.18, 20]} />
          </mesh>
          {/* octabox */}
          <mesh rotation={[Math.PI / 2, Math.PI / 8, 0]} position={[0, 0, 0.05]} material={m.softboxFabric} castShadow>
            <cylinderGeometry args={[0.45, 0.1, 0.3, 8, 1, true]} />
          </mesh>
          <mesh position={[0, 0, 0.205]} rotation={[0, 0, Math.PI / 8]} material={m.diffuser}>
            <circleGeometry args={[0.45, 8]} />
          </mesh>
          <Anchor id="fill-light" position={[0, 0.52, 0]} />
        </group>
      </Selectable>
      </Equipment>
      <spotLight ref={spot} position={head} angle={0.9} penumbra={1} intensity={14 * dim} decay={2} color="#fff0de" />
    </group>
  );
}

export function BackLight() {
  const m = mats();
  const base: V3 = [1.3, 0, -2.3];
  const head: V3 = [1.3, 2.7, -2.3];
  const target: V3 = [0, 1.55, 0];
  const quat = useLookAt(head, target);
  const spot = useSpot(target);
  return (
    <group>
      <Equipment>
      <Stand base={base} height={2.5} />
      <Selectable id="back-light">
        <group position={head} quaternion={quat}>
          {/* fresnel body */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={m.blackMetal} castShadow>
            <cylinderGeometry args={[0.15, 0.13, 0.3, 32]} />
          </mesh>
          <mesh position={[0, 0, 0.152]} material={m.fresnelLens}>
            <circleGeometry args={[0.12, 32]} />
          </mesh>
          {/* barn doors */}
          {[0, 1, 2, 3].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
              <mesh position={[0, 0.2, 0.2]} rotation={[-0.5, 0, 0]} material={m.blackMetal} castShadow>
                <boxGeometry args={[0.26, 0.005, 0.14]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, -0.18, 0]} material={m.blackMetal}>
            <boxGeometry args={[0.03, 0.12, 0.03]} />
          </mesh>
          <Anchor id="back-light" position={[0, 0.3, 0]} />
        </group>
      </Selectable>
      </Equipment>
      <spotLight ref={spot} position={head} angle={0.32} penumbra={0.6} intensity={60} decay={2} color="#ffb072" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0003} />
    </group>
  );
}

export function AmbientStudioLight() {
  const cycL = useSpot([-3, 2.5, -6]);
  const cycR = useSpot([3, 2.5, -6]);
  return (
    <group>
      <hemisphereLight args={['#ffe2c4', '#3a2016', 0.55]} />
      {/* warm cyc washes from the truss */}
      <spotLight ref={cycL} position={[-3.5, 6.8, 0.8]} angle={0.7} penumbra={1} intensity={90} decay={2} color="#ff8a4a" />
      <spotLight ref={cycR} position={[3.5, 6.8, 0.8]} angle={0.7} penumbra={1} intensity={90} decay={2} color="#ff9e5c" />
      {/* soft stage work light so the far studio isn't pitch black */}
      <pointLight position={[0, 9, 10]} intensity={300} decay={2} color="#ffc9a0" distance={45} />
      <pointLight position={[0, 5, 8]} intensity={60} decay={2} color="#fff0e0" distance={20} />
      <pointLight position={[-12, 6, 14]} intensity={60} decay={2} color="#ff9050" distance={30} />
    </group>
  );
}
