// Editorial visuals for slides: real reference photos (or 3D studio renders as fallback) + clean technical diagrams.
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { useLightbox, type StillInfo } from './Lightbox';
import { asset } from '../../assetUrl';
import { PHOTOS } from '../../data/photos';

/** Real reference photo(s) from public/photos; falls back to the 3D studio render, then a tile. */
export function Still({
  id,
  alt,
  className = '',
  label,
  tilt,
  photos,
  plain = false,
  info,
  labels,
  mark,
}: {
  id: string;
  alt: string;
  className?: string;
  label?: string;
  tilt?: number;
  /** Override the photo list (filenames in public/photos, no extension). */
  photos?: string[];
  /** Background use: no caption bar, no viewer. */
  plain?: boolean;
  /** Explanation shown beside the photo in the large viewer. */
  info?: StillInfo;
  /** Caption per photo (overrides label). */
  labels?: string[];
  /** Dashed outline over part of the first photo, in % of the frame: [left, top, width, height]. No text on the image. */
  mark?: [number, number, number, number];
}) {
  const list = photos ?? PHOTOS[id];
  const srcs = list && list.length ? list.map((p) => asset(`photos/${p}.jpg`)) : [asset(`renders/${id}.jpg`)];
  const [failed, setFailed] = useState(false);
  const [idx, setIdx] = useState(0);
  const openLb = useLightbox((s) => s.open);
  const multi = srcs.length > 1;
  const step = (d: number) => setIdx((i) => (i + d + srcs.length) % srcs.length);
  const view = () => openLb({ srcs, idx, title: alt, info });

  return (
    <figure className={`still ${className} ${plain ? 'plain' : ''}`} style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}>
      <div className="still-frame" onClick={plain ? undefined : view} title={plain ? undefined : 'Click karke bada dekhein'}>
        {!failed ? (
          <img src={srcs[idx]} alt={alt} loading="eager" draggable={false} onError={() => setFailed(true)} />
        ) : (
          <div className="still-fallback">
            <span>{alt}</span>
          </div>
        )}
        {mark && idx === 0 && !failed && (
          <span className="still-mark" aria-hidden style={{ left: `${mark[0]}%`, top: `${mark[1]}%`, width: `${mark[2]}%`, height: `${mark[3]}%` }} />
        )}
        <span className="still-corners" aria-hidden>
          <i /><i /><i /><i />
        </span>
      </div>
      {!plain && (
        <figcaption className="still-bar">
          <span className="still-label">{labels?.[idx] ?? label ?? alt}</span>
          {multi && (
            <span className="still-pager">
              <button onClick={() => step(-1)} aria-label="Previous image"><ChevronLeft size={20} /></button>
              <b>{idx + 1} / {srcs.length}</b>
              <button onClick={() => step(1)} aria-label="Next image"><ChevronRight size={20} /></button>
            </span>
          )}
          <button className="still-view" onClick={view} aria-label="Open image large">
            <Maximize2 size={17} /> View
          </button>
        </figcaption>
      )}
    </figure>
  );
}

const CREAM = '#F2E4C9';
const ORANGE = '#D46A39';
const GOLD = '#D9A66B';

/** Side-view silhouette, feet at (x, groundY), height h px, facing left. */
function SideFigure({ x, groundY, h = 178, opacity = 0.9 }: { x: number; groundY: number; h?: number; opacity?: number }) {
  const s = h / 178;
  return (
    <g transform={`translate(${x} ${groundY}) scale(${s})`} fill={CREAM} opacity={opacity}>
      <ellipse cx={-2} cy={-163} rx={10.5} ry={12.5} />
      <path d="M-7 -170 q -3 -10 8 -10 q 10 0 9 10 z" fill="#3a2418" />
      <rect x={-5} y={-152} width={9} height={10} rx={3} />
      <path d="M-13 -143 q 2 -4 14 -4 q 10 0 12 6 l 2 44 q 0 6 -4 6 l -22 0 q -4 0 -4 -6 z" />
      <path d="M-6 -138 q -12 20 -10 48 q 1 6 5 5 q 3 -1 3 -5 q -1 -24 8 -42 z" opacity={0.85} />
      <path d="M-10 -92 l 20 0 l 2 44 l -4 44 l -9 0 l 0 -44 l -2 -10 l -3 54 l -9 0 l -1 -46 z" />
      <path d="M-20 -6 l 13 0 l 0 6 l -14 0 q -3 0 -3 -3 z" fill="#3a2418" />
      <path d="M-4 -6 l 13 0 l 0 6 l -14 0 q -3 0 -3 -3 z" fill="#3a2418" />
      <circle cx={-12} cy={-163} r={1.6} fill="#24130F" />
    </g>
  );
}

