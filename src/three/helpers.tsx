import { useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { anchors, registerSelectable, workspaceOnly } from './registry';
import { useSim } from '../state/store';
import { sceneOf } from '../data/presets';

/** Wraps children in a group that is registered as a selectable 3D object. */
export function Selectable({ id, children, ...props }: { id: string; children: ReactNode } & Omit<JSX.IntrinsicElements['group'], 'id'>) {
  const ref = useRef<THREE.Group>(null!);
  useEffect(() => registerSelectable(id, ref.current), [id]);
  return (
    <group ref={ref} {...props}>
      {children}
    </group>
  );
}

/** Invisible point that annotations attach to. */
export function Anchor({ id, position }: { id: string; position: [number, number, number] }) {
  const ref = useRef<THREE.Object3D>(null!);
  useEffect(() => {
    const o = ref.current;
    anchors.set(id, o);
    return () => {
      if (anchors.get(id) === o) anchors.delete(id);
    };
  }, [id]);
  return <object3D ref={ref} position={position} />;
}

/** Content only visible in the workspace view (hidden from the cinema camera). */
export function WorkspaceOnly({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null!);
  useEffect(() => {
    const g = ref.current;
    workspaceOnly.add(g);
    g.traverse((o) => (o.raycast = () => {}));
    return () => {
      workspaceOnly.delete(g);
    };
  }, []);
  return <group ref={ref}>{children}</group>;
}

const up = new THREE.Vector3(0, 1, 0);
const tmp = new THREE.Vector3();
/** Positions a unit-height Y-cylinder mesh between two points. */
export function placeBetween(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  tmp.subVectors(b, a);
  const len = tmp.length();
  mesh.position.copy(a).addScaledVector(tmp, 0.5);
  mesh.quaternion.setFromUnitVectors(up, tmp.normalize());
  mesh.scale.set(1, Math.max(len, 1e-4), 1);
}

/** Static cylinder between two points (for stands, legs, truss). */
export function Strut({ a, b, r = 0.012, material, segments = 10 }: { a: [number, number, number]; b: [number, number, number]; r?: number; material: THREE.Material; segments?: number }) {
  const ref = useRef<THREE.Mesh>(null!);
  useEffect(() => {
    placeBetween(ref.current, new THREE.Vector3(...a), new THREE.Vector3(...b));
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return (
    <mesh ref={ref} material={material} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, 1, segments]} />
    </mesh>
  );
}

/** Studio equipment (stands, fixtures, props): can be hidden with "Hide Equipment". Light sources are not inside. */
export function Equipment({ children }: { children: ReactNode }) {
  // the event venue (Framing Lab) has its own stage lights, so the studio stands are struck there
  const show = useSim((s) => s.showEquipment && sceneOf(s.presetId) !== 'event' && sceneOf(s.presetId) !== 'park');
  return <group visible={show}>{children}</group>;
}

/** Studio lights: switched off outdoors (the park has its own sun + sky). */
export function IndoorOnly({ children }: { children: ReactNode }) {
  const indoor = useSim((s) => sceneOf(s.presetId) !== 'park');
  return <group visible={indoor}>{children}</group>;
}
