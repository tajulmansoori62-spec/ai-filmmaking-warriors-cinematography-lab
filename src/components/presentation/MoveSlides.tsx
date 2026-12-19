// CAMERA MOVEMENT section: how each movement works, why filmmakers use it, how similar movements differ.
// Every still is rendered from the 3D Movement Lab (same park, same character, same lens maths),
// and every diagram is drawn live from the same movement functions the lab plays.
import { ArrowRight, Brain, Clapperboard, Eye, Film, Heart, Layers, Sparkles } from 'lucide-react';
import { MOVE_MAP, type MoveId } from '../../data/movements';
import { MOVE_COMPARES, MOVE_INFO, MOVE_ORDER, MOVE_SLIDE0, PERSPECTIVES, SAME_MOVE, type MoveCompare } from '../../data/moveContent';
import { useSim } from '../../state/store';
import { asset } from '../../assetUrl';
import { Still } from './Visuals';
import { Eyebrow, SimButton } from './SlideKit';
import { MoveDiagram, useMoveClock } from './MoveVisuals';

const MV_EYEBROW = 'CAMERA MOVEMENT';
export const MV_COMPARE0 = MOVE_SLIDE0 + MOVE_ORDER.length * 2;

/** still key per movement (photos/move/<key>-a = start, -b = end, ws-<key> = 3D workspace view) */
const KEY: Record<MoveId, string> = {
  'mv-pan': 'pan', 'mv-tilt': 'tilt', 'mv-zoom': 'zoom', 'mv-dolly': 'dolly', 'mv-truck': 'truck', 'mv-pedestal': 'ped',
  'mv-tracking': 'track', 'mv-arc': 'arc', 'mv-dollyzoom': 'vertigo', 'mv-crane': 'crane', 'mv-jib': 'jib', 'mv-drone': 'drone',
};
const WS: Partial<Record<MoveId, string>> = {
  'mv-pan': 'ws-pan', 'mv-tilt': 'ws-pan', 'mv-zoom': 'ws-dolly', 'mv-dolly': 'ws-dolly', 'mv-truck': 'ws-truck', 'mv-pedestal': 'ws-ped',
  'mv-tracking': 'ws-track', 'mv-arc': 'ws-arc', 'mv-dollyzoom': 'ws-dolly', 'mv-crane': 'ws-crane', 'mv-jib': 'ws-jib', 'mv-drone': 'ws-drone',
};
/** what kind of change it is, for the map and recap */
const KIND: Record<MoveId, string> = {
  'mv-pan': 'Rotation · horizontal', 'mv-tilt': 'Rotation · vertical', 'mv-zoom': 'Lens · focal length', 'mv-dolly': 'Travel · aage / peeche',
  'mv-truck': 'Travel · sideways', 'mv-pedestal': 'Travel · upar / neeche', 'mv-tracking': 'Subject ke saath travel', 'mv-arc': 'Subject ke around circle',
  'mv-dollyzoom': 'Dolly + ulta zoom', 'mv-crane': 'Badi arm · badi height', 'mv-jib': 'Chhoti arm · portable', 'mv-drone': 'Hawa mein · free',
};
const GROUPS: { t: string; d: string; ids: MoveId[] }[] = [
  { t: 'ROTATE', d: 'Camera ki jagah same, sirf direction badalti hai', ids: ['mv-pan', 'mv-tilt'] },
  { t: 'LENS', d: 'Camera nahi hilta, lens badalta hai', ids: ['mv-zoom'] },
  { t: 'TRAVEL', d: 'Poora camera physically move karta hai', ids: ['mv-dolly', 'mv-truck', 'mv-pedestal', 'mv-tracking', 'mv-arc'] },
  { t: 'SPECIAL & RIGS', d: 'Combination, arm ya aerial', ids: ['mv-dollyzoom', 'mv-crane', 'mv-jib', 'mv-drone'] },
];
const CONTEXT = ['Context', 'Performance', 'Editing', 'Sound', 'Composition', 'Pacing'];
const CORE = 'A camera movement is not just about moving the camera. It is about controlling what the audience sees, discovers and feels.';

