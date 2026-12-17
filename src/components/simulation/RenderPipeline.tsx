// One WebGL canvas, two real viewports:
//   1) Workspace view (observer camera, rendered straight to screen)
//   2) Live camera view (the virtual cinema camera -> render target -> DOF/exposure shader -> screen)
// The live render target also feeds the camera's on-board monitor and the director's monitor.
import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { rig, ASPECT, fovFromFocal, exposureEV, SENSOR_H } from '../../state/rig';
import { useSim } from '../../state/store';
import { frameHooks, liveHooks, layout, relativeRect, renderFlags, sceneRefs, setHighlightPulse, workspaceOnly } from '../../three/registry';
import { createDofMaterial } from './dofShader';

export function RenderPipeline() {
  const { gl, scene, camera } = useThree();

  const cineCam = useMemo(() => {
    const c = new THREE.PerspectiveCamera(40, ASPECT, 0.02, 220);
    c.rotation.order = 'YXZ';
    return c;
  }, []);

  const rt = useMemo(() => {
    const t = new THREE.WebGLRenderTarget(640, 360, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
    });
    t.depthTexture = new THREE.DepthTexture(640, 360);
    t.depthTexture.type = THREE.UnsignedIntType;
    return t;
  }, []);

  const quad = useMemo(() => {
    const mat = createDofMaterial();
    const s = new THREE.Scene();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    mesh.frustumCulled = false;
    s.add(mesh);
    return { scene: s, mat, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }, []);

  useEffect(() => {
    sceneRefs.cineCam = cineCam;
    sceneRefs.scene = scene;
    sceneRefs.liveTexture = rt.texture;
    sceneRefs.wsCam = camera as THREE.PerspectiveCamera;
    gl.shadowMap.autoUpdate = false;
    return () => {
      sceneRefs.liveTexture = null;
      sceneRefs.cineCam = null;
      sceneRefs.wsCam = null;
      rt.dispose();
      rt.depthTexture?.dispose();
      quad.mat.dispose();
      (quad.scene.children[0] as THREE.Mesh).geometry.dispose();
    };
  }, []);

  useFrame((state) => {
    const wsCam = camera as THREE.PerspectiveCamera;
    const canvas = gl.domElement;
    const base = canvas.getBoundingClientRect();
    const H = base.height;
    const vm = useSim.getState().viewMode;
    const ws = vm !== 'live' ? relativeRect(layout.workspace, base) : null;
    const pv = vm !== 'workspace' ? relativeRect(layout.preview, base) : null;
    const t = state.clock.elapsedTime;

    gl.setRenderTarget(null);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, base.width, H);
    gl.clear();
    gl.shadowMap.needsUpdate = true;

    // ---- 1. workspace view
    if (ws) {
      wsCam.aspect = ws.w / ws.h;
      wsCam.updateProjectionMatrix();
      const y = H - ws.y - ws.h;
      gl.setViewport(ws.x, y, ws.w, ws.h);
      gl.setScissor(ws.x, y, ws.w, ws.h);
      gl.setScissorTest(true);
      setHighlightPulse(0.45 + Math.sin(t * 4) * 0.2);
      gl.render(scene, wsCam);
      gl.setScissorTest(false);
    }

    // ---- 2. virtual cinema camera
    cineCam.position.set(rig.x, rig.y, rig.z);
    cineCam.rotation.set(rig.pitch, rig.yaw, rig.roll, 'YXZ');
    cineCam.fov = fovFromFocal(rig.focal);
    cineCam.aspect = ASPECT;
    cineCam.near = Math.min(0.05, Math.max(0.01, rig.focus * 0.1));
    cineCam.updateProjectionMatrix();
    cineCam.updateMatrixWorld();
    cineCam.matrixWorldInverse.copy(cineCam.matrixWorld).invert();

    const dpr = gl.getPixelRatio();
    const tw = pv ? Math.min(2400, Math.round(pv.w * dpr)) : 640;
    const th = Math.round(tw / ASPECT);
    if (rt.width !== tw || rt.height !== th) rt.setSize(tw, th);

    const rigRoot = sceneRefs.rigRoot;
    if (rigRoot) rigRoot.visible = false;
    workspaceOnly.forEach((o) => (o.visible = false));
    setHighlightPulse(null);

    gl.setRenderTarget(rt);
    gl.clear();
    gl.render(scene, cineCam);
    gl.setRenderTarget(null);

    if (rigRoot) rigRoot.visible = true;
    workspaceOnly.forEach((o) => (o.visible = !renderFlags.hideHelpers));

    // ---- 3. DOF + exposure pass into the live view panel
    if (pv) {
      const u = quad.mat.uniforms;
      u.tColor.value = rt.texture;
      u.tDepth.value = rt.depthTexture;
      u.near.value = cineCam.near;
      u.far.value = cineCam.far;
      u.focusDist.value = rig.focus;
      u.focalLen.value = rig.focal;
      u.fStop.value = rig.fStop;
      u.sensorH.value = SENSOR_H;
      u.resolution.value.set(tw, th);
      // the outdoor park is lit for the workspace view; lift the cine exposure ~0.7 stop to match it
      u.exposure.value = Math.pow(2, exposureEV(rig.fStop)) * (useSim.getState().comp ? 1.3 : 1);
      u.maxBlur.value = 14 * Math.min(dpr, 1.5);
      u.time.value = (t * 7.3) % 100;
      const y = H - pv.y - pv.h;
      gl.setViewport(pv.x, y, pv.w, pv.h);
      gl.setScissor(pv.x, y, pv.w, pv.h);
      gl.setScissorTest(true);
      gl.render(quad.scene, quad.cam);
      gl.setScissorTest(false);
    }

    liveHooks.forEach((f) => f(cineCam));
    frameHooks.afterRender?.(wsCam, ws);
  }, 1);

  return null;
}
