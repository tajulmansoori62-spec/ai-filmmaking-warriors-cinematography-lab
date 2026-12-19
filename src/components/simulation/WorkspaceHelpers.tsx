// Workspace-only teaching helpers: camera frustum, focus plane, camera height line, floor marker.
import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { rig, ASPECT, fovFromFocal } from '../../state/rig';
import { Anchor, WorkspaceOnly } from '../../three/helpers';
import { useSim, effVis } from '../../state/store';
import { useRef } from 'react';

export function WorkspaceHelpers() {
  const frustum = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#e6884e', transparent: true, opacity: 0.85, depthTest: true }));
  }, []);
  const plane = useMemo(
    () =>
      new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: '#d46a39', transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }),
      ),
    [],
  );
  const heightLine = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const l = new THREE.Line(g, new THREE.LineDashedMaterial({ color: '#d9a66b', dashSize: 0.06, gapSize: 0.04 }));
    return l;
  }, []);
  const ring = useRef<THREE.Mesh>(null!);
  const heightAnchor = useRef<THREE.Group>(null!);
  const posAnchor = useRef<THREE.Group>(null!);
  const helpers = useRef<THREE.Group>(null!);

  const e = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const o = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    // grid & helper lines follow the central visibility state (anchors stay for the labels)
    if (helpers.current) helpers.current.visible = effVis(useSim.getState()).grid;
    e.set(rig.pitch, rig.yaw, rig.roll, 'YXZ');
    q.setFromEuler(e);
    o.set(rig.x, rig.y, rig.z);
    const vfov = THREE.MathUtils.degToRad(fovFromFocal(rig.focal));
    const d = Math.min(Math.max(rig.focus, 0.4), 30);
    const hh = Math.tan(vfov / 2) * d;
    const hw = hh * ASPECT;
    const corners = [
      [-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh],
    ].map(([x, y]) => v.set(x, y, -d).applyQuaternion(q).add(o).clone());
    const arr = frustum.geometry.attributes.position.array as Float32Array;
    let k = 0;
    const put = (p: THREE.Vector3) => { arr[k++] = p.x; arr[k++] = p.y; arr[k++] = p.z; };
    for (let i = 0; i < 4; i++) { put(o); put(corners[i]); }
    for (let i = 0; i < 4; i++) { put(corners[i]); put(corners[(i + 1) % 4]); }
    frustum.geometry.attributes.position.needsUpdate = true;
    frustum.geometry.computeBoundingSphere();

    plane.position.copy(v.set(0, 0, -d).applyQuaternion(q).add(o));
    plane.quaternion.copy(q);
    plane.scale.set(hw * 2, hh * 2, 1);

    const ha = heightLine.geometry.attributes.position.array as Float32Array;
    ha[0] = rig.x; ha[1] = 0.005; ha[2] = rig.z;
    ha[3] = rig.x; ha[4] = rig.y; ha[5] = rig.z;
    heightLine.geometry.attributes.position.needsUpdate = true;
    heightLine.geometry.computeBoundingSphere();
    heightLine.computeLineDistances();
    ring.current.position.set(rig.x, 0.006, rig.z);
    heightAnchor.current.position.set(rig.x, rig.y * 0.5, rig.z);
    posAnchor.current.position.set(rig.x, 0.01, rig.z);
  });

  return (
    <WorkspaceOnly>
      <group ref={helpers}>
        <primitive object={frustum} />
        <primitive object={plane} />
        <primitive object={heightLine} />
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.16, 0.19, 48]} />
          <meshBasicMaterial color="#d46a39" transparent opacity={0.8} />
        </mesh>
      </group>
      <group ref={heightAnchor}>
        <Anchor id="camera-height" position={[0, 0, 0]} />
      </group>
      <group ref={posAnchor}>
        <Anchor id="camera-position" position={[0, 0, 0]} />
      </group>
    </WorkspaceOnly>
  );
}
