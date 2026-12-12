// Captures the real screenshots of the redesigned site into docs/screenshots/redesign/ (Playwright, Chromium).
// node scripts/capture-screenshots.mjs [--all]   default: the README set; --all: every viewport/language/theme combination.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const all = process.argv.includes('--all');
const out = new URL('../docs/screenshots/redesign/', import.meta.url);
await mkdir(out, { recursive: true });
const server = await startServer(); const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch();
const shot = async (p, name) => p.screenshot({ path: new URL(name + '.png', out).pathname });
const sizes = { desktop: [1440, 900], mobile: [390, 844], small: [320, 640] };
const combos = all
  ? Object.keys(sizes).flatMap(s => ['en', 'pt-BR'].flatMap(l => ['dark', 'light'].map(t => [s, l, t])))
  : [['desktop', 'en', 'dark'], ['desktop', 'en', 'light'], ['desktop', 'pt-BR', 'dark'], ['mobile', 'en', 'dark'], ['mobile', 'pt-BR', 'light'], ['small', 'en', 'dark'], ['small', 'pt-BR', 'dark']];
for (const [size, lang, theme] of combos) {
  const [w, h] = sizes[size], tag = `${size}-${lang}-${theme}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-US' });
  const p = await ctx.newPage();
  await p.goto(`${base}/?lang=${lang}&theme=${theme}`);
  await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const go = async (id, k = 0, wait = 500) => { await p.evaluate(([id, k]) => { window.__vw.goto(id, k); const ch = window.__vw.chapters.find(c => c.id === id); if (ch && ch.fixedK == null && document.documentElement.classList.contains('flow')) ch.setK(k, true); }, [id, k]); await p.waitForTimeout(wait); };
  await go('open'); await shot(p, `${tag}-01-opening`);
  await go('race', 5, 450); await shot(p, `${tag}-02-before-strike`);
  await p.waitForTimeout(2000); await shot(p, `${tag}-03-after-strike`);
  await go('lost'); await shot(p, `${tag}-04-lost-answer`);
  await go('crash', 3); await shot(p, `${tag}-05-crash-sigkill`);
  await go('crash', 8); await shot(p, `${tag}-06-crash-end`);
  await go('fix', 0, 700); await shot(p, `${tag}-07-fix-off`);
  await p.focus('#fix .keyo'); await p.keyboard.press('Space'); await p.waitForTimeout(2300); await p.evaluate(() => document.activeElement.blur()); await shot(p, `${tag}-08-fix-on`);
  await p.keyboard.press('Space'); await p.waitForTimeout(2200); await p.evaluate(() => document.activeElement.blur()); await shot(p, `${tag}-09-fix-removed`);
  await go('fin'); await shot(p, `${tag}-10-finale`);
  await p.evaluate(() => document.querySelector('#why-built-this').scrollIntoView()); await p.waitForTimeout(300); await shot(p, `${tag}-11-author-context`);
  await p.goto(`${base}/investigation.html?lang=${lang}&theme=${theme}`);
  await p.waitForSelector('#next:enabled'); await shot(p, `${tag}-12-investigation`);
  await p.locator('#lab').scrollIntoViewIfNeeded(); await p.click('#compare');
  await p.locator('#scrub').evaluate(i => { i.value = i.max; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.locator('#lab').screenshot({ path: new URL(`${tag}-13-trace-lab-compare.png`, out).pathname });
  await ctx.close();
}
await browser.close(); server.close();
console.log('captured', combos.length, 'combinations');
