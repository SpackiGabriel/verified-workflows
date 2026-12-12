// Captures the strike sequence: before, held, impact (~60 ms into the animation), settled.
// node scripts/capture-strike.mjs   -> docs/screenshots/redesign/strike-<size>-<theme>-<n>-<frame>.png
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const out = new URL('../docs/screenshots/redesign/', import.meta.url);
await mkdir(out, { recursive: true });
const server = await startServer(); const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch();
for (const [size, w, h, theme] of [['desktop', 1440, 900, 'dark'], ['desktop', 1440, 900, 'light'], ['mobile', 390, 844, 'dark'], ['mobile', 390, 844, 'light']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const p = await ctx.newPage();
  await p.goto(`${base}/?lang=en&theme=${theme}`);
  await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const shot = n => p.screenshot({ path: new URL(`strike-${size}-${theme}-${n}.png`, out).pathname });
  await p.evaluate(() => window.__vw.goto('race', 4)); await p.waitForTimeout(900); await shot('1-before');
  await p.evaluate(() => window.__vw.goto('race', 5)); await p.waitForTimeout(500); await shot('2-held');
  await p.waitForFunction(() => window.__vw.chapters[0].struck, null, { timeout: 3000 });
  await p.evaluate(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = 60; }));
  await shot('3-impact-60ms');
  await p.evaluate(() => document.getAnimations().forEach(a => { a.finish(); }));
  await p.waitForTimeout(2200); await shot('4-settled');
  await ctx.close();
}
await browser.close(); server.close();
