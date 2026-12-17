// Composition Lab cast: Meera (main subject) and, for the Fourth Wall lab, Arjun.
// Same realistic Rocketbox actors as the rest of the studio, posed per lab variant.
import { Suspense, useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useSim } from '../../state/store';
import { sceneOf } from '../../data/presets';
import type { PersonSpot } from '../../data/composition';
import { asset } from '../../assetUrl';
import { Anchor, Selectable } from '../../three/helpers';
import { labelText } from '../../three/registry';
import { ACTOR, ACTRESS, clonePerson, getPrepared, type PreparedActor } from './Actors';
import { compRuntime } from '../../state/comp';

const DEG = Math.PI / 180;

/** Live bones the composition guides measure every frame (head top, eye line, body centre). */
export const compRefs: { meeraHead: THREE.Object3D | null; meeraRoot: THREE.Object3D | null; arjunHead: THREE.Object3D | null } = {
  meeraHead: null,
  meeraRoot: null,
  arjunHead: null,
};

function Person({ a, spot, selectId, label, height, refKey, zOffset = 0 }: { a: PreparedActor; spot: PersonSpot; selectId: string; label: string; height: number; refKey: 'meera' | 'arjun'; zOffset?: number }) {
  const obj = useMemo(() => clonePerson(a, spot.pose), [a, spot.pose]);
  useEffect(() => {
    const head = obj.getObjectByName('Bip01_Head') ?? null;
    if (refKey === 'meera') {
      compRefs.meeraHead = head;
      compRefs.meeraRoot = obj;
    } else compRefs.arjunHead = head;
    return () => {
      if (refKey === 'meera' && compRefs.meeraRoot === obj) {
        compRefs.meeraHead = null;
        compRefs.meeraRoot = null;
      }
      if (refKey === 'arjun' && compRefs.arjunHead === head) compRefs.arjunHead = null;
    };
  }, [obj, refKey]);
  useEffect(() => {
    labelText.set(selectId, label);
  }, [selectId, label]);
  const y = (spot.y ?? 0) + (spot.pose === 'sit' ? -a.seatDrop : spot.pose === 'walk' ? -0.025 : 0);
  const top = spot.pose === 'sit' ? height - a.seatDrop : height;
  return (
    <group position={[spot.x, y, spot.z + zOffset]} rotation={[0, spot.rot * DEG, 0]}>
      <Selectable id={selectId}>
        <primitive object={obj} />
        <Anchor id={selectId} position={[0.1, top + 0.12 - (y - (spot.y ?? 0)), 0]} />
      </Selectable>
    </group>
  );
}

function CastInner() {
  const [g1, g2] = useLoader(GLTFLoader, [asset(ACTRESS.url), asset(ACTOR.url)]);
  const meeraA = useMemo(() => getPrepared(g1, ACTRESS), [g1]);
  const arjunA = useMemo(() => getPrepared(g2, ACTOR), [g2]);
  useEffect(() => {
    // calibrate the framing solver with the real model: eye ~7 cm above the head bone
    compRuntime.eyeStand = meeraA.headPos.y + 0.075;
    compRuntime.eyeSitDrop = meeraA.seatDrop;
    compRuntime.headTop = ACTRESS.height - meeraA.headPos.y;
  }, [meeraA]);
  const comp = useSim((s) => s.comp);
  const depth = useSim((s) => s.presetId === 'comp-depth');
  if (!comp) return null;
  return (
    <group>
      <Person
        a={meeraA}
        spot={comp.meera}
        selectId={depth ? 'depth-mg' : 'comp-meera'}
        label={depth ? 'Midground: Meera' : 'Meera (Subject)'}
        height={ACTRESS.height}
        refKey="meera"
        zOffset={comp.mgZ}
      />
      {comp.arjun && <Person a={arjunA} spot={comp.arjun} selectId="comp-arjun" label="Arjun" height={ACTOR.height} refKey="arjun" />}
    </group>
  );
}

export function CompCast() {
  const on = useSim((s) => sceneOf(s.presetId) === 'park');
  if (!on) return null;
  return (
    <Suspense fallback={null}>
      <CastInner />
    </Suspense>
  );
}
