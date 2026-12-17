// Generates the report's diagrams as SVG and renders them to PNG with Playwright.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const OUT = path.join(__dirname, 'img');
fs.mkdirSync(OUT, { recursive: true });

const C = { dark: '#321A13', burnt: '#B84B27', orange: '#D46A39', gold: '#D9A66B', cream: '#F7EEDF', ivory: '#FFFFFF', line: '#5A3A2E', grey: '#6b5a52', soft: '#FBF5EC', tan: '#EFDCC2' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function text(x, y, lines, { size = 15, weight = 400, fill = C.dark, anchor = 'middle', lh = 1.25 } = {}) {
  const arr = Array.isArray(lines) ? lines : String(lines).split('\n');
  const y0 = y - ((arr.length - 1) * size * lh) / 2;
  return arr.map((l, i) => `<text x="${x}" y="${y0 + i * size * lh}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="middle">${esc(l)}</text>`).join('');
}
function box(n) {
  const { x, y, w, h, label, fill = C.cream, stroke = C.line, color = C.dark, size = 15, weight = 600, r = 10, dash } = n;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2" ${dash ? 'stroke-dasharray="7 5"' : ''}/>` + text(x + w / 2, y + h / 2, label, { size, weight, fill: color });
}
const defs = `<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${C.line}"/></marker></defs>`;
function anchorPt(n, side) {
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2;
  return { t: [cx, n.y], b: [cx, n.y + n.h], l: [n.x, cy], r: [n.x + n.w, cy] }[side];
}
// edge between nodes: sides like 'b-t'; optional label; elbow routing
function edge(N, a, b, sides = 'b-t', label = '', opts = {}) {
  const [sa, sb] = sides.split('-');
  const p = anchorPt(N[a], sa), q = anchorPt(N[b], sb);
  let d;
  if ((sa === 'b' || sa === 't') && (sb === 't' || sb === 'b')) {
    const my = opts.mid ?? (p[1] + q[1]) / 2;
    d = p[0] === q[0] ? `M${p[0]},${p[1]} L${q[0]},${q[1]}` : `M${p[0]},${p[1]} L${p[0]},${my} L${q[0]},${my} L${q[0]},${q[1]}`;
  } else if ((sa === 'l' || sa === 'r') && (sb === 'l' || sb === 'r')) {
    const mx = opts.mid ?? (p[0] + q[0]) / 2;
    d = p[1] === q[1] ? `M${p[0]},${p[1]} L${q[0]},${q[1]}` : `M${p[0]},${p[1]} L${mx},${p[1]} L${mx},${q[1]} L${q[0]},${q[1]}`;
  } else if (sa === 'r' || sa === 'l') d = `M${p[0]},${p[1]} L${q[0]},${p[1]} L${q[0]},${q[1]}`;
  else d = `M${p[0]},${p[1]} L${p[0]},${q[1]} L${q[0]},${q[1]}`;
  const dash = opts.dash ? 'stroke-dasharray="6 5"' : '';
  const both = opts.both ? 'marker-start="url(#ar)"' : '';
  let out = `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)" ${both} ${dash}/>`;
  if (label) {
    const lx = opts.lx ?? (p[0] + q[0]) / 2, ly = opts.ly ?? (p[1] + q[1]) / 2;
    const w = Math.max(...label.split('\n').map((l) => l.length)) * 7.4 + 14;
    const hh = label.split('\n').length * 17 + 6;
    out += `<rect x="${lx - w / 2}" y="${ly - hh / 2}" width="${w}" height="${hh}" rx="4" fill="#fff" stroke="${C.tan}"/>` + text(lx, ly, label, { size: 13, weight: 500, fill: C.grey });
  }
  return out;
}
function svg(w, h, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif">${defs}<rect width="${w}" height="${h}" fill="#fff"/>${title ? text(w / 2, 30, title, { size: 20, weight: 700, fill: C.burnt }) : ''}${body}</svg>`;
}
const D = {};

/* 1. System architecture (layered) */
{
  const W = 1200;
  const layers = [
    ['PRESENTATION LAYER (UI)', ['Home Screen', 'Presentation Mode\n(16 slides)', '3D Simulation Mode', 'Lightbox Viewer', 'Top Navigation'], C.cream],
    ['STATE LAYER', ['Zustand Store\n(mode, slide, preset, toggles)', 'Mutable Camera Rig\n(position, focal, f-stop)', 'Object Registry\n(selectables, anchors)'], C.tan],
    ['3D ENGINE LAYER', ['React Three Fiber\n(Canvas, scene graph)', 'Three.js\n(WebGL renderer)', 'Drei helpers\n(OrbitControls, Environment)', 'GSAP\n(camera tweens)'], '#F3D9C6'],
    ['DATA & ASSET LAYER', ['Presets\n(18 camera setups)', 'Slide content\n(Hinglish text)', 'Film-still photos\n(JPG)', '3D actors\n(glTF + textures)', 'Fonts\n(WOFF2)'], '#EAD2BD'],
  ];
  let body = '', y = 60;
  for (const [name, items, fill] of layers) {
    body += `<rect x="20" y="${y}" width="${W - 40}" height="140" rx="14" fill="${C.soft}" stroke="${C.gold}" stroke-width="2"/>`;
    body += text(40, y + 22, name, { size: 15, weight: 700, fill: C.burnt, anchor: 'start' });
    const gap = 18, bw = (W - 80 - gap * (items.length - 1)) / items.length;
    items.forEach((it, i) => (body += box({ x: 40 + i * (bw + gap), y: y + 42, w: bw, h: 80, label: it, fill, size: 14 })));
    y += 160;
    if (y < 680) body += `<path d="M${W / 2},${y - 18} L${W / 2},${y - 2}" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>`;
  }
  body += text(W / 2, y + 14, 'Browser (Chrome / Edge / Firefox) — WebGL 2 — no server needed (static files)', { size: 14, fill: C.grey });
  D.architecture = svg(W, y + 40, body);
}

/* 2. Technology stack */
{
  const W = 1100;
  const rows = [
    ['Language', 'TypeScript 5.6 · HTML5 · CSS3'],
    ['UI library', 'React 18.3 (function components + hooks)'],
    ['3D rendering', 'Three.js 0.169 · React Three Fiber 8.18 · Drei 9.122'],
    ['Animation', 'GSAP 3.15 (camera moves, preset tweens)'],
    ['State', 'Zustand 5.1 (global store) + mutable rig object'],
    ['Icons & fonts', 'Lucide React · Playfair Display · Inter · JetBrains Mono'],
    ['Build tool', 'Vite 5.4 · @vitejs/plugin-react · vite-plugin-singlefile'],
    ['3D assets', 'Microsoft Rocketbox avatars (MIT) → glTF'],
    ['Testing', 'Playwright (Chromium) screenshots + TypeScript checks'],
    ['Hosting', 'Static: Claude artifact link · Netlify Drop · offline HTML'],
  ];
  let body = '';
  rows.forEach(([k, v], i) => {
    const y = 60 + i * 56;
    body += box({ x: 30, y, w: 250, h: 46, label: k, fill: i % 2 ? C.burnt : C.orange, stroke: C.burnt, color: '#fff', size: 15 });
    body += box({ x: 300, y, w: W - 330, h: 46, label: v, fill: i % 2 ? C.soft : C.cream, size: 15, weight: 500 });
  });
  D.stack = svg(W, 60 + rows.length * 56 + 20, body);
}

/* 3. Application mode state diagram */
{
  const N = {
    start: { x: 40, y: 150, w: 120, h: 50, label: 'Open site', fill: C.dark, color: '#fff', r: 25 },
    home: { x: 230, y: 140, w: 200, h: 70, label: 'HOME\n(mode = home)' },
    pres: { x: 560, y: 40, w: 240, h: 80, label: 'PRESENTATION\n(mode = presentation)', fill: C.tan },
    sim: { x: 560, y: 240, w: 240, h: 80, label: '3D SIMULATION\n(mode = simulation)', fill: '#F3D9C6' },
    lb: { x: 900, y: 40, w: 200, h: 80, label: 'LIGHTBOX\n(overlay)', dash: true },
  };
  let body = Object.values(N).map(box).join('');
  body += edge(N, 'start', 'home', 'r-l');
  body += edge(N, 'home', 'pres', 'r-l', 'Start Presentation', { ly: 60, lx: 480 });
  body += edge(N, 'home', 'sim', 'r-l', 'Open 3D Lab', { ly: 300, lx: 480 });
  body += `<path d="M640,120 L640,240" stroke="${C.line}" stroke-width="2" fill="none" marker-end="url(#ar)"/>` + `<rect x="520" y="160" width="112" height="40" rx="4" fill="#fff" stroke="${C.tan}"/>` + text(576, 180, ['GO TO 3D', 'SIMULATION'], { size: 12, fill: C.grey });
  body += `<path d="M720,240 L720,120" stroke="${C.line}" stroke-width="2" fill="none" marker-end="url(#ar)"/>` + `<rect x="728" y="160" width="160" height="40" rx="4" fill="#fff" stroke="${C.tan}"/>` + text(808, 180, ['BACK TO PRESENTATION', '(same slide)'], { size: 12, fill: C.grey });
  body += edge(N, 'pres', 'lb', 'r-l', 'View / click image', { both: true, ly: 62 });
  D.states = svg(1140, 350, body);
}

/* 4. Component hierarchy */
{
  const bw = 170, bh = 52;
  const N = {
    app: { x: 520, y: 40, w: 160, h: bh, label: 'App', fill: C.dark, color: '#fff' },
    nav: { x: 40, y: 150, w: bw, h: bh, label: 'TopNav' },
    home: { x: 240, y: 150, w: bw, h: bh, label: 'Home' },
    pres: { x: 515, y: 150, w: bw, h: bh, label: 'Presentation', fill: C.tan },
    sim: { x: 830, y: 150, w: bw, h: bh, label: 'Simulation', fill: '#F3D9C6' },
    lb: { x: 1030, y: 150, w: 140, h: bh, label: 'Lightbox' },
    sr: { x: 380, y: 270, w: bw, h: bh, label: 'SlideRenderer' },
    sn: { x: 580, y: 270, w: bw, h: bh, label: 'SlideNavigation' },
    two: { x: 260, y: 390, w: 150, h: bh, label: 'TwoUp layout' },
    still: { x: 430, y: 390, w: 150, h: bh, label: 'Still (photo)' },
    simb: { x: 600, y: 390, w: 150, h: bh, label: 'SimButton' },
    scene: { x: 780, y: 270, w: 160, h: bh, label: 'ThreeDScene', fill: '#F3D9C6' },
    ctrl: { x: 960, y: 270, w: 200, h: bh, label: 'SimulationControls\nInfoPanel', size: 13 },
    live: { x: 960, y: 340, w: 200, h: bh, label: 'LiveCameraView\nAnnotationSystem', size: 13 },
  };
  const kids = [
    ['cam', 'CinemaCamera'], ['act', 'MainActor /\nSecondActor'], ['lights', 'StudioLights'], ['env', 'StudioEnvironment'], ['rest', 'RestaurantSet'], ['pipe', 'RenderPipeline\n+ DOF shader'],
  ];
  kids.forEach(([id, l], i) => (N[id] = { x: 770 + (i % 2) * 200, y: 440 + Math.floor(i / 2) * 70, w: 180, h: 54, label: l, size: 13, fill: C.soft }));
  let body = Object.values(N).map(box).join('');
  for (const k of ['nav', 'home', 'pres', 'sim', 'lb']) body += edge(N, 'app', k, 'b-t', '', { mid: 115 });
  for (const k of ['sr', 'sn']) body += edge(N, 'pres', k, 'b-t', '', { mid: 238 });
  for (const k of ['two', 'still', 'simb']) body += edge(N, 'sr', k, 'b-t', '', { mid: 358 });
  body += edge(N, 'sim', 'scene', 'b-t', '', { mid: 238 });
  body += edge(N, 'sim', 'ctrl', 'b-t', '', { mid: 238 });
  body += `<path d="M860,322 L860,420 L760,420 L760,${440 + 2 * 70 + 54 + 10}" fill="none" stroke="${C.line}" stroke-width="2" stroke-dasharray="5 4"/>`;
  body += text(990, 660, 'children of ThreeDScene (inside one WebGL Canvas)', { size: 13, fill: C.grey });
  D.components = svg(1200, 690, body);
}

/* 5. DFD level 0 */
{
  const N = {
    user: { x: 40, y: 150, w: 180, h: 80, label: 'Teacher /\nStudent', fill: C.dark, color: '#fff', r: 4 },
    sys: { x: 430, y: 120, w: 300, h: 140, label: 'FILM MAKING\nSTUDIO LAB\n(web application)', fill: C.tan, r: 70 },
    assets: { x: 940, y: 60, w: 200, h: 70, label: 'Static assets\n(photos, models, fonts)', r: 4 },
    browser: { x: 940, y: 250, w: 200, h: 70, label: 'Browser GPU\n(WebGL)', r: 4 },
  };
  let body = Object.values(N).map(box).join('');
  body += `<path d="M220,175 L430,175" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>` + text(325, 160, 'clicks, keys, mouse drag', { size: 13, fill: C.grey });
  body += `<path d="M430,215 L220,215" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>` + text(325, 232, 'slides, live camera view, info', { size: 13, fill: C.grey });
  body += `<path d="M940,95 L730,150" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>` + text(800, 98, 'HTTP GET / inline data', { size: 13, fill: C.grey });
  body += `<path d="M730,230 L940,285" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>` + text(815, 236, 'draw calls', { size: 13, fill: C.grey });
  body += `<path d="M940,300 L730,250" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)" stroke-dasharray="5 4"/>` + text(850, 305, 'rendered frames', { size: 13, fill: C.grey });
  D.dfd0 = svg(1180, 360, body);
}

/* 6. DFD level 1 */
{
  const P = (x, y, l) => ({ x, y, w: 210, h: 84, label: l, fill: C.tan, r: 42 });
  const S = (x, y, l) => ({ x, y, w: 210, h: 50, label: l, fill: C.soft, r: 2 });
  const N = {
    user: { x: 30, y: 250, w: 150, h: 70, label: 'User', fill: C.dark, color: '#fff', r: 4 },
    p1: P(260, 60, '1.0\nNavigate slides'),
    p2: P(260, 250, '2.0\nSelect technique\n(preset)'),
    p3: P(260, 440, '3.0\nManual camera\ncontrol'),
    p4: P(590, 250, '4.0\nAnimate camera rig\n(GSAP)'),
    p5: P(900, 250, '5.0\nRender scene\n(workspace + live)'),
    d1: S(590, 60, 'D1  Slide content'),
    d2: S(590, 440, 'D2  Presets data'),
    d3: S(900, 440, 'D3  3D models & textures'),
    d4: S(900, 80, 'D4  Zustand store'),
  };
  let body = Object.values(N).map(box).join('');
  body += edge(N, 'user', 'p1', 'r-l', 'arrow keys');
  body += edge(N, 'user', 'p2', 'r-l', '');
  body += edge(N, 'user', 'p3', 'r-l', 'WASD / drag');
  body += edge(N, 'd1', 'p1', 'l-r', 'text, images');
  body += edge(N, 'p2', 'p4', 'r-l', 'preset id');
  body += edge(N, 'd2', 'p4', 't-b', 'position, focal');
  body += edge(N, 'p3', 'p4', 'r-b', 'cancels tween', { lx: 520, ly: 482 });
  body += edge(N, 'p4', 'p5', 'r-l', 'rig values');
  body += edge(N, 'd3', 'p5', 't-b', 'geometry');
  body += edge(N, 'd4', 'p5', 'b-t', 'toggles');
  body += edge(N, 'p1', 'd4', 'r-l', 'slide index', { ly: 90, lx: 840 });
  D.dfd1 = svg(1150, 560, body);
}

/* 7. Use case diagram */
{
  const W = 1150;
  let body = `<rect x="300" y="50" width="560" height="640" rx="16" fill="${C.soft}" stroke="${C.gold}" stroke-width="2"/>` + text(580, 76, 'Cinematography Lab (system boundary)', { size: 15, weight: 700, fill: C.burnt });
  const actor = (x, y, l) => `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${C.dark}" stroke-width="3"/><path d="M${x},${y + 16} L${x},${y + 64} M${x - 26},${y + 32} L${x + 26},${y + 32} M${x},${y + 64} L${x - 22},${y + 100} M${x},${y + 64} L${x + 22},${y + 100}" stroke="${C.dark}" stroke-width="3" fill="none"/>` + text(x, y + 124, l, { size: 15, weight: 700 });
  body += actor(120, 160, 'Teacher') + actor(120, 470, 'Student') + actor(1030, 330, 'Browser');
  const uc = [
    'Present the 16 slides', 'Open a photo large (lightbox)', 'Jump to linked 3D technique', 'Choose a camera preset',
    'Move / tilt / zoom camera', 'Change focus and aperture', 'Select an object & read info', 'Hide equipment / 2nd actor', 'Download offline HTML / PDF',
  ];
  uc.forEach((u, i) => {
    const y = 120 + i * 64;
    body += `<ellipse cx="580" cy="${y}" rx="220" ry="26" fill="${C.cream}" stroke="${C.line}" stroke-width="2"/>` + text(580, y, u, { size: 14, weight: 600 });
    const fromT = i <= 3 || i === 8, fromS = i >= 1;
    if (fromT) body += `<path d="M150,195 L360,${y}" stroke="${C.grey}" stroke-width="1.4"/>`;
    if (fromS) body += `<path d="M150,505 L360,${y}" stroke="${C.grey}" stroke-width="1.4"/>`;
    if (i >= 3 && i <= 7) body += `<path d="M800,${y} L1000,365" stroke="${C.grey}" stroke-width="1.4" stroke-dasharray="5 4"/>`;
  });
  D.usecase = svg(W, 720, body);
}

/* 8. Rendering pipeline */
{
  const N = {
    a: { x: 30, y: 70, w: 190, h: 70, label: 'useFrame loop\n(every frame)', fill: C.dark, color: '#fff' },
    b: { x: 270, y: 30, w: 230, h: 64, label: 'Observer camera\n(OrbitControls)' },
    c: { x: 270, y: 120, w: 230, h: 64, label: 'Cinema camera\n(rig: pos, focal, roll)', fill: C.tan },
    d: { x: 560, y: 30, w: 250, h: 64, label: 'Render WORKSPACE\nscissor → left rect' },
    e: { x: 560, y: 120, w: 250, h: 64, label: 'Render to HalfFloat\nRender Target', fill: C.tan },
    f: { x: 870, y: 120, w: 250, h: 64, label: 'DOF shader pass\n(focus, f-stop)', fill: C.tan },
    g: { x: 870, y: 220, w: 250, h: 64, label: 'Draw into LIVE VIEW\nscissor → right rect', fill: C.orange, color: '#fff' },
    h: { x: 560, y: 220, w: 250, h: 64, label: 'Hide workspace-only\nhelpers (labels, frustum)', dash: true },
  };
  let body = Object.values(N).map(box).join('');
  body += edge(N, 'a', 'b', 'r-l') + edge(N, 'a', 'c', 'r-l') + edge(N, 'b', 'd', 'r-l') + edge(N, 'c', 'e', 'r-l') + edge(N, 'e', 'f', 'r-l') + edge(N, 'f', 'g', 'b-t');
  body += edge(N, 'h', 'e', 't-b', '', { dash: true });
  body += text(600, 320, 'One WebGL canvas, two viewports per frame: the 3D workspace (left) and the real camera image (right).', { size: 14, fill: C.grey });
  D.pipeline = svg(1150, 345, body);
}

/* 9. Scene graph */
{
  const N = { root: { x: 500, y: 30, w: 200, h: 54, label: 'Scene (Canvas)', fill: C.dark, color: '#fff' } };
  const L1 = [['env', 'Environment\n(Lightformers)'], ['lights', 'Lights'], ['studio', 'Studio\nEnvironment'], ['rest', 'Restaurant Set'], ['actors', 'Actors'], ['cam', 'Cinema Camera\n+ Tripod'], ['help', 'Workspace\nHelpers']];
  L1.forEach(([id, l], i) => (N[id] = { x: 20 + i * 168, y: 140, w: 152, h: 60, label: l, size: 13, fill: C.tan }));
  const L2 = {
    lights: ['Key (spot)', 'Fill (spot)', 'Back (spot)', 'Hemisphere'],
    studio: ['Floor + Cyc', 'Walls', 'Side Table'],
    rest: ['Booth, Table', 'Chair, Props', 'Blinds, Lamp'],
    actors: ['Main Actor\n(skinned mesh)', 'Second Actor'],
    cam: ['Body, Lens,\nMonitor', 'Tripod head\n(pan / tilt)'],
    help: ['Frustum', 'Labels'],
  };
  let body = '';
  for (const [p, arr] of Object.entries(L2)) {
    arr.forEach((l, j) => {
      const id = p + j;
      N[id] = { x: N[p].x + 6, y: 240 + j * 64, w: 140, h: 52, label: l, size: 12, weight: 500, fill: C.soft };
    });
  }
  body += Object.values(N).map(box).join('');
  for (const [id] of L1) body += edge(N, 'root', id, 'b-t', '', { mid: 112 });
  for (const [p, arr] of Object.entries(L2)) arr.forEach((_, j) => (body += `<path d="M${N[p].x + 2},${N[p].y + 60} L${N[p].x + 2},${N[p + j].y + 26} L${N[p].x + 6},${N[p + j].y + 26}" stroke="${C.line}" stroke-width="1.6" fill="none"/>`));
  D.scenegraph = svg(1200, 510, body);
}

/* 10. Preset flowchart */
{
  const cx = 420, w = 300;
  const N = {
    s: { x: cx - 100, y: 20, w: 200, h: 50, label: 'User picks a preset', fill: C.dark, color: '#fff', r: 25 },
    a: { x: cx - w / 2, y: 105, w, h: 58, label: 'store.setPreset(id)\nsecondActor / scene updated' },
    b: { x: cx - w / 2, y: 200, w, h: 58, label: 'Read preset data\n(position, target, focal, f-stop)' },
    c: { x: cx - w / 2, y: 295, w, h: 58, label: 'GSAP tween: rig → preset\n(1.6 s, ease power2.inOut)', fill: C.tan },
    d: { x: cx - 120, y: 395, w: 240, h: 80, label: 'Manual input\nduring tween?', fill: '#F3D9C6', r: 4 },
    e: { x: 720, y: 405, w: 260, h: 60, label: 'Kill tween immediately\n(user wins, no fighting)' },
    f: { x: cx - w / 2, y: 515, w, h: 58, label: 'Tween completes\nInfo panel shows Hinglish text' },
    g: { x: cx - 100, y: 610, w: 200, h: 50, label: 'Live view updated', fill: C.orange, color: '#fff', r: 25 },
  };
  let body = Object.values(N).map(box).join('');
  body += edge(N, 's', 'a') + edge(N, 'a', 'b') + edge(N, 'b', 'c') + edge(N, 'c', 'd') + edge(N, 'd', 'f', 'b-t', 'No', { lx: cx + 30 }) + edge(N, 'd', 'e', 'r-l', 'Yes') + edge(N, 'f', 'g');
  body += `<path d="M850,465 L850,640 L520,640" fill="none" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>`;
  D.preset = svg(1010, 680, body);
}

/* 11. Asset pipeline */
{
  const N = {
    a: { x: 30, y: 50, w: 210, h: 66, label: 'Rocketbox FBX\n(GitHub, MIT)' },
    b: { x: 290, y: 50, w: 210, h: 66, label: 'TGA → JPG / PNG\ntexture convert' },
    c: { x: 550, y: 50, w: 210, h: 66, label: 'FBXLoader →\nGLTFExporter' },
    d: { x: 810, y: 50, w: 230, h: 66, label: 'actor.gltf.json\n+ textures', fill: C.tan },
    e: { x: 810, y: 170, w: 230, h: 66, label: 'Runtime posing\n(aimBone, seated pose)', fill: C.orange, color: '#fff' },
    p1: { x: 30, y: 280, w: 210, h: 66, label: 'User film stills\n(24 uploads)' },
    p2: { x: 290, y: 280, w: 210, h: 66, label: 'Crop UI / subtitles\n(Pillow)' },
    p3: { x: 550, y: 280, w: 210, h: 66, label: 'photos/<shot>-n.jpg\nPHOTOS map' },
    p4: { x: 810, y: 280, w: 230, h: 66, label: 'Still component\n+ manual pager', fill: C.tan },
    r1: { x: 290, y: 400, w: 210, h: 66, label: 'Render mode\n?render=preset' },
    r2: { x: 550, y: 400, w: 210, h: 66, label: 'Playwright\nscreenshot' },
    r3: { x: 810, y: 400, w: 230, h: 66, label: '3D renders for\nslides (hero, framing)', fill: C.tan },
  };
  let body = Object.values(N).map(box).join('');
  body += edge(N, 'a', 'b', 'r-l') + edge(N, 'b', 'c', 'r-l') + edge(N, 'c', 'd', 'r-l') + edge(N, 'd', 'e', 'b-t');
  body += edge(N, 'p1', 'p2', 'r-l') + edge(N, 'p2', 'p3', 'r-l') + edge(N, 'p3', 'p4', 'r-l');
  body += edge(N, 'r1', 'r2', 'r-l') + edge(N, 'r2', 'r3', 'r-l');
  body += text(30, 145, '3D characters', { size: 14, weight: 700, fill: C.burnt, anchor: 'start' }) + text(30, 375, 'Photos', { size: 14, weight: 700, fill: C.burnt, anchor: 'start' }) + text(30, 433, 'Slide renders', { size: 14, weight: 700, fill: C.burnt, anchor: 'start' });
  D.assets = svg(1070, 500, body);
}

/* 12. Build & deploy */
{
  const N = {
    src: { x: 30, y: 150, w: 190, h: 80, label: 'Source code\nsrc/ (TSX, CSS)\npublic/ (assets)', size: 14 },
    tsc: { x: 270, y: 150, w: 170, h: 80, label: 'tsc --noEmit\n(type check)' },
    vb: { x: 490, y: 60, w: 210, h: 70, label: 'vite build', fill: C.tan },
    vs: { x: 490, y: 250, w: 210, h: 70, label: 'vite build\n--mode single', fill: C.tan },
    dist: { x: 750, y: 60, w: 200, h: 70, label: 'dist/ folder\n(66 files)' },
    inl: { x: 750, y: 250, w: 200, h: 70, label: 'Inject assets as\nbase64 (__ASSETS)' },
    art: { x: 1000, y: 10, w: 190, h: 56, label: 'Claude artifact\n(live link)', fill: C.orange, color: '#fff', size: 14 },
    net: { x: 1000, y: 80, w: 190, h: 56, label: 'Netlify Drop\n(ZIP)', fill: C.orange, color: '#fff', size: 14 },
    html: { x: 1000, y: 257, w: 190, h: 56, label: 'Offline HTML\n(16 MB, file://)', fill: C.orange, color: '#fff', size: 14 },
    pw: { x: 270, y: 330, w: 170, h: 66, label: 'Playwright\ntests', dash: true },
  };
  let body = Object.values(N).map(box).join('');
  body += edge(N, 'src', 'tsc', 'r-l') + edge(N, 'tsc', 'vb', 'r-l') + edge(N, 'tsc', 'vs', 'r-l') + edge(N, 'vb', 'dist', 'r-l') + edge(N, 'vs', 'inl', 'r-l');
  body += edge(N, 'dist', 'art', 'r-l') + edge(N, 'dist', 'net', 'r-l') + edge(N, 'inl', 'html', 'r-l');
  body += edge(N, 'pw', 'vs', 'r-b', 'verify', { dash: true, lx: 560, ly: 363 });
  D.build = svg(1220, 420, body);
}

/* 13. Gantt */
{
  const tasks = [
    ['Requirement study & syllabus', 0, 2], ['UI design (palette, fonts)', 1, 2], ['Presentation mode (slides)', 2, 4],
    ['3D studio & cinema camera', 3, 5], ['Camera rig, presets, GSAP', 5, 3], ['Live view + DOF pipeline', 6, 3],
    ['Real film-still photos', 8, 2], ['Realistic actors (Rocketbox)', 9, 3], ['OTS + equipment toggle', 11, 2],
    ['Offline HTML, Netlify ZIP, PDFs', 12, 2], ['Camera Framing + restaurant', 13, 2], ['Testing & documentation', 14, 2],
  ];
  const X0 = 330, U = 50, W = X0 + 16 * U + 30;
  let body = '';
  for (let d = 0; d < 16; d++) body += `<rect x="${X0 + d * U}" y="50" width="${U}" height="${tasks.length * 40 + 10}" fill="${d % 2 ? '#fff' : C.soft}"/>` + text(X0 + d * U + U / 2, 38, `D${d + 1}`, { size: 12, fill: C.grey });
  tasks.forEach(([t, s, l], i) => {
    const y = 60 + i * 40;
    body += text(20, y + 14, t, { size: 14, anchor: 'start', weight: 500 });
    body += `<rect x="${X0 + s * U + 3}" y="${y}" width="${l * U - 6}" height="28" rx="6" fill="${i % 2 ? C.burnt : C.orange}"/>`;
  });
  body += text(W / 2, 60 + tasks.length * 40 + 30, 'D = working day (development schedule)', { size: 13, fill: C.grey });
  D.gantt = svg(W, 60 + tasks.length * 40 + 50, body);
}

/* 14. Sequence: slide ↔ simulation */
{
  const cols = [['Student', 90], ['Slide (SimButton)', 300], ['Zustand store', 520], ['Simulation', 740], ['Camera rig (GSAP)', 960]];
  let body = '';
  cols.forEach(([l, x]) => (body += box({ x: x - 85, y: 30, w: 170, h: 46, label: l, fill: C.tan, size: 14 }) + `<path d="M${x},76 L${x},640" stroke="${C.grey}" stroke-width="1.5" stroke-dasharray="6 5"/>`));
  const msgs = [
    [0, 1, 'click GO TO 3D SIMULATION'], [1, 2, 'openSimulation(preset, slide)'], [2, 2, 'save returnSlide = 5'], [2, 3, 'mode = simulation'],
    [3, 4, 'playPreset(ots)'], [4, 3, 'camera arrives, live view'], [0, 3, 'click BACK TO PRESENTATION'], [3, 2, 'backToPresentation()'], [2, 1, 'mode = presentation, slide = 5'],
  ];
  msgs.forEach(([a, b, l], i) => {
    const y = 115 + i * 58, xa = cols[a][1], xb = cols[b][1];
    if (a === b) body += `<path d="M${xa},${y - 10} L${xa + 50},${y - 10} L${xa + 50},${y + 12} L${xa + 4},${y + 12}" fill="none" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>` + text(xa + 60, y, l, { size: 13, anchor: 'start', fill: C.dark });
    else body += `<path d="M${xa},${y} L${xb + (xb > xa ? -4 : 4)},${y}" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)" ${b < a ? 'stroke-dasharray="6 4"' : ''}/>` + text((xa + xb) / 2, y - 13, l, { size: 13, fill: C.dark });
  });
  D.sequence = svg(1060, 660, body);
}

/* 15. Camera rig coordinate diagram (top view) */
{
  let body = `<rect x="40" y="40" width="680" height="480" fill="${C.soft}" stroke="${C.tan}"/>`;
  for (let i = 0; i <= 8; i++) body += `<path d="M${40 + i * 85},40 L${40 + i * 85},520 M40,${40 + i * 60} L720,${40 + i * 60}" stroke="${C.tan}" stroke-width="1"/>`;
  body += `<path d="M380,500 L380,60" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>` + text(395, 70, '+Z (towards camera)', { size: 13, anchor: 'start', fill: C.grey });
  body += `<path d="M60,280 L700,280" stroke="${C.line}" stroke-width="2" marker-end="url(#ar)"/>` + text(690, 300, '+X', { size: 13, fill: C.grey });
  body += `<circle cx="380" cy="400" r="20" fill="${C.burnt}"/>` + text(380, 438, 'Main actor (0, 0, 0)', { size: 13, weight: 700 });
  body += `<circle cx="355" cy="300" r="16" fill="${C.gold}"/>` + text(270, 300, '2nd actor', { size: 13, weight: 700 });
  const cams = [['OTS 1.57 m', 380, 213], ['Low 0.72 m', 410, 180], ['ECU', 388, 340], ['Wide', 470, 120]];
  cams.forEach(([l, x, y]) => (body += `<rect x="${x - 12}" y="${y - 9}" width="24" height="18" rx="3" fill="${C.dark}"/><path d="M${x},${y + 9} L380,392" stroke="${C.orange}" stroke-width="1.5" stroke-dasharray="4 4"/>` + text(x + 20, y, l, { size: 12, anchor: 'start', fill: C.dark })));
  body += `<rect x="760" y="60" width="330" height="300" rx="10" fill="#fff" stroke="${C.tan}"/>` + text(780, 90, 'Rig values (per preset)', { size: 15, weight: 700, anchor: 'start', fill: C.burnt });
  ['position [x, y, z] metres', 'target [x, y, z] (look-at)', 'focal length mm (16–135)', 'f-stop (1.4 – 22)', 'focus distance m', 'roll degrees (Dutch angle)', 'rigMode: tripod / free'].forEach((t, i) => (body += text(780, 130 + i * 32, '• ' + t, { size: 14, anchor: 'start' })));
  D.rig = svg(1120, 560, body);
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2 });
  for (const [name, s] of Object.entries(D)) {
    const m = s.match(/width="(\d+(?:\.\d+)?)" height="(\d+(?:\.\d+)?)"/);
    await p.setViewportSize({ width: Math.ceil(+m[1]), height: Math.ceil(+m[2]) });
    await p.setContent(`<html><body style="margin:0">${s}</body></html>`);
    await p.screenshot({ path: path.join(OUT, `d-${name}.png`), fullPage: false });
    console.log(name, m[1], m[2]);
  }
  await b.close();
})();
