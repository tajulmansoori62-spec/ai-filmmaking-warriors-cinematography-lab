// Builds release/cinematography-lab.html: app + fonts + every photo, render and 3D model inside one file.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const root = path.join(__dirname, '..');
execSync('npx vite build --mode single', { cwd: root, stdio: 'inherit' });
const pub = path.join(root, 'public');
const mime = { '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };
const files = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) return walk(p);
  const rel = path.relative(pub, p).split(path.sep).join('/');
  if (rel.startsWith('renders/') && !rel.startsWith('renders/hero-')) return;
  if (/_specular\.jpg$/.test(rel)) return;
  if (mime[path.extname(rel)]) files.push(rel);
});
['photos', 'renders', 'models'].forEach((d) => walk(path.join(pub, d)));
const map = {};
for (const f of files) map[f] = `data:${mime[path.extname(f)]};base64,` + fs.readFileSync(path.join(pub, f)).toString('base64');
let html = fs.readFileSync(path.join(root, 'dist-single/index.html'), 'utf8');
const inject = `<script>window.__ASSETS=${JSON.stringify(map)}</script>`;
html = html.replace(/<script type="module"/, (m) => inject + m);
const out = path.join(root, 'release/cinematography-lab.html');
fs.writeFileSync(out, html);
console.log(`${files.length} assets inlined → ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