function CamIcon({ x, y, angle, roll = 0, scale = 1 }: { x: number; y: number; angle: number; roll?: number; scale?: number }) {
  // angle in degrees; 0 = pointing right (+x), positive = pointing up
  return (
    <g transform={`translate(${x} ${y}) rotate(${-angle}) scale(${scale})`}>
      <rect x={-22} y={-11} width={30} height={22} rx={3} fill="#171311" stroke={GOLD} strokeWidth={1.5} />
      <rect x={8} y={-7} width={16} height={14} rx={2} fill="#171311" stroke={GOLD} strokeWidth={1.5} />
      <rect x={24} y={-9} width={5} height={18} rx={1} fill={ORANGE} />
      <circle cx={-12} cy={-16} r={5} fill="none" stroke={GOLD} strokeWidth={1.2} />
      <circle cx={0} cy={-16} r={5} fill="none" stroke={GOLD} strokeWidth={1.2} />
      {roll !== 0 && <line x1={-24} y1={14} x2={28} y2={14} stroke={ORANGE} strokeWidth={1.5} strokeDasharray="3 3" />}
    </g>
  );
}

export interface AngleDiagramProps {
  cam: [number, number]; // px in 600x380 space
  target: [number, number];
  title?: string;
  note?: string;
  showEyeLine?: boolean;
  figureX?: number;
  figureH?: number;
  ground?: boolean;
  wideArea?: boolean;
  tripodTo?: number | null;
  roll?: number;
  cone?: number;
}

/** Side view: where the camera sits relative to the subject and where it points. */
export function AngleDiagram({ cam, target, note, showEyeLine = true, figureX = 430, figureH = 178, ground = true, wideArea = false, tripodTo = 340, roll = 0, cone = 16 }: AngleDiagramProps) {
  const groundY = 340;
  const eyeY = groundY - figureH * (163 / 178);
  const dx = target[0] - cam[0];
  const dy = target[1] - cam[1];
  const ang = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const len = Math.hypot(dx, dy) * 1.08;
  const rad = (a: number) => (a * Math.PI) / 180;
  const p1 = [cam[0] + Math.cos(rad(ang + cone)) * len, cam[1] - Math.sin(rad(ang + cone)) * len];
  const p2 = [cam[0] + Math.cos(rad(ang - cone)) * len, cam[1] - Math.sin(rad(ang - cone)) * len];
  return (
    <svg className="diagram" viewBox="0 0 600 380" role="img" aria-label={note}>
      <defs>
        <linearGradient id="cone" x1="0" x2="1">
          <stop offset="0" stopColor={ORANGE} stopOpacity="0.5" />
          <stop offset="1" stopColor={ORANGE} stopOpacity="0.04" />
        </linearGradient>
        <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke={GOLD} strokeOpacity="0.18" strokeWidth="2" />
        </pattern>
      </defs>
      {ground && (
        <>
          <rect x={0} y={groundY} width={600} height={40} fill="url(#hatch)" />
          <line x1={0} y1={groundY} x2={600} y2={groundY} stroke={GOLD} strokeOpacity={0.6} strokeWidth={1.5} />
        </>
      )}
      {wideArea && (
        <g opacity={0.55}>
          {[60, 130, 210, 300, 480, 540].map((x, i) => (
            <rect key={x} x={x} y={groundY - 18 - (i % 3) * 14} width={34 + (i % 2) * 20} height={18 + (i % 3) * 14} fill="none" stroke={GOLD} strokeOpacity={0.5} />
          ))}
        </g>
      )}
      {showEyeLine && (
        <>
          <line x1={20} y1={eyeY} x2={580} y2={eyeY} stroke={CREAM} strokeOpacity={0.35} strokeDasharray="6 6" />
          <text x={580} y={eyeY - 8} textAnchor="end" className="dg-small">
            EYE LINE
          </text>
        </>
      )}
      <polygon points={`${cam[0]},${cam[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`} fill="url(#cone)" />
      <line x1={cam[0]} y1={cam[1]} x2={target[0]} y2={target[1]} stroke={ORANGE} strokeWidth={2} strokeDasharray="7 5" />
      <SideFigure x={figureX} groundY={groundY} h={figureH} />
      {tripodTo !== null && cam[1] < groundY - 20 && (
        <g stroke={GOLD} strokeOpacity={0.55} strokeWidth={2}>
          <line x1={cam[0]} y1={cam[1] + 12} x2={cam[0] - 22} y2={tripodTo} />
          <line x1={cam[0]} y1={cam[1] + 12} x2={cam[0] + 22} y2={tripodTo} />
          <line x1={cam[0]} y1={cam[1] + 12} x2={cam[0]} y2={tripodTo} />
        </g>
      )}
      <CamIcon x={cam[0]} y={cam[1]} angle={ang} roll={roll} />
      {note && (
        <text x={20} y={30} className="dg-note">
          {note}
        </text>
      )}
    </svg>
  );
}

