// The single WebGL canvas behind the workspace + live view panels.
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { CinemaCamera } from './CinemaCamera';
import { Suspense } from 'react';
import { MainActor, SecondActor } from './Actors';
import { AmbientStudioLight, BackLight, FillLight, KeyLight } from './StudioLights';
import { StudioEnvironment } from './StudioEnvironment';
import { RestaurantSet } from './RestaurantSet';
import { EventSet } from './EventSet';
import { FramingCast } from './FramingCast';
import { ParkSet } from './ParkSet';
import { CompCast } from './CompCast';
import { IndoorOnly } from '../../three/helpers';
import { WorkspaceHelpers } from './WorkspaceHelpers';
import { MoveEquipment } from './MoveEquipment';
import { CameraController } from './CameraController';
import { RenderPipeline } from './RenderPipeline';

export default function ThreeDScene() {
  return (
    <Canvas
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
      camera={{ fov: 42, near: 0.03, far: 300, position: [5.8, 3.4, 6.8] }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        gl.autoClear = true;
        scene.background = new THREE.Color('#100a08');
      }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <Environment resolution={256} environmentIntensity={0.45} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#ffd9b0" position={[-3, 3, 3]} scale={[3, 2, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#ffefd8" position={[3, 2, 3]} scale={[3, 2, 1]} target={[0, 1, 0]} />
        <Lightformer form="ring" intensity={2.5} color="#ff9a5a" position={[0, 6, -4]} scale={3} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.6} color="#c86a3a" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
      </Environment>
      <IndoorOnly>
        <AmbientStudioLight />
        <KeyLight />
        <FillLight />
        <BackLight />
      </IndoorOnly>
      <StudioEnvironment />
      <RestaurantSet />
      <EventSet />
      <FramingCast />
      <ParkSet />
      <CompCast />
      <Suspense fallback={null}>
        <MainActor />
        <SecondActor />
      </Suspense>
      <CinemaCamera />
      <WorkspaceHelpers />
      <MoveEquipment />
      <CameraController />
      <RenderPipeline />
    </Canvas>
  );
}
