// Manual camera control dock: position, rotation, lens (zoom / focus / aperture), modes.
import type { ReactNode } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronsDown, ChevronsUp, Crosshair, Hand, Move3d, Play,
  RotateCcw, RotateCw, Target, Undo2, ZoomIn, ZoomOut, Plane, Camera,
} from 'lucide-react';
import {
  rig, press, release, playPreset, resetCamera, startManual, setFStop, stepFStop, focusOnSubject,
  setRigModeSafely, F_STOPS, fovFromFocal, exposureEV, type Action,
} from '../../state/rig';
import { useSim } from '../../state/store';
import { Readout } from '../common/Readout';
import { useEffect, useState } from 'react';
import { subscribeTick } from '../common/Readout';
import { FramingDock } from './FramingLabUI';
import { CompDock } from './CompLabUI';
import { MoveDock } from './MoveLabUI';

const deg = (r: number) => (r * 180) / Math.PI;

function Hold({ action, children, label, kbd }: { action: Action; children: ReactNode; label: string; kbd?: string }) {
  return (
    <button
      className="hold-btn"
      title={`${label}${kbd ? ` (${kbd})` : ''} — dabaye rakho`}
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        press(action);
      }}
      onPointerUp={() => release(action)}
      onPointerCancel={() => release(action)}
      onLostPointerCapture={() => release(action)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          press(action);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.stopPropagation();
          release(action);
        }
      }}
      onBlur={() => release(action)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
      <span className="hold-label">{label}</span>
      {kbd && <kbd>{kbd}</kbd>}
    </button>
  );
}

