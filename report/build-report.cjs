// Builds the college project report (Word .docx) for the Cinematography Lab website.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, ImageRun, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, PageBreak, Header, Footer, PageNumber, TableOfContents, LevelFormat,
  PositionalTab, PositionalTabAlignment, PositionalTabRelativeTo, PositionalTabLeader,
} = require('docx');

const IMG = path.join(__dirname, 'img');
const OUT = path.join(__dirname, '..', 'release', 'Cinematography-Lab-Project-Report.docx');
const FONT = 'Times New Roman';
const BRAND = 'B84B27';
const CONTENT_W = 9026; // A4 width 11906 - 2 x 1440 margins

/* ---------- helpers ---------- */
const run = (t, o = {}) => new TextRun({ text: t, font: o.font ?? FONT, size: o.size ?? 24, bold: o.bold, italics: o.italics, color: o.color });
// inline **bold** support
function rich(t, o = {}) {
  return t.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((s) => (s.startsWith('**') ? run(s.slice(2, -2), { ...o, bold: true }) : run(s, o)));
}
const P = (t, o = {}) => new Paragraph({ children: rich(t, o), alignment: o.align ?? AlignmentType.JUSTIFIED, spacing: { after: 140, line: 360 }, indent: o.indent ? { firstLine: 0 } : undefined });
const H1 = (t, br = true) => { heads.push([1, t]); return new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t })], pageBreakBefore: br }); };
const H2 = (t) => { heads.push([2, t]); return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t })] }); };
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: t })] });
const B = (t, lvl = 0) => new Paragraph({ children: rich(t), numbering: { reference: 'bul', level: lvl }, spacing: { after: 80, line: 340 }, alignment: AlignmentType.LEFT });
const N = (t, ref = 'num') => new Paragraph({ children: rich(t), numbering: { reference: ref, level: 0 }, spacing: { after: 80, line: 340 } });
const gap = (n = 1) => Array.from({ length: n }, () => new Paragraph({ children: [run('')] }));
const brk = () => new Paragraph({ children: [new PageBreak()] });
const center = (t, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 120, line: 300 }, children: [run(t, o)] });

let figNo = 0;
const figures = [];
function sizeOf(file) {
  const b = fs.readFileSync(file);
  if (b[0] === 0x89) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), type: 'png', data: b };
  let i = 2; // JPEG SOF scan
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), type: 'jpg', data: b };
    i += 2 + len;
  }
  throw new Error('size ' + file);
}
// width in inches (max 6.27 for A4 with 1" margins)
function FIG(file, caption, wIn = 6.2) {
  const s = sizeOf(path.join(IMG, file));
  const wpx = wIn * 96, hpx = (wpx * s.h) / s.w;
  figNo++;
  figKey[file] = figNo;
  const cap = `Figure ${figNo}: ${caption}`;
  figures.push(cap);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true, children: [new ImageRun({ type: s.type, data: s.data, transformation: { width: Math.round(wpx), height: Math.round(hpx) }, altText: { title: caption, description: caption, name: file } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 220 }, children: [run(cap, { size: 21, italics: true, color: '444444' })] }),
  ];
}
let tabNo = 0;
const tables = [];
const border = { style: BorderStyle.SINGLE, size: 4, color: '9C8478' };
function TABLE(caption, head, rows, widths, key) {
  tabNo++;
  if (key) tabKey[key] = tabNo;
  const cap = `Table ${tabNo}: ${caption}`;
  tables.push(cap);
  const total = widths.reduce((a, b) => a + b, 0);
  const ws = widths.map((w) => Math.round((w / total) * CONTENT_W));
  ws[ws.length - 1] += CONTENT_W - ws.reduce((a, b) => a + b, 0);
  const cell = (t, i, hdr, shade) => new TableCell({
    width: { size: ws[i], type: WidthType.DXA },
    borders: { top: border, bottom: border, left: border, right: border },
    shading: hdr ? { type: ShadingType.CLEAR, fill: BRAND, color: 'auto' } : shade ? { type: ShadingType.CLEAR, fill: 'F7EEDF', color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: String(t).split('\n').map((line) => new Paragraph({ spacing: { after: 0, line: 276 }, children: rich(line, { size: 21, color: hdr ? 'FFFFFF' : undefined, bold: hdr || undefined }) })),
  });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 80 }, children: [run(cap, { size: 21, bold: true })] }),
    new Table({
      width: { size: CONTENT_W, type: WidthType.DXA },
      columnWidths: ws,
      rows: [new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, i, true)) }), ...rows.map((r, ri) => new TableRow({ children: r.map((c, i) => cell(c, i, false, ri % 2 === 1)) }))],
    }),
    new Paragraph({ spacing: { after: 160 }, children: [run('')] }),
  ];
}
function CODE(lines, caption) {
  const out = [];
  if (caption) out.push(new Paragraph({ keepNext: true, spacing: { before: 120, after: 60 }, children: [run(caption, { size: 21, bold: true })] }));
  lines.split('\n').forEach((l, i, arr) => out.push(new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: 'F4F1EE', color: 'auto' },
    spacing: { after: 0, line: 252, before: i === 0 ? 40 : 0 },
    keepLines: true, keepNext: i < arr.length - 1,
    indent: { left: 200, right: 200 },
    children: [run(l.length ? l : ' ', { font: 'Courier New', size: 17 })],
  })));
  out.push(new Paragraph({ spacing: { after: 160 }, children: [run('')] }));
  return out;
}

