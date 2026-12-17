// Composition Lab controls: dock group (demo / reset / grid / guides + per-lab manual controls),
// the variant strip on the workspace, and the info card for a selected depth layer.
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  FlipHorizontal2,
  Grid3x3,
  Layers,
  PenLine,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { useSim } from '../../state/store';
import { COMP_MAP, isCompMode, variantOf, type CompModeId } from '../../data/composition';
import { applyVariant, flipFacing, moveLayer, nudgeFrame, resetComp, setFrame, startCompDemo, toggleFourthWall } from '../../state/comp';
import { OBJECTS } from '../../data/objects';
import { Readout } from '../common/Readout';
import { anchors } from '../../three/registry';
import { rig } from '../../state/rig';
import * as THREE from 'three';

const stop = (el: HTMLElement | null) => {
  if (el && !el.dataset.bound) {
    el.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    el.addEventListener('wheel', (ev) => ev.stopPropagation());
    el.dataset.bound = '1';
  }
};

const useMode = () => useSim((s) => (isCompMode(s.presetId) ? (s.presetId as CompModeId) : null));
const T = 1 / 3;

function Pad({ title }: { title: string }) {
  return (
    <div className="cd-pad">
      <span className="cd-k">{title}</span>
      <div className="cd-pad-grid">
        <span />
        <button className="mini-btn" onClick={() => nudgeFrame(0, 1 / 6)} title="Subject frame mein upar"><ArrowUp size={14} /></button>
        <span />
        <button className="mini-btn" onClick={() => nudgeFrame(-1 / 6, 0)} title="Subject frame mein left"><ArrowLeft size={14} /></button>
        <button className="mini-btn" onClick={() => nudgeFrame(0, -1 / 6)} title="Subject frame mein neeche"><ArrowDown size={14} /></button>
        <button className="mini-btn" onClick={() => nudgeFrame(1 / 6, 0)} title="Subject frame mein right"><ArrowRight size={14} /></button>
      </div>
    </div>
  );
}

