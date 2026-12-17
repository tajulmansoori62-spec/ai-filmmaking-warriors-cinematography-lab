// Per-frame manual camera input + orbit controls for the workspace (observer) camera.
import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { observer, stopObserverTween, update as updateRig } from '../../state/rig';
import { layout } from '../../three/registry';

/** Inside the Canvas: runs the rig update and owns the workspace OrbitControls. */
export function CameraController() {
  const { camera } = useThree();

  useEffect(() => {
    let controls: OrbitControls | null = null;
    let raf = 0;
    const onStart = () => stopObserverTween();
    const attach = () => {
      const el = layout.workspace;
      if (!el) {
        raf = requestAnimationFrame(attach);
        return;
      }
      controls = new OrbitControls(camera, el);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.target.set(0, 1.2, 1.2);
      controls.minDistance = 0.4;
      controls.maxDistance = 45;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.zoomSpeed = 0.8;
      controls.addEventListener('start', onStart);
      controls.update();
      observer.camera = camera as THREE.PerspectiveCamera;
      observer.controls = controls;
    };
    attach();
    return () => {
      cancelAnimationFrame(raf);
      stopObserverTween();
      if (controls) {
        controls.removeEventListener('start', onStart);
        controls.dispose();
      }
      observer.camera = null;
      observer.controls = null;
    };
  }, [camera]);

  useFrame((_, dt) => {
    updateRig(dt);
    const c = observer.controls as OrbitControls | null;
    if (c && !observer.tween) c.update();
  }, -2);

  return null;
}
