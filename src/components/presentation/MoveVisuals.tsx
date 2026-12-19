// Camera path diagrams for the Camera Movement slides. Drawn from the SAME movement functions the 3D lab
// plays (data/movements.ts), so the diagram, the lab and the rendered stills always agree.
import { useEffect, useMemo, useState } from 'react';
import { MOVE_MAP, eyeAt, type MoveId, type MoveSample } from '../../data/movements';

const ORANGE = '#d46a39';
const GOLD = '#d9a66b';
const CREAM = '#f2e4c9';
const DIM = 'rgba(242,228,201,0.35)';

/** Side view (height matters) or top view (floor plan). */
const SIDE: Partial<Record<MoveId, true>> = { 'mv-tilt': true, 'mv-pedestal': true, 'mv-crane': true, 'mv-jib': true, 'mv-drone': true };
export const viewOf = (id: MoveId) => (SIDE[id] ? 'side' : 'top');

const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;

/** One shared looping clock: run (dur s) → hold → restart. Two diagrams fed by one clock stay in sync. */
export function useMoveClock(dur = 5, hold = 1.2) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setT(1);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const s = ((now - t0) / 1000) % (dur + hold * 2);
      setT(s < hold ? 0 : Math.min(1, (s - hold) / dur));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dur, hold]);
  return t;
}

type P2 = [number, number];

interface Props {
  id: MoveId;
  variant?: string;
  /** 0..1 normalised time (raw; the diagram applies the movement's easing). */
  t: number;
  /** Fit the view to these extra movements too (keeps two compared diagrams at the same scale). */
  fitWith?: [MoveId, string][];
  /** force a view */
  view?: 'top' | 'side';
  tone?: 'orange' | 'gold';
  className?: string;
  label?: string;
  /** viewBox height (width is 400) */
  h?: number;
}