/** Top-down comparison diagram for overhead vs bird's eye vs worm's eye. */
export function ViewpointDiagram({ kind }: { kind: 'overhead' | 'birds' | 'worms' }) {
  if (kind === 'overhead')
    return <AngleDiagram cam={[430, 70]} target={[430, 260]} note="90° — seedha subject ke upar" tripodTo={null} cone={18} />;
  if (kind === 'birds')
    return <AngleDiagram cam={[110, 40]} target={[400, 320]} note="Bahut high — poora area dikhta hai" figureH={70} figureX={400} wideArea tripodTo={null} showEyeLine={false} cone={24} />;
  return <AngleDiagram cam={[300, 330]} target={[430, 190]} note="Ground level — upward look" tripodTo={null} cone={22} />;
}

/** Front silhouette with shot-size crop lines (the "shot size ladder"). */
export function ShotLadder({ highlight }: { highlight: string[] }) {
  const rows: { id: string; label: string; top: number; bottom: number }[] = [
    { id: 'ecu', label: 'ECU', top: 34, bottom: 52 },
    { id: 'cu', label: 'CU', top: 10, bottom: 92 },
    { id: 'mcu', label: 'MCU', top: 4, bottom: 150 },
    { id: 'ms', label: 'MS', top: 0, bottom: 200 },
    { id: 'mws', label: 'MWS', top: -6, bottom: 280 },
    { id: 'wide', label: 'WS', top: -14, bottom: 405 },
  ];
  return (
    <svg className="ladder" viewBox="-130 -40 380 470" role="img" aria-label="Shot size ladder">
      {/* front figure: head top y=0, feet y=390 */}
      <g fill={CREAM} opacity={0.88}>
        <ellipse cx={60} cy={30} rx={21} ry={28} />
        <path d="M40 18 q 2 -22 20 -22 q 20 0 22 22 q -10 -10 -22 -10 q -12 0 -20 10z" fill="#3a2418" />
        <rect x={51} y={56} width={18} height={14} rx={5} />
        <path d="M18 74 q 42 -10 84 0 q 8 4 9 14 l 6 92 q 0 8 -8 8 l -6 0 l -6 -78 l -2 86 l -70 0 l -2 -86 l -6 78 l -6 0 q -8 0 -8 -8 l 6 -92 q 1 -10 9 -14z" />
        <path d="M27 196 l 66 0 l 4 102 l -4 90 l -18 0 l -4 -90 l -6 -60 l -6 60 l -4 90 l -18 0 l -4 -90z" />
        <rect x={24} y={384} width={30} height={8} rx={3} fill="#3a2418" />
        <rect x={66} y={384} width={30} height={8} rx={3} fill="#3a2418" />
        <circle cx={51} cy={36} r={2.4} fill="#24130F" />
        <circle cx={69} cy={36} r={2.4} fill="#24130F" />
      </g>
      {rows.map((r, i) => {
        const on = highlight.includes(r.id);
        const w = 150 + i * 30;
        const x = 60 - w / 2;
        return (
          <g key={r.id} opacity={on ? 1 : 0.28}>
            <rect x={x} y={r.top} width={w} height={r.bottom - r.top} fill="none" stroke={on ? ORANGE : GOLD} strokeWidth={on ? 3 : 1.2} strokeDasharray={on ? undefined : '5 5'} />
            <text x={x - 8} y={r.bottom - 6} textAnchor="end" className={on ? 'ld-on' : 'ld'}>
              {r.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Decorative film strip */
export function FilmStrip({ className = '' }: { className?: string }) {
  return (
    <svg className={`filmstrip ${className}`} viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden>
      <rect width="1200" height="60" fill="#120a08" />
      {Array.from({ length: 40 }).map((_, i) => (
        <g key={i}>
          <rect x={i * 30 + 8} y={6} width={14} height={9} rx={2} fill="#3a2a22" />
          <rect x={i * 30 + 8} y={45} width={14} height={9} rx={2} fill="#3a2a22" />
        </g>
      ))}
    </svg>
  );
}

export function Reel({ className = '' }: { className?: string }) {
  return (
    <svg className={`reel ${className}`} viewBox="0 0 200 200" aria-hidden>
      <circle cx="100" cy="100" r="96" fill="none" stroke={GOLD} strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="100" cy="100" r="80" fill="none" stroke={GOLD} strokeOpacity="0.2" strokeWidth="1" />
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return <circle key={i} cx={100 + Math.cos(a) * 50} cy={100 + Math.sin(a) * 50} r="20" fill="none" stroke={GOLD} strokeOpacity="0.35" strokeWidth="2" />;
      })}
      <circle cx="100" cy="100" r="10" fill={ORANGE} fillOpacity="0.6" />
    </svg>
  );
}
