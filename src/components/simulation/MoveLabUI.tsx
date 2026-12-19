// Camera Movement Lab controls: play / scrub / speed / direction / comparison, plus a workspace strip.
import { useEffect, useRef, useState } from 'react';
import { GitCompareArrows, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useSim } from '../../state/store';
import { MOVES, MOVE_MAP, PAIR_MAP, isMoveId, pairsOf } from '../../data/movements';
import { MOVE_INFO } from '../../data/moveContent';
import { moveRt, playMove, seekMove, setMoveLive, setMovePair, setMoveSpeed, setMoveVariant } from '../../state/moves';
import { rig, currentTimeline, fovFromFocal } from '../../state/rig';
import { Readout, subscribeTick } from '../common/Readout';

function useStopPointer() {
  const ref = useRef<HTMLElement | null>(null);
  return (el: HTMLElement | null) => {
    if (!el || ref.current === el) return;
    ref.current = el;
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('pointerup', (e) => e.stopPropagation());
  };
}

function Scrub() {
  const [t, setT] = useState(0);
  useEffect(() => subscribeTick(() => setT((p) => (Math.abs(p - moveRt.t) > 0.002 ? moveRt.t : p))), []);
  return (
    <label className="mv-scrub" title="Movement ko kisi bhi pal par roko (scrub)">
      <span className="cd-k">Time</span>
      <input type="range" min={0} max={1000} value={Math.round(t * 1000)} onChange={(e) => seekMove(Number(e.target.value) / 1000)} aria-label="Movement time" />
      <span className="mv-pct">{Math.round(t * 100)}%</span>
    </label>
  );
}

export function MoveDock() {
  const presetId = useSim((s) => s.presetId);
  const move = useSim((s) => s.move);
  const demo = useSim((s) => s.demoRunning);
  const stop = useStopPointer();
  if (!isMoveId(presetId) || !move) return null;
  const def = MOVE_MAP[presetId];
  const pair = move.pair ? PAIR_MAP[move.pair] : null;
  const pairs = pairsOf(presetId);
  const start = def.sample(0, move.variant);
  return (
    <section className="dock-group move-dock" ref={stop}>
      <h5>
        Camera Movement Lab <span className="fr-count">{pair ? pair.title : def.title}</span>
      </h5>
      <div className="cd-row">
        <button
          className={`mini-btn wide ${demo ? 'on' : ''}`}
          onClick={() => {
            const tl = currentTimeline();
            if (demo && tl) tl.paused(!tl.paused());
            else playMove({ reframe: false });
          }}
          title="Movement chalao (dobara dabao = replay)"
        >
          {demo ? <Pause size={13} /> : <Play size={13} />} {demo ? 'Pause' : 'Play'}
        </button>
        <button className="mini-btn wide" onClick={() => seekMove(0)} title="Shuruaat par wapas">
          <RotateCcw size={13} /> Reset
        </button>
        <div className="seg mv-speed" role="group" aria-label="Speed">
          {[0.5, 1, 2].map((sp) => (
            <button key={sp} className={move.speed === sp ? 'on' : ''} onClick={() => setMoveSpeed(sp)}>
              {sp}x
            </button>
          ))}
        </div>
      </div>
      <Scrub />
      {!pair && (
        <div className="cd-row wrap">
          {def.variants.map((v) => (
            <button key={v.id} className={`mini-btn wide ${move.variant === v.id ? 'on' : ''}`} onClick={() => setMoveVariant(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      )}
      {pairs.length > 0 && !pair && (
        <div className="cd-row wrap">
          <span className="cd-k">Compare</span>
          {pairs.map((p) => (
            <button key={p.id} className="mini-btn wide" onClick={() => setMovePair(p.id)} title={p.sync ? 'Dono rigs ek saath chalenge (doosra ghost)' : 'Ek ke baad ek'}>
              <GitCompareArrows size={13} /> {p.title}
            </button>
          ))}
        </div>
      )}
      {pair && (
        <div className="cd-row wrap">
          <span className="cd-k">Live View</span>
          <div className="seg">
            {(['a', 'b'] as const).map((k) => (
              <button key={k} className={move.live === k ? 'on' : ''} onClick={() => setMoveLive(k)}>
                {MOVE_MAP[(k === 'a' ? pair.a : pair.b)[0]].short}
              </button>
            ))}
          </div>
          <button className="mini-btn wide" onClick={() => setMovePair(null)}>
            <X size={13} /> Exit Compare
          </button>
        </div>
      )}
      <div className="mv-read" aria-live="off">
        <Readout get={() => `MOVED ${Math.hypot(rig.x - start.pos[0], rig.y - start.pos[1], rig.z - start.pos[2]).toFixed(2)} m`} />
        <Readout get={() => `H ${rig.y.toFixed(2)} m`} />
        <Readout get={() => `${rig.focal.toFixed(0)}mm · ${fovFromFocal(rig.focal).toFixed(0)}°`} />
      </div>
    </section>
  );
}

/** Workspace strip: switch movements quickly; in a comparison, the colour legend. */
export function MoveStrip() {
  const presetId = useSim((s) => s.presetId);
  const move = useSim((s) => s.move);
  const setPreset = useSim((s) => s.setPreset);
  const stop = useStopPointer();
  if (!isMoveId(presetId) || !move) return null;
  const pair = move.pair ? PAIR_MAP[move.pair] : null;
  const liveId = pair ? (move.live === 'a' ? pair.a[0] : pair.b[0]) : presetId;
  const otherId = pair ? (move.live === 'a' ? pair.b[0] : pair.a[0]) : null;
  return (
    <div className="frame-compare move-strip" ref={stop}>
      <span className="fc-k">CAMERA MOVEMENTS</span>
      <div className="fc-row">
        {MOVES.map((m) => (
          <button
            key={m.id}
            className={m.id === presetId ? 'on' : ''}
            onClick={() => {
              setPreset(m.id);
              playMove();
            }}
            title={m.title}
          >
            {m.short}
          </button>
        ))}
      </div>
      <p>
        {pair && otherId ? (
          pair.sync ? (
            <>
              <b className="lg-main">Orange rig</b> = {MOVE_MAP[liveId].title} (Live View) · <b className="lg-ghost">Gold ghost</b> = {MOVE_MAP[otherId].title}, same time par.
            </>
          ) : (
            <>Pehle {MOVE_MAP[pair.a[0]].title}, phir {MOVE_MAP[pair.b[0]].title}: dono ek ke baad ek.</>
          )
        ) : (
          <>{MOVE_INFO[presetId].changes} <b>Fixed:</b> {MOVE_INFO[presetId].fixed}</>
        )}
      </p>
    </div>
  );
}
