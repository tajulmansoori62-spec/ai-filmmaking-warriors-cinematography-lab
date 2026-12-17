// Camera Framing Lab controls: cast editor (dock), character card (move / turn / hide) and the
// "same scene, different framing" comparison strip on the workspace.
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, EyeOff, Minus, Plus, RotateCcw, RotateCw, Undo2, UserRound, X } from 'lucide-react';
import { useSim } from '../../state/store';
import { PRESET_MAP, sceneOf } from '../../data/presets';
import { AVATAR_MAP } from '../../data/framing';
import { playPreset } from '../../state/rig';

const stop = (el: HTMLElement | null) => {
  if (el && !el.dataset.bound) {
    // keep OrbitControls on the workspace from grabbing the pointer
    el.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    el.addEventListener('wheel', (ev) => ev.stopPropagation());
    el.dataset.bound = '1';
  }
};

export const useInEvent = () => useSim((s) => sceneOf(s.presetId) === 'event');

/** Dock group: who is in the frame, add / remove people, reset the arrangement. */
export function FramingDock() {
  const event = useInEvent();
  const cast = useSim((s) => s.cast);
  const presetId = useSim((s) => s.presetId);
  const crowdCount = useSim((s) => s.crowdCount);
  const selectedId = useSim((s) => s.selectedId);
  const { select, toggleCast, addCast, removeCast, resetCast } = useSim.getState();
  if (!event) return null;
  const crowd = presetId === 'crowd-shot';
  const inFrame = cast.filter((m) => m.visible && !m.pov).length;
  return (
    <section className="dock-group framing-dock">
      <h5>
        Framing Lab <span className="fr-count">{crowd ? `${crowdCount} log (crowd)` : `${inFrame} ${inFrame === 1 ? 'person' : 'people'} on set`}</span>
      </h5>
      {!crowd && (
        <div className="cast-chips">
          {cast.map((m) => {
            const sel = selectedId === `cast-${m.id}`;
            return (
              <span key={m.id} className={`cast-chip ${m.visible ? '' : 'off'} ${sel ? 'sel' : ''}`}>
                <button className="cast-name" onClick={() => select(sel ? null : `cast-${m.id}`)} title="Select karke move / turn karo">
                  <UserRound size={13} /> {AVATAR_MAP[m.avatar].name}
                  {m.pov && <em>POV</em>}
                </button>
                {!m.pov && (
                  <button className="cast-eye" onClick={() => toggleCast(m.id)} title={m.visible ? 'Frame se hatao' : 'Wapas lao'} aria-label={m.visible ? 'Hide' : 'Show'}>
                    {m.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}
      <div className="fr-actions">
        <button className="mini-btn wide" onClick={addCast}>
          <Plus size={13} /> Add Person
        </button>
        <button className="mini-btn wide" onClick={removeCast}>
          <Minus size={13} /> Remove Person
        </button>
        <button className="mini-btn wide" onClick={resetCast} title="Is framing ka original arrangement wapas lao">
          <Undo2 size={13} /> Reset Arrangement
        </button>
      </div>
    </section>
  );
}

/** Card for a selected character: move, turn, hide. */
export function CastCard({ id }: { id: string }) {
  const m = useSim((s) => s.cast.find((c) => `cast-${c.id}` === id));
  const { select, moveCast, turnCast, toggleCast } = useSim.getState();
  if (!m) return null;
  const a = AVATAR_MAP[m.avatar];
  const step = 0.15;
  return (
    <aside className="object-card cast-card" role="dialog" aria-label={a.name} ref={stop} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <header>
        <UserRound size={16} />
        <div>
          <span className="eyebrow">CAMERA FRAMING LAB · CHARACTER</span>
          <h4>{a.name}</h4>
        </div>
        <button className="icon-btn" onClick={() => select(null)} aria-label="Deselect" title="Close / Deselect">
          <X size={16} />
        </button>
      </header>
      <dl>
        <dt>Role</dt>
        <dd>{m.role}</dd>
        <dt>Position</dt>
        <dd>
          X {m.x.toFixed(2)} m · Z {m.z.toFixed(2)} m · Turn {Math.round(((m.rot + 180) % 360) - 180)}°
        </dd>
      </dl>
      <div className="cast-move">
        <span className="cm-title">Move Character</span>
        <div className="cm-pad">
          <span />
          <button className="mini-btn" onClick={() => moveCast(m.id, 0, -step)} title="Peeche (stage ki taraf)"><ArrowUp size={14} /></button>
          <span />
          <button className="mini-btn" onClick={() => moveCast(m.id, -step, 0)} title="Left"><ArrowLeft size={14} /></button>
          <button className="mini-btn" onClick={() => moveCast(m.id, 0, step)} title="Aage (camera ki taraf)"><ArrowDown size={14} /></button>
          <button className="mini-btn" onClick={() => moveCast(m.id, step, 0)} title="Right"><ArrowRight size={14} /></button>
        </div>
        <div className="cm-turn">
          <button className="mini-btn wide" onClick={() => turnCast(m.id, 15)}><RotateCcw size={13} /> Turn</button>
          <button className="mini-btn wide" onClick={() => turnCast(m.id, -15)}><RotateCw size={13} /> Turn</button>
          {!m.pov && (
            <button className="mini-btn wide" onClick={() => toggleCast(m.id)}>
              <EyeOff size={13} /> Hide
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

const COMPARE: [string, string][] = [
  ['fr-single', 'Single'],
  ['two-shot', 'Two'],
  ['three-shot', 'Three'],
  ['crowd-shot', 'Crowd'],
  ['fr-ots', 'OTS'],
  ['dirty-single', 'Dirty Single'],
  ['fr-clean-single', 'Clean Single'],
];

/** Same event, same people: switch framing and compare the live view. */
export function FramingCompare() {
  const event = useInEvent();
  const presetId = useSim((s) => s.presetId);
  const setPreset = useSim((s) => s.setPreset);
  if (!event) return null;
  return (
    <div className="frame-compare" ref={stop} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <span className="fc-k">COMPARE FRAMING</span>
      <div className="fc-row">
        {COMPARE.map(([id, t]) => (
          <button
            key={id}
            className={presetId === id ? 'on' : ''}
            onClick={() => {
              setPreset(id);
              playPreset(id);
            }}
            title={PRESET_MAP[id].title}
          >
            {t}
          </button>
        ))}
      </div>
      <p>Scene same ho sakta hai, lekin framing change karne se audience ka attention aur characters ke beech ka relationship alag feel hota hai.</p>
    </div>
  );
}
