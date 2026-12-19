// LIVE CAMERA VIEW panel. The image itself is drawn by the WebGL canvas underneath, exactly inside
// the `.live-frame` rect (see RenderPipeline). This component adds framing guides, HUD and input.
import { useRef } from 'react';
import { useSim, effVis } from '../../state/store';
import { PRESET_MAP } from '../../data/presets';
import { rig, dragRotate, zoomBy, fovFromFocal, exposureEV } from '../../state/rig';
import { layout } from '../../three/registry';
import { Readout } from '../common/Readout';
import { makeTapSelect } from './ObjectSelection';
import { useMemo } from 'react';
import { CompOverlay } from './CompOverlay';

const deg = (r: number) => (r * 180) / Math.PI;

export function LiveCameraView() {
  const presetId = useSim((s) => s.presetId);
  const controlMode = useSim((s) => s.controlMode);
  const demoRunning = useSim((s) => s.demoRunning);
  const ev = useSim(effVis);
  const showGuides = ev.grid;
  const interaction = useSim((s) => s.interaction);
  const preset = presetId ? PRESET_MAP[presetId] : null;
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean } | null>(null);
  const tap = useMemo(() => makeTapSelect('live'), []);
  const start = useRef(performance.now());

  return (
    <section className="panel live-panel" aria-label="Live Camera View">
      <header className="panel-head">
        <span className="rec-dot" />
        <h3>LIVE CAMERA VIEW</h3>
        <span className="panel-sub">Virtual cinema camera · real-time render</span>
        <span className={`mode-chip ${controlMode === 'auto' ? 'auto' : ''}`}>{demoRunning ? 'AUTO DEMO' : controlMode === 'auto' ? 'AUTO' : 'MANUAL'}</span>
      </header>
      <div className="live-body">
        <div
          className={`live-frame ${interaction ? 'interactive' : ''}`}
          ref={(el) => (layout.preview = el)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
            tap.onPointerDown(e);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const dx = e.clientX - d.x, dy = e.clientY - d.y;
            if (!d.moved && Math.hypot(dx, dy) < 4) return;
            d.moved = true;
            dragRotate(dx, dy, e.currentTarget.clientHeight);
            d.x = e.clientX;
            d.y = e.clientY;
          }}
          onPointerUp={(e) => {
            tap.onPointerUp(e);
            drag.current = null;
          }}
          onPointerCancel={() => {
            tap.onPointerCancel();
            drag.current = null;
          }}
          onWheel={(e) => {
            zoomBy(e.deltaY > 0 ? 1 / 1.06 : 1.06);
          }}
        >
          {showGuides && (
            <svg className="guides" viewBox="0 0 160 90" preserveAspectRatio="none">
              <line x1="53.33" y1="0" x2="53.33" y2="90" />
              <line x1="106.67" y1="0" x2="106.67" y2="90" />
              <line x1="0" y1="30" x2="160" y2="30" />
              <line x1="0" y1="60" x2="160" y2="60" />
              <rect className="safe" x="8" y="4.5" width="144" height="81" />
              <line className="cross" x1="77" y1="45" x2="83" y2="45" />
              <line className="cross" x1="80" y1="42" x2="80" y2="48" />
              {/* 2.39:1 extraction lines */}
              <line className="scope" x1="0" y1="11.5" x2="160" y2="11.5" />
              <line className="scope" x1="0" y1="78.5" x2="160" y2="78.5" />
            </svg>
          )}
          <CompOverlay />
          {ev.hud && <div className="frame-corners">
            <i /><i /><i /><i />
          </div>}
          {ev.hud && <div className="hud hud-top">
            <span className="hud-badge">{preset ? preset.title.toUpperCase() : 'FREE CAMERA'}</span>
            <Readout
              className="hud-tc"
              get={() => {
                const s = (performance.now() - start.current) / 1000;
                const f = Math.floor((s % 1) * 24);
                const p = (n: number) => String(Math.floor(n)).padStart(2, '0');
                return `REC  ${p(s / 3600)}:${p((s / 60) % 60)}:${p(s % 60)}:${p(f)}`;
              }}
            />
          </div>}
          {ev.hud && <div className="hud hud-bottom">
            <Readout get={() => `${rig.focal.toFixed(0)}mm`} />
            <Readout get={() => `f/${rig.fStop.toFixed(1)}`} />
            <Readout get={() => `FOCUS ${rig.focus < 10 ? rig.focus.toFixed(2) : rig.focus.toFixed(1)}m`} />
            <span>ISO 800</span>
            <span>180°</span>
            <Readout get={() => { const ev = exposureEV(rig.fStop); return `EV ${ev >= 0 ? '+' : ''}${ev.toFixed(1)}`; }} />
            <Readout get={() => `H ${rig.y.toFixed(2)}m`} />
            <Readout get={() => `TILT ${deg(rig.pitch).toFixed(0)}°`} />
            <Readout get={() => `ROLL ${deg(rig.roll).toFixed(0)}°`} />
            <Readout get={() => `FOV ${fovFromFocal(rig.focal).toFixed(0)}°`} />
          </div>}
        </div>
      </div>
      <p className="live-hint">Drag = Pan / Tilt · Scroll = Zoom{interaction ? ' · Click = object select' : ''}</p>
    </section>
  );
}