/** Animated camera path diagram: path, camera body, lens direction and field of view, subject(s). */
export function MoveDiagram({ id, variant, t, fitWith = [], view, tone = 'orange', className = '', label, h = 250 }: Props) {
  const def = MOVE_MAP[id];
  const v = variant ?? def.variants[0].id;
  const vw = view ?? viewOf(id);
  const col = tone === 'orange' ? ORANGE : GOLD;
  const W = 400, H = h, PAD = 26;

  // world → 2D: top view x→right, z→down (camera near the bottom); side view -z→right... camera on the right
  const proj = (p: readonly number[]): P2 => (vw === 'top' ? [p[0], p[2]] : [p[2], -p[1]]);

  const geo = useMemo(() => {
    const all: [MoveId, string][] = [[id, v], ...fitWith];
    const pts: P2[] = [];
    const paths: P2[][] = [];
    for (const [mid, mv] of all) {
      const d = MOVE_MAP[mid];
      const path: P2[] = [];
      for (let i = 0; i <= 80; i++) {
        const s = d.sample(i / 80, mv);
        const c = proj(s.pos);
        path.push(c);
        pts.push(c, proj(eyeAt(s.a)));
        if (s.b) pts.push(proj(eyeAt(s.b)));
      }
      paths.push(path);
    }
    if (vw === 'side') pts.push([pts[0][0], 0]); // ground
    let x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
    let y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    // at least 5 m wide, keep aspect
    const minSpan = 5;
    if (x1 - x0 < minSpan) { const c = (x0 + x1) / 2; x0 = c - minSpan / 2; x1 = c + minSpan / 2; }
    if (y1 - y0 < minSpan * 0.45) { const c = (y0 + y1) / 2; y0 = c - minSpan * 0.225; y1 = c + minSpan * 0.225; }
    const sc = Math.min((W - PAD * 2) / (x1 - x0), (H - PAD * 2 - 14) / (y1 - y0));
    const ox = W / 2 - ((x0 + x1) / 2) * sc;
    const oy = (H + 14) / 2 - ((y0 + y1) / 2) * sc;
    const span = Math.max(x1 - x0, y1 - y0);
    return { sc, ox, oy, span, path: paths[0] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, v, vw, H, JSON.stringify(fitWith)]);

  const S = (p: P2): P2 => [geo.ox + p[0] * geo.sc, geo.oy + p[1] * geo.sc];
  const pathD = geo.path.map((p, i) => `${i ? 'L' : 'M'}${S(p)[0].toFixed(1)} ${S(p)[1].toFixed(1)}`).join(' ');

  const te = def.linear ? t : ease(t);
  const s: MoveSample = def.sample(te, v);
  const s0: MoveSample = def.sample(0, v);
  const cam = S(proj(s.pos));
  const tgt = S(proj(s.target));
  const ang = Math.atan2(tgt[1] - cam[1], tgt[0] - cam[0]);
  // field of view: horizontal (36 mm) on the floor plan, vertical (24 mm) from the side
  const half = Math.atan((vw === 'top' ? 18 : 12) / s.focal);
  const reach = Math.min(Math.hypot(tgt[0] - cam[0], tgt[1] - cam[1]) * 1.15, 150);
  const L = Math.max(reach, 70);
  const fovD = `M${cam[0]} ${cam[1]} L${cam[0] + Math.cos(ang - half) * L} ${cam[1] + Math.sin(ang - half) * L} L${cam[0] + Math.cos(ang + half) * L} ${cam[1] + Math.sin(ang + half) * L} Z`;

  // rotation-only moves: draw the start aim as a faint line so the rotation reads
  const startTgt = S(proj(s0.target));
  const startAng = Math.atan2(startTgt[1] - cam[1], startTgt[0] - cam[0]);

  const subj = (pose: MoveSample['a'], h: number, key: string) => {
    if (vw === 'top') {
      const [x, y] = S([pose.x, pose.z]);
      const r = Math.max(5, 0.28 * geo.sc);
      const a = (pose.rot * Math.PI) / 180;
      return (
        <g key={key}>
          <circle cx={x} cy={y} r={r} fill={CREAM} />
          <line x1={x} y1={y} x2={x + Math.sin(a) * r * 1.9} y2={y + Math.cos(a) * r * 1.9} stroke={CREAM} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );
    }
    const [x, yFoot] = S([pose.z, 0]);
    const [, yHead] = S([pose.z, -h - 0.1]);
    const hh = yFoot - yHead;
    return (
      <g key={key} fill={CREAM}>
        <circle cx={x} cy={yHead + hh * 0.09} r={Math.max(3, hh * 0.09)} />
        <rect x={x - hh * 0.09} y={yHead + hh * 0.2} width={hh * 0.18} height={hh * 0.8} rx={hh * 0.06} />
      </g>
    );
  };

  const cs = 13; // camera glyph size
  const ground = vw === 'side' ? S([0, 0])[1] : null;

  return (
    <figure className={`mv-diagram ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${def.title}: camera path diagram`}>
        {ground !== null && <line x1={10} x2={W - 10} y1={ground} y2={ground} stroke={DIM} strokeWidth={1.5} strokeDasharray="2 5" />}
        {/* full path */}
        <path d={pathD} fill="none" stroke={col} strokeOpacity={0.45} strokeWidth={2.5} strokeDasharray="7 6" />
        {/* field of view */}
        <path d={fovD} fill={col} fillOpacity={0.16} stroke={col} strokeOpacity={0.55} strokeWidth={1} />
        {/* start aim (rotation moves) */}
        {Math.abs(startAng - ang) > 0.05 && (
          <line x1={cam[0]} y1={cam[1]} x2={cam[0] + Math.cos(startAng) * L * 0.75} y2={cam[1] + Math.sin(startAng) * L * 0.75} stroke={DIM} strokeWidth={1.5} strokeDasharray="4 4" />
        )}
        {subj(s.a, 1.75, 'a')}
        {s.b && subj(s.b, 1.65, 'b')}
        {/* camera body + lens */}
        <g transform={`translate(${cam[0]} ${cam[1]}) rotate(${(ang * 180) / Math.PI})`}>
          <rect x={-cs} y={-cs * 0.62} width={cs * 1.55} height={cs * 1.24} rx={3} fill={col} />
          <path d={`M${cs * 0.55} ${-cs * 0.35} L${cs * 1.25} ${-cs * 0.62} L${cs * 1.25} ${cs * 0.62} L${cs * 0.55} ${cs * 0.35} Z`} fill={col} />
        </g>
        <text x={14} y={22} className="mvd-k">{vw === 'top' ? 'TOP VIEW' : 'SIDE VIEW'}</text>
        <text x={W - 14} y={22} textAnchor="end" className="mvd-k">{Math.round(s.focal)}mm</text>
      </svg>
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}