/** Dock group, only in the Composition Lab. */
export function CompDock() {
  const mode = useMode();
  const comp = useSim((s) => s.comp);
  const selectedId = useSim((s) => s.selectedId);
  const demo = useSim((s) => s.demoRunning);
  const liveOnly = useSim((s) => s.viewMode === 'live');
  const { setComp, select } = useSim.getState();
  if (!mode || !comp) return null;
  const v = variantOf(mode, comp.variant);
  const facing = comp.meera.rot >= 0 ? 1 : -1;
  const layer = selectedId?.startsWith('depth-') ? (selectedId.slice(6) as 'fg' | 'mg' | 'bg') : null;
  return (
    <section className="dock-group comp-dock" ref={stop}>
      <h5>
        Composition Lab <span className="fr-count">{COMP_MAP[mode].title}</span>
      </h5>
      {liveOnly && (
        // in Live-only view the workspace strip is hidden, so the examples are offered here
        <select className="cd-variant" value={comp.variant} onChange={(e) => applyVariant(mode, e.target.value)} aria-label="Example chuno">
          {COMP_MAP[mode].variants.map((x) => (
            <option key={x.id} value={x.id}>{x.label}</option>
          ))}
        </select>
      )}
      <div className="cd-row">
        <button className={`mini-btn wide ${demo ? 'on' : ''}`} onClick={startCompDemo} title="Is lab ke saare examples camera khud dikhayega">
          <Play size={13} /> Auto Demo
        </button>
        <button className="mini-btn wide" onClick={resetComp} title="Scene aur camera wapas shuruaat par">
          <RotateCcw size={13} /> Reset
        </button>
        <button className={`mini-btn wide ${comp.grid ? 'on' : ''}`} onClick={() => setComp({ grid: !comp.grid })} aria-pressed={comp.grid} title="Rule of Thirds grid ON / OFF">
          <Grid3x3 size={13} /> Grid
        </button>
        <button className={`mini-btn wide ${comp.guides ? 'on' : ''}`} onClick={() => setComp({ guides: !comp.guides })} aria-pressed={comp.guides} title="Composition guides ON / OFF">
          <PenLine size={13} /> Guides
        </button>
      </div>

      {(mode === 'comp-thirds' || mode === 'comp-basics' || mode === 'comp-center') && (
        <div className="cd-cols">
          <Pad title="Move Subject" />
          {mode === 'comp-thirds' && (
            <div className="cd-stack">
              <span className="cd-k">Compare</span>
              <button className="mini-btn wide" onClick={() => setFrame(0, 0.12)}>Center</button>
              <button className="mini-btn wide" onClick={() => setFrame(-T, T)}>Intersection</button>
            </div>
          )}
          {mode === 'comp-thirds' && (
            <div className="cd-stack">
              <span className="cd-k">Horizon</span>
              <button className="mini-btn wide" onClick={() => setFrame(comp.frame?.u ?? -T, 0, T)}>Upper Third</button>
              <button className="mini-btn wide" onClick={() => setFrame(comp.frame?.u ?? -T, 0, 0)}>Center</button>
              <button className="mini-btn wide" onClick={() => setFrame(comp.frame?.u ?? -T, 0, -T)}>Lower Third</button>
            </div>
          )}
          {mode === 'comp-center' && (
            <div className="cd-stack">
              <span className="cd-k">Placement</span>
              <button className={`mini-btn wide ${comp.variant === 'center' ? 'on' : ''}`} onClick={() => applyVariant(mode, 'center', { duration: 0.9 })}>Center</button>
              <button className={`mini-btn wide ${comp.variant === 'off' ? 'on' : ''}`} onClick={() => applyVariant(mode, 'off', { duration: 0.9 })}>Off-Center</button>
            </div>
          )}
        </div>
      )}

      {mode === 'comp-breathing' && (
        <div className="cd-cols">
          {v.breath === 'head' ? (
            <div className="cd-stack">
              <span className="cd-k">Headroom</span>
              <button className="mini-btn wide" onClick={() => nudgeFrame(0, -0.07)}><ChevronsUp size={13} /> More Space</button>
              <button className="mini-btn wide" onClick={() => nudgeFrame(0, 0.07)}><ChevronsDown size={13} /> Less Space</button>
            </div>
          ) : (
            <div className="cd-stack">
              <span className="cd-k">{v.breath === 'look' ? 'Look Room' : 'Lead Room'}</span>
              <button className="mini-btn wide" onClick={() => nudgeFrame(-facing * 0.1, 0)}>More Space</button>
              <button className="mini-btn wide" onClick={() => nudgeFrame(facing * 0.1, 0)}>Less Space</button>
              <button className="mini-btn wide" onClick={flipFacing}><FlipHorizontal2 size={13} /> Flip Direction</button>
            </div>
          )}
          <div className="cd-stack">
            <span className="cd-k">Lesson</span>
            {(['head', 'look', 'lead'] as const).map((k) => (
              <button key={k} className={`mini-btn wide ${v.breath === k ? 'on' : ''}`} onClick={() => applyVariant(mode, `${k}-good`, { duration: 1 })}>
                {k === 'head' ? 'Headroom' : k === 'look' ? 'Look Room' : 'Lead Room'}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'comp-depth' && (
        <div className="cd-cols">
          <div className="cd-stack">
            <span className="cd-k">Select Layer</span>
            {(['fg', 'mg', 'bg'] as const).map((k) => (
              <button key={k} className={`mini-btn wide ${layer === k ? 'on' : ''}`} onClick={() => select(layer === k ? null : `depth-${k}`)}>
                <Layers size={12} /> {k === 'fg' ? 'Foreground' : k === 'mg' ? 'Midground' : 'Background'}
              </button>
            ))}
          </div>
          <div className="cd-stack">
            <span className="cd-k">{layer ? 'Move Layer' : 'Pehle layer chuno'}</span>
            <button className="mini-btn wide" disabled={!layer} onClick={() => layer && moveLayer(layer, 0.4)}><ArrowDown size={13} /> Camera ke paas</button>
            <button className="mini-btn wide" disabled={!layer} onClick={() => layer && moveLayer(layer, -0.4)}><ArrowUp size={13} /> Door</button>
          </div>
        </div>
      )}

      {mode === 'comp-fourth' && (
        <div className="cd-row">
          <button className={`mini-btn wide ${!comp.fourthBroken ? 'on' : ''}`} onClick={() => comp.fourthBroken && toggleFourthWall()}>Maintained</button>
          <button className={`mini-btn wide ${comp.fourthBroken ? 'on' : ''}`} onClick={() => !comp.fourthBroken && toggleFourthWall()}>Broken</button>
        </div>
      )}
    </section>
  );
}

/** Workspace strip: the lab's examples + what the current one teaches. */
export function CompStrip() {
  const mode = useMode();
  const comp = useSim((s) => s.comp);
  if (!mode || !comp) return null;
  const m = COMP_MAP[mode];
  const v = variantOf(mode, comp.variant);
  return (
    <div className="frame-compare comp-strip" ref={stop} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <span className="fc-k">{m.title.toUpperCase()}</span>
      <div className="fc-row">
        {m.variants.map((x) => (
          <button key={x.id} className={x.id === comp.variant ? 'on' : ''} onClick={() => applyVariant(mode, x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      <p>{v.text}</p>
    </div>
  );
}

const tmp = new THREE.Vector3();
/** Selected depth layer: what it is, live distance from the camera, move it. */
export function DepthCard({ id }: { id: string }) {
  const info = OBJECTS[id];
  const select = useSim((s) => s.select);
  const layer = id.slice(6) as 'fg' | 'mg' | 'bg';
  if (!info) return null;
  return (
    <aside className="object-card cast-card" role="dialog" aria-label={info.name} ref={stop} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <header>
        <Layers size={16} />
        <div>
          <span className="eyebrow">{info.category}</span>
          <h4>{info.name}</h4>
        </div>
        <button className="icon-btn" onClick={() => select(null)} aria-label="Deselect" title="Close / Deselect">
          <X size={16} />
        </button>
      </header>
      <dl>
        <dt>Kya hai</dt>
        <dd>{info.what}</dd>
        <dt>Example</dt>
        <dd>{info.use}</dd>
        <dt>Camera se doori</dt>
        <dd>
          <Readout
            get={() => {
              const a = anchors.get(id);
              if (!a) return '-';
              a.getWorldPosition(tmp);
              return `≈ ${Math.hypot(tmp.x - rig.x, tmp.z - rig.z).toFixed(1)} m`;
            }}
          />
        </dd>
      </dl>
      <div className="cast-move">
        <span className="cm-title">Move Layer</span>
        <div className="cm-turn">
          <button className="mini-btn wide" onClick={() => moveLayer(layer, 0.4)}><ArrowDown size={13} /> Camera ke paas</button>
          <button className="mini-btn wide" onClick={() => moveLayer(layer, -0.4)}><ArrowUp size={13} /> Door</button>
        </div>
      </div>
    </aside>
  );
}
