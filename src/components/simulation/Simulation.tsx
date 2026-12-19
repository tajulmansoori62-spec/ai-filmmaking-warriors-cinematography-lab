// MODE 02 — Interactive 3D Cinematography Simulation
import { Suspense, lazy, useEffect, useMemo } from 'react';
import { ArrowLeftCircle, Columns2, MousePointerClick, MonitorPlay, Box, Lamp, Users } from 'lucide-react';
import { useSim, effVis, type ViewMode } from '../../state/store';
import { PRESETS, PRESET_MAP } from '../../data/presets';
import { layout, setHighlight, clearHighlight } from '../../three/registry';
import { playPreset, press, release, releaseAll, setFast, stopAuto, type Action } from '../../state/rig';
import { LiveCameraView } from './LiveCameraView';
import { SimulationControls } from './SimulationControls';
import { ObjectInfoPanel, SimulationInfoPanel } from './SimulationInfoPanel';
import { AnnotationSystem } from './AnnotationSystem';
import { makeTapSelect } from './ObjectSelection';
import { FramingCompare } from './FramingLabUI';
import { CompStrip } from './CompLabUI';
import { CleanBar, DisplayMenu, toggleAllText, toggleCinematic, toggleFullscreen } from './DisplayControls';
import '../../state/comp';
import '../../state/moves';
import { MoveStrip } from './MoveLabUI';

const ThreeDScene = lazy(() => import('./ThreeDScene'));

const KEYMAP: Record<string, Action> = {
  KeyW: 'forward', KeyS: 'backward', KeyA: 'left', KeyD: 'right', KeyQ: 'down', KeyE: 'up',
  ArrowLeft: 'panLeft', ArrowRight: 'panRight', ArrowUp: 'tiltUp', ArrowDown: 'tiltDown',
  KeyZ: 'rollLeft', KeyC: 'rollRight',
  Equal: 'zoomIn', NumpadAdd: 'zoomIn', Minus: 'zoomOut', NumpadSubtract: 'zoomOut',
  BracketLeft: 'focusNear', BracketRight: 'focusFar',
};

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function useKeyboard() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setFast(true);
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Escape') {
        const st = useSim.getState();
        if (st.clean) st.toggleClean(false);
        else if (st.cinematic) st.setCinematic(false);
        else st.select(null);
        return;
      }
      if (e.code === 'KeyH' && !e.repeat) {
        useSim.getState().toggleClean();
        return;
      }
      if (e.code === 'KeyT' && !e.repeat) {
        toggleAllText();
        return;
      }
      if (e.code === 'KeyV' && !e.repeat) {
        toggleCinematic();
        return;
      }
      if (e.code === 'KeyF' && !e.repeat) {
        toggleFullscreen();
        return;
      }
      const a = KEYMAP[e.code];
      if (!a) return;
      e.preventDefault();
      if (!e.repeat) press(a);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setFast(false);
      const a = KEYMAP[e.code];
      if (a) release(a);
    };
    const blur = () => {
      releaseAll();
      setFast(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      releaseAll();
    };
  }, []);
}

const VIEWS: { id: ViewMode; label: string; icon: JSX.Element }[] = [
  { id: 'workspace', label: 'Workspace View', icon: <Box size={15} /> },
  { id: 'live', label: 'Live Camera View', icon: <MonitorPlay size={15} /> },
  { id: 'split', label: 'Split View', icon: <Columns2 size={15} /> },
];