function ApertureControl() {
  const [f, setF] = useState(rig.fStop);
  useEffect(() => subscribeTick(() => setF((prev) => (prev !== rig.fStop ? rig.fStop : prev))), []);
  const idx = F_STOPS.reduce((b, v, i) => (Math.abs(v - f) < Math.abs(F_STOPS[b] - f) ? i : b), 0);
  return (
    <div className="aperture">
      <div className="aperture-row">
        <button className="mini-btn" onClick={() => stepFStop(-1)} aria-label="Open aperture (smaller f-number)" title="Aperture open (zyada light)">
          −
        </button>
        <input
          type="range"
          min={0}
          max={F_STOPS.length - 1}
          step={1}
          value={idx}
          aria-label="Aperture"
          onChange={(e) => setFStop(F_STOPS[Number(e.target.value)])}
        />
        <button className="mini-btn" onClick={() => stepFStop(1)} aria-label="Close aperture (bigger f-number)" title="Aperture close (kam light)">
          +
        </button>
      </div>
      <div className="aperture-scale">
        {F_STOPS.map((s, i) => (
          <span key={s} className={i === idx ? 'on' : ''}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

export function SimulationControls() {
  const controlMode = useSim((s) => s.controlMode);
  const rigMode = useSim((s) => s.rigMode);
  const presetId = useSim((s) => s.presetId);
  const demoRunning = useSim((s) => s.demoRunning);

  return (
    <div className="dock" role="toolbar" aria-label="Camera controls">
      {/* MODES */}
      <section className="dock-group modes">
        <h5>Control Mode</h5>
        <div className="seg">
          <button className={controlMode === 'manual' ? 'on' : ''} onClick={() => startManual()} title="Auto animation band karke manual control lo">
            <Hand size={14} /> Manual Control
          </button>
          <button className={demoRunning ? 'on' : ''} onClick={() => playPreset(presetId, { fromNeutral: true })} title="Selected technique ka automatic demo chalao">
            <Play size={14} /> Auto Demo
          </button>
        </div>
        <div className="seg">
          <button className={rigMode === 'tripod' ? 'on' : ''} onClick={() => setRigModeSafely('tripod')} title="Tripod par camera (height 0.68 - 2.6 m)">
            <Camera size={14} /> Tripod Mode
          </button>
          <button className={rigMode === 'free' ? 'on' : ''} onClick={() => setRigModeSafely('free')} title="Free camera: crane / drone jaisa, koi bhi height">
            <Plane size={14} /> Free Camera
          </button>
        </div>
        <div className="seg">
          <button onClick={() => resetCamera()} title="Camera ko neutral eye-level position par wapas lao">
            <RotateCcw size={14} /> Reset Camera
          </button>
          <button onClick={() => playPreset(presetId)} disabled={!presetId} title="Technique ki original demo position par wapas jao">
            <Undo2 size={14} /> Reset to Preset
          </button>
        </div>
      </section>

      {/* POSITION */}
      <section className="dock-group">
        <h5>Camera Position</h5>
        <div className="pad pad-pos">
          <Hold action="forward" label="Forward" kbd="W"><ArrowUp size={15} /></Hold>
          <Hold action="left" label="Left" kbd="A"><ArrowLeft size={15} /></Hold>
          <Hold action="right" label="Right" kbd="D"><ArrowRight size={15} /></Hold>
          <Hold action="backward" label="Backward" kbd="S"><ArrowDown size={15} /></Hold>
          <Hold action="up" label="Up" kbd="E"><ChevronsUp size={15} /></Hold>
          <Hold action="down" label="Down" kbd="Q"><ChevronsDown size={15} /></Hold>
        </div>
        <div className="vals">
          <Readout get={() => `X ${rig.x.toFixed(2)}`} />
          <Readout get={() => `Z ${rig.z.toFixed(2)}`} />
          <Readout get={() => `Height ${rig.y.toFixed(2)} m`} />
        </div>
      </section>

      {/* ROTATION */}
      <section className="dock-group">
        <h5>Camera Rotation</h5>
        <div className="pad pad-rot">
          <Hold action="panLeft" label="Pan Left" kbd="←"><RotateCcw size={15} /></Hold>
          <Hold action="panRight" label="Pan Right" kbd="→"><RotateCw size={15} /></Hold>
          <Hold action="tiltUp" label="Tilt Up" kbd="↑"><ArrowUp size={15} /></Hold>
          <Hold action="tiltDown" label="Tilt Down" kbd="↓"><ArrowDown size={15} /></Hold>
          <Hold action="rollLeft" label="Roll Left" kbd="Z"><RotateCcw size={15} /></Hold>
          <Hold action="rollRight" label="Roll Right" kbd="C"><RotateCw size={15} /></Hold>
        </div>
        <div className="vals">
          <Readout get={() => `Pan ${(((deg(rig.yaw) % 360) + 540) % 360 - 180).toFixed(0)}°`} />
          <Readout get={() => `Tilt ${deg(rig.pitch).toFixed(0)}°`} />
          <Readout get={() => `Roll ${deg(rig.roll).toFixed(0)}°`} />
        </div>
      </section>

      {/* LENS */}
      <section className="dock-group lens">
        <h5>Lens Controls</h5>
        <div className="lens-rows">
          <div className="lens-row">
            <span className="lens-name">Zoom</span>
            <Hold action="zoomOut" label="Zoom Out" kbd="-"><ZoomOut size={15} /></Hold>
            <Hold action="zoomIn" label="Zoom In" kbd="+"><ZoomIn size={15} /></Hold>
            <Readout className="lens-val" get={() => `${rig.focal.toFixed(0)}mm · ${fovFromFocal(rig.focal).toFixed(0)}°`} />
          </div>
          <div className="lens-row">
            <span className="lens-name">Focus</span>
            <Hold action="focusNear" label="Focus Near" kbd="["><Crosshair size={15} /></Hold>
            <Hold action="focusFar" label="Focus Far" kbd="]"><Move3d size={15} /></Hold>
            <Readout className="lens-val" get={() => `${rig.focus.toFixed(2)} m`} />
            <button className="mini-btn wide" onClick={focusOnSubject} title="Focus ko subject ki aankhon par set karo">
              <Target size={13} /> Subject
            </button>
          </div>
          <div className="lens-row">
            <span className="lens-name">Aperture</span>
            <ApertureControl />
            <Readout className="lens-val" get={() => { const ev = exposureEV(rig.fStop); return `f/${rig.fStop.toFixed(1)} · EV ${ev >= 0 ? '+' : ''}${ev.toFixed(1)}`; }} />
          </div>
        </div>
      </section>

      <FramingDock />
      <CompDock />
      <MoveDock />
    </div>
  );
}
