import { ChevronLeft, ChevronRight, Info, X } from 'lucide-react';
import { PRESETS, PRESET_MAP } from '../../data/presets';
import { OBJECTS } from '../../data/objects';
import { useSim } from '../../state/store';
import { playPreset } from '../../state/rig';
import { CastCard } from './FramingLabUI';
import { DepthCard } from './CompLabUI';

export function SimulationInfoPanel() {
  const presetId = useSim((s) => s.presetId);
  const setPreset = useSim((s) => s.setPreset);
  const p = presetId ? PRESET_MAP[presetId] : null;
  const idx = p ? PRESETS.indexOf(p) : -1;
  const go = (d: number) => {
    const n = PRESETS[(idx + d + PRESETS.length) % PRESETS.length];
    setPreset(n.id);
    playPreset(n.id);
  };

  if (!p) {
    return (
      <section className="panel info-panel">
        <header className="info-head">
          <span className="eyebrow">FREE EXPLORATION</span>
          <h3>Cinematography Lab</h3>
        </header>
        <div className="info-grid">
          <div>
            <h4>What Is It?</h4>
            <p>Yeh ek virtual film studio hai jahan aap khud camera ko move karke angles aur shot sizes explore kar sakte ho.</p>
          </div>
          <div>
            <h4>How To Start?</h4>
            <p>Upar "Technique" menu se koi Camera Angle, Shot Size ya Camera Framing choose karo. Camera automatically sahi position par chala jayega.</p>
          </div>
          <div>
            <h4>Keyboard</h4>
            <p>W/S aage-peeche, A/D left-right, Q/E neeche-upar, Arrow keys se pan aur tilt. Shift = fast.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="panel info-panel" aria-live="polite">
      <header className="info-head">
        <span className="eyebrow">{p.group.toUpperCase()}</span>
        <h3>{p.title}</h3>
        <div className="info-nav">
          <button className="icon-btn" onClick={() => go(-1)} title="Previous technique" aria-label="Previous technique">
            <ChevronLeft size={16} />
          </button>
          <span>
            {idx + 1}/{PRESETS.length}
          </span>
          <button className="icon-btn" onClick={() => go(1)} title="Next technique" aria-label="Next technique">
            <ChevronRight size={16} />
          </button>
        </div>
      </header>
      <div className="info-grid">
        <div>
          <h4>What Is It?</h4>
          <p>{p.info.what}</p>
        </div>
        <div>
          <h4>Why Do We Use It?</h4>
          <p>{p.info.why}</p>
        </div>
        <div>
          <h4>Visual Effect</h4>
          <p>{p.info.effect}</p>
        </div>
        <div>
          <h4>Camera Position</h4>
          <p>{p.info.position}</p>
        </div>
      </div>
    </section>
  );
}

export function ObjectInfoPanel() {
  const selectedId = useSim((s) => s.selectedId);
  const select = useSim((s) => s.select);
  if (selectedId?.startsWith('cast-')) return <CastCard id={selectedId} />;
  if (selectedId?.startsWith('depth-')) return <DepthCard id={selectedId} />;
  const o = selectedId ? OBJECTS[selectedId] : null;
  if (!o) return null;
  return (
    <aside
      className="object-card"
      role="dialog"
      aria-label={o.name}
      ref={(el) => {
        if (el && !el.dataset.bound) {
          el.addEventListener('pointerdown', (ev) => ev.stopPropagation());
          el.addEventListener('wheel', (ev) => ev.stopPropagation());
          el.dataset.bound = '1';
        }
      }}
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <header>
        <Info size={16} />
        <div>
          <span className="eyebrow">{o.category}</span>
          <h4>{o.name}</h4>
        </div>
        <button className="icon-btn" onClick={() => select(null)} aria-label="Deselect" title="Close / Deselect">
          <X size={16} />
        </button>
      </header>
      <dl>
        <dt>What Is It?</dt>
        <dd>{o.what}</dd>
        <dt>Function</dt>
        <dd>{o.use}</dd>
        <dt>Pro Tip</dt>
        <dd>{o.tip}</dd>
      </dl>
      <button className="btn btn-ghost small" onClick={() => select(null)}>
        Deselect
      </button>
    </aside>
  );
}