/* ---------- content ---------- */
const REFS = fs.existsSync(path.join(__dirname,'refs.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname,'refs.json'),'utf8')) : { fig: {}, tab: {}, toc: {} };
const figKey = {}, tabKey = {};
const ref = (k) => REFS.fig[k] ? `Figure ${REFS.fig[k]}` : REFS.tab[k] ? `Table ${REFS.tab[k]}` : 'the figure below';
const heads = [];
const C = [];
const add = (...xs) => xs.flat().forEach((x) => C.push(x));

// Cover page
add(
  gap(1),
  center('A PROJECT REPORT', { size: 28, bold: true }),
  center('ON', { size: 24 }),
  gap(1),
  center('FILM MAKING STUDIO LAB', { size: 44, bold: true, color: BRAND }),
  center('A 3D CINEMATOGRAPHY LAB', { size: 32, bold: true }),
  center('An Interactive 3D Web Application for Learning Camera Angles, Shot Sizes, Framing, Composition and Camera Movement', { size: 24, italics: true, after: 400 }),
  gap(1),
  center('Submitted in partial fulfilment of the requirements for the award of the degree of', { size: 22 }),
  center('[Course Name, e.g. Bachelor of Computer Applications]', { size: 24, bold: true, after: 360 }),
  center('Submitted by', { size: 22 }),
  center('[Student Name]', { size: 26, bold: true }),
  center('Roll No.: [Roll Number]   |   Enrolment No.: [Enrolment Number]', { size: 22, after: 300 }),
  center('Under the guidance of', { size: 22 }),
  center('[Guide Name], [Designation]', { size: 24, bold: true, after: 480 }),
  center('[Department Name]', { size: 24, bold: true }),
  center('[College / Institute Name]', { size: 26, bold: true }),
  center('[University Name], [City]', { size: 22 }),
  center('Session 2026 – 2027', { size: 22, bold: true }),
);

// Certificate
add(
  brk(),
  center('CERTIFICATE', { size: 32, bold: true, after: 400 }),
  P('This is to certify that the project report entitled **"Film Making Studio Lab"** submitted by **[Student Name]** (Roll No. [Roll Number]) in partial fulfilment of the requirements for the award of the degree of **[Course Name]** at **[College / Institute Name]** is a record of bonafide work carried out by the student under my supervision and guidance during the academic session 2026–2027.'),
  P('The matter embodied in this report has not been submitted, either in part or in full, to any other university or institution for the award of any degree or diploma.'),
  gap(4),
  new Paragraph({ children: [run('[Guide Name]', { bold: true }), new TextRun({ children: [new PositionalTab({ alignment: PositionalTabAlignment.RIGHT, relativeTo: PositionalTabRelativeTo.MARGIN, leader: PositionalTabLeader.NONE })] }), run('[Head of Department]', { bold: true })] }),
  new Paragraph({ children: [run('Project Guide'), new TextRun({ children: [new PositionalTab({ alignment: PositionalTabAlignment.RIGHT, relativeTo: PositionalTabRelativeTo.MARGIN, leader: PositionalTabLeader.NONE })] }), run('Department of [Name]')] }),
  gap(3),
  new Paragraph({ children: [run('External Examiner: ____________________'), new TextRun({ children: [new PositionalTab({ alignment: PositionalTabAlignment.RIGHT, relativeTo: PositionalTabRelativeTo.MARGIN, leader: PositionalTabLeader.NONE })] }), run('Date: ____________')] }),
);

// Declaration
add(
  brk(),
  center('DECLARATION', { size: 32, bold: true, after: 400 }),
  P('I, **[Student Name]**, hereby declare that the project work entitled **"Film Making Studio Lab"** is an original work carried out by me under the guidance of **[Guide Name]**. The design, the presentation content and the interactive 3D simulation described in this report were planned, built and tested as part of this project.'),
  P('Third-party software libraries, the Microsoft Rocketbox 3D avatars (MIT licence) and film stills used for educational illustration are acknowledged in the References section. Copyright of the film stills remains with their respective owners.'),
  P('This report has not been submitted to any other university or institution for the award of any degree.'),
  gap(4),
  new Paragraph({ children: [run('Place: [City]'), new TextRun({ children: [new PositionalTab({ alignment: PositionalTabAlignment.RIGHT, relativeTo: PositionalTabRelativeTo.MARGIN, leader: PositionalTabLeader.NONE })] }), run('[Student Name]', { bold: true })] }),
  new Paragraph({ children: [run('Date: ____________'), new TextRun({ children: [new PositionalTab({ alignment: PositionalTabAlignment.RIGHT, relativeTo: PositionalTabRelativeTo.MARGIN, leader: PositionalTabLeader.NONE })] }), run('Roll No.: [Roll Number]')] }),
);

// Acknowledgement
add(
  brk(),
  center('ACKNOWLEDGEMENT', { size: 32, bold: true, after: 400 }),
  P('I would like to express my sincere gratitude to my project guide, **[Guide Name]**, for the valuable guidance, encouragement and constructive feedback given throughout this project.'),
  P('I am thankful to **[Head of Department]**, Head of the Department of [Name], and to all faculty members of **[College / Institute Name]** for providing the facilities and the academic environment needed to complete this work.'),
  P('I also thank my friends and classmates who tested the application and whose feedback helped make the explanations simpler and the controls easier to use.'),
  P('I acknowledge the open-source communities behind React, Three.js, React Three Fiber, GSAP, Vite and Zustand, and Microsoft for releasing the Rocketbox avatar library under the MIT licence.'),
  P('Finally, I thank my family and friends for their constant support and motivation.'),
  gap(3),
  new Paragraph({ alignment: AlignmentType.RIGHT, children: [run('[Student Name]', { bold: true })] }),
);

// Abstract
add(
  brk(),
  center('ABSTRACT', { size: 32, bold: true, after: 400 }),
  P('Cinematography is usually taught with static slides and photographs, so students learn the names of camera angles and shot sizes but rarely see how moving the camera changes the image. Real film equipment is expensive and not available to most learners. This project, **Film Making Studio Lab**, solves this problem with a web application that combines a cinematic presentation with a real-time interactive 3D film studio.'),
  P('The application has two linked modes. **Presentation Mode** contains 74 full-screen slides that explain camera angles (Low, High, Eye Level, Over the Shoulder, Overhead, Dutch, Worm\'s Eye and Bird\'s Eye), shot sizes (Extreme Wide to Extreme Close-Up and Insert), camera framing (Single to Crowd Shot, POV, Dirty and Clean Single), composition (Rule of Thirds, Breathing Space, Leading Lines, Depth, Fourth Wall) and **camera movement** (Pan, Tilt, Zoom, Dolly, Truck, Pedestal, Tracking, Arc, Dolly Zoom, Crane, Jib and Drone), using real film stills and 3D renders, English headings and simple Roman-Hinglish explanations. For every movement the slides explain what changes, what stays fixed and why filmmakers use it (emotion, story, audience psychology, use cases and creative perspectives), and six comparison slides separate commonly confused movements such as Pan vs Truck and Zoom vs Dolly. **3D Simulation Mode** contains a virtual sound stage with a cinema camera on a tripod, key, fill and back lights, realistic human actors, a restaurant set, an event venue and a lakeside park in which all twelve camera movements play on their real rigs (tripod, dolly track, pedestal, crane, jib and drone). A split screen shows the 3D workspace and the actual image seen by the virtual camera side by side, including physically based depth of field.'),
  P('Every technique on a slide has a "Go to 3D Simulation" button that moves the camera to the correct position with a smooth GSAP animation, and a "Back to Presentation" button returns to the same slide. Students can also move, tilt, roll and zoom the camera with the keyboard and mouse, change focus and aperture, select any object to read what it does, play, scrub and compare camera movements side by side, and switch to a Clean Cinematic View that hides every label and helper while keeping the scene, lighting and movement.'),
  P('The system is built with **React 18, TypeScript, Three.js, React Three Fiber, Drei, GSAP, Zustand and Vite**. It runs entirely in the browser with no server, and is delivered in three forms: a shareable live link, a ZIP for Netlify hosting, and a single offline HTML file. Testing with automated Playwright scripts confirmed that all 74 slides fit the screen, all 48 techniques open correctly in the 3D lab and no console errors occur.'),
  new Paragraph({ spacing: { before: 200 }, children: [run('Keywords: ', { bold: true }), run('cinematography education, WebGL, Three.js, React Three Fiber, interactive 3D simulation, camera angles, shot sizes, camera movement, e-learning.', { italics: true })] }),
);

// TOC
add(
  brk(),
  center('TABLE OF CONTENTS', { size: 32, bold: true, after: 300 }),
  { TOC_MARK: true },
);

/* ---------- Chapter 1 ---------- */
add(
  H1('Chapter 1: Introduction'),
  H2('1.1 Background'),
  P('Every film is a series of decisions about where the camera stands, how much of the subject it shows and who appears inside the frame. These decisions are called the **language of the camera**. A low angle makes a character look powerful; a close-up makes the audience feel an emotion; an over-the-shoulder shot places the viewer inside a conversation. Learning this language is the first step for any filmmaker, including the new generation of creators who make films with AI video tools, where the prompt must describe the camera precisely.'),
  P('In a traditional classroom these ideas are explained with a slide deck and a few example photographs. The student sees the result but not the cause: the camera position, height, lens and distance that produced that image are invisible. Hands-on practice needs a camera, a tripod, lights and actors, which most institutes cannot provide for every student.'),
  P('Modern web browsers can render real-time 3D graphics through **WebGL**. Libraries such as Three.js and React Three Fiber make it possible to build a complete virtual film studio that runs on an ordinary laptop, without installing any software. This project uses that capability to build an interactive film making studio lab.'),
  H2('1.2 Problem Statement'),
  P('Learners of film making need to understand camera angles, shot sizes, camera framing, composition and camera movement. The usual learning material has the following problems:'),
  B('Static slides showed only the final image and never the camera position that created it.'),
  B('There was no way to compare two techniques (for example Low Angle vs High Angle) on the same subject in the same environment.'),
  B('Camera movements are especially hard to learn from still images: students confuse Pan with Truck, Zoom with Dolly and Tilt with Pedestal because the frame changes in a similar direction, while the physical cause is completely different.'),
  B('Physical film equipment was not available for every student to practise with.'),
  B('Many students were more comfortable with Hinglish than with technical English, so purely English material was hard to follow.'),
  B('Existing 3D tools (Blender, Unreal Engine, camera simulators) are heavy, need installation and powerful hardware, and are too complex for a first lesson.'),
  P('The project therefore had to deliver a single, easy-to-open learning tool that explains each technique and lets the student see and control the camera that produces it.'),
  H2('1.3 Objectives'),
  N('To design a premium, cinema-themed presentation of 74 slides covering camera angles, shot sizes, camera framing, composition, camera movement and the director\'s mindset.'),
  N('To build a real-time 3D film studio in the browser with a cinema camera, tripod, three-point lighting, props and realistic human actors.'),
  N('To show the true camera image in a Live Camera View, side by side with the 3D workspace, including lens focal length and depth of field.'),
  N('To provide 48 technique presets that animate the camera to each technique, while never fighting the student\'s manual control.'),
  N('To simulate twelve camera movements on their real equipment, compare similar movements in sync, and explain the psychology behind each movement.'),
  N('To let the user hide every overlay with one click (Clean Cinematic View) without disabling any control.'),
  N('To link every slide to its 3D technique and return to the exact slide afterwards.'),
  N('To explain every object and technique in simple Roman Hinglish, with English headings.'),
  N('To make the application work with no server: as a live link, on Netlify, and as a single offline HTML file.'),
  H2('1.4 Scope of the Project'),
  P('The project covers the core cinematography topics: eight camera angles, eight shot sizes, ten framing types, seven composition techniques and twelve camera movements, together with an introduction to camera language, the psychology of movement and a final summary. It is designed for classroom projection (1920 × 1080) and for individual practice on laptops and desktops. Mobile phones can open the presentation, but the 3D simulation is intended for larger screens with a keyboard and mouse.'),
  P('The project does not record video, does not require user accounts and stores no personal data. Handheld and Steadicam movement, lighting control and a quiz mode are listed as future scope.'),
  H2('1.5 Target Users'),
  ...TABLE('Target users and their needs', ['User', 'Need', 'How the system helps'], [
    ['Teacher / trainer', 'Explain concepts clearly', 'Full-screen slides, keyboard navigation, one-click jump to the 3D demo'],
    ['Student (beginner)', 'Understand why each shot is used', 'Hinglish explanations, real film examples, live camera view'],
    ['Student (practice)', 'Try the camera personally', 'Manual WASD / mouse control, focus and aperture controls'],
    ['AI filmmaker', 'Describe shots precisely in prompts', 'Correct names, lens values and camera heights for each technique'],
  ], [2, 3, 4]),
);

/* ---------- Chapter 2 ---------- */
add(
  H1('Chapter 2: Literature Review and Existing Systems'),
  H2('2.1 How Cinematography Is Usually Taught'),
  P('Film schools teach camera grammar through lectures, books with annotated stills, and practical shoots. Classic references such as Mascelli\'s "The Five C\'s of Cinematography" and Brown\'s "Cinematography: Theory and Practice" define camera angles, shot sizes and composition rules that are still used today. These definitions formed the content of the slides in this project.'),
  P('The practical part of this teaching depends on equipment. A student learns what a 100 mm lens does to a face only after looking through one. Where equipment is limited, students take turns, and a large class may get only minutes of hands-on time.'),
  H2('2.2 Existing Digital Approaches'),
  H3('2.2.1 Slide decks and videos'),
  P('PowerPoint presentations and YouTube explainers are easy to share, but they are passive. The learner cannot change the camera or compare two setups on the same scene.'),
  H3('2.2.2 Professional 3D software'),
  P('Blender, Unreal Engine and Cinema 4D can simulate any camera, and previsualisation tools are used in the film industry. However, they require installation, a powerful GPU and many hours of training before a beginner can place a camera. They are not suitable for a first cinematography lesson.'),
  H3('2.2.3 Online camera simulators'),
  P('Some websites offer camera exposure simulators (ISO, shutter, aperture) using fixed photographs. They teach exposure well but do not show camera position, height or framing in a 3D space.'),
  H2('2.3 Comparison with the Proposed System'),
  ...TABLE('Comparison of existing approaches with the proposed system', ['Feature', 'Slides / video', 'Blender / Unreal', 'Exposure simulators', 'This project'], [
    ['Explains theory', 'Yes', 'No', 'Partly', 'Yes (74 slides)'],
    ['Camera movement on real rigs', 'Video only', 'Yes, manual setup', 'No', 'Yes (12 movements)'],
    ['Real film examples', 'Yes', 'No', 'No', 'Yes (24 stills)'],
    ['Interactive camera position', 'No', 'Yes', 'No', 'Yes'],
    ['Live camera image + DOF', 'No', 'Yes', 'Partly', 'Yes'],
    ['One-click technique demo', 'No', 'No', 'No', 'Yes (48 presets)'],
    ['Installation needed', 'No', 'Yes, heavy', 'No', 'No (browser)'],
    ['Works offline', 'Partly', 'Yes', 'No', 'Yes (single HTML)'],
    ['Hinglish explanations', 'Rare', 'No', 'No', 'Yes'],
    ['Learning curve', 'Low', 'Very high', 'Low', 'Low'],
  ], [3, 2, 2, 2, 2]),
  H2('2.4 Summary of the Gap'),
  P('No existing low-cost tool combined clear lesson slides, real film examples and a controllable 3D camera with a true live view, in the learner\'s own language, without installation. This project fills that gap.'),
);

/* ---------- Chapter 3 ---------- */
add(
  H1('Chapter 3: Requirement Analysis', false),
  H2('3.1 Functional Requirements'),
  ...TABLE('Functional requirements', ['ID', 'Requirement', 'Priority'], [
    ['FR-01', 'Show a home screen with entry points to Presentation, 3D Simulation, Learning Objectives and Final Summary', 'High'],
    ['FR-02', 'Display 74 slides with next / previous, keyboard arrows, progress bar and full-screen mode', 'High'],
    ['FR-03', 'Show real film stills for each technique; two images per technique where available, changed only manually', 'High'],
    ['FR-04', 'Open any image in a large viewer with its explanation beside it', 'High'],
    ['FR-05', 'Render a 3D studio with cinema camera, tripod, lights, actors and props', 'High'],
    ['FR-06', 'Show a Live Camera View rendered from the virtual camera', 'High'],
    ['FR-07', 'Provide Workspace, Live and Split view modes (Split by default)', 'High'],
    ['FR-08', 'Provide 48 technique presets with smooth automatic camera moves', 'High'],
    ['FR-09', 'Allow manual camera control by keyboard, mouse and on-screen buttons; manual input cancels auto moves', 'High'],
    ['FR-10', 'Link each slide to its preset and return to the same slide', 'High'],
    ['FR-11', 'Select a 3D object, highlight it and show an information panel', 'Medium'],
    ['FR-12', 'Show / hide labels; turn object interaction on or off', 'Medium'],
    ['FR-13', 'Hide equipment while keeping the lights working', 'Medium'],
    ['FR-14', 'Show a second actor for OTS and framing lessons', 'Medium'],
    ['FR-15', 'Provide a restaurant set for camera framing lessons', 'Medium'],
    ['FR-16', 'Export: offline HTML, Netlify ZIP and PDF handouts', 'Medium'],
    ['FR-17', 'Play twelve camera movements on their real rigs with play / pause, reset, speed, time scrubber and both directions', 'High'],
    ['FR-18', 'Compare similar movements: synchronised (ghost rig) or one after the other, with live view A / B', 'High'],
    ['FR-19', 'Explain each movement on slides: what changes, what stays fixed, emotion, story, audience psychology, use cases, perspectives', 'High'],
    ['FR-20', 'Show / hide text, annotations, camera path, HUD, grid and equipment independently; one-click Clean Cinematic View', 'High'],
    ['FR-21', 'Keep visibility choices across techniques and when leaving and re-opening the simulation; Reset never changes them', 'Medium'],
  ], [1, 6, 1.3]),
  H2('3.2 Non-Functional Requirements'),
  B('**Usability:** a first-time student should reach the 3D demo of any technique in one click.'),
  B('**Performance:** the presentation should open instantly; the 3D scene should load in a few seconds and run smoothly on a normal laptop GPU.'),
  B('**Language:** headings and buttons in English; explanations in Roman-script Hinglish only (no Devanagari).'),
  B('**Visual design:** premium vintage-cinema look with a fixed brown, orange, cream and gold palette; no blue or purple, no cartoon style, no glass effects.'),
  B('**Portability:** must run in Chrome, Edge and Firefox on Windows, macOS and Linux with no installation.'),
  B('**Offline use:** must work from a single file without internet.'),
  B('**Maintainability:** typed code (TypeScript), small components, all text and presets kept in data files.'),
  B('**Privacy:** no login, no tracking, no personal data stored.'),
  B('**Clean output:** no text or user interface is ever rendered into the 3D image; all labels are HTML overlays, so the Live Camera View is always a clean frame.'),
  H2('3.3 Hardware Requirements'),
  ...TABLE('Hardware requirements', ['Component', 'Minimum', 'Recommended'], [
    ['Processor', 'Dual-core 2 GHz', 'Quad-core 2.5 GHz or better'],
    ['RAM', '4 GB', '8 GB or more'],
    ['Graphics', 'Integrated GPU with WebGL 2', 'Dedicated or modern integrated GPU'],
    ['Display', '1366 × 768', '1920 × 1080 (projector or monitor)'],
    ['Input', 'Mouse / touchpad', 'Keyboard + mouse'],
    ['Storage', '50 MB free (offline HTML)', '100 MB'],
  ], [2, 3, 3]),
  H2('3.4 Software Requirements'),
  ...TABLE('Software requirements', ['Purpose', 'Software'], [
    ['Operating system (user)', 'Windows 10/11, macOS, Linux, ChromeOS'],
    ['Browser (user)', 'Google Chrome, Microsoft Edge or Firefox (latest)'],
    ['Development runtime', 'Node.js 22 and npm'],
    ['Code editor', 'Visual Studio Code'],
    ['Language', 'TypeScript 5.6, HTML5, CSS3'],
    ['Frameworks / libraries', 'React 18, Three.js, React Three Fiber, Drei, GSAP, Zustand, Lucide'],
    ['Build tool', 'Vite 5 with vite-plugin-singlefile'],
    ['Testing', 'Playwright with headless Chromium'],
    ['Image processing', 'Python 3 with Pillow (cropping film stills)'],
  ], [2, 5]),
  H2('3.5 Feasibility Study'),
  H3('3.5.1 Technical feasibility'),
  P('All required technologies are mature, open-source and well documented. Browsers on ordinary laptops support WebGL 2, which is enough for real-time shadows, physically based materials and post-processing. The project was therefore technically feasible.'),
  H3('3.5.2 Economic feasibility'),
  P('Every library used is free and open-source. The 3D actors come from the Microsoft Rocketbox library under the MIT licence. Hosting is free on Netlify or through the shared link, and the offline file needs no hosting at all. The only cost is development time.'),
  H3('3.5.3 Operational feasibility'),
  P('Teachers already present slides, so the presentation mode fits their existing workflow. Students only need a browser. The one-click link between slides and simulation means no training is needed to use the 3D part.'),
);

/* ---------- Chapter 4 ---------- */
add(
  H1('Chapter 4: Technology Stack'),
  P(`This chapter describes each technology used in the project and why it was chosen. ${ref('d-stack.png')} summarises the stack.`),
  ...FIG('d-stack.png', 'Technology stack of the project', 5.4),
  H2('4.1 TypeScript'),
  P('TypeScript adds static types to JavaScript. Every component, preset and store field in the project is typed, so mistakes such as a missing preset field or a wrong prop are caught by the compiler (tsc) before the site runs. The data structures for presets, slides and object information are defined as TypeScript interfaces.'),
  H2('4.2 React 18'),
  P('React is a JavaScript library for building user interfaces from reusable components. The whole application, including the 3D scene, is a tree of React function components that use hooks (useState, useEffect, useMemo, useRef). React\'s lazy loading is used so that the heavy 3D code loads only when the simulation is opened, keeping the presentation fast.'),
  H2('4.3 Three.js'),
  P('Three.js is the 3D engine. It provides the WebGL renderer, perspective cameras, spot, point and hemisphere lights with soft shadows, physically based materials (MeshStandardMaterial and MeshPhysicalMaterial), the GLTF loader for the actors, render targets and custom shaders. ACES filmic tone mapping gives the image a cinematic look.'),
  H2('4.4 React Three Fiber and Drei'),
  P('React Three Fiber (R3F) is a React renderer for Three.js. Meshes, lights and groups are written as JSX elements, and the useFrame hook runs code every frame. Drei is a helper library for R3F; this project uses its OrbitControls (for the observer camera in the workspace), Environment and Lightformer (soft studio reflections) and RoundedBox.'),
  H2('4.5 GSAP'),
  P('GreenSock Animation Platform (GSAP) is a high-performance animation library. When a preset is selected, GSAP tweens the camera rig values (position, target, focal length, f-stop, roll) to the new setup with an ease-in-out curve. GSAP tweens can be killed instantly, which is how manual input takes priority over automatic moves.'),
  H2('4.6 Zustand'),
  P('Zustand is a small state-management library. A single store holds the application mode, current slide, return slide, selected preset, view mode, control mode, selected object and the toggles (labels, guides, equipment, second actor). Components subscribe only to the fields they need, so the 3D scene does not re-render when unrelated UI changes. Values that change every frame (the camera rig) are kept in a separate mutable object for performance.'),
  H2('4.7 Vite'),
  P('Vite is the development server and build tool. It provides instant hot reload during development and produces an optimised production build with hashed file names and code splitting. A second build mode, using vite-plugin-singlefile, inlines all JavaScript, CSS and fonts into one HTML file for offline use.'),
  H2('4.8 Lucide Icons and Fonts'),
  P('Lucide React provides clean line icons for buttons (camera, eye, lamp, users, etc.). Three self-hosted font families from Fontsource give the premium look: **Playfair Display** (serif headings), **Inter** (body text) and **JetBrains Mono** (camera readouts and labels). Only the Latin subset is included to keep the files small.'),
  H2('4.9 Microsoft Rocketbox Avatars'),
  P('Rocketbox is a library of 115 rigged human avatars released by Microsoft under the MIT licence. Two avatars (an adult man and an adult woman) were selected as the actors. Their FBX files were converted to glTF so that they can be loaded by Three.js on any static host.'),
  H2('4.10 Playwright'),
  P('Playwright is a browser automation library. It was used to open the site in headless Chromium, navigate through every slide, open the simulation, click presets and toggles, take screenshots and collect console errors. It was also used to render the 3D stills shown on some slides.'),
  ...TABLE('Libraries and versions', ['Package', 'Version', 'Role'], [
    ['react / react-dom', '18.3', 'UI components'],
    ['three', '0.169', '3D engine'],
    ['@react-three/fiber', '8.18', 'React renderer for Three.js'],
    ['@react-three/drei', '9.122', 'R3F helpers'],
    ['gsap', '3.15', 'Camera animations'],
    ['zustand', '5.1', 'Global state'],
    ['lucide-react', '1.91', 'Icons'],
    ['@fontsource/*', '5.3', 'Self-hosted fonts'],
    ['typescript', '5.6', 'Type checking'],
    ['vite', '5.4', 'Dev server and build'],
    ['vite-plugin-singlefile', '2.3', 'Offline single-file build'],
  ], [3, 1.3, 3]),
);

/* ---------- Chapter 5 ---------- */
add(
  H1('Chapter 5: System Design'),
  H2('5.1 System Architecture'),
  P(`The application follows a layered architecture (${ref('d-architecture.png')}). The **presentation layer** contains the screens the user sees. The **state layer** holds shared data: the Zustand store, the mutable camera rig and a registry of selectable 3D objects. The **3D engine layer** renders the scene with React Three Fiber, Three.js, Drei and GSAP. The **data and asset layer** contains presets, slide text, photos, 3D models and fonts. Everything runs inside the browser; no server or database is needed.`),
  ...FIG('d-architecture.png', 'Layered system architecture', 6.2),
  H2('5.2 Application Modes (State Diagram)'),
  P(`The application has three main modes stored in the store field mode: home, presentation and simulation. The lightbox is an overlay on top of the presentation. When the user goes from a slide to the simulation, the slide number is saved as returnSlide so that "Back to Presentation" opens the same slide (${ref('d-states.png')}).`),
  ...FIG('d-states.png', 'State diagram of application modes', 6.2),
  H2('5.3 Component Hierarchy'),
  P(`${ref('d-components.png')} shows the main React components. App renders the top navigation and the active mode. Presentation uses SlideRenderer for slide content and SlideNavigation for the bottom bar. Simulation contains the 3D canvas (ThreeDScene) and the HTML overlays: controls, info panel, live view frame and labels. All 3D objects live inside one WebGL canvas.`),
  ...FIG('d-components.png', 'React component hierarchy', 5.8),
  H2('5.4 Data Flow Diagrams'),
  P(`The context diagram (Level 0, ${ref('d-dfd0.png')}) shows the system as a single process. The user sends clicks, key presses and mouse drags and receives slides, the live camera image and explanations. The system reads static assets and sends draw calls to the GPU.`),
  ...FIG('d-dfd0.png', 'Data flow diagram — Level 0 (context diagram)', 6.2),
  P(`The Level 1 diagram (${ref('d-dfd1.png')}) breaks the system into five processes: navigating slides, selecting a technique, manual camera control, animating the camera rig and rendering the scene. Data stores D1–D4 hold slide content, presets, 3D models and the global store. Manual control feeds into the animation process and cancels any running tween.`),
  ...FIG('d-dfd1.png', 'Data flow diagram — Level 1', 6.2),
  H2('5.5 Use Case Diagram'),
  P(`There are two human actors, the teacher and the student, and the browser as a system actor that renders the 3D scene (${ref('d-usecase.png')}). The teacher mainly presents slides and jumps to demos; the student also explores the camera, focus and objects and downloads the offline material.`),
  ...FIG('d-usecase.png', 'Use case diagram', 5.0),
  H2('5.6 Sequence Diagram: Slide to Simulation and Back'),
  P(`${ref('d-sequence.png')} shows the messages exchanged when a student clicks "Go to 3D Simulation" on the Over the Shoulder slide and later returns.`),
  ...FIG('d-sequence.png', 'Sequence diagram of slide ↔ simulation linking', 5.2),
  H2('5.7 3D Scene Graph'),
  P(`The 3D scene is a tree of objects (${ref('d-scenegraph.png')}). Lights, the studio environment, the restaurant set, the actors, the cinema camera and the workspace helpers are children of the root scene. The restaurant set is mounted only for framing presets, and the side table only in the studio.`),
  ...FIG('d-scenegraph.png', 'Scene graph of the 3D studio', 6.2),
  H2('5.8 Coordinate System and Camera Rig'),
  P(`The main actor stands at the world origin facing +Z, with eye height 1.63 m. All presets are defined in metres in this space. ${ref('d-rig.png')} shows a top view with some camera positions and the values stored for each preset.`),
  ...FIG('d-rig.png', 'Coordinate system (top view) and camera rig values', 6.0),
  H2('5.9 Data Design'),
  P('The project has no database. All data is stored in typed TypeScript modules, which makes it easy to edit content without changing logic.'),
  ...TABLE('Main data structures', ['File', 'Structure', 'Contents'], [
    ['data/presets.ts', 'Preset[]', 'id, title, group, scene, slide, rigMode, position, target, roll, focal, fStop, info {what, why, effect, position}'],
    ['data/photos.ts', 'Record<id, string[]>', 'Photo files for each technique (one or two per technique)'],
    ['data/objects.ts', 'Record<id, ObjectInfo>', 'name, category, what, use, tip for every selectable object'],
    ['state/store.ts', 'Zustand store', 'mode, slide, returnSlide, presetId, viewMode, controlMode, toggles'],
    ['state/rig.ts', 'mutable object', 'camera position, pan, tilt, roll, focal, fStop, focus, exposure'],
    ['data/movements.ts', 'MoveDef[]', 'id, equipment, variants, duration, sample(t, variant) → camera + cast poses'],
    ['data/moveContent.ts', 'Record<MoveId, MoveInfo>', 'what, changes, fixed, directions, emotion, story, psychology, uses, perspectives, example'],
    ['store: vis / cinematic', 'object + flag', 'text, annotations, path, hud, grid; Clean Cinematic View'],
  ], [2, 2, 5]),
);

/* ---------- Chapter 6 ---------- */
add(
  H1('Chapter 6: Implementation'),
  H2('6.1 Project Structure'),
  P(`The source code has about 12,700 lines across 56 files. ${ref('files')} lists the most important files.`),
  ...TABLE('Important source files', ['File', 'Lines', 'Purpose'], [
    ['components/presentation/SlideRenderer.tsx', '1277', 'Slide list and the angle, size, framing and composition slides'],
    ['components/presentation/MoveSlides.tsx', '441', 'Camera Movement slides (how, why, comparisons, psychology)'],
    ['components/presentation/MoveVisuals.tsx', '168', 'Animated camera path diagrams'],
    ['components/presentation/Visuals.tsx', '273', 'Still (photo + pager), diagrams, shot ladder'],
    ['components/presentation/Lightbox.tsx', '82', 'Large image viewer with side explanation'],
    ['components/simulation/Simulation.tsx', '214', 'Toolbar, view modes, keyboard map'],
    ['components/simulation/CinemaCamera.tsx', '454', 'Detailed 3D camera, lens and tripod'],
    ['components/simulation/StudioEnvironment.tsx', '458', 'Sound stage floor, walls, cyclorama'],
    ['components/simulation/RestaurantSet.tsx', '258', 'Diner set for framing lessons'],
    ['components/simulation/Actors.tsx', '319', 'Rocketbox actors, seated pose, procedural walk'],
    ['components/simulation/MoveEquipment.tsx', '524', 'Dolly track, pedestal, crane, jib, drone, path, ghost rig'],
    ['components/simulation/MoveLabUI.tsx', '158', 'Movement dock: play, scrub, speed, compare'],
    ['components/simulation/DisplayControls.tsx', '170', 'Display menu and Clean Cinematic View'],
    ['components/simulation/StudioLights.tsx', '212', 'Key, fill, back and ambient lights'],
    ['components/simulation/RenderPipeline.tsx', '143', 'Two viewports + DOF pass per frame'],
    ['components/simulation/dofShader.ts', '104', 'GLSL depth-of-field shader'],
    ['state/rig.ts', '360', 'Camera rig, manual moves, preset tweens'],
    ['state/moves.ts', '262', 'Movement playback, comparisons, scrubbing'],
    ['data/movements.ts', '228', 'Twelve movements as functions of time'],
    ['data/moveContent.ts', '430', 'Movement teaching content in Hinglish'],
    ['data/presets.ts', '643', '48 presets with Hinglish info'],
    ['three/textures.ts', '392', 'Procedural canvas textures'],
  ], [4.5, 1, 4], 'files'),
  H2('6.2 Visual Design System'),
  P(`A strict palette gives the whole product a vintage-cinema identity (${ref('palette')}). Dark chocolate backgrounds make photos and the live view stand out, orange is used for actions and highlights, and cream and ivory are used for text.`),
  ...TABLE('Colour palette', ['Name', 'Hex', 'Used for'], [
    ['Charcoal', '#171311', 'Deepest background, viewport frames'],
    ['Chocolate', '#24130F', 'Page background'],
    ['Deep Brown', '#321A13', 'Panels and cards'],
    ['Burnt Orange', '#B84B27', 'Pressed buttons, accents'],
    ['Orange', '#D46A39', 'Primary actions, selection highlight'],
    ['Gold', '#D9A66B', 'Eyebrow labels, small headings'],
    ['Cream', '#F2E4C9', 'Body text'],
    ['Ivory', '#FAF3E7', 'Headings'],
  ], [2, 1.5, 4], 'palette'),
  H2('6.3 Presentation Module'),
  P('Slides are designed on a fixed 1920 × 1080 stage that is scaled with a CSS transform to fit any screen, so the layout looks identical on a laptop and a projector. Elements appear with staggered reveal animations (classes r1 to r8). The slide list is an array of objects with a title and a render function, which makes it easy to insert new slides; the later Framing, Composition and Camera Movement sections were added this way. The Camera Movement slides are generated from the movement content data, two per movement.'),
  ...TABLE('Slides of the presentation', ['No.', 'Section', 'Content'], [
    ['1–3', 'Introduction', 'Title, learning goals, camera language'],
    ['4–8', 'Camera Angles', 'Two-up comparisons and the Overhead / Bird\'s Eye / Worm\'s Eye comparison'],
    ['9–12', 'Shot Sizes', 'Extreme Wide to Insert with shot ladder figure'],
    ['13–20', 'Camera Framing', 'Single to Crowd Shot, POV, OTS, Dirty and Clean Single, recap'],
    ['21–37', 'Composition', 'Rule of Thirds, Center, Breathing Space, Leading Lines, Depth, Fourth Wall, storytelling, recap'],
    ['38–39', 'Camera Movement', 'Section intro with movement map; The Psychology Behind Camera Movements'],
    ['40–63', 'Camera Movement', 'Twelve movements, two slides each: How It Works and Why Do Filmmakers Use This Movement?'],
    ['64–69', 'Movement Differentiation', 'Tracking vs Truck, Pan vs Truck, Zoom vs Dolly, Tilt vs Pedestal, Crane vs Jib, Drone vs Crane'],
    ['70–71', 'Camera Movement', 'One Movement — Different Storytelling Purposes; recap'],
    ['72–74', 'Wrap-Up', 'Director\'s mindset, Five Fundamentals summary, Thank You'],
  ], [1, 2.4, 6]),
  H3('6.3.1 The Still component'),
  P('Every photo on a slide is a Still component. It looks up the list of photos for the technique, shows the first one with a caption bar underneath (no text is ever drawn over the image), and shows a manual "1 / 2" pager when there are two examples. Images never change automatically. A "View" button or a click opens the lightbox. For the framing slide, an optional dashed outline marks the foreground shoulder of the second character.'),
  H3('6.3.2 Lightbox'),
  P('The lightbox is rendered through a React portal at the top of the page. The image fills the left side and the explanation (definition, purpose, example) is shown on the right in large text. A key handler registered in the capture phase stops arrow keys from also changing the slide underneath; Escape closes the viewer.'),
  H2('6.4 3D Simulation Module'),
  H3('6.4.1 Studio and lighting'),
  P('The sound stage has a concrete floor, acoustic wall panels and a curved cyclorama, all textured with procedural canvas textures, so no image files are needed for the set. Lighting follows the classic three-point setup: a key light with a softbox, a fill light with an octabox and a back light (fresnel), each a Three.js spot light with soft shadows. A hemisphere light and environment lightformers add soft bounce light. The light stands and fixtures are wrapped in an Equipment group that can be hidden, while the light sources themselves stay outside it, so the image keeps its lighting.'),
  H3('6.4.2 Cinema camera and tripod'),
  P('The cinema camera is a detailed model with body, lens with focus, zoom and aperture rings, monitor, top handle and tally light, mounted on a tripod head with pan and tilt handles. Its position and orientation are driven by the rig every frame, so students see the physical camera move in the workspace while its image updates in the live view.'),
  H3('6.4.3 Camera rig and presets'),
  P(`The rig is a plain mutable object holding position, look-at target, pan, tilt, roll, focal length, f-stop, focus distance and exposure. Manual controls change it directly; presets animate it with GSAP. Before any manual change, the running tween is killed, so automatic moves never fight the user. In tripod mode the camera height and position are constrained like a real tripod; free mode allows any position (used for overhead and bird's eye shots). ${ref('presets')} lists all presets.`),
  ...TABLE('Camera presets', ['Preset', 'Group', 'Position (x, y, z) m', 'Lens', 'f-stop'], [
    ['Low Angle', 'Angle', '0.35, 0.72, 2.6', '32 mm', '2.8'],
    ['High Angle', 'Angle', '0.3, 2.55, 2.3', '28 mm', '4'],
    ['Eye Level', 'Angle', '0, 1.63, 2.7', '50 mm', '2.8'],
    ['Over the Shoulder', 'Angle', '0, 1.57, 2.2', '40 mm', '2.8'],
    ['Overhead', 'Angle', '0.35, 4.3, 0.12', '24 mm', '5.6'],
    ['Dutch Angle (roll 18°)', 'Angle', '0, 1.6, 2.6', '40 mm', '2.8'],
    ["Worm's Eye", 'Angle', '0.1, 0.1, 1.25', '16 mm', '5.6'],
    ["Bird's Eye", 'Angle', '7, 16, 12', '24 mm', '8'],
    ['Extreme Wide', 'Size', '2.5, 1.8, 24', '24 mm', '8'],
    ['Wide', 'Size', '0.2, 1.5, 7.2', '35 mm', '5.6'],
    ['Medium Wide', 'Size', '0.1, 1.5, 4.6', '50 mm', '4'],
    ['Medium', 'Size', '0, 1.55, 3.3', '50 mm', '2.8'],
    ['Medium Close-Up', 'Size', '0, 1.6, 2.4', '50 mm', '2'],
    ['Close-Up', 'Size', '0, 1.65, 2.0', '85 mm', '2'],
    ['Extreme Close-Up', 'Size', '0, 1.632, 0.64', '100 mm', '4'],
    ['Insert', 'Size', '0.92, 1.2, 0.68', '60 mm', '2.8'],
    ['Single Shot', 'Framing', '0.36, 1.27, 2.22', '40 mm', '2.8'],
    ['Clean Single', 'Framing', '0.62, 1.22, 1.62', '32 mm', '2.8'],
  ], [3, 1.4, 3, 1.3, 1.1], 'presets'),
  ...FIG('d-preset.png', 'Flowchart of preset selection and manual override', 4.3),
  H3('6.4.4 Manual controls'),
  ...TABLE('Keyboard controls in the simulation', ['Key', 'Action'], [
    ['W / S', 'Move camera forward / backward'],
    ['A / D', 'Move camera left / right'],
    ['Q / E', 'Lower / raise camera height'],
    ['Arrow keys', 'Pan left / right, tilt up / down'],
    ['Z / C', 'Roll left / right (Dutch angle)'],
    ['+ / −', 'Zoom in / out (focal length)'],
    ['[ / ]', 'Focus nearer / farther'],
    ['Shift (hold)', 'Faster movement'],
    ['Mouse drag (workspace)', 'Orbit the observer view'],
    ['Mouse drag (live view)', 'Pan and tilt the cinema camera'],
    ['Scroll', 'Zoom'],
    ['Esc', 'Deselect object / back'],
  ], [2, 5]),
  H3('6.4.5 Rendering pipeline and depth of field'),
  P(`A single WebGL canvas covers the whole simulation. Every frame, the RenderPipeline component renders the scene twice using scissor rectangles (${ref('d-pipeline.png')}). First, the observer camera renders the workspace into the left panel. Second, the cinema camera renders into a HalfFloat render target with a depth texture; workspace-only helpers (labels, frustum lines) are hidden for this pass. A custom GLSL shader then computes a physically based circle of confusion from the focal length, f-stop, focus distance and sensor size, blurs out-of-focus areas, applies exposure, ACES tone mapping, a light vignette and film grain, and draws the result into the live view panel. Because the live view is a real render, the framing students see is exactly what the virtual camera captures.`),
  ...FIG('d-pipeline.png', 'Multi-viewport rendering pipeline with depth-of-field pass', 5.6),
  H3('6.4.6 Realistic actors'),
  P('The Rocketbox avatars arrive in a T-pose (arms straight out). At load time the code rotates the upper-arm and forearm bones in world space with an aimBone helper so the arms hang naturally beside the body, and a subtle breathing motion is added to the spine every frame. Materials are replaced with physically based materials using the colour and normal maps; hair and eyelashes use alpha testing. For the restaurant set, a second set of bone rotations bends the thighs and knees into a seated pose and rests the forearms on the table; the pose switches automatically when a framing preset is chosen.'),
  ...FIG('d-assets.png', 'Asset pipeline for actors, photos and slide renders', 5.4),
  H3('6.4.7 Restaurant set'),
  P('The restaurant set is built like a real film set inside the studio: two wall flats with sunlit venetian blinds, a channel-tufted leather booth, a laminate table with chrome edge, a chair for the second actor, coffee mugs, a sugar dispenser, a matchbox, a pendant lamp and a corner plant. All textures (checker floor, blinds, leather) are generated with the HTML canvas. The flats do not cast shadows, so the studio lights outside the set still reach the actors. Light intensity is reduced in this small set, as a gaffer would do.'),
  H3('6.4.8 Object selection and annotations'),
  P('Every important object is wrapped in a Selectable component that registers it in a registry. Clicking in the workspace casts a ray, finds the selectable group, highlights it with an orange emissive tint and opens an information panel with "What is it", "Function" and "Pro tip" in Hinglish. Labels are HTML elements positioned each frame by projecting 3D anchor points to the screen; a simple collision pass prevents labels from overlapping, and labels for small parts appear only when the observer is close.'),
  H2('6.5 Slide ↔ Simulation Linking'),
  P('A SimButton on each technique calls openSimulation(presetId, slide). The store saves the current slide as returnSlide, switches to simulation mode and selects the preset, which starts the camera animation. The second actor and the restaurant scene are switched on automatically when the preset needs them. "Back to Presentation" restores the saved slide.'),
  H2('6.6 Language Implementation'),
  P('All headings, buttons and labels are in English, and all explanations are written in Roman-script Hinglish so that students understand them easily, for example: "Camera ko subject ke eye level se neeche rakho aur lens ko upward tilt karo."'),
  H2('6.7 Camera Movement Module'),
  P('The Camera Movement module teaches how the camera moves and why. It adds 34 slides and a Movement Lab inside the simulation. Both use the same movement definitions, so the diagrams on the slides, the 3D lab and the rendered stills always agree.'),
  H3('6.7.1 Movements as functions of time'),
  P('Each movement is stored in data/movements.ts as a function sample(t, variant) of normalised time t from 0 to 1. It returns the camera position, the point it looks at, the focal length and f-stop, and the pose of each character (position, facing and walking phase). Pan keeps the position fixed and turns the aim; Truck moves the position sideways and keeps the aim straight ahead; Zoom changes only the focal length; Dolly changes only the distance; Pedestal changes only the height; Arc moves on a circle around the subject; Dolly Zoom moves the camera and changes the focal length in proportion to the distance so the subject keeps the same size while the background stretches. Crane and Jib move the camera on the tip of an arm around a pivot, and the drone flies freely. All movements run in the park set, where a lamp post in the foreground and a gazebo and lake in the background make parallax easy to see.'),
  ...TABLE('Camera movements in the lab', ['Movement', 'Physically changes', 'Stays fixed', 'Rig in 3D'], [
    ['Pan', 'Horizontal direction', 'Position, height', 'Tripod, fluid head'],
    ['Tilt', 'Vertical direction', 'Position, height', 'Tripod, fluid head'],
    ['Zoom', 'Focal length (35 → 115 mm)', 'Camera position', 'Tripod, zoom lens'],
    ['Dolly', 'Distance to subject', 'Focal length', 'Dolly on rails'],
    ['Truck', 'Sideways position', 'Lens direction', 'Dolly on rails'],
    ['Pedestal', 'Camera height', 'Lens direction (level)', 'Studio pedestal'],
    ['Tracking', 'Position, following the subject', 'Distance and framing', 'Dolly / follow rig'],
    ['Arc', 'Position on a circle', 'Distance to subject', 'Curved track'],
    ['Dolly Zoom', 'Distance and focal length together', 'Subject size', 'Dolly + zoom lens'],
    ['Crane', 'Height on a long arm (7 m)', 'Base', 'Crane with counterweight'],
    ['Jib', 'Height on a short arm (2.5 m)', 'Tripod base', 'Jib on tripod'],
    ['Drone', 'Free aerial position', 'Nothing (gimbal stabilised)', 'Hexacopter + gimbal'],
  ], [1.8, 3, 2.4, 2.4], 'moves'),
  H3('6.7.2 Playback, comparison and equipment'),
  P(`A movement is played by animating t with GSAP: the camera first glides to the start frame, holds briefly and then runs, with eased motion for most movements and constant speed for walking shots. The Movement dock offers Play / Pause, Reset, speeds of 0.5×, 1× and 2×, a time scrubber and both directions (for example Pan Left and Pan Right). Any manual key press stops the animation, as for every other preset. The equipment is built procedurally from the movement itself: rails are laid along the sampled camera path, the crane and jib arms are stretched from the pivot to the camera, and the drone carries the camera on a gimbal (${ref('s-mv-rigs.jpg')}). For comparisons such as Pan vs Truck, the second rig plays at the same time as a translucent gold "ghost" in the workspace, while the Live View shows either movement (A / B). Tracking vs Truck plays one after the other, because the two answer different questions.`),
  ...FIG('s-mv-rigs.jpg', 'Movement rigs built in the 3D workspace: tripod, dolly, pedestal, jib, crane and drone', 6.2),
  H3('6.7.3 Procedural walk cycle'),
  P('For tracking shots the actor walks along the park path. The walk is procedural: every frame the leg and arm bones are aimed in directions computed from a sine wave of the walking phase, and the body bobs slightly. The phase comes from the distance walked, so the feet do not slide. During testing the actor sometimes disappeared after a walking shot; the cause was a bone direction that could become zero length or invalid for one frame, so the aim helper now skips such a frame and keeps the previous pose.'),
  H3('6.7.4 Visibility system and Clean Cinematic View'),
  P(`All overlays are controlled by one central state in the store: text, annotations, camera path, camera HUD, grid and helper lines, and equipment. Every overlay component reads the effective visibility from this state instead of keeping its own flag. Clean Cinematic View is a separate switch: while it is on, all overlays are treated as hidden, but the user's own choices are kept, so leaving the view restores them exactly. Equipment is hidden only by its own toggle. The camera HUD is off by default so the Live Camera View starts as a clean frame (${ref('s-mv-cinematic.jpg')}). Because every label is an HTML element and never part of the WebGL render, no text can ever appear in the camera image. Hiding annotations does not disable object selection, and hiding text does not disable any control. The choices survive switching techniques, pressing Reset and leaving and re-opening the simulation.`),
  ...TABLE('Visibility controls', ['Control', 'Key', 'Hides', 'Keeps'], [
    ['All Text', 'T', 'Labels, tags, captions on the 3D views', 'Buttons and controls'],
    ['Annotations', '—', 'Object labels and leader lines', 'Object selection'],
    ['Camera Path', '—', 'Movement path, arrows, ghost path', 'The movement itself'],
    ['Camera HUD', '—', 'Lens readout and frame corners (off by default)', 'Live image'],
    ['Grid & Helper Lines', '—', 'Guides, frustum, height line', 'Composition of the shot'],
    ['Equipment', '—', 'Tripod, rails, arms, stands', 'Lighting and camera movement'],
    ['Clean Cinematic View', 'V', 'Text, annotations, path, HUD, grid', 'Character, set, lights, movement, live view'],
    ['Only Views', 'H', 'All interface panels', 'Workspace and live view'],
  ], [2.2, 0.8, 3.4, 3.2], 'visctl'),
  H3('6.7.5 Movement slides'),
  P(`Each movement has two slides. The first, How It Works (${ref('s-mv-how.jpg')}), shows the start and end frames rendered in the lab, an animated camera path diagram, what changes physically, what stays fixed, both directions, the equipment, a real-life example and a button that opens the movement in the lab. The path diagram is an SVG drawn live from the same sample function: a top view for floor movements and a side view for height movements, with the camera, its field of view and the subjects. The second slide, Why Do Filmmakers Use This Movement? (${ref('s-mv-why.jpg')}), explains A. Emotional Impact, B. Storytelling Purpose, C. Audience Psychology, D. Filmmaking Use Cases and E. Creative Perspectives (Emotional, Narrative, Character, Environmental, Dramatic), with a note that these effects depend on context, performance, editing, sound, composition and pacing and are not fixed rules.`),
  ...FIG('s-mv-how.jpg', 'Movement slide: How It Works (Pan) with lab stills and animated path diagram', 6.0),
  ...FIG('s-mv-why.jpg', 'Movement slide: Why Do Filmmakers Use This Movement? (sections A–E)', 6.0),
  P(`Six differentiation slides compare movements that students often confuse (${ref('s-mv-compare.jpg')}). Both path diagrams are driven by one shared clock, so they move in sync and are drawn at the same scale; this makes the difference between rotation and translation, or between a lens change and a camera move, directly visible. Each slide lists what changes and what stays fixed for both movements, the key difference, a real-life example and a revision statement, and opens the same comparison in the 3D lab. Further slides cover The Psychology Behind Camera Movements and One Movement — Different Storytelling Purposes (for example Dolly Out for loneliness or for revealing a beautiful location).`),
  ...FIG('s-mv-compare.jpg', 'Differentiation slide: Pan vs Truck with synchronised path diagrams', 6.0),
);

/* ---------- Chapter 7 ---------- */
add(
  H1('Chapter 7: Output Screens'),
  P('This chapter shows the main screens of the 3D studio lab, captured from the running application. Every live camera image below is a real render produced by the virtual cinema camera.'),
  ...FIG('s-sim-ots.jpg', 'Split View — Over the Shoulder preset with two actors', 5.6),
  P('The left panel is the 3D workspace with labels; the right panel is the live camera image with lens readout (focal length, f-stop, focus distance, height and tilt). The info panel below explains the technique in Hinglish, and the control bar at the bottom moves the camera.'),
  ...FIG('s-sim-workspace.jpg', 'Workspace View — full 3D studio with labelled equipment', 5.6),
  ...FIG('s-sim-live.jpg', 'Live Camera View — full-size camera image with technique notes', 5.6),
  ...FIG('s-sim-high.jpg', 'High Angle preset — camera above eye level, tilted down', 5.6),
  ...FIG('s-sim-noequip.jpg', 'Hide Equipment — stands hidden, lighting kept (Low Angle preset)', 5.6),
  ...FIG('s-sim-birds.jpg', "Bird's Eye View preset — camera 16 m above the set", 5.6),
  ...FIG('s-sim-dutch.jpg', 'Dutch Angle preset — camera rolled 15 degrees', 5.6),
  ...FIG('s-sim-ews.jpg', 'Extreme Wide Shot preset — subject small in a large space', 5.6),
  ...FIG('s-sim-ecu.jpg', 'Extreme Close-Up preset — 100 mm lens on the eyes', 5.6),
  ...FIG('s-sim-single.jpg', 'Restaurant set — Single Shot preset with foreground shoulder', 5.6),
  ...FIG('s-sim-clean.jpg', 'Restaurant set — Clean Single preset with a clean foreground', 5.6),
  ...FIG('s-sim-select.jpg', 'Object selection — information panel for a clicked object', 5.6),
  ...FIG('s-mv-lab-sync.jpg', 'Movement Lab — Pan vs Truck in sync, Truck shown as a gold ghost rig', 5.6),
  ...FIG('s-mv-lab-seq.jpg', 'Movement Lab — Tracking vs Truck, second movement playing with the second actor', 5.6),
  ...FIG('s-mv-hud.jpg', 'Camera HUD switched on — lens readout over the live view (off by default)', 5.6),
  ...FIG('s-mv-cinematic.jpg', 'Clean Cinematic View — no labels, path, HUD or grid; scene and movement kept', 5.6),
  ...FIG('s-mv-psych.jpg', 'Slide: The Psychology Behind Camera Movements', 5.6),
);

/* ---------- Chapter 8 ---------- */
add(
  H1('Chapter 8: Testing'),
  H2('8.1 Testing Strategy'),
  P('Testing combined static checks, automated browser tests and manual review:'),
  B('**Static testing:** the TypeScript compiler (tsc --noEmit) was run after every change to catch type errors.'),
  B('**Build testing:** a production build (vite build) and the single-file build were created and opened.'),
  B('**Automated UI testing:** Playwright scripts opened the site in headless Chromium (with the SwiftShader WebGL renderer), navigated every slide, measured whether any element went below the 1080-pixel stage, opened the lightbox, clicked simulation buttons, switched presets and toggles, captured screenshots and collected console errors.'),
  B('**Visual testing:** every screenshot was inspected for framing, overlapping labels, lighting and text size.'),
  B('**Offline testing:** the single HTML file was opened through a file:// URL to confirm that photos, fonts and 3D actors load without a server.'),
  H2('8.2 Test Cases'),
  ...TABLE('Test cases and results', ['ID', 'Test case', 'Expected result', 'Result'], [
    ['TC-01', 'Open home page', 'Home screen with four cards, no errors', 'Pass'],
    ['TC-02', 'Navigate all 74 slides with arrow keys', 'Each slide shown, counter updates', 'Pass'],
    ['TC-03', 'Overflow check on every slide', 'No element below 1080 px', 'Pass'],
    ['TC-04', 'Photo pager on a two-image technique', 'Image changes only on click', 'Pass'],
    ['TC-05', 'Wait 5 s on a slide with two images', 'Image does not change automatically', 'Pass'],
    ['TC-06', 'Open lightbox and press arrow keys', 'Lightbox image changes, slide does not', 'Pass'],
    ['TC-07', 'Press Esc in lightbox', 'Lightbox closes, same slide', 'Pass'],
    ['TC-08', 'Click Go to 3D Simulation (OTS)', 'Simulation opens, preset = ots, 2nd actor on', 'Pass'],
    ['TC-09', 'Back to Presentation', 'Returns to slide 5 (and slide 13 from framing)', 'Pass'],
    ['TC-10', 'Select each of 48 presets', 'Camera animates to correct framing', 'Pass'],
    ['TC-11', 'Press W during a preset animation', 'Animation stops, manual move applied', 'Pass'],
    ['TC-12', 'Workspace / Live / Split view buttons', 'Layout changes accordingly', 'Pass'],
    ['TC-13', 'Hide Equipment', 'Stands hidden, lights still on', 'Pass'],
    ['TC-14', '2nd Actor toggle', 'Second actor shown / hidden', 'Pass'],
    ['TC-15', 'Single Shot preset', 'Restaurant set, seated actors, shoulder in foreground', 'Pass'],
    ['TC-16', 'Clean Single preset', 'Only main actor in frame', 'Pass'],
    ['TC-17', 'Switch from restaurant to studio preset', 'Set and its label removed, actors stand', 'Pass (after fix)'],
    ['TC-18', 'Click an object in workspace', 'Orange highlight + info panel', 'Pass'],
    ['TC-19', 'Open offline HTML via file://', 'Slides, photos, 3D actors work', 'Pass'],
    ['TC-20', 'Search for Devanagari characters', 'None found', 'Pass'],
    ['TC-21', 'TypeScript check and production build', 'No errors', 'Pass'],
    ['TC-22', 'Play each of the 12 movements, start and end frames', 'Correct rig, subject in frame, no errors', 'Pass'],
    ['TC-23', 'Pan vs Truck compare', 'Ghost rig moves in sync; Live View A / B switches', 'Pass'],
    ['TC-24', 'Tracking vs Truck compare', 'Tracking plays, then Truck', 'Pass'],
    ['TC-25', 'Toggle each overlay alone (text, annotations, path, HUD, grid, equipment)', 'Only that overlay changes', 'Pass'],
    ['TC-26', 'Clean Cinematic View on and off', 'All overlays hidden; previous choices restored', 'Pass'],
    ['TC-27', 'Press D in Cinematic View', 'Camera moves (controls still work)', 'Pass'],
    ['TC-28', 'Click the actor with annotations and text hidden', 'Object selected, info card opens', 'Pass'],
    ['TC-29', 'Reset movement, switch technique, leave and re-open', 'Visibility choices unchanged', 'Pass'],
    ['TC-30', 'Overflow and image check on the 34 movement slides', 'No overflow, no broken image', 'Pass'],
    ['TC-31', 'Tracking followed by Arc in one session', 'Actor visible in the Arc shot', 'Pass (after fix)'],
  ], [1, 3.4, 3.6, 1.4]),
  H2('8.3 Bugs Found and Fixed'),
  ...TABLE('Important defects and fixes', ['Defect', 'Cause', 'Fix'], [
    ['Slide 8 overflowed the stage', 'Image height too large', 'Reduced image height to 370 px'],
    ['Lightbox image appeared small', 'Image kept native size', 'Fill the panel with object-fit: contain'],
    ['Arrow keys changed slide inside lightbox', 'Event reached the slide handler', 'Capture-phase listener with stopImmediatePropagation'],
    ['OTS: second actor blocked the face', 'Actor and camera positions', 'Re-positioned actor and camera after test renders'],
    ['FBX files refused by the host', 'File type not served', 'Converted models to glTF JSON'],
    ['Restaurant label stayed after leaving set', 'Ref was null during cleanup', 'Capture the object inside the effect before cleanup'],
    ['Restaurant scene overexposed', 'Studio lights too strong for small set', 'Dim key and fill to 50% in restaurant'],
    ['Infinite re-render on entering the park', 'Store selectors returned a new array every time', 'Stable constant fallbacks'],
    ['Actor vanished after a walking shot', 'Zero-length bone direction gave an invalid rotation', 'Aim helper skips invalid frames'],
    ['Workspace camera inside trees', 'Framing angle too low for the park', 'Higher 3/4 observer view with minimum height'],
    ['Display menu hidden behind the dock', 'Stacking order', 'Higher z-index and scrollable menu'],
  ], [3, 3, 3.5]),
  H2('8.4 Performance'),
  P('The presentation loads almost instantly because the 3D code is loaded lazily. The 3D actors and textures are about 9 MB and load in 2–5 seconds on a normal connection. The production JavaScript is split into chunks; the largest (Three.js, the rig and the movement engine) is about 210 KB after gzip compression. The movement slides load only their stills (35 JPEG images, 3.5 MB); the path diagrams are drawn as SVG and need no images.'),
);

/* ---------- Chapter 9 ---------- */
add(
  H1('Chapter 9: Deployment', false),
  H2('9.1 Build Process'),
  P(`${ref('d-build.png')} shows the build and deployment pipeline. The source is type-checked and then built in two ways: a normal Vite build that produces a dist folder of about 210 files, and a single-file build in which a Node script inlines every photo, model and texture as base64 data into one HTML file. A small helper, asset(), returns the inlined data URL when it exists and the normal file path otherwise, so the same code works in both builds.`),
  ...FIG('d-build.png', 'Build and deployment pipeline', 6.2),
  H2('9.2 Delivery Options'),
  ...TABLE('Ways to use the application', ['Option', 'How', 'Best for'], [
    ['Live link', 'Shared artifact link opened in a browser', 'Quick sharing with anyone'],
    ['Netlify', 'Upload the ZIP / folder at app.netlify.com/drop', 'Permanent public website'],
    ['Offline HTML', 'Double-click cinematography-lab.html (about 38 MB)', 'Computers without internet'],
    ['PDF handouts', 'Camera Angles and Shot Sizes PDFs', 'Printable notes'],
  ], [2, 4, 3]),
  H2('9.3 Steps to Deploy on Netlify'),
  N('Unzip cinematography-lab-netlify.zip; a folder with index.html is created.', 'num2'),
  N('Open app.netlify.com/drop in a browser and log in (free account).', 'num2'),
  N('Drag the folder onto the page.', 'num2'),
  N('Netlify uploads the files and gives a live link such as name.netlify.app.', 'num2'),
  N('Optionally rename the site under Site configuration → Change site name.', 'num2'),
  H2('9.4 Running the Project Locally (for developers)'),
  ...CODE(['npm install          # install dependencies', 'npm run dev          # start development server', 'npm run build        # type-check and build to dist/', 'node scripts/build-single.cjs   # build offline single HTML'].join('\n'), 'Commands'),
);

/* ---------- Chapter 10 ---------- */
add(
  H1('Chapter 10: Project Schedule', false),
  P(`The project was developed iteratively. Each stage was shown to the end user and their feedback, such as bigger text, no automatic image change, real characters and an Over the Shoulder lesson, was added in the next iteration. ${ref('d-gantt.png')} shows the schedule.`),
  ...FIG('d-gantt.png', 'Gantt chart of the development schedule', 5.3),
  ...TABLE('Development iterations', ['Iteration', 'Delivered'], [
    ['1', 'Presentation with 15 slides, 3D studio with stylised subject, live view, presets, linking'],
    ['2', 'Real film stills on slides, two images per technique with manual pager'],
    ['3', 'Bigger text and images, lightbox with explanation beside the image'],
    ['4', 'Over the Shoulder lesson and two OTS stills'],
    ['5', 'Realistic Rocketbox actors, second actor, brighter lighting, Hide Equipment, cleaner studio'],
    ['6', 'Offline single HTML, Netlify ZIP, Camera Angles and Shot Sizes PDFs'],
    ['7', 'Camera Framing slide (Single vs Clean Single), restaurant set, seated actors'],
    ['8', 'Full Camera Framing section (Single to Crowd Shot, POV, Dirty Single) with an event venue'],
    ['9', 'Composition section and Composition Lab in a lakeside park'],
    ['10', 'Display controls: Clean View, Only Views, fullscreen'],
    ['11', 'Camera Movement: 12-movement lab with rigs and comparisons, 34 slides on movement and its psychology, central visibility system'],
  ], [1, 8]),
);

/* ---------- Chapter 11 ---------- */
add(
  H1('Chapter 11: Limitations and Future Scope', false),
  H2('11.1 Limitations'),
  B('The 3D simulation needs a WebGL-capable GPU; very old computers may run slowly.'),
  B('The 3D models and textures add about 9 MB, so the first load of the simulation takes a few seconds.'),
  B('The actors are posed and can walk in tracking shots, but they do not talk or look at each other.'),
  B('Movements are predefined paths; students can scrub, change speed and direction, but cannot yet design their own path.'),
  B('The hair of the male actor shows small strip artefacts in extreme close-ups.'),
  B('The simulation is designed for keyboard and mouse; touch controls on phones are limited.'),
  B('Film stills are used only for educational illustration; a public version should use licensed or original images.'),
  H2('11.2 Future Scope'),
    B('**Movement designer:** let students draw their own camera path on a timeline, and add handheld and Steadicam moves.'),
  B('**Lens lessons:** wide vs telephoto comparison and depth-of-field challenges.'),
  B('**Lighting lab:** let students move lights and change colour temperature.'),
  B('**Quiz mode:** show a frame and ask the student to recreate it; score how close the camera is.'),
  B('**Prompt export:** generate an AI video prompt from the current camera setup (angle, size, lens).'),
  B('**Animated actors:** idle animations, eye contact and lip movement.'),
  B('**Mobile support:** touch joysticks and a lighter 3D scene for phones.'),
);

/* ---------- Chapter 12 ---------- */
add(
  H1('Chapter 12: Conclusion', false),
  P('The Film Making Studio Lab project successfully turns cinematography theory into an interactive studio experience. The 74-slide presentation explains camera angles, shot sizes, camera framing, composition and camera movement with real film examples, 3D renders and simple Hinglish, and every technique can be opened in a real-time 3D studio where students see both the camera position and the exact image it produces.'),
  P('All objectives defined in Chapter 1 were met. The system provides 48 animated technique presets, a Movement Lab with twelve movements on real rigs and synchronised comparisons, a one-click Clean Cinematic View, manual camera, focus and aperture control, a true live camera view with depth of field, realistic actors, a restaurant set, object information panels and an option to hide equipment while keeping the lighting. It runs in any modern browser with no installation, and is available as a live link, a Netlify site and a single offline HTML file. Automated tests confirmed that all slides fit the screen, all presets work and no errors occur.'),
  P('Building the project provided practical experience in React component design, global state management, real-time 3D graphics with Three.js and React Three Fiber, GLSL shaders, 3D asset conversion, animation with GSAP, automated browser testing and static deployment. Most importantly, it showed how technology can make an abstract creative subject visible and hands-on for every student.'),
);

/* ---------- References ---------- */
add(
  H1('References'),
  N('Mascelli, J. V. (1965). The Five C\'s of Cinematography. Silman-James Press.', 'ref'),
  N('Brown, B. (2016). Cinematography: Theory and Practice (3rd ed.). Routledge.', 'ref'),
  N('Katz, S. D. (1991). Film Directing Shot by Shot. Michael Wiese Productions.', 'ref'),
  N('React documentation. https://react.dev', 'ref'),
  N('Three.js documentation. https://threejs.org/docs', 'ref'),
  N('React Three Fiber documentation. https://r3f.docs.pmnd.rs', 'ref'),
  N('Drei helpers. https://github.com/pmndrs/drei', 'ref'),
  N('GSAP documentation. https://gsap.com/docs', 'ref'),
  N('Zustand. https://github.com/pmndrs/zustand', 'ref'),
  N('Vite documentation. https://vitejs.dev', 'ref'),
  N('Microsoft Rocketbox Avatar Library (MIT licence). https://github.com/microsoft/Microsoft-Rocketbox', 'ref'),
  N('Khronos Group. WebGL 2.0 and glTF 2.0 specifications. https://www.khronos.org', 'ref'),
  N('Playwright documentation. https://playwright.dev', 'ref'),
  N('Netlify Drop. https://app.netlify.com/drop', 'ref'),
);

/* ---------- Appendix ---------- */
add(
  H1('Appendix A: Selected Source Code'),
  P('The following excerpts show key parts of the implementation.'),
  ...CODE(`export const useSim = create<SimState>((set, get) => ({
  mode: 'home',
  slide: 0,
  returnSlide: null,
  presetId: null,
  viewMode: 'split',
  secondActor: false,
  showEquipment: true,
  openSimulation: (presetId, fromSlide) =>
    set({
      mode: 'simulation',
      presetId,
      secondActor: needsSecondActor(presetId),
      returnSlide: fromSlide ?? get().slide,
      selectedId: null,
    }),
  backToPresentation: () => {
    const r = get().returnSlide;
    set({ mode: 'presentation', slide: r ?? get().slide });
  },
  toggleEquipment: () => set((s) => ({ showEquipment: !s.showEquipment })),
}));`, 'A.1 Global store (state/store.ts, shortened)'),
  ...CODE(`// circle of confusion in pixels for an object at distance s (metres)
float coc(float s) {
  float f = focalLen;            // mm
  float S1 = max(focusDist * 1000.0, f + 1.0);
  float S2 = s * 1000.0;
  float A = f / fStop;           // aperture diameter (mm)
  float c = A * f * abs(S2 - S1) / (S2 * (S1 - f)); // mm on sensor
  return min(c / sensorH * resolution.y, maxBlur);
}`, 'A.2 Depth-of-field shader core (dofShader.ts)'),
  ...CODE(`// Pan: the tripod stays in place, only the aim turns from character B to character A
sample: (t, v) => {
  const k = rev(v, 'right')(t);
  return { pos: [-1.0, 1.62, 4.8], target: lerp3(eyeAt(B2, EYE_B), eyeAt(A2), k), focal: 40, fStop: 4, a: A2, b: B2 };
},
// Truck: the whole rig slides sideways on rails, the lens keeps looking straight ahead
sample: (t, v) => {
  const k = rev(v, 'right')(t);
  const x = lerp(-3.0, 0.0, k);
  return { pos: [x, 1.62, 4.8], target: [x, 1.5, 0], focal: 40, fStop: 4, a: A2, b: B2 };
},`, 'A.3 Movement definitions for Pan and Truck (data/movements.ts)'),
);

add(
  H1('Appendix B: Glossary', false),
  ...TABLE('Glossary of terms', ['Term', 'Meaning'], [
    ['Camera angle', 'The height and direction from which the camera sees the subject'],
    ['Shot size', 'How much of the subject is visible in the frame'],
    ['Camera framing', 'Who is inside the frame and how they are placed'],
    ['OTS', 'Over the Shoulder: camera behind one character, looking at another'],
    ['Clean Single', 'A single shot with no foreground obstruction'],
    ['Focal length', 'Lens value in mm; small = wide view, large = narrow, magnified view'],
    ['f-stop', 'Aperture value; small number = more background blur'],
    ['Depth of field (DOF)', 'The range of distance that appears sharp'],
    ['Key / Fill / Back light', 'Main light, softer light filling shadows, light from behind separating subject'],
    ['Cyclorama', 'Curved studio wall with no visible corner'],
    ['WebGL', 'Browser API for GPU-accelerated 3D graphics'],
    ['glTF', 'Standard file format for 3D models on the web'],
    ['Render target', 'An off-screen image the GPU renders into'],
    ['Tween', 'An animation between two values over time'],
    ['Preset', 'A saved camera setup for one technique'],
    ['Pan / Tilt', 'Camera turns horizontally / vertically from a fixed position'],
    ['Truck / Dolly / Pedestal', 'Whole camera moves sideways / forward-back / up-down'],
    ['Tracking shot', 'Camera travels with a moving subject'],
    ['Arc shot', 'Camera moves on a circle around the subject'],
    ['Dolly zoom', 'Dolly and opposite zoom together; subject same size, background changes'],
    ['Crane / Jib', 'Camera on a long / short counterweighted arm'],
    ['Parallax', 'Near objects move faster across the frame than far objects when the camera moves'],
    ['Clean Cinematic View', 'Display mode that hides every overlay and keeps only the scene'],
  ], [2.5, 6]),
);

/* ---------- TOC, list of figures / tables ---------- */
const tab = () => new TextRun({ children: [new PositionalTab({ alignment: PositionalTabAlignment.RIGHT, relativeTo: PositionalTabRelativeTo.MARGIN, leader: PositionalTabLeader.DOT })] });
const pg = (t) => String(REFS.toc[t] ?? '00');
const lists = [
  H1('List of Figures'),
  ...figures.map((f) => new Paragraph({ spacing: { after: 0, line: 250 }, children: [run(f, { size: 22 })] })),
  H1('List of Tables', false),
  ...tables.map((t) => new Paragraph({ spacing: { after: 0, line: 250 }, children: [run(t, { size: 22 })] })),
];
// headings: lists were created last, move them to the front of the TOC
const allHeads = [heads[heads.length - 2], heads[heads.length - 1], ...heads.slice(0, -2)];
const tocParas = allHeads.map(([lvl, t]) => new Paragraph({ spacing: { after: 0, before: lvl === 1 ? 14 : 0, line: 196 }, indent: { left: lvl === 1 ? 0 : 400 }, children: [run(t, { size: lvl === 1 ? 21 : 19, bold: lvl === 1 }), tab(), run(pg(t), { size: lvl === 1 ? 21 : 19, bold: lvl === 1 })] }));
const tIdx = C.findIndex((x) => x && x.TOC_MARK);
C.splice(tIdx, 1, ...tocParas, ...lists);
fs.writeFileSync(path.join(__dirname, 'keys.json'), JSON.stringify({ fig: figKey, tab: tabKey, heads: allHeads.map((h) => h[1]) }));

/* ---------- document ---------- */
const doc = new Document({
  creator: '[Student Name]',
  title: 'Film Making Studio Lab — Project Report',
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 34, bold: true, color: BRAND }, paragraph: { spacing: { before: 0, after: 300 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: 'D9A66B', space: 6 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 28, bold: true, color: '321A13' }, paragraph: { spacing: { before: 280, after: 140 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 25, bold: true, italics: true, color: '5A3A2E' }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      ...['num', 'num2', 'ref'].map((r) => ({ reference: r, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: r === 'ref' ? '[%1]' : '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 420 } } } }] })),
    ],
  },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } }, titlePage: true },
    headers: {
      default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'D9A66B', space: 4 } }, children: [run('Film Making Studio Lab', { size: 18, italics: true, color: '666666' })] })] }),
      first: new Header({ children: [new Paragraph({ children: [] })] }),
    },
    footers: {
      default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: ['Page ', PageNumber.CURRENT], font: FONT, size: 20, color: '666666' })] })] }),
      first: new Footer({ children: [new Paragraph({ children: [] })] }),
    },
    children: C,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, buf);
  console.log('written', OUT, (buf.length / 1e6).toFixed(1), 'MB', figNo, 'figures', tabNo, 'tables');
});
