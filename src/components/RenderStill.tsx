// Utility mode used to generate the slide stills from the real 3D studio:
//   ?render=<presetId>                       -> live camera view of that preset
//   ?render=<name>&view=workspace&obs=x,y,z&tgt=x,y,z&fov=35&cam=<presetId>
import { Suspense, lazy, useEffect } from 'react';
import { useSim, VIS_DEFAULT } from '../state/store';
import { PRESET_MAP, needsSecondActor } from '../data/presets';
import { neutralValues, observer, presetValues, rig } from '../state/rig';
import { frameHooks, layout, renderFlags } from '../three/registry';
import { compStateFor, isCompMode } from '../data/composition';
import { applyVariant } from '../state/comp';
import { CompOverlay } from './simulation/CompOverlay';
import { isMoveId, MOVE_MAP } from '../data/movements';
import { seekMove } from '../state/moves';

const ThreeDScene = lazy(() => import('./simulation/ThreeDScene'));

export default function RenderStill({ params }: { params: URLSearchParams }) {
  const view = params.get('view') === 'workspace' ? 'workspace' : 'live';
  const camId = params.get('cam') ?? params.get('render') ?? '';
  useEffect(() => {
    const p = PRESET_MAP[camId];
    Object.assign(rig, p ? presetValues(p) : neutralValues());
    useSim.setState({ viewMode: view === 'workspace' ? 'workspace' : 'live', rigMode: p ? p.rigMode : 'tripod', vis: { ...VIS_DEFAULT }, presetId: p ? p.id : null, secondActor: needsSecondActor(p?.id ?? null) || params.get('actor2') === '1', showEquipment: params.get('equip') !== '0' });
    useSim.getState().resetCast();
    if (isCompMode(camId)) {
      // composition stills: ?render=comp-x&v=<variant>&guides=1 ; window.__variant(v) re-frames instantly
      useSim.setState({ comp: { ...compStateFor(camId), guides: params.get('guides') === '1', grid: params.get('grid') === '1' } });
      const go = (v: string) => applyVariant(camId, v, { instant: true });
      (window as any).__variant = (mode: string, v: string, guides?: boolean, grid?: boolean) => {
        if (!isCompMode(mode)) return;
        useSim.setState({ presetId: mode });
        applyVariant(mode, v, { instant: true });
        const c = useSim.getState().comp;
        if (c) useSim.setState({ comp: { ...c, guides: !!guides, grid: !!grid } });
      };
      go(params.get('v') ?? compStateFor(camId).variant);
    }
    if (isMoveId(camId)) {
      // movement stills: ?render=mv-x&v=<variant>&t=0..1 ; window.__move(id, v, t) re-poses instantly
      const go = (id: string, v: string, t: number) => {
        if (!isMoveId(id)) return;
        useSim.setState({ presetId: id, move: { variant: v || MOVE_MAP[id].variants[0].id, pair: null, live: 'a', speed: 1 } });
        seekMove(t, { manual: false });
      };
      (window as any).__move = go;
      go(camId, params.get('v') ?? '', Number(params.get('t') ?? 0));
    }
    (window as any).__obs = (o: number[], t: number[], fov = 38) => {
      (window as any).__obsP = { o, t, fov };
    };
    renderFlags.hideHelpers = true;
    (window as any).__frames = 0;
    frameHooks.afterRender = () => {
      (window as any).__frames++;
      if (view === 'workspace' && observer.camera && observer.controls) {
        const P = (window as any).__obsP;
        const o = P?.o ?? (params.get('obs') ?? '6,3,6').split(',').map(Number);
        const t = P?.t ?? (params.get('tgt') ?? '0,1.2,0').split(',').map(Number);
        observer.camera.position.set(o[0], o[1], o[2]);
        observer.camera.fov = P?.fov ?? Number(params.get('fov') ?? 38);
        observer.camera.updateProjectionMatrix();
        observer.controls.target.set(t[0], t[1], t[2]);
        observer.controls.update();
      }
    };
  }, []);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000' }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        <Suspense fallback={null}>
          <ThreeDScene />
        </Suspense>
      </div>
      <div ref={(el) => { if (view === 'live') layout.preview = el; else layout.workspace = el; }} style={{ position: 'absolute', inset: 0 }}>
        {view === 'live' && isCompMode(camId) && <CompOverlay />}
      </div>
    </div>
  );
}
