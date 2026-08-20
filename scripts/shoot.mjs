import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const OUT = process.argv[2];
const URL = process.argv[3] || 'http://localhost:3001/';
// Instants (ms depuis le chargement) où l'on veut une image.
// Surchargeables en 4e argument : `node scripts/shoot.mjs out url 7000,8000,9000`.
const SHOTS = process.argv[4]
  ? process.argv[4].split(',').map(Number)
  : [400, 1200, 2200, 3200, 4000, 4600, 5400, 9000, 12000];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

const t0 = Date.now();
await page.goto(URL, { waitUntil: 'domcontentloaded' });

for (const at of SHOTS) {
  const wait = at - (Date.now() - t0);
  if (wait > 0) await page.waitForTimeout(wait);
  await page.screenshot({ path: `${OUT}/t${String(at).padStart(5, '0')}.png` });
}

// État du point doré en fin de parcours.
const dot = await page.evaluate(() => {
  const el = document.querySelector('#gna-dot');
  if (!el) return { found: false };
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    found: true,
    fill: cs.fill,
    stroke: cs.stroke,
    strokeDasharray: cs.strokeDasharray,
    strokeDashoffset: cs.strokeDashoffset,
    box: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
  };
});

console.log('POINT:', JSON.stringify(dot, null, 2));
console.log('ERREURS CONSOLE:', errors.length ? errors : 'aucune');

await browser.close();
