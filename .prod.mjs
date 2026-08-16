import { chromium } from 'playwright';
const b = await chromium.launch();
const runs = [];
for (let i = 0; i < 3; i++) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const t0 = Date.now();
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('.gna-entrance__overlay', { state: 'detached', timeout: 30000 });
  runs.push(Date.now() - t0);
  await p.close();
}
console.log('Build de production, 3 mesures (ms):', runs.join(', '));
console.log('Moyenne:', Math.round(runs.reduce((a, b) => a + b, 0) / runs.length), 'ms');
await b.close();