export default function Simulation() {
  const viewMode = useSim((s) => s.viewMode);
  const setViewMode = useSim((s) => s.setViewMode);
  const presetId = useSim((s) => s.presetId);
  const setPreset = useSim((s) => s.setPreset);
  const interaction = useSim((s) => s.interaction);
  const toggleInteraction = useSim((s) => s.toggleInteraction);
  const secondActor = useSim((s) => s.secondActor);
  const toggleSecondActor = useSim((s) => s.toggleSecondActor);
  const showEquipment = useSim((s) => s.showEquipment);
  const toggleEquipment = useSim((s) => s.toggleEquipment);
  const selectedId = useSim((s) => s.selectedId);
  const ui = useSim((s) => s.ui);
  const clean = useSim((s) => s.clean);
  const ev = useSim(effVis);
  const cinematic = useSim((s) => s.cinematic);
  const backToPresentation = useSim((s) => s.backToPresentation);
  const returnSlide = useSim((s) => s.returnSlide);
  const tap = useMemo(() => makeTapSelect('workspace'), []);

  useKeyboard();

  // auto demo on entry (and whenever a lesson preset is opened from a slide)
  useEffect(() => {
    const id = useSim.getState().presetId;
    const t = setTimeout(() => playPreset(id, { fromNeutral: true }), 450);
    return () => {
      clearTimeout(t);
      stopAuto();
    };
  }, []);

  useEffect(() => {
    setHighlight(selectedId);
  }, [selectedId]);
  useEffect(() => () => clearHighlight(), []);

  const preset = presetId ? PRESET_MAP[presetId] : null;

  return (
    <div
      className={[
        'sim',
        `view-${viewMode}`,
        clean && 'clean',
        !ev.text && 'no-text',
        cinematic && 'cine',
        ...(Object.keys(ui) as (keyof typeof ui)[]).filter((k) => !ui[k]).map((k) => `hide-${k}`),
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="sim-toolbar">
        <button className="btn btn-primary" onClick={backToPresentation} title={`Slide ${(returnSlide ?? 0) + 1} par wapas jao`}>
          <ArrowLeftCircle size={16} /> Back to Presentation
        </button>
        <div className="tool-sep" />
        <label className="technique">
          <span>Technique</span>
          <select
            value={presetId ?? ''}
            onChange={(e) => {
              const id = e.target.value || null;
              setPreset(id);
              playPreset(id);
              (e.target as HTMLSelectElement).blur();
            }}
          >
            <option value="">Free Exploration</option>
            <optgroup label="Camera Angles">
              {PRESETS.filter((p) => p.group === 'Camera Angle').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Shot Sizes">
              {PRESETS.filter((p) => p.group === 'Shot Size').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Camera Framing (Framing Lab)">
              {PRESETS.filter((p) => p.group === 'Camera Framing').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Composition Lab">
              {PRESETS.filter((p) => p.group === 'Composition').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Camera Movement Lab">
              {PRESETS.filter((p) => p.group === 'Camera Movement').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="Restaurant Scene">
              {PRESETS.filter((p) => p.group === 'Restaurant Scene').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <div className="seg view-seg" role="tablist" aria-label="View mode">
          {VIEWS.map((v) => (
            <button key={v.id} role="tab" aria-selected={viewMode === v.id} className={viewMode === v.id ? 'on' : ''} onClick={() => setViewMode(v.id)}>
              {v.icon} {v.label}
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <button className={`toggle ${interaction ? 'on' : ''}`} onClick={toggleInteraction} aria-pressed={interaction}>
            <MousePointerClick size={15} /> Object Interaction: {interaction ? 'ON' : 'OFF'}
          </button>
          <button className={`toggle ${showEquipment ? '' : 'on'}`} onClick={toggleEquipment} aria-pressed={!showEquipment}>
            <Lamp size={15} /> {showEquipment ? 'Hide Equipment' : 'Show Equipment'}
          </button>
          <button className={`toggle ${secondActor ? 'on' : ''}`} onClick={toggleSecondActor} aria-pressed={secondActor}>
            <Users size={15} /> 2nd Actor: {secondActor ? 'ON' : 'OFF'}
          </button>
          <div className="tool-sep" />
          <DisplayMenu />
        </div>
      </div>

      <div className="sim-stage" ref={(el) => (layout.stage = el)}>
        <div className="canvas-host">
          <Suspense fallback={<div className="loading">Loading 3D studio…</div>}>
            <ThreeDScene />
          </Suspense>
        </div>

        <section className="panel workspace-panel" aria-label="3D Workspace">
          <header className="panel-head">
            <h3>3D WORKSPACE</h3>
            <span className="panel-sub">Drag = orbit · Right-drag = pan · Scroll = zoom{interaction ? ' · Click = select object' : ''}</span>
          </header>
          <div
            className={`workspace-view ${interaction ? 'interactive' : ''}`}
            ref={(el) => (layout.workspace = el)}
            onPointerDown={tap.onPointerDown}
            onPointerUp={tap.onPointerUp}
            onPointerCancel={tap.onPointerCancel}
            onContextMenu={(e) => e.preventDefault()}
          >
            <AnnotationSystem />
            <ObjectInfoPanel />
            {preset && ev.text && <div className="ws-tag">{preset.group} · {preset.title}</div>}
            <FramingCompare />
            <CompStrip />
            <MoveStrip />
          </div>
        </section>

        <CleanBar />

        <aside className="side-col">
          <LiveCameraView />
          <SimulationInfoPanel />
        </aside>
      </div>

      <SimulationControls />
    </div>
  );
}
