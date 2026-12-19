// The 74 slides. Headings in English, explanations in Roman Hinglish.
import { useState, type ReactNode } from 'react';
import { Clapperboard, Compass, Eye, Film, Focus, Lightbulb, MoveRight, Sparkles, Target, Video } from 'lucide-react';
import { useSim } from '../../state/store';
import { asset } from '../../assetUrl';
import { AngleDiagram, FilmStrip, Reel, ShotLadder, Still, ViewpointDiagram } from './Visuals';
import { Eyebrow, SimButton } from './SlideKit';
import * as MV from './MoveSlides';

function Def({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="def">
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/* ------------------------------------------------------------------ 01 */
function S01() {
  const next = () => useSim.getState().setSlide(1);
  const open = useSim((s) => s.openSimulation);
  return (
    <div className="slide s01">
      <Still id="hero-studio" alt="Cinema camera in a warm film studio" className="bleed" plain />
      <div className="shade-left" />
      <div className="s01-content">
        <Eyebrow>DAY 02 — CINEMATOGRAPHY LAB</Eyebrow>
        <h1 className="mega r2">
          AI FILMMAKING
          <br />
          <em>WARRIORS</em>
        </h1>
        <p className="tagline r3">Lights. Camera. Action.</p>
        <p className="lead r4">Aaj hum camera ki language seekhenge: kahan se dekhna hai, kitna dikhana hai, aur kyun.</p>
        <div className="row r5">
          <button className="btn btn-primary lg" onClick={next}>
            Begin Session <MoveRight size={18} />
          </button>
          <button className="btn btn-ghost lg" onClick={() => open(null, 0)}>
            <Video size={18} /> Open 3D Lab
          </button>
        </div>
      </div>
      <div className="s01-meta r5">
        <span>MAIN TOPIC</span>
        <strong>Camera Angles, Shot Sizes, Framing, Composition &amp; Movement</strong>
      </div>
      <FilmStrip className="bottom-strip" />
    </div>
  );
}

/* ------------------------------------------------------------------ 02 */
const GOALS = [
  { icon: <Film />, t: 'Understanding Camera Language', d: 'Camera ek storyteller hai. Har position aur frame audience se kuch kehta hai.' },
  { icon: <Compass />, t: 'Learning Different Camera Angles', d: 'Low, High, Eye Level, Overhead, Dutch, Worm\'s Eye aur Bird\'s Eye: sab practically dekhenge.' },
  { icon: <Focus />, t: 'Understanding Shot Sizes & Framing', d: 'Subject kitna bada dikhe, aur frame mein kaun-kaun ho: Single se Crowd Shot tak.' },
  { icon: <Eye />, t: 'Composition & Visual Storytelling', d: 'Rule of Thirds, Breathing Space, Leading Lines, Depth aur Fourth Wall se kahani kehna.' },
  { icon: <Sparkles />, t: 'Camera Movement & Its Psychology', d: 'Pan se Drone tak 12 movements: kya badalta hai, kya fixed rehta hai, aur audience kya feel karti hai.' },
  { icon: <Clapperboard />, t: "Developing a Director's Mindset", d: 'Har shot ke peeche ek purpose hona chahiye. Bina reason ke koi shot nahi.' },
];
function S02() {
  return (
    <div className="slide s02">
      <Reel className="bg-reel" />
      <div className="s02-left">
        <Eyebrow>SESSION ROADMAP</Eyebrow>
        <h2 className="title r2">
          Today&apos;s
          <br />
          Learning Goals
        </h2>
        <p className="lead r3">Session ke end tak aap kisi bhi scene ko dekh kar bata paoge ki camera kahan hai, frame kitna tight hai, aur director ne yeh choice kyun ki.</p>
      </div>
      <ol className="goals">
        {GOALS.map((g, i) => (
          <li key={g.t} className={`r${i + 2}`}>
            <span className="goal-num">0{i + 1}</span>
            <span className="goal-icon">{g.icon}</span>
            <div>
              <h4>{g.t}</h4>
              <p>{g.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ 03 */
function S03() {
  return (
    <div className="slide s03">
      <header className="s-head">
        <Eyebrow>THE BASICS</Eyebrow>
        <h2 className="title r2">Understanding Camera Language</h2>
      </header>
      <div className="s03-cards">
        <article className="card r3">
          <span className="card-no">A</span>
          <h3>Camera Angle</h3>
          <p>Camera kis position se subject ko dekh raha hai.</p>
        </article>
        <article className="card r4">
          <span className="card-no">B</span>
          <h3>Shot Size</h3>
          <p>Frame mein subject kitna bada ya chhota dikh raha hai.</p>
        </article>
        <article className="card r5">
          <span className="card-no">C</span>
          <h3>Purpose</h3>
          <p>Director kisi particular shot ya angle ka use kyun karta hai.</p>
        </article>
      </div>
      <div className="s03-strip r5">
        <Still id="low-angle" alt="Low Angle" label="Neeche se: powerful" info={{ kicker: 'CAMERA LANGUAGE', title: 'Low Angle', rows: [['Neeche se', 'Camera subject ke neeche se upar dekhta hai, isliye subject powerful lagta hai.']] }} />
        <Still id="eye-level" alt="Eye Level" label="Barabar se: neutral" info={{ kicker: 'CAMERA LANGUAGE', title: 'Eye Level', rows: [['Barabar se', 'Camera aankhon ke level par hai, isliye feeling natural aur neutral rehti hai.']] }} />
        <Still id="high-angle" alt="High Angle" label="Upar se: vulnerable" info={{ kicker: 'CAMERA LANGUAGE', title: 'High Angle', rows: [['Upar se', 'Camera upar se neeche dekhta hai, isliye subject chhota aur kamzor lagta hai.']] }} />
      </div>
      <p className="s03-note r6">
        <Eye size={22} /> Camera ki position badli, aur audience ki feeling badal gayi.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ two-up layout (slides 4–7, 9–12) */
type Item = {
  id: string;
  t: string;
  abbr?: string;
  kicker?: string;
  d: string;
  p: string;
  e: string;
  /** No matching 3D preset (e.g. OTS needs a second actor). */
  noSim?: boolean;
};

function TwoUp({ eyebrow, title, a, b, ladder, vs }: { eyebrow: string; title: string; a: Item; b: Item; ladder?: boolean; vs?: boolean }) {
  const block = (s: Item, r: string) => (
    <article className={`two-item ${r}`}>
      <Still
        id={s.id}
        alt={s.t}
        label={s.abbr ? `${s.t} (${s.abbr})` : s.t}
        className="two-img"
        info={{ kicker: eyebrow, title: s.abbr ? `${s.t} (${s.abbr})` : s.t, rows: [['Definition', s.d], ['Purpose', s.p], ['Example', s.e]] }}
      />
      <div className="two-head">
        <div>
          {s.kicker && <div className="two-kicker">{s.kicker}</div>}
          <h3>
            {s.t} {s.abbr && <span className="abbr">({s.abbr})</span>}
          </h3>
        </div>
        {!s.noSim && <SimButton preset={s.id} label={s.t} />}
      </div>
      <dl className="defs">
        <Def term="Definition">{s.d}</Def>
        <Def term="Purpose">{s.p}</Def>
        <Def term="Example">{s.e}</Def>
      </dl>
    </article>
  );
  return (
    <div className="slide two">
      <header className="two-top">
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="title r2">{title}</h2>
        </div>
        {ladder && (
          <div className="ladder-wrap r3">
            <ShotLadder highlight={[a.id, b.id]} />
          </div>
        )}
      </header>
      <div className={`two-grid ${vs ? 'vs' : ''}`}>
        {block(a, 'r3')}
        {vs && <div className="two-vs r4"><span>VS</span></div>}
        {block(b, 'r4')}
      </div>
    </div>
  );
}

function S04() {
  return (
    <TwoUp
      vs
      eyebrow="CAMERA ANGLES · POWER & VULNERABILITY"
      title="Low Angle & High Angle"
      a={{ id: 'low-angle', t: 'Low Angle', kicker: 'CAMERA ANGLE · 01', d: 'Jab camera subject ke neeche se upar ki taraf shoot karta hai.', p: 'Character ko powerful, dominant aur important dikhane ke liye use hota hai.', e: 'Ek hero ka powerful entry shot.' }}
      b={{ id: 'high-angle', t: 'High Angle', kicker: 'CAMERA ANGLE · 02', d: 'Jab camera subject ke upar se neeche ki taraf shoot karta hai.', p: 'Character ko weak, vulnerable ya small feel karane ke liye use hota hai.', e: 'Ek character jo difficult situation mein akela khada hai.' }}
    />
  );
}

function S05() {
  return (
    <TwoUp
      eyebrow="CAMERA ANGLES · NATURAL PERSPECTIVE"
      title="Eye Level & Over the Shoulder"
      a={{ id: 'eye-level', t: 'Eye Level', d: 'Camera subject ki aankhon ke level par hota hai.', p: 'Natural, neutral aur realistic perspective create karta hai.', e: 'Normal conversation between two characters.' }}
      b={{ id: 'ots', t: 'Over the Shoulder', abbr: 'OTS', d: 'Camera ek character ke kandhe ke peeche se doosre character ko dikhata hai. Foreground mein kandha aur sir ka hissa dikhta hai.', p: 'Do characters ke beech connection, conversation aur unki position ka sense dena.', e: 'Do characters ke beech dialogue ya bahas wala scene.' }}
    />
  );
}

function S06() {
  return (
    <TwoUp
      eyebrow="CAMERA ANGLES · TOP-DOWN & TILTED"
      title="Overhead Shot & Dutch Angle"
      a={{ id: 'overhead', t: 'Overhead Shot', d: 'Camera subject ke bilkul upar se, approximately 90-degree downward direction mein shoot karta hai.', p: 'Subject aur surrounding space ko top-down perspective mein dikhana.', e: 'Table par rakhi objects ka direct top view.' }}
      b={{ id: 'dutch-angle', t: 'Dutch Angle', d: 'Camera ko horizontal axis par intentionally tilt kiya jata hai.', p: 'Uneasiness, confusion, tension aur psychological instability show karna.', e: 'Suspense ya thriller scene.' }}
    />
  );
}

function S07() {
  return (
    <TwoUp
      eyebrow="CAMERA ANGLES · EXTREME PERSPECTIVES"
      title="Worm's Eye View & Bird's Eye View"
      a={{ id: 'worms-eye', t: "Worm's Eye View", d: 'Camera ground ke bahut paas se subject ki taraf upward direction mein shoot karta hai.', p: 'Subject ko massive, powerful aur visually dominant dikhana.', e: 'Building ya hero ka extreme ground-level perspective.' }}
      b={{ id: 'birds-eye', t: "Bird's Eye View", d: 'Camera bahut high position se ek large area ko aerial perspective mein capture karta hai.', p: 'Location, geography aur overall environment establish karna.', e: 'City, stadium ya large landscape ka aerial view.' }}
    />
  );
}

/* ------------------------------------------------------------------ 08 */
function S08() {
  const cols = [
    { k: 'overhead' as const, t: 'Overhead', d: 'Directly subject ke upar se approximately 90-degree downward view.', p: 'overhead', key: 'SEEDHA UPAR · 90°' },
    { k: 'birds' as const, t: "Bird's Eye", d: 'High aerial perspective jahan ek large area aur environment visible hota hai.', p: 'birds-eye', key: 'BAHUT UPAR · BADA AREA' },
    { k: 'worms' as const, t: "Worm's Eye", d: 'Ground-level se upward-looking extreme perspective.', p: 'worms-eye', key: 'ZAMEEN SE · UPAR KI TARAF' },
  ];
  return (
    <div className="slide s08">
      <header className="s-head">
        <Eyebrow>IMPORTANT ANGLE DIFFERENTIATION</Eyebrow>
        <h2 className="title r2">Overhead vs Bird&apos;s Eye vs Worm&apos;s Eye</h2>
      </header>
      <div className="s08-cols">
        {cols.map((c, i) => (
          <article key={c.k} className={`s08-col r${i + 3}`}>
            <div className="s08-top">
              <span className="s08-key">{c.key}</span>
              <div className="s08-diag">
                <ViewpointDiagram kind={c.k} />
              </div>
            </div>
            <Still id={c.p} alt={c.t} className="s08-img" info={{ kicker: c.key, title: c.t, rows: [['Definition', c.d]] }} />
            <h3>{c.t}</h3>
            <p>{c.d}</p>
            <SimButton preset={c.p} label={c.t} />
          </article>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ shot size pairs */
function S09() {
  return (
    <TwoUp
      ladder
      eyebrow="SHOT SIZES · 01"
      title="Extreme Wide Shot & Wide Shot"
      a={{ id: 'ews', t: 'Extreme Wide Shot', abbr: 'EWS', d: 'Subject frame mein bahut chhota hota hai aur environment dominate karta hai.', p: 'Location aur scale establish karna.', e: 'Ek character ek massive desert mein akela khada hai.' }}
      b={{ id: 'wide', t: 'Wide Shot', abbr: 'WS', d: 'Subject ka full body aur uske aas-paas ka environment visible hota hai. Ise Long Shot bhi kehte hain.', p: 'Character ki body language aur surroundings show karna.', e: 'Ek character room mein enter karta hai.' }}
    />
  );
}
function S10() {
  return (
    <TwoUp
      ladder
      eyebrow="SHOT SIZES · 02"
      title="Medium Wide Shot & Medium Shot"
      a={{ id: 'mws', t: 'Medium Wide Shot', abbr: 'MWS', d: 'Subject approximately knees ya thighs se upar tak visible hota hai.', p: 'Body language aur expressions dono capture karna.', e: 'Walking conversation between two characters.' }}
      b={{ id: 'ms', t: 'Medium Shot', abbr: 'MS', d: 'Subject generally waist se upar tak visible hota hai.', p: 'Dialogue aur natural character interaction show karna.', e: 'Two people having a conversation.' }}
    />
  );
}
function S11() {
  return (
    <TwoUp
      ladder
      eyebrow="SHOT SIZES · 03"
      title="Medium Close-Up & Close-Up"
      a={{ id: 'mcu', t: 'Medium Close-Up', abbr: 'MCU', d: 'Subject generally chest ya shoulders se upar tak visible hota hai.', p: 'Facial expressions aur upper-body reactions capture karna.', e: 'Emotional dialogue scene.' }}
      b={{ id: 'cu', t: 'Close-Up', abbr: 'CU', d: 'Subject ka face ya important object frame mein prominently visible hota hai.', p: 'Emotion, reaction aur important details highlight karna.', e: 'Character ke face par emotional reaction.' }}
    />
  );
}
function S12() {
  return (
    <TwoUp
      ladder
      eyebrow="SHOT SIZES · 04"
      title="Extreme Close-Up & Insert Shot"
      a={{ id: 'ecu', t: 'Extreme Close-Up', abbr: 'ECU', d: 'Face ya object ka ek extremely small detail frame mein capture hota hai.', p: 'Intense emotion ya critical detail highlight karna.', e: 'Aankhon mein aansu ya finger ka trigger par move karna.' }}
      b={{ id: 'insert', t: 'Insert Shot', abbr: 'INSERT', d: 'Story ke liye important kisi specific object ya detail ka focused shot.', p: 'Audience ko important information dena.', e: 'Phone screen par message, letter, watch ya key.' }}
    />
  );
}


/* ------------------------------------------------------- 13–20: camera framing */
const FR_EYEBROW = 'CAMERA FRAMING';

function SFrIntro() {
  const panels = [
    { id: 'fr-single', n: '1', t: 'Ek insaan' },
    { id: 'two-shot', n: '2', t: 'Do log' },
    { id: 'three-shot', n: '3', t: 'Teen log' },
    { id: 'crowd-shot', n: 'GROUP', t: 'Poora group / bheed' },
  ];
  return (
    <div className="slide frintro">
      <div className="fri-left">
        <Eyebrow>NEW SECTION · CAMERA FRAMING</Eyebrow>
        <h2 className="title r2">Understanding Camera Framing</h2>
        <p className="fri-sub r3">Who Is Inside The Frame, And How?</p>
        <p className="fri-def r3">
          Camera Framing ka matlab hai camera ke frame ke andar <strong>logon aur objects ko kis tarah arrange</strong> karna.
        </p>
        <p className="fri-def2 r4">Hum decide karte hain: frame mein kaun dikhega, kitne log dikhenge, aur woh kis position mein honge.</p>
        <div className="fri-example r5">
          <span className="fri-k">REAL-LIFE EXAMPLE</span>
          <p>
            Socho tum apne 3 friends ke saath photo le rahe ho. Kabhi sirf apni photo, kabhi 2 friends ke saath, aur kabhi poore group ke saath.
            Har baar tum decide karte ho ki photo mein kaun aayega. <strong>Isi decision ko Camera Framing kehte hain.</strong>
          </p>
        </div>
        <div className="r6">
          <SimButton preset="fr-single" label="Camera Framing Lab" />
        </div>
      </div>
      <div className="fri-grid r3">
        {panels.map((p) => (
          <div key={p.id} className="fri-cell">
            <Still id={p.id} alt={p.t} label={p.t} className="fri-img" info={{ kicker: FR_EYEBROW, title: p.t, rows: [['Frame mein', p.t]] }} />
            <span className="fri-badge">{p.n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SFrDiff() {
  const cols = [
    { id: 'low-angle', t: 'Camera Angle', q: 'From where are we seeing?', h: 'Camera kahan rakha hai: neeche, upar ya barabar.', e: 'Low Angle' },
    { id: 'cu', t: 'Shot Size', q: 'How much of the subject are we seeing?', h: 'Subject frame mein kitna bada ya chhota dikh raha hai.', e: 'Close-Up' },
    { id: 'three-shot', t: 'Camera Framing', q: 'Who is inside the frame, and how are they arranged?', h: 'Frame mein kaun-kaun hai aur unki position kya hai.', e: 'Three Shot' },
  ];
  return (
    <div className="slide frdiff">
      <header className="s-head">
        <Eyebrow>DON&apos;T CONFUSE THEM</Eyebrow>
        <h2 className="title r2">Angle vs Shot Size vs Framing</h2>
      </header>
      <div className="frd-cols">
        {cols.map((c, i) => (
          <article key={c.t} className={`frd-col r${i + 3}`}>
            <Still id={c.id} alt={c.e} label={`Example: ${c.e}`} className="frd-img" info={{ kicker: c.t.toUpperCase(), title: c.e, rows: [['Question', c.q], ['Simple', c.h]] }} />
            <h3>{c.t}</h3>
            <p className="q">{c.q}</p>
            <p className="h">{c.h}</p>
          </article>
        ))}
      </div>
      <div className="frm-take r6">
        <span className="frm-take-k">YAAD RAKHO</span>
        <div>
          <strong>Wide Shot ek Shot Size hai. Two Shot ek Camera Framing hai.</strong>
          <p>Shot Size batata hai &quot;kitna dikh raha hai&quot;; Framing batata hai &quot;kaun-kaun dikh raha hai&quot;. Dono alag sawaal hain.</p>
        </div>
      </div>
    </div>
  );
}

type FrItem = { id: string; t: string; abbr?: string; count: string; d: string; u: string; f: string; r: string; photoLabels?: string[] };

function FrTwoUp({ title, a, b }: { title: string; a: FrItem; b: FrItem }) {
  const block = (s: FrItem, r: string) => (
    <article className={`two-item ${r}`}>
      <Still
        id={s.id}
        alt={s.t}
        label={`${s.t} · 3D Framing Lab`}
        labels={s.photoLabels}
        className="two-img"
        info={{ kicker: FR_EYEBROW, title: s.abbr ? `${s.t} (${s.abbr})` : s.t, rows: [['What It Shows', s.d], ['When To Use', s.u], ['Feeling', s.f], ['Real Life', s.r]] }}
      />
      <div className="two-head">
        <div>
          <div className="two-kicker">{s.count}</div>
          <h3>
            {s.t} {s.abbr && <span className="abbr">({s.abbr})</span>}
          </h3>
        </div>
        <SimButton preset={s.id} label={s.t} />
      </div>
      <dl className="defs">
        <Def term="What It Shows">{s.d}</Def>
        <Def term="When To Use">{s.u}</Def>
        <Def term="Feeling">{s.f}</Def>
        <Def term="Real Life">{s.r}</Def>
      </dl>
    </article>
  );
  return (
    <div className="slide two frx">
      <header className="two-top">
        <div>
          <Eyebrow>{FR_EYEBROW} · WHO IS IN THE FRAME?</Eyebrow>
          <h2 className="title r2">{title}</h2>
        </div>
      </header>
      <div className="two-grid vs">
        {block(a, 'r3')}
        <div className="two-vs r4"><span>VS</span></div>
        {block(b, 'r4')}
      </div>
    </div>
  );
}

function SFrSingleTwo() {
  return (
    <FrTwoUp
      title="Single Shot & Two Shot"
      a={{ id: 'fr-single', t: 'Single Shot', count: 'FRAME MEIN · 1 CHARACTER', d: 'Frame mein sirf ek character hota hai.', u: 'Character introduction, dialogue, reaction aur emotional moments.', f: 'Individual focus, isolation ya importance.', r: 'Teacher class mein sirf ek student ki photo lete hain. Photo mein sirf wahi student hai.' }}
      b={{ id: 'two-shot', t: 'Two Shot', abbr: 'Double Shot', count: 'FRAME MEIN · 2 CHARACTERS', d: 'Do characters ek hi frame mein hote hain.', u: 'Conversations, relationships aur arguments.', f: 'Connection, conflict aur interaction.', r: 'Tum apne best friend ke saath selfie lete ho aur dono ek hi photo mein dikhte ho.' }}
    />
  );
}

function SFrThreeFour() {
  return (
    <FrTwoUp
      title="Three Shot & Four Shot"
      a={{ id: 'three-shot', t: 'Three Shot', abbr: 'Triple Shot', count: 'FRAME MEIN · 3 CHARACTERS', d: 'Teen characters ek frame mein hote hain.', u: 'Group conversations, family scenes aur team interactions.', f: 'Group dynamics aur relationships.', r: 'Tum aur tumhare do friends ek saath school photo khinchwate ho.' }}
      b={{ id: 'four-shot', t: 'Four Shot', count: 'FRAME MEIN · 4 CHARACTERS', d: 'Chaar characters ek frame mein hote hain.', u: 'Small group interactions, family moments aur teamwork.', f: 'Unity aur group connection.', r: 'Mummy, papa aur do bachche ek saath family photo khinchwate hain.' }}
    />
  );
}

function SFrFiveCrowd() {
  return (
    <FrTwoUp
      title="Five Shot & Crowd Shot"
      a={{ id: 'five-shot', t: 'Five Shot', count: 'FRAME MEIN · 5 CHARACTERS', d: 'Paanch characters ek frame mein hote hain.', u: 'Team meetings, group scenes aur family interactions.', f: 'Collective interaction aur teamwork.', r: 'Tumhare school ke paanch friends ek saath group photo lete hain.' }}
      b={{ id: 'crowd-shot', t: 'Crowd Shot', count: 'FRAME MEIN · BAHUT SAARE LOG', d: 'Bahut saare log ek hi frame mein dikhte hain.', u: 'Public gatherings, celebrations, rallies aur bade events.', f: 'Scale, energy, chaos ya public atmosphere.', r: 'School assembly mein saare students ground mein khade hain aur camera sabko dikhata hai.' }}
    />
  );
}

function SFrPovOts() {
  return (
    <FrTwoUp
      title="POV Shot & Over The Shoulder"
      a={{ id: 'pov-shot', t: 'POV Shot', abbr: 'Point of View', count: 'CAMERA = CHARACTER KI AANKHEIN', d: 'Audience wahi dekhti hai jo character apni aankhon se dekh raha hai.', u: 'Horror, suspense, discovery aur first-person storytelling.', f: 'Immersion, curiosity aur tension.', r: 'Tum corridor mein chal rahe ho; audience ko bhi wahi dikhta hai jo tum dekh rahe ho.' }}
      b={{ id: 'fr-ots', t: 'Over The Shoulder', abbr: 'OTS', count: 'FOREGROUND MEIN KANDHA + SIR', d: 'Ek character ka shoulder ya head foreground mein, doosra character focus mein.', u: 'Conversations, interviews aur confrontations.', f: 'Involvement, perspective aur connection.', r: 'Friend se baat karte waqt camera tumhare kandhe ke peeche se doosre friend ko dikhata hai.', photoLabels: ['OTS · 3D Framing Lab', 'OTS · Film example', 'OTS · Film example'] }}
    />
  );
}

function SFrDirtyClean() {
  return (
    <FrTwoUp
      title="Dirty Single & Clean Single"
      a={{ id: 'dirty-single', t: 'Dirty Single', count: 'FOCUS 1 PAR · CORNER MEIN THODA KANDHA', d: 'Ek main character focus mein, doosre character ka thoda sa part foreground mein.', u: 'Dialogue scenes, tension aur emotional conversations.', f: 'Depth, relationship aur perspective.', r: 'Camera tumhara chehra dikhata hai, aur friend ka kandha frame ke corner mein thoda sa dikhta hai.', photoLabels: ['Dirty Single · 3D Framing Lab', 'Dirty Single · Restaurant set'] }}
      b={{ id: 'fr-clean-single', t: 'Clean Single', count: 'SIRF 1 CHARACTER · KOI RUKAWAT NAHI', d: 'Ek character saaf dikhta hai, foreground mein kisi doosre character ke bina.', u: 'Solo dialogue, reactions aur emotional moments.', f: 'Clear focus, isolation aur attention.', r: 'Teacher ek student se baat kar rahe hain aur camera sirf us student ko clearly dikhata hai.', photoLabels: ['Clean Single · 3D Framing Lab', 'Clean Single · Film example', 'Clean Single · Restaurant set'] }}
    />
  );
}

function SFrRecap() {
  const set = [
    { id: 'fr-single', t: 'Single', c: '1 character' },
    { id: 'two-shot', t: 'Two Shot', c: '2 characters' },
    { id: 'three-shot', t: 'Three Shot', c: '3 characters' },
    { id: 'crowd-shot', t: 'Crowd Shot', c: 'Bahut saare log' },
    { id: 'fr-ots', t: 'OTS', c: 'Kandha foreground mein' },
    { id: 'dirty-single', t: 'Dirty Single', c: 'Corner mein thoda kandha' },
    { id: 'fr-clean-single', t: 'Clean Single', c: 'Koi rukawat nahi' },
  ];
  return (
    <div className="slide frrecap">
      <header className="s-head">
        <Eyebrow>CAMERA FRAMING RECAP · SAME SCENE, DIFFERENT FRAMING</Eyebrow>
        <h2 className="title r2">Camera Framing Recap</h2>
      </header>
      <div className="frr-grid r3">
        {set.map((s) => (
          <Still key={s.id} id={s.id} alt={s.t} label={`${s.t} · ${s.c}`} className="frr-img" photos={[`${s.id}-1`]} info={{ kicker: 'SAME SCENE, DIFFERENT FRAMING', title: s.t, rows: [['Frame mein', s.c]] }} />
        ))}
        <div className="frr-note">
          <p>Scene same ho sakta hai, lekin framing change karne se audience ka attention aur characters ke beech ka relationship alag feel hota hai.</p>
          <SimButton preset="two-shot" label="Compare in 3D Lab" />
        </div>
      </div>
      <p className="frr-list r5">
        <span>Single</span> · <span>Two</span> · <span>Three</span> · <span>Four</span> · <span>Five</span> · <span>Crowd</span> · <span>POV</span> · <span>OTS</span> · <span>Dirty Single</span> · <span>Clean Single</span>
      </p>
    </div>
  );
}


/* ================================================================== COMPOSITION & VISUAL STORYTELLING */
const CP_EYEBROW = 'COMPOSITION & VISUAL STORYTELLING';
const cimg = (n: string) => [`comp/${n}`];

/** A still rendered from the Composition Lab (same park, same Meera, same camera). */
function CStill({ n, label, className = '', title, rows }: { n: string; label: string; className?: string; title?: string; rows?: [string, string][] }) {
  return <Still id={`comp-${n}`} photos={cimg(n)} alt={title ?? label} label={label} className={`cp-still ${className}`} info={{ kicker: CP_EYEBROW, title: title ?? label, rows: rows ?? [['3D Composition Lab', label]] }} />;
}

function SCIntro() {
  const panels = [
    { n: 'basics-poor', t: 'Poor', d: 'Subject edge par kata hua, horizon tedha, sab bikhra hua.' },
    { n: 'basics-balanced', t: 'Balanced', d: 'Subject saaf, frame seedha, aankh ko aaram.' },
    { n: 'basics-cinematic', t: 'Cinematic', d: 'Close, soft background, foreground leaves: kahani jaisa.' },
  ];
  return (
    <div className="slide cpintro">
      <div className="cpi-left">
        <Eyebrow>NEW SECTION · {CP_EYEBROW}</Eyebrow>
        <h2 className="title r2">Introduction to Composition</h2>
        <p className="fri-sub r3">How To Arrange Visual Elements To Tell A Story</p>
        <p className="fri-def r3">
          Composition ka matlab hai frame ke andar <strong>character, objects, background aur khaali jagah</strong> ko is tarah arrange karna, jisse scene dekhne mein balanced, meaningful aur interesting lage.
        </p>
        <div className="fri-example r4">
          <span className="fri-k">REAL-LIFE EXAMPLE</span>
          <p>
            Socho tum apne room mein ek photo le rahe ho. Tum apne friend ko kahan khada karoge? Table kahan dikhegi? Window aur background mein kya nazar aayega?{' '}
            <strong>In sab cheezon ko sochkar arrange karna hi Composition hai.</strong>
          </p>
        </div>
        <div className="r5">
          <SimButton preset="comp-basics" label="Composition Lab · Poor / Balanced / Cinematic" />
        </div>
      </div>
      <div className="cpi-grid r3">
        {panels.map((p, i) => (
          <div key={p.n} className="cpi-cell">
            <CStill n={p.n} label={`${p.t} Composition`} className="cpi-img" rows={[['Kya hua', p.d]]} />
            <span className="fri-badge">{i + 1}</span>
          </div>
        ))}
        <div className="cpi-note">
          <span className="fri-k">SAME SCENE · 3 ARRANGEMENTS</span>
          <p>Wahi park, wahi Meera, wahi camera. Sirf arrangement badla, aur scene ki feeling poori badal gayi.</p>
        </div>
      </div>
    </div>
  );
}

function SCFramingVs() {
  const ex = [
    { k: 'SAME SUBJECT · DIFFERENT SHOT SIZE', a: ['basics-size-wide', 'Wide'], b: ['basics-size-close', 'Close'], h: 'Meera wahi hai, sirf kitna dikh raha hai woh badla. Ye Framing (Shot Size) ka farq hai.' },
    { k: 'SAME SHOT SIZE · DIFFERENT PLACEMENT', a: ['basics-place-left', 'Left'], b: ['basics-place-right', 'Right'], h: 'Shot size same, par Meera left ya right. Ye Composition ka farq hai.' },
    { k: 'SAME SUBJECT & PLACEMENT · DIFFERENT BACKGROUND', a: ['basics-bg-busy', 'Busy'], b: ['basics-bg-clean', 'Clean'], h: 'Meera ki jagah same, par peeche kya dikh raha hai woh arrange kiya. Ye bhi Composition hai.' },
  ];
  return (
    <div className="slide cpvs">
      <header className="s-head">
        <Eyebrow>{CP_EYEBROW} · DON&apos;T CONFUSE THEM</Eyebrow>
        <h2 className="title r2">Framing vs Composition</h2>
      </header>
      <div className="cpvs-defs r3">
        <div className="cpvs-def">
          <h3>Framing</h3>
          <p>Framing decide karti hai ki camera ke frame mein kya-kya visible hoga.</p>
        </div>
        <div className="cpvs-def on">
          <h3>Composition</h3>
          <p>Composition decide karti hai ki frame ke andar visible characters aur objects kis position mein arrange honge.</p>
        </div>
        <div className="cpvs-ex">
          <span className="fri-k">SIMPLE EXAMPLE</span>
          <p>Ek photo mein tum apne friend ko dikha rahe ho. Ye Framing hai. Lekin friend ko left, center ya right side mein rakhna Composition hai.</p>
        </div>
      </div>
      <div className="cpvs-cols">
        {ex.map((e, i) => (
          <article key={e.k} className={`cpvs-col r${i + 4}`}>
            <span className="cpvs-k">{e.k}</span>
            <div className="cpvs-pair">
              <CStill n={e.a[0]} label={e.a[1]} className="cpvs-img" title={`${e.k}: ${e.a[1]}`} rows={[['Lesson', e.h]]} />
              <CStill n={e.b[0]} label={e.b[1]} className="cpvs-img" title={`${e.k}: ${e.b[1]}`} rows={[['Lesson', e.h]]} />
            </div>
            <p>{e.h}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function SCThirds() {
  const small = [
    { n: 'thirds-right', t: 'Subject · right intersection' },
    { n: 'thirds-horizon-upper', t: 'Horizon · upper third' },
    { n: 'thirds-horizon-lower', t: 'Horizon · lower third' },
  ];
  return (
    <div className="slide cpthirds">
      <div className="cpt-left">
        <Eyebrow>{CP_EYEBROW} · TECHNIQUE 01</Eyebrow>
        <h2 className="title r2">Rule of Thirds</h2>
        <p className="fri-def r3">
          Rule of Thirds ek composition technique hai jisme frame ko <strong>9 equal parts</strong> mein divide karte hain. Important subject ko grid ki lines ya unke <strong>intersection points</strong> ke paas rakhte hain.
        </p>
        <div className="fri-example r4">
          <span className="fri-k">REAL-LIFE EXAMPLE</span>
          <p>Socho tum sunset ki photo le rahe ho. Agar horizon ko bilkul center mein rakhne ke bajay upper ya lower line par rakhte ho, toh photo zyada balanced feel ho sakti hai.</p>
        </div>
        <ul className="cpt-list r5">
          <li><b>3x3 grid</b> · 2 vertical + 2 horizontal guide lines</li>
          <li><b>4 intersection points</b> · orange dot = subject ki aankh wahan hai</li>
          <li><b>Horizon</b> · upper ya lower third par, center mein nahi</li>
        </ul>
        <div className="r6">
          <SimButton preset="comp-thirds" label="Rule of Thirds Lab · grid ON / OFF, subject move" />
        </div>
      </div>
      <div className="cpt-right r3">
        <CStill n="thirds-left" label="Subject · left intersection (aankh grid point par)" className="cpt-big" />
        <div className="cpt-row">
          {small.map((s) => (
            <CStill key={s.n} n={s.n} label={s.t} className="cpt-small" />
          ))}
        </div>
      </div>
    </div>
  );
}

function SCCenter() {
  const cols = [
    { n: 'center-center', t: 'Center Composition', d: 'Jab subject ko frame ke bilkul center mein rakhte hain, toh audience ka attention directly us par jaata hai.', feel: ['Stability', 'Symmetry', 'Power', 'Direct attention'] },
    { n: 'center-off', t: 'Off-Center Composition', d: 'Jab subject ko center se thoda left ya right rakhte hain, toh frame mein extra visual space create hota hai.', feel: ['Natural look', 'Visual balance', 'Environment ka importance', 'Storytelling space'] },
  ];
  return (
    <div className="slide cpcenter">
      <header className="s-head">
        <Eyebrow>{CP_EYEBROW} · TECHNIQUE 02</Eyebrow>
        <h2 className="title r2">Center vs Off-Center Composition</h2>
      </header>
      <div className="cpc-cols">
        {cols.map((c, i) => (
          <article key={c.n} className={`cpc-col r${i + 3}`}>
            <CStill n={c.n} label={`${c.t} · same character, camera, park`} className="cpc-img" title={c.t} rows={[['Definition', c.d], ['Feel', c.feel.join(', ')]]} />
            <h3>{c.t}</h3>
            <p>{c.d}</p>
            <div className="cpc-feel">
              <span className="fri-k">FEEL</span>
              {c.feel.map((f) => (
                <span key={f} className="cp-chip">{f}</span>
              ))}
            </div>
          </article>
        ))}
      </div>
      <div className="frm-take r5">
        <span className="frm-take-k">REAL-LIFE EXAMPLE</span>
        <div>
          <p>School photo mein jab tum bilkul beech mein khade hote ho, toh <b>Center Composition</b> hoti hai. Jab tum left side khade hote ho aur right side mein school ka playground dikhta hai, toh <b>Off-Center Composition</b> hoti hai.</p>
        </div>
        <SimButton preset="comp-center" label="Center / Off-Center switch" />
      </div>
    </div>
  );
}

function SCBreathing() {
  const set = [
    { n: 'breathing-head-little', t: 'Too Little', d: 'Sir frame ke top se takra raha hai: cramped.' },
    { n: 'breathing-head-good', t: 'Good', d: 'Sir ke upar thodi si jagah: natural.' },
    { n: 'breathing-head-much', t: 'Too Much', d: 'Upar bahut khaali jagah: character chhota aur girta hua.' },
  ];
  return (
    <div className="slide cpbreath">
      <div className="cpb-top">
        <div>
          <Eyebrow>{CP_EYEBROW} · TECHNIQUE 03</Eyebrow>
          <h2 className="title r2">Understanding Breathing Space</h2>
          <p className="fri-def r3">
            Character ya object ke aas-paas jo khaali jagah hoti hai, use <strong>Breathing Space</strong> kehte hain. Ye space scene ko comfortable ya uncomfortable feel kara sakti hai.
          </p>
        </div>
        <div className="fri-example r4">
          <span className="fri-k">REAL-LIFE EXAMPLE</span>
          <p>Socho tum apne friend ki photo le rahe ho. Agar uske sir ke bilkul upar photo cut ho rahi hai, toh photo uncomfortable lag sakti hai. Agar proper space hai, toh photo natural lagti hai.</p>
        </div>
      </div>
      <div className="cpb-row r5">
        {set.map((s) => (
          <figure key={s.n} className={`cpb-cell ${s.t === 'Good' ? 'good' : ''}`}>
            <CStill n={s.n} label={`Headroom · ${s.t}`} className="cpb-img" rows={[['Headroom', s.d]]} />
            <figcaption>
              <b>{s.t}</b> {s.d}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="cpb-foot r6">
        <p>Orange guide lines aur % reading Composition Lab ke live camera se aate hain. Lab mein More / Less Space dabakar khud try karo.</p>
        <SimButton preset="comp-breathing" label="Breathing Space Lab" />
      </div>
    </div>
  );
}

function SCRooms() {
  const cols = [
    { k: 'A', t: 'Headroom', d: 'Character ke head aur frame ke top ke beech ki khaali jagah ko Headroom kehte hain.', g: 'breathing-head-good', a: 'breathing-head-little', b: 'breathing-head-much' },
    { k: 'B', t: 'Look Room / Nose Room', d: 'Character jis direction mein dekh raha hai, us direction mein jo khaali jagah hoti hai, use Look Room kehte hain.', g: 'breathing-look-good', a: 'breathing-look-little', b: 'breathing-look-much' },
    { k: 'C', t: 'Lead Room', d: 'Jis direction mein character move kar raha hai, us direction mein jo khaali jagah chhodi jaati hai, use Lead Room kehte hain.', g: 'breathing-lead-good', a: 'breathing-lead-little', b: 'breathing-lead-much' },
  ];
  return (
    <div className="slide cprooms">
      <header className="s-head">
        <Eyebrow>{CP_EYEBROW} · BREATHING SPACE</Eyebrow>
        <h2 className="title r2">Headroom, Look Room & Lead Room</h2>
      </header>
      <div className="cpr-cols">
        {cols.map((c, i) => (
          <article key={c.t} className={`cpr-col r${i + 3}`}>
            <div className="cpr-head">
              <span className="cpr-k">{c.k}</span>
              <h3>{c.t}</h3>
            </div>
            <CStill n={c.g} label={`${c.t} · Good`} className="cpr-img" rows={[['Definition', c.d]]} />
            <div className="cpr-pair">
              <CStill n={c.a} label="Too Little" className="cpr-mini" title={`${c.t} · Too Little`} rows={[['Definition', c.d]]} />
              <CStill n={c.b} label="Too Much" className="cpr-mini" title={`${c.t} · Too Much`} rows={[['Definition', c.d]]} />
            </div>
            <p>{c.d}</p>
          </article>
        ))}
      </div>
      <div className="cpr-foot r6">
        <SimButton preset="comp-breathing" label="Headroom / Look Room / Lead Room adjust karo" />
      </div>
    </div>
  );
}

const LINE_TYPES = [
  { n: 'lines-horizontal', t: 'Horizontal Lines', d: 'Left se right jaane wali lines.', f: 'Peace, stability and calmness.', e: 'Ocean horizon.', lab: 'Park mein: lake ka horizon aur railing.' },
  { n: 'lines-vertical', t: 'Vertical Lines', d: 'Upar se neeche ya neeche se upar jaane wali lines.', f: 'Power, height and authority.', e: 'Tall buildings and trees.', lab: 'Park mein: colonnade ke oonche pillars.' },
  { n: 'lines-diagonal', t: 'Diagonal Lines', d: 'Ek corner se doosre corner ki taraf jaane wali slanted lines.', f: 'Energy, movement and tension.', e: 'Stairs, slopes and roads.', lab: 'Park mein: seedhiyaan aur unki railing.' },
  { n: 'lines-curved', t: 'Curved Lines', d: 'Gol ya bend hoti hui lines.', f: 'Softness, elegance and smooth movement.', e: 'Curved roads and rivers.', lab: 'Park mein: ghoomta hua pathway.' },
  { n: 'lines-converging', t: 'Converging Lines', d: 'Do ya zyada lines jo door jaakar ek point ki taraf milti hui dikhai deti hain.', f: 'Depth, direction and perspective.', e: 'Railway tracks and long corridors.', lab: 'Park mein: railway track ki do patriyaan.' },
];

function SCLinesIntro() {
  return (
    <div className="slide cplines">
      <div className="cpl-left">
        <Eyebrow>{CP_EYEBROW} · TECHNIQUE 04</Eyebrow>
        <h2 className="title r2">Introduction to Leading Lines</h2>
        <p className="fri-def r3">
          Leading Lines aisi lines hoti hain jo audience ki <strong>nazar ko frame ke andar kisi important subject ki taraf guide</strong> karti hain.
        </p>
        <div className="fri-example r4">
          <span className="fri-k">REAL-LIFE EXAMPLE</span>
          <p>Socho tum railway track ke saamne khade ho. Dono tracks door jaakar ek point par milte hue dikhte hain. Tumhari nazar naturally us direction mein jaati hai. Ye Leading Lines ka example hai.</p>
        </div>
        <div className="r5">
          <SimButton preset="comp-lines" label="Leading Lines Lab · 5 line types" />
        </div>
      </div>
      <div className="cpl-right r3">
        <CStill n="lines-converging" label="Railway tracks · nazar seedha Meera tak" className="cpl-big" />
        <div className="cpl-types">
          {LINE_TYPES.map((l, i) => (
            <div key={l.n} className="cpl-type">
              <CStill n={l.n} label={`${i + 1}`} className="cpl-thumb" title={l.t} rows={[['Definition', l.d], ['Feeling', l.f], ['Example', l.e]]} />
              <span>{l.t.replace(' Lines', '')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LinePair({ title, a, b }: { title: string; a: (typeof LINE_TYPES)[number]; b: (typeof LINE_TYPES)[number] }) {
  const block = (l: (typeof LINE_TYPES)[number], r: string) => (
    <article className={`cplp-item ${r}`}>
      <CStill n={l.n} label={`${l.t} · 3D Composition Lab`} className="cplp-img" title={l.t} rows={[['Definition', l.d], ['Feeling', l.f], ['Example', l.e]]} />
      <h3>{l.t}</h3>
      <dl className="defs">
        <Def term="Definition">{l.d}</Def>
        <Def term="Feeling">{l.f}</Def>
        <Def term="Example">{l.e}</Def>
        <Def term="3D Lab">{l.lab}</Def>
      </dl>
    </article>
  );
  return (
    <div className="slide cplp">
      <header className="two-top">
        <div>
          <Eyebrow>{CP_EYEBROW} · LEADING LINES</Eyebrow>
          <h2 className="title r2">{title}</h2>
        </div>
        <SimButton preset="comp-lines" label="Line type select karo" />
      </header>
      <div className="cplp-grid">
        {block(a, 'r3')}
        {block(b, 'r4')}
      </div>
    </div>
  );
}

const SCLinesHV = () => <LinePair title="Horizontal & Vertical Lines" a={LINE_TYPES[0]} b={LINE_TYPES[1]} />;
const SCLinesDC = () => <LinePair title="Diagonal & Curved Lines" a={LINE_TYPES[2]} b={LINE_TYPES[3]} />;

function SCConverging() {
  const l = LINE_TYPES[4];
  return (
    <div className="slide cpconv">
      <div className="cpcv-img-wrap r3">
        <CStill n={l.n} label="Converging Lines · railway track, vanishing point par Meera" className="cpcv-img" title={l.t} rows={[['Definition', l.d], ['Feeling', l.f], ['Example', l.e]]} />
      </div>
      <div className="cpcv-text">
        <Eyebrow>{CP_EYEBROW} · LEADING LINES</Eyebrow>
        <h2 className="title r2">Converging Lines</h2>
        <dl className="defs r3">
          <Def term="Definition">{l.d}</Def>
          <Def term="Feeling">{l.f}</Def>
          <Def term="Example">{l.e}</Def>
        </dl>
        <div className="fri-example r4">
          <span className="fri-k">KYUN KAAM KARTI HAI?</span>
          <p>Dono patriyaan asal mein parallel hain, par door jaakar milti hui dikhti hain. Jahan woh milti hain (vanishing point), wahan subject rakho: audience ki nazar khud wahan pahunch jaati hai.</p>
        </div>
        <div className="r5">
          <SimButton preset="comp-lines" label="Leading Lines Lab · Converging" />
        </div>
      </div>
    </div>
  );
}

function SCDepth() {
  return (
    <div className="slide cpdepth">
      <header className="s-head">
        <Eyebrow>{CP_EYEBROW} · TECHNIQUE 05</Eyebrow>
        <h2 className="title r2">Understanding Visual Depth</h2>
        <p className="cpd-def r3">
          Visual Depth ka matlab hai frame mein aisa feel create karna ki scene <b>flat nahi</b>, balki usmein <b>distance aur layers</b> hain.
        </p>
      </header>
      <div className="cpd-pair">
        <figure className="cpd-cell r4">
          <CStill n="depth-flat" label="Flat · sirf subject, koi layer nahi" className="cpd-img" title="Flat frame" rows={[['Kya hua', 'Na foreground, na door tak jaata background: image flat lagti hai.']]} />
          <figcaption><b>Flat</b> Na foreground, na door tak jaata background: sirf Meera. Distance feel kam hota hai.</figcaption>
        </figure>
        <div className="two-vs r4"><span>VS</span></div>
        <figure className="cpd-cell good r5">
          <CStill n="depth-layers" label="Depth · Foreground + Midground + Background" className="cpd-img" title="3 layers" rows={[['Kya hua', 'Paas ke flowers (blur), Meera (sharp), door gazebo aur lake: teen layers.']]} />
          <figcaption><b>3 Layers</b> Paas blurred flowers, beech mein Meera, door gazebo aur lake. Aankh andar tak jaati hai.</figcaption>
        </figure>
      </div>
      <div className="cpd-foot r6">
        <SimButton preset="comp-depth" label="Visual Depth Lab" />
      </div>
    </div>
  );
}

function SCLayers() {
  const layers = [
    { k: 'A', t: 'Foreground', d: 'Camera ke sabse paas jo objects ya elements hote hain, unhe Foreground kehte hain.', e: 'Camera ke paas flowers ya table.' },
    { k: 'B', t: 'Midground', d: 'Foreground aur Background ke beech ka area Midground hota hai.', e: 'Table ke peeche baitha hua main character.' },
    { k: 'C', t: 'Background', d: 'Camera se sabse door jo area hota hai, use Background kehte hain.', e: 'Room ki windows, buildings ya mountains.' },
  ];
  return (
    <div className="slide cplayers">
      <div className="cply-left r3">
        <Eyebrow>{CP_EYEBROW} · VISUAL DEPTH</Eyebrow>
        <h2 className="title r2">Foreground, Midground & Background</h2>
        <CStill n="depth-layers" label="Lab ke labels: har layer ki camera se doori (meters)" className="cply-img" title="Three depth layers" rows={layers.map((l) => [l.t, l.d] as [string, string])} />
        <SimButton preset="comp-depth" label="Layer select karo · Forward / Back move" />
      </div>
      <div className="cply-cards">
        {layers.map((l, i) => (
          <article key={l.t} className={`cply-card r${i + 3}`}>
            <span className="cpr-k">{l.k}</span>
            <div>
              <h3>{l.t}</h3>
              <p>{l.d}</p>
              <p className="ex">
                <span className="fri-k">EXAMPLE</span> {l.e}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function SCFourth() {
  return (
    <div className="slide cpfourth">
      <div className="cpf-text">
        <Eyebrow>{CP_EYEBROW} · TECHNIQUE 06</Eyebrow>
        <h2 className="title r2">Understanding the Fourth Wall</h2>
        <p className="fri-def r3">
          Fourth Wall ek <strong>imaginary wall</strong> hoti hai jo story ke characters aur audience ke beech hoti hai. Normal filmmaking mein characters aise behave karte hain jaise camera aur audience wahan maujood hi nahi hain.
        </p>
        <div className="fri-example r4">
          <span className="fri-k">REAL-LIFE EXAMPLE</span>
          <p>Socho tum apne friends ke saath baat kar rahe ho aur koi chupke se video record kar raha hai. Tum camera ko ignore karke naturally baat karte rahoge. <strong>Ye Fourth Wall maintain karna hai.</strong></p>
        </div>
        <div className="r5">
          <SimButton preset="comp-fourth" label="Fourth Wall Lab · Maintained / Broken" />
        </div>
      </div>
      <div className="cpf-media r3">
        <CStill n="fourth-maintained" label="Fourth Wall Maintained · Meera sirf Arjun ko dekh rahi hai" className="cpf-img" title="Fourth Wall Maintained" rows={[['Kya ho raha hai', 'Meera Arjun se baat kar rahi hai. Camera ko ignore karti hai.']]} />
        <p className="cpf-note">3D Lab ke workspace mein camera aur actors ke beech ek <b>orange transparent wall</b> dikhti hai: wahi imaginary Fourth Wall hai. Live camera mein woh nahi dikhti.</p>
      </div>
    </div>
  );
}

function SCFourthBreak() {
  const ex = [
    { t: 'Comedy', d: 'Character audience ko dekhkar mazaak ya reaction share karta hai.' },
    { t: 'Advertisements', d: 'Actor seedha camera mein dekhkar product ke baare mein batata hai.' },
    { t: 'Mockumentary', d: 'Fake documentary style: characters camera se interview jaisi baat karte hain.' },
    { t: 'Direct audience storytelling', d: 'Narrator character audience ko seedha kahani sunata hai.' },
  ];
  return (
    <div className="slide cpbreak">
      <header className="s-head">
        <Eyebrow>{CP_EYEBROW} · FOURTH WALL</Eyebrow>
        <h2 className="title r2">Fourth Wall Break</h2>
        <p className="cpd-def r3">Jab character directly camera ki taraf dekhkar audience se baat karta hai, toh ise <b>Fourth Wall Break</b> kehte hain.</p>
      </header>
      <div className="cpbk-main">
        <figure className="cpd-cell r4">
          <CStill n="fourth-maintained" label="Maintained · Arjun ki taraf eye-line" className="cpbk-img" title="Fourth Wall Maintained" rows={[['Mode 1', 'Character doosre character ko dekhta hai, camera ko ignore karta hai.']]} />
          <figcaption><b>Mode 1 · Maintained</b> Meera Arjun ko dekh rahi hai. Audience chupke se dekh rahi hai.</figcaption>
        </figure>
        <figure className="cpd-cell good r5">
          <CStill n="fourth-broken" label="Broken · direct eye contact" className="cpbk-img" title="Fourth Wall Broken" rows={[['Mode 2', 'Character mudkar seedha camera ki aankh mein dekhta hai.']]} />
          <figcaption><b>Mode 2 · Broken</b> Meera mudkar seedha camera (audience) ki aankhon mein dekhti hai.</figcaption>
        </figure>
        <div className="cpbk-ex r5">
          <span className="fri-k">KAHAN USE HOTA HAI?</span>
          {ex.map((e) => (
            <div key={e.t} className="cpbk-row">
              <b>{e.t}</b>
              <span>{e.d}</span>
            </div>
          ))}
          <SimButton preset="comp-fourth" label="Maintained / Broken switch" />
        </div>
      </div>
    </div>
  );
}

const TREATMENTS = [
  { id: 'loneliness', t: 'Loneliness', use: 'Wide environment, small character, large negative space.', d: 'Character ko frame mein chhota dikhakar aur aas-paas zyada khaali jagah dekar uska akelapan feel karwa sakte hain.' },
  { id: 'anxiety', t: 'Anxiety', use: 'Tight composition, limited Breathing Space.', d: 'Jab character ke aas-paas bahut kam jagah hoti hai, toh scene pressure ya tension feel kara sakta hai.' },
  { id: 'hope', t: 'Hope', use: 'Leading Lines jo nazar ko door tak le jaati hain.', d: 'Leading Lines audience ki nazar ko us direction mein le jaati hain jahan character kisi ka wait kar raha hai.' },
  { id: 'peace', t: 'Peace', use: 'Balanced composition, natural depth, warm light.', d: 'Balanced arrangement aur soft lighting scene ko peaceful feel kara sakti hai.' },
];

function SCStory() {
  const [sel, setSel] = useState(0);
  const tr = TREATMENTS[sel];
  return (
    <div className="slide cpstory">
      <header className="cps-head">
        <div>
          <Eyebrow>{CP_EYEBROW} · TECHNIQUE 07</Eyebrow>
          <h2 className="title r2">Composition & Visual Storytelling</h2>
        </div>
        <p className="cps-scene r3">
          <span className="fri-k">SCENE</span>
          &ldquo;Ek ladki park ki bench par akeli baithi hai aur kisi ka wait kar rahi hai.&rdquo;
        </p>
      </header>
      <div className="cps-body">
        <div className="cps-stage r4">
          <CStill key={tr.id} n={`story-${tr.id}`} label={`${tr.t} · same scene, same bench`} className="cps-img" title={tr.t} rows={[['Use', tr.use], ['Explanation', tr.d]]} />
        </div>
        <div className="cps-side r5">
          <div className="cps-tabs" role="tablist" aria-label="Visual treatment">
            {TREATMENTS.map((t, i) => (
              <button key={t.id} role="tab" aria-selected={i === sel} className={i === sel ? 'on' : ''} onClick={() => setSel(i)}>
                <img src={asset(`photos/comp/story-${t.id}.jpg`)} alt="" draggable={false} />
                <span>{t.t}</span>
              </button>
            ))}
          </div>
          <div className="cps-info">
            <h3>{tr.t}</h3>
            <p className="use">{tr.use}</p>
            <p>{tr.d}</p>
          </div>
          <SimButton preset="comp-story" label="4 treatments · same scene" />
        </div>
      </div>
    </div>
  );
}

const PROMPT_PARTS: { k: string; text?: string; tip: string }[] = [
  { k: 'Subject', text: 'Ek aurat park ki bench par akeli baithi hai', tip: 'Kaun hai aur kya kar raha hai. Ye basic prompt mein bhi hota hai.' },
  { k: 'Placement', text: 'frame mein chhoti dikh rahi hai', tip: 'Subject frame mein kitna bada aur kahan hai: Composition ka pehla decision.' },
  { k: 'Negative Space', text: 'uske aas-paas bahut negative space hai', tip: 'Khaali jagah jo akelapan feel karwati hai.' },
  { k: 'Foreground', text: 'foreground mein soft blurred leaves hain', tip: 'Camera ke paas ki layer: depth aur "chhupke dekhne" wali feeling.' },
  { k: 'Background', text: 'background mein ek peaceful park hai', tip: 'Peeche kya dikhega: location aur mood.' },
  { k: 'Emotion', text: 'Composition uske loneliness ke emotion ko highlight karti hai.', tip: 'Audience ko kya feel karna chahiye. Sabse important line.' },
  { k: 'Leading Lines', tip: 'Is prompt mein missing hai. Add kar sakte ho: "railing ki lines nazar ko door lake tak le jaati hain".' },
  { k: 'Lighting', tip: 'Is prompt mein missing hai. Add kar sakte ho: "dim, soft evening light, halka thanda shadow".' },
];

function SCPrompt() {
  const [k, setK] = useState<string>('Placement');
  const part = PROMPT_PARTS.find((p) => p.k === k)!;
  const segs = PROMPT_PARTS.filter((p) => p.text);
  return (
    <div className="slide cpprompt">
      <header className="s-head">
        <Eyebrow>{CP_EYEBROW} · AI FILMMAKING</Eyebrow>
        <h2 className="title r2">AI Image Generator vs AI Filmmaker</h2>
      </header>
      <div className="cpp-grid">
        <article className="cpp-card r3">
          <span className="cpp-k">BASIC PROMPT</span>
          <p className="cpp-prompt">&ldquo;Ek aurat park mein bench par baithi hai.&rdquo;</p>
          <CStill n="story-basic" label="Sab dikh raha hai, par koi emotion nahi" className="cpp-img" title="Basic prompt jaisa result" rows={[['Prompt', 'Ek aurat park mein bench par baithi hai.']]} />
        </article>
        <article className="cpp-card on r4">
          <span className="cpp-k">CINEMATIC PROMPT</span>
          <p className="cpp-prompt">
            &ldquo;
            {segs.map((s, i) => (
              <span key={s.k}>
                <mark className={s.k === k ? 'hit' : ''} onClick={() => setK(s.k)}>{s.text}</mark>
                {i < segs.length - 2 ? ', ' : i === segs.length - 2 ? '. ' : ''}
              </span>
            ))}
            &rdquo;
          </p>
          <CStill n="story-loneliness" label="Chhoti Meera, bahut negative space: loneliness" className="cpp-img" title="Cinematic prompt jaisa result" rows={[['Emotion', 'Loneliness']]} />
        </article>
        <aside className="cpp-side r5">
          <span className="fri-k">PROMPT BREAKDOWN · CLICK KARO</span>
          <div className="cpp-chips">
            {PROMPT_PARTS.map((p) => (
              <button key={p.k} className={`cp-chip btn-chip ${p.k === k ? 'on' : ''} ${p.text ? '' : 'missing'}`} onClick={() => setK(p.k)}>
                {p.k}
              </button>
            ))}
          </div>
          <div className="cpp-tip">
            <h3>{part.k}</h3>
            {part.text && <p className="quote">&ldquo;{part.text}&rdquo;</p>}
            <p>{part.tip}</p>
          </div>
        </aside>
      </div>
      <div className="frm-take r6">
        <span className="frm-take-k">YAAD RAKHO</span>
        <div>
          <strong>Basic prompt sirf batata hai ki image mein kya hona chahiye. Cinematic prompt batata hai ki scene ko kaise dikhana hai aur audience ko kya feel karwana hai.</strong>
        </div>
      </div>
    </div>
  );
}

function SCRecap() {
  const set = [
    { n: 'thirds-left', t: 'Rule of Thirds', c: 'Subject grid point par' },
    { n: 'center-off', t: 'Off-Center', c: 'Environment ko jagah' },
    { n: 'breathing-look-good', t: 'Breathing Space', c: 'Head / Look / Lead Room' },
    { n: 'lines-converging', t: 'Leading Lines', c: 'Nazar ko guide karo' },
    { n: 'depth-layers', t: 'Visual Depth', c: 'FG · MG · BG' },
    { n: 'fourth-broken', t: 'Fourth Wall', c: 'Maintain ya Break' },
    { n: 'story-peace', t: 'Visual Storytelling', c: 'Composition = Emotion' },
  ];
  return (
    <div className="slide frrecap cprecap">
      <header className="s-head">
        <Eyebrow>{CP_EYEBROW} · RECAP</Eyebrow>
        <h2 className="title r2">Composition Recap</h2>
      </header>
      <div className="frr-grid r3">
        {set.map((s) => (
          <CStill key={s.n} n={s.n} label={`${s.t} · ${s.c}`} className="frr-img cprc-img" title={s.t} rows={[['Yaad rakho', s.c]]} />
        ))}
        <div className="frr-note">
          <p>Framing batati hai frame mein kya hai. Composition batati hai woh kahan aur kaise hai, aur audience ko kya feel hoga.</p>
          <SimButton preset="comp-thirds" label="Composition Lab mein practice" />
        </div>
      </div>
      <p className="frr-list r5">
        <span>Rule of Thirds</span> · <span>Center / Off-Center</span> · <span>Headroom</span> · <span>Look Room</span> · <span>Lead Room</span> · <span>Leading Lines</span> · <span>Depth</span> · <span>Fourth Wall</span> · <span>Storytelling</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ 14 */
const QUESTIONS = [
  'What do I want the audience to see?',
  'What do I want the audience to feel?',
  'What information should this shot communicate?',
  'Why is this shot better than another shot?',
  'How will this shot connect to the next shot?',
];
function S13() {
  return (
    <div className="slide s13">
      <Still id="hero-director" alt="Director monitoring a scene on set" className="bleed" plain />
      <div className="shade-right" />
      <div className="s13-content">
        <Eyebrow>THE DIRECTOR&apos;S MINDSET</Eyebrow>
        <h2 className="title r2">Think Like a Director</h2>
        <p className="lead r3">Camera on karne se pehle, yeh paanch sawaal khud se poochho:</p>
        <ol className="questions">
          {QUESTIONS.map((q, i) => (
            <li key={q} className={`r${i + 3}`}>
              <span>{i + 1}</span>
              {q}
            </li>
          ))}
        </ol>
        <div className="nolan r7">
          <Lightbulb size={20} />
          <p>
            <strong>Inspiration: Christopher Nolan.</strong> Unki films mein camera sirf record nahi karta, story batata hai: jaise large-format IMAX frames se scale aur tension build karna. Har frame ka ek clear purpose hota hai.
            <small>(Upar ke paanch sawaal humara classroom framework hai, Nolan ka quote nahi.)</small>
          </p>
        </div>
        <blockquote className="core r8">
          &ldquo;Every shot must have a purpose. Don&apos;t just capture a scene. Tell a story through the camera.&rdquo;
        </blockquote>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 14 */
function S14() {
  const items = [
    { icon: <Compass />, t: 'Camera Angle', q: 'From where are we seeing?', h: 'Camera ki position aur direction.' },
    { icon: <Focus />, t: 'Shot Size', q: 'How much of the subject are we seeing?', h: 'Frame mein subject kitna bada hai.' },
    { icon: <Target />, t: 'Camera Framing', q: 'Who is inside the frame and how?', h: 'Frame ke andar kaun hai aur kaise placed hai.' },
    { icon: <Eye />, t: 'Composition', q: 'How is everything arranged to tell the story?', h: 'Thirds, space, lines, depth aur Fourth Wall se audience ki feeling.' },
    { icon: <Video />, t: 'Camera Movement', q: 'How does the camera guide what we discover?', h: 'Pan, Dolly, Truck, Crane, Drone: movement se dikhana, reveal karna aur feel karwana.' },
  ];
  return (
    <div className="slide s14">
      <header className="s-head">
        <Eyebrow>FINAL SUMMARY</Eyebrow>
        <h2 className="title r2">Five Fundamentals of Cinematography</h2>
      </header>
      <div className="s14-cols">
        {items.map((it, i) => (
          <article key={it.t} className={`s14-col r${i + 3}`}>
            <span className="s14-num">0{i + 1}</span>
            <span className="s14-icon">{it.icon}</span>
            <h3>{it.t}</h3>
            <p className="q">{it.q}</p>
            <p className="h">{it.h}</p>
          </article>
        ))}
      </div>
      <blockquote className="closing r6">
        &ldquo;Great cinematography is not just about what you show. It&apos;s about how you make the audience feel.&rdquo;
      </blockquote>
    </div>
  );
}

/* ------------------------------------------------------------------ 15 */
function S15() {
  return (
    <div className="slide s15">
      <Still id="hero-thanks" alt="Warm film studio" className="bleed" plain />
      <div className="shade-center" />
      <div className="s15-content">
        <Eyebrow>THAT&apos;S A WRAP</Eyebrow>
        <h1 className="mega r2">THANK YOU</h1>
        <p className="tagline r3">Keep Learning. Keep Creating. Keep Filmmaking.</p>
      </div>
      <footer className="s15-footer r4">
        <span>AI FILMMAKING WARRIORS — DAY 02</span>
      </footer>
      <FilmStrip className="bottom-strip" />
    </div>
  );
}

export const SLIDES: { title: string; render: () => JSX.Element }[] = [
  { title: 'Welcome to Day 02', render: S01 },
  { title: "Today's Learning Goals", render: S02 },
  { title: 'Understanding Camera Language', render: S03 },
  { title: 'Low Angle & High Angle', render: S04 },
  { title: 'Eye Level & Over the Shoulder', render: S05 },
  { title: 'Overhead Shot & Dutch Angle', render: S06 },
  { title: "Worm's Eye View & Bird's Eye View", render: S07 },
  { title: "Overhead vs Bird's Eye vs Worm's Eye", render: S08 },
  { title: 'Extreme Wide Shot & Wide Shot', render: S09 },
  { title: 'Medium Wide Shot & Medium Shot', render: S10 },
  { title: 'Medium Close-Up & Close-Up', render: S11 },
  { title: 'Extreme Close-Up & Insert Shot', render: S12 },
  { title: 'Understanding Camera Framing', render: SFrIntro },
  { title: 'Angle vs Shot Size vs Framing', render: SFrDiff },
  { title: 'Single Shot & Two Shot', render: SFrSingleTwo },
  { title: 'Three Shot & Four Shot', render: SFrThreeFour },
  { title: 'Five Shot & Crowd Shot', render: SFrFiveCrowd },
  { title: 'POV Shot & Over The Shoulder', render: SFrPovOts },
  { title: 'Dirty Single & Clean Single', render: SFrDirtyClean },
  { title: 'Camera Framing Recap', render: SFrRecap },
  { title: 'Introduction to Composition', render: SCIntro },
  { title: 'Framing vs Composition', render: SCFramingVs },
  { title: 'Rule of Thirds', render: SCThirds },
  { title: 'Center vs Off-Center Composition', render: SCCenter },
  { title: 'Understanding Breathing Space', render: SCBreathing },
  { title: 'Headroom, Look Room & Lead Room', render: SCRooms },
  { title: 'Introduction to Leading Lines', render: SCLinesIntro },
  { title: 'Horizontal & Vertical Lines', render: SCLinesHV },
  { title: 'Diagonal & Curved Lines', render: SCLinesDC },
  { title: 'Converging Lines', render: SCConverging },
  { title: 'Understanding Visual Depth', render: SCDepth },
  { title: 'Foreground, Midground & Background', render: SCLayers },
  { title: 'Understanding the Fourth Wall', render: SCFourth },
  { title: 'Fourth Wall Break', render: SCFourthBreak },
  { title: 'Composition & Visual Storytelling', render: SCStory },
  { title: 'AI Image Generator vs AI Filmmaker', render: SCPrompt },
  { title: 'Composition Recap', render: SCRecap },
  { title: 'Camera Movement', render: MV.MVIntro },
  { title: 'The Psychology Behind Camera Movements', render: MV.MVPsych },
  ...MV.MOVE_SLIDES,
  ...MV.COMPARE_SLIDES,
  { title: 'One Movement — Different Purposes', render: MV.MVSame },
  { title: 'Camera Movement Recap', render: MV.MVRecap },
  { title: "The Director's Mindset", render: S13 },
  { title: 'Final Summary', render: S14 },
  { title: 'Thank You', render: S15 },
];

export function SlideRenderer({ index }: { index: number }) {
  const S = SLIDES[index].render;
  return <S />;
}
