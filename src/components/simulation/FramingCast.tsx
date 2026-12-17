// Camera Framing Lab cast: exactly the people the chosen framing needs (1, 2, 3, 4, 5, a crowd, ...).
// Each person is a posed copy of a realistic Rocketbox actor; the student can move, turn, hide and add people.
import { Suspense, useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useSim } from '../../state/store';
import { sceneOf } from '../../data/presets';
import { AVATARS, AVATAR_MAP, crowdSpots, type CastMember } from '../../data/framing';
import { asset } from '../../assetUrl';
import { Anchor, Selectable, WorkspaceOnly } from '../../three/helpers';
import { labelText } from '../../three/registry';
import { clonePerson, getPrepared, type PreparedActor } from './Actors';

const DEG = Math.PI / 180;

function usePrototypes() {
  const gltfs = useLoader(GLTFLoader, AVATARS.map((a) => asset(a.url)));
  return useMemo(() => {
    const map: Record<string, PreparedActor> = {};
    AVATARS.forEach((a, i) => (map[a.key] = getPrepared(gltfs[i], a)));
    return map;
  }, [gltfs]);
}

function Person({ m, protos }: { m: CastMember; protos: Record<string, PreparedActor> }) {
  const obj = useMemo(() => clonePerson(protos[m.avatar], m.pose), [protos, m.avatar, m.pose]);
  const spec = AVATAR_MAP[m.avatar];
  const sel = `cast-${m.id}`;
  useEffect(() => {
    labelText.set(sel, m.pov ? `${spec.name} (POV: camera = aankhein)` : spec.name);
    return () => {
      labelText.delete(sel);
    };
  }, [sel, spec.name, m.pov]);
  const body = (
    <Selectable id={sel}>
      <primitive object={obj} />
      <Anchor id={sel} position={[0.1, spec.height + 0.1, 0]} />
    </Selectable>
  );
  return (
    <group position={[m.x, 0, m.z]} rotation={[0, m.rot * DEG, 0]} visible={m.visible}>
      {m.pov ? <WorkspaceOnly>{body}</WorkspaceOnly> : body}
    </group>
  );
}

function Crowd({ protos, count }: { protos: Record<string, PreparedActor>; count: number }) {
  const spots = useMemo(() => crowdSpots(count), [count]);
  const group = useMemo(() => {
    const g = new THREE.Group();
    spots.forEach((s) => {
      const p = clonePerson(protos[s.avatar], s.pose);
      const holder = new THREE.Group();
      holder.position.set(s.x, 0, s.z);
      holder.rotation.y = s.rot * DEG;
      holder.scale.setScalar(s.scale);
      holder.add(p);
      g.add(holder);
    });
    return g;
  }, [spots, protos]);
  useEffect(() => {
    labelText.set('crowd', `Crowd · ${count} log`);
  }, [count]);
  return (
    <Selectable id="crowd">
      <primitive object={group} />
      <Anchor id="crowd" position={[-2.2, 2.1, 1.2]} />
    </Selectable>
  );
}

function CastInner() {
  const protos = usePrototypes();
  const cast = useSim((s) => s.cast);
  const crowd = useSim((s) => s.presetId === 'crowd-shot');
  const count = useSim((s) => s.crowdCount);
  return (
    <group>
      {cast.map((m) => (
        <Person key={`${m.id}-${m.avatar}`} m={m} protos={protos} />
      ))}
      {crowd && <Crowd protos={protos} count={count} />}
    </group>
  );
}

export function FramingCast() {
  const on = useSim((s) => sceneOf(s.presetId) === 'event');
  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <CastInner />
    </Suspense>
  );
}
