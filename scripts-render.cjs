// Renders slide stills from the real 3D studio (node scripts-render.cjs [baseUrl]).
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:4173/';
const out = __dirname + '/public/renders/';
const jobs = [
  ...['low-angle','high-angle','eye-level','ots','overhead','dutch-angle','worms-eye','birds-eye','ews','wide','mws','ms','mcu','cu','ecu','insert'].map(id => [id, `?render=${id}`]),
  ['hero-studio', '?render=hero-studio&view=workspace&cam=eye-level&obs=1.9,1.5,5.4&tgt=0.1,1.25,0.6&fov=34'],
  ['hero-director', '?render=hero-director&view=workspace&cam=ots&obs=2.9,1.7,3.9&tgt=-0.2,1.25,0.9&fov=40'],
  ['hero-thanks', '?render=hero-thanks&view=workspace&cam=wide&obs=6.2,3.0,8.4&tgt=0,1.2,0.4&fov=36'],
];
const only = process.argv[3] ? process.argv[3].split(',') : null;
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [name, q] of jobs) {
    if (only && !only.includes(name)) continue;
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    const t = Date.now();
    await page.goto(base + q);
    await page.waitForFunction(() => (window.__actors || 0) >= 2, null, { timeout: 240000 });
    const f0 = await page.evaluate(() => window.__frames || 0);
    await page.waitForFunction((f) => (window.__frames || 0) >= f + 6, f0, { timeout: 240000 });
    await page.screenshot({ path: out + name + '.jpg', type: 'jpeg', quality: 86 });
    console.log(name, Date.now() - t, 'ms');
    await page.close();
  }
  await browser.close();
})();