const photo = (n: string) => [`move/${n}`];

function MStill({ n, label, className = '', title, rows }: { n: string; label: string; className?: string; title?: string; rows?: [string, string][] }) {
  return <Still id={`move-${n}`} photos={photo(n)} alt={title ?? label} label={label} className={`mv-still ${className}`} info={{ kicker: MV_EYEBROW, title: title ?? label, rows: rows ?? [['3D Movement Lab', label]] }} />;
}

/** Start → End pair from the lab. */
function StartEnd({ k, from, to, title, className = '' }: { k?: string; from?: string; to?: string; title: string; className?: string }) {
  const a = from ?? `${k}-a`, b = to ?? `${k}-b`;
  return (
    <div className={`mv-se ${className}`}>
      <MStill n={a} label="START" title={`${title} · start frame`} />
      <span className="mv-se-arrow" aria-hidden><ArrowRight size={26} /></span>
      <MStill n={b} label="END" title={`${title} · end frame`} />
    </div>
  );
}

function useGo() {
  return useSim((s) => s.setSlide);
}

/* ------------------------------------------------------------ section intro */
export function MVIntro() {
  const go = useGo();
  return (
    <div className="slide mvintro">
      <div className="mvi-left">
        <Eyebrow>NEW SECTION · {MV_EYEBROW}</Eyebrow>
        <h2 className="title r2">Camera Movement</h2>
        <p className="fri-sub r3">Moving The Camera To Move The Audience</p>
        <p className="fri-def r3">
          Camera Movement ka matlab hai shot ke dauraan camera ka <strong>ghoomna, chalna, uthna ya lens badalna</strong>, taaki audience ko kuch naya dikhe, pata chale ya mehsoos ho.
        </p>
        <blockquote className="mv-core r4">&ldquo;{CORE}&rdquo;</blockquote>
        <div className="mvi-still r5">
          <StartEnd k="crane" title="Crane Up" />
        </div>
      </div>
      <div className="mvi-map r4">
        <span className="fri-k">MOVEMENT MAP · 12 MOVEMENTS</span>
        {GROUPS.map((g) => (
          <div key={g.t} className="mvi-group">
            <div className="mvi-gh">
              <b>{g.t}</b>
              <span>{g.d}</span>
            </div>
            <div className="mvi-chips">
              {g.ids.map((id) => (
                <button key={id} onClick={() => go(MOVE_INFO[id].slide)} title={`Slide ${MOVE_INFO[id].slide + 1}`}>
                  <b>{MOVE_MAP[id].title}</b>
                  <small>{KIND[id]}</small>
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="mvi-tip">Har movement ke 2 slides: <b>How it works</b> (kya badalta hai, kya fixed rehta hai) aur <b>Why filmmakers use it</b> (emotion, story, psychology).</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ psychology */
const P_ICON = { Emotional: <Heart />, Narrative: <Film />, Character: <Eye />, Environmental: <Layers />, Dramatic: <Sparkles /> };

const P_TYPES = [
  { t: 'ROTATE', m: 'Pan · Tilt', d: 'Audience ek jagah khade observer ki tarah nazar ghumati hai: "wahan kya hai?"' },
  { t: 'TRAVEL', m: 'Dolly · Truck · Tracking · Arc', d: 'Audience ko lagta hai woh khud scene ke andar chal rahi hai: paas, door, saath.' },
  { t: 'LENS', m: 'Zoom', d: 'Body nahi chalti, attention khinchti hai: focus ya reveal, thoda artificial feel.' },
  { t: 'RISE & FLY', m: 'Pedestal · Crane · Jib · Drone', d: 'Height badalne se power aur scale badalta hai: duniya badi, insaan chhota.' },
];

export function MVPsych() {
  return (
    <div className="slide mvpsych">
      <header className="s-head">
        <Eyebrow>{MV_EYEBROW} · WHY IT WORKS</Eyebrow>
        <h2 className="title r2">The Psychology Behind Camera Movements</h2>
      </header>
      <p className="mvp-lead r3">
        Camera audience ki aankh hai. Jab camera chalta hai, audience ko lagta hai <strong>woh khud</strong> chal rahi hai, dekh rahi hai, ya kuch discover kar rahi hai. Isliye movement feeling create karti hai.
      </p>
      <div className="mvp-grid">
        {PERSPECTIVES.map((p, i) => (
          <article key={p.k} className={`mvp-card r${i + 3}`}>
            <span className="mvp-ic">{P_ICON[p.k]}</span>
            <h3>{p.k}</h3>
            <p className="q">{p.q}</p>
            <p>{p.d}</p>
          </article>
        ))}
      </div>
      <div className="mvp-types r6">
        {P_TYPES.map((p) => (
          <div key={p.t}>
            <b>{p.t}</b>
            <span>{p.m}</span>
            <p>{p.d}</p>
          </div>
        ))}
      </div>
      <div className="mvp-bottom r7">
        <div className="mvp-rules">
          <span className="fri-k">YAAD RAKHO · YEH FIXED RULES NAHI HAIN</span>
          <p>Har movement ka effect <b>possible</b> hai, guaranteed nahi. Asli feeling in sab par depend karti hai:</p>
          <div className="mvp-ctx">
            {CONTEXT.map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </div>
        <div className="mvp-ex">
          <span className="fri-k">EXAMPLE</span>
          <p>Wahi slow dolly in: sad music ke saath = dard. Thriller music ke saath = darr. Romantic scene mein = pyaar.</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ one movement: HOW */
function MoveHow({ id }: { id: MoveId }) {
  const c = MOVE_INFO[id];
  const d = MOVE_MAP[id];
  const n = MOVE_ORDER.indexOf(id) + 1;
  const t = useMoveClock(Math.min(6, d.duration * 0.75));
  const ws = WS[id];
  return (
    <div className="slide mvhow">
      <header className="mvh-head">
        <Eyebrow>{MV_EYEBROW} · {String(n).padStart(2, '0')} / 12 · HOW IT WORKS</Eyebrow>
        <h2 className="title r2">{c.title}</h2>
        <p className="mvh-tag r2">{c.tagline}</p>
      </header>
      <div className="mvh-body">
        <div className="mvh-left">
          <p className="fri-def r3">{c.what}</p>
          <div className="mv-cf r4">
            <div className="ch">
              <span>WHAT CHANGES</span>
              <p>{c.changes}</p>
            </div>
            <div className="fx">
              <span>WHAT STAYS FIXED</span>
              <p>{c.fixed}</p>
            </div>
          </div>
          <div className="mvh-dirs r5">
            {c.directions.map(([k, v]) => (
              <div key={k}>
                <b>{k}</b>
                <span>{v}</span>
              </div>
            ))}
            <div className="eq">
              <b>Equipment</b>
              <span>{c.equipment}</span>
            </div>
          </div>
          <div className="fri-example r6">
            <span className="fri-k">REAL-LIFE EXAMPLE</span>
            <p>{c.example}</p>
          </div>
          <div className="r7">
            <SimButton preset={id} label={`Movement Lab · ${d.variants.map((v) => v.label).join(' / ')}`} />
          </div>
        </div>
        <div className="mvh-right r4">
          <StartEnd k={KEY[id]} title={`${d.variants[0].label}`} className="mvh-se" />
          <div className="mvh-row">
            <MoveDiagram id={id} t={t} label={`Camera path · ${d.variants[0].label}`} className="mvh-diag" />
            {ws && <MStill n={ws} label="3D workspace · rig & path" className="mvh-ws" title={`${c.title} · 3D workspace`} />}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ one movement: WHY */
function MoveWhy({ id }: { id: MoveId }) {
  const c = MOVE_INFO[id];
  const n = MOVE_ORDER.indexOf(id) + 1;
  return (
    <div className="slide mvwhy">
      <header className="mvw-head">
        <div>
          <Eyebrow>{MV_EYEBROW} · {String(n).padStart(2, '0')} / 12 · {c.title.toUpperCase()}</Eyebrow>
          <h2 className="title r2">Why Do Filmmakers Use This Movement?</h2>
        </div>
        <MStill n={`${KEY[id]}-b`} label={c.title} className="mvw-thumb r3" />
      </header>
      <div className="mvw-grid">
        <article className="mvw-card r3">
          <span className="mvw-l">A</span>
          <h3><Heart size={20} /> Emotional Impact</h3>
          <p>{c.emotion}</p>
        </article>
        <article className="mvw-card r4">
          <span className="mvw-l">B</span>
          <h3><Clapperboard size={20} /> Storytelling Purpose</h3>
          <p>{c.story}</p>
        </article>
        <article className="mvw-card r5">
          <span className="mvw-l">C</span>
          <h3><Brain size={20} /> Audience Psychology</h3>
          <p>{c.psychology}</p>
        </article>
        <article className="mvw-card uses r4">
          <span className="mvw-l">D</span>
          <h3><Film size={20} /> Filmmaking Use Cases</h3>
          <ul>
            {c.uses.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </article>
        <article className="mvw-card persp r5">
          <span className="mvw-l">E</span>
          <h3><Sparkles size={20} /> Creative Perspectives</h3>
          <div className="mvw-ps">
            {c.perspectives.map((p) => (
              <div key={p.k}>
                <b>{p.k}</b>
                <p>{p.t}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
      <p className="mvw-note r6">
        <b>Note:</b> Yeh possible storytelling effects hain, fixed rules nahi. Asli feeling context, performance, editing, sound, composition aur pacing par depend karti hai.
      </p>
    </div>
  );
}

export const MOVE_SLIDES = MOVE_ORDER.flatMap((id) => [
  { title: `${MOVE_INFO[id].title} · How It Works`, render: () => <MoveHow id={id} /> },
  { title: `${MOVE_INFO[id].title} · Why Use It`, render: () => <MoveWhy id={id} /> },
]);

/* ------------------------------------------------------------ comparisons */
function ComparePairButton({ cmp }: { cmp: MoveCompare }) {
  return (
    <SimButton
      preset={cmp.a.move}
      label={`Compare in 3D · ${cmp.title}`}
      onOpen={() => {
        // the lab plays the first movement; then switch it into the comparison (ghost rig / sequence)
        window.setTimeout(() => {
          void import('../../state/moves').then((m) => m.setMovePair(cmp.id));
        }, 350);
      }}
    />
  );
}

function Side({ s, tag, t, fit, tone }: { s: MoveCompare['a']; tag: string; t: number; fit: [MoveId, string][]; tone: 'orange' | 'gold' }) {
  return (
    <article className={`mvc-side ${tone}`}>
      <div className="mvc-st">
        <span className="mvc-tag">{tag}</span>
        <h3>{s.title}</h3>
      </div>
      <StartEnd k={s.photo} title={s.title} className="mvc-se" />
      <MoveDiagram id={s.move} variant={s.variant} t={t} fitWith={fit} tone={tone} className="mvc-diag" h={175} />
      <p className="mvc-how">{s.how}</p>
      <div className="mv-cf sm">
        <div className="ch">
          <span>CHANGES</span>
          <p>{s.changes}</p>
        </div>
        <div className="fx">
          <span>STAYS FIXED</span>
          <p>{s.fixed}</p>
        </div>
      </div>
    </article>
  );
}

function MoveCompareSlide({ cmp, n }: { cmp: MoveCompare; n: number }) {
  const t = useMoveClock(5);
  const sync = cmp.id !== 'track-truck';
  const fitA: [MoveId, string][] = sync ? [[cmp.b.move, cmp.b.variant]] : [];
  const fitB: [MoveId, string][] = sync ? [[cmp.a.move, cmp.a.variant]] : [];
  return (
    <div className={`slide mvcmp ${cmp.extra ? 'has-extra' : ''}`}>
      <header className="mvc-head">
        <Eyebrow>MOVEMENT DIFFERENTIATION · {n} / {MOVE_COMPARES.length}</Eyebrow>
        <h2 className="title r2">{cmp.title}</h2>
        <p className="mvc-hook r3">{cmp.hook}</p>
      </header>
      <div className="mvc-body">
        <Side s={cmp.a} tag="A" t={t} fit={fitA} tone="orange" />
        <Side s={cmp.b} tag="B" t={t} fit={fitB} tone="gold" />
        <aside className="mvc-aside r5">
          {cmp.extra && (
            <div className="mvc-cases">
              <span className="fri-k">3 PRACTICAL CASES</span>
              {cmp.extra.map((e, i) => (
                <div key={e.tag} className="mvc-case">
                  <MoveDiagram id={i === 1 ? 'mv-truck' : 'mv-tracking'} variant={i === 0 ? 'follow' : i === 1 ? 'right' : 'side'} t={t} className="mvc-mini" />
                  <div>
                    <b>{e.tag}</b>
                    <p>{e.t}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mvc-key">
            <span className="fri-k">KEY DIFFERENCE</span>
            <p>{cmp.key}</p>
          </div>
          <div className="mvc-ex">
            <span className="fri-k">REAL-LIFE EXAMPLE</span>
            <p>{cmp.example}</p>
          </div>
          <div className="mvc-rev">
            <span className="fri-k">REVISION</span>
            <p>{cmp.revision}</p>
          </div>
          <ComparePairButton cmp={cmp} />
        </aside>
      </div>
    </div>
  );
}

export const COMPARE_SLIDES = MOVE_COMPARES.map((cmp, i) => ({ title: cmp.title, render: () => <MoveCompareSlide cmp={cmp} n={i + 1} /> }));

/* ------------------------------------------------------------ same movement, different purposes */
export function MVSame() {
  const t = useMoveClock(4.5);
  return (
    <div className="slide mvsame">
      <header className="s-head">
        <Eyebrow>{MV_EYEBROW} · CONTEXT IS EVERYTHING</Eyebrow>
        <h2 className="title r2">One Movement — Different Storytelling Purposes</h2>
      </header>
      <div className="mvs-rows">
        {SAME_MOVE.map((r, i) => (
          <div key={r.move} className={`mvs-row r${i + 3}`}>
            <div className="mvs-move">
              <b>{r.move}</b>
              <MoveDiagram id={r.id} variant={r.variant} t={t} className="mvs-diag" />
            </div>
            <StartEnd from={r.from} to={r.to} title={r.move} className="mvs-se" />
            <div className="mvs-purp">
              <div>
                <span>PURPOSE 1</span>
                <b>{r.a.t}</b>
                <p>{r.a.d}</p>
              </div>
              <div>
                <span>PURPOSE 2</span>
                <b>{r.b.t}</b>
                <p>{r.b.d}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="mvs-foot r6">Movement same, matlab alag. Music, performance, editing aur scene ka context decide karte hain ki audience kya feel karegi.</p>
    </div>
  );
}

/* ------------------------------------------------------------ recap */
export function MVRecap() {
  const go = useGo();
  return (
    <div className="slide mvrecap">
      <header className="s-head">
        <Eyebrow>{MV_EYEBROW} · RECAP</Eyebrow>
        <h2 className="title r2">Camera Movement Recap</h2>
      </header>
      <div className="mvr-grid r3">
        {MOVE_ORDER.map((id) => (
          <button key={id} className="mvr-card" onClick={() => go(MOVE_INFO[id].slide)}>
            <img src={asset(`photos/move/${KEY[id]}-b.jpg`)} alt="" draggable={false} />
            <span>
              <b>{MOVE_MAP[id].title}</b>
              <small>{KIND[id]}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="mvr-bottom r5">
        <div className="mvr-qs">
          <span className="fri-k">MOVEMENT CHUNNE SE PEHLE POOCHHO</span>
          <p>Audience ko kya <b>dikhana</b> hai? Kya <b>discover</b> karwana hai? Kya <b>feel</b> karwana hai?</p>
        </div>
        <blockquote className="mv-core">&ldquo;{CORE}&rdquo;</blockquote>
        <SimButton preset="mv-pan" label="Movement Lab · all 12 movements + comparisons" />
      </div>
    </div>
  );
}
