import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

// Publishing metadata and accessibility: canonical / og / twitter on every page, favicon, 1200x630 social image,
// sitemap entries that resolve, 404, skip link, axe on the home (several states) and the investigation.
const server = await startServer();
const base = 'http://127.0.0.1:' + server.address().port;
const pub = 'https://spackigabriel.github.io/verified-workflows/';
const axeSource = (await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'));
let browser;
const errors = [];
try {
  browser = await chromium.launch({ headless: true });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })).newPage();
  page.on('pageerror', e => errors.push(e.message));
  const meta = (sel, attr = 'content') => page.locator(sel).first().getAttribute(attr);
  for (const [path, canon] of [['/', pub], ['/investigation.html', pub + 'investigation.html'], ['/evidence/source-index.html', pub + 'evidence/source-index.html']]) {
    await page.goto(base + path);
    assert.ok((await page.title()).length > 8, path + ' title');
    assert.ok((await meta('meta[name=description]')).length > 40, path + ' description');
    assert.equal(await meta('link[rel=canonical]', 'href'), canon);
    assert.equal(await meta('meta[property="og:url"]'), canon);
    assert.equal(await meta('meta[property="og:image"]'), pub + 'assets/social-preview.png');
    assert.equal(await meta('meta[property="og:image:width"]'), '1200');
    assert.equal(await meta('meta[property="og:image:height"]'), '630');
    assert.ok((await meta('meta[property="og:image:alt"]')).length > 20);
    assert.equal(await meta('meta[name="twitter:card"]'), 'summary_large_image');
    assert.ok((await meta('meta[property="og:title"]')).length > 8);
    const icon = await meta('link[rel=icon]', 'href');
    assert.equal((await page.request.get(new URL(icon, base + path).href)).status(), 200, path + ' favicon');
    assert.ok(['en', 'pt-BR'].includes(await page.locator('html').getAttribute('lang')));
  }
  // twitter title/description on the home too
  await page.goto(base + '/');
  assert.ok((await meta('meta[name="twitter:title"]')).length > 8);
  assert.ok((await meta('meta[name="twitter:description"]')).length > 20);
  // social image really is 1200x630
  const png = await (await page.request.get(base + '/assets/social-preview.png')).body();
  assert.equal(png.readUInt32BE(16), 1200); assert.equal(png.readUInt32BE(20), 630);
  // sitemap: every <loc> maps to a page that serves 200
  const xml = await (await page.request.get(base + '/sitemap.xml')).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.ok(locs.length >= 3);
  for (const loc of locs) { assert.ok(loc.startsWith(pub)); assert.equal((await page.request.get(base + '/' + loc.slice(pub.length))).status(), 200, loc); }
  // 404
  const nf = await page.request.get(base + '/nothing-here');
  assert.equal(nf.status(), 404);
  await page.goto(base + '/nothing-here');
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.match(await page.title(), /not found/i);
  assert.equal(await meta('meta[name=robots]'), 'noindex');
  // skip link lands in the story
  await page.goto(base + '/?lang=en'); await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  assert.match(new URL(page.url()).hash, /#race/);
  // no overclaiming words in the rendered home, in both languages
  for (const lang of ['en', 'pt-BR']) {
    await page.goto(`${base}/?lang=${lang}`); await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    const text = (await page.locator('main').innerText()).toLowerCase();
    assert.ok(!/exactly once|guaranteed|\bproven\b|\bproof\b/.test(text.replace(/not exactly-once/g, '')), lang + ' overclaim');
    assert.ok(text.includes(lang === 'en' ? 'not a production guarantee' : 'não é garantia de produção'));
    assert.ok(!/the one change|a única mudança|one-variable/.test(text));
    assert.ok(text.includes(lang === 'en' ? 'not a recorded experiment' : 'não é um experimento registrado'), 'fix disclosure visible');
  }
  // axe: serious and critical violations fail
  const audit = async (label) => {
    await page.evaluate(axeSource);
    const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.filter(x => ['serious', 'critical'].includes(x.impact)).map(x => ({ id: x.id, nodes: x.nodes.slice(0, 3).map(n => n.target.join(' ')) })));
    assert.deepEqual(v, [], label);
    console.log(label + ': 0 serious/critical axe violations');
  };
  for (const theme of ['dark', 'light']) {
    await page.goto(`${base}/?lang=en&theme=${theme}`); await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    await audit('home ' + theme);
    await page.evaluate(() => window.__vw.goto('crash', 8)); await audit('home crash ' + theme);
    await page.evaluate(() => window.__vw.goto('fix')); await audit('home fix ' + theme);
    await page.goto(`${base}/investigation.html?lang=en&theme=${theme}`); await page.waitForSelector('#next:enabled');
    await audit('investigation ' + theme);
    await page.click('#compare');
    const tiny = await page.evaluate(() => { const bad = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const e = n.parentElement; if (e.closest('script,style,noscript,.sr-only')) continue; const r = e.getBoundingClientRect(); if (r.width && parseFloat(getComputedStyle(e).fontSize) < 13) bad.push(n.data.trim().slice(0, 30)); } return bad; });
    assert.deepEqual(tiny, [], 'investigation text under 13px');
  }
  assert.deepEqual(errors, []);
  console.log('Meta passed: canonical/og/twitter, favicon, 1200x630 social image, sitemap, 404, skip link, no overclaiming words, axe.');
} finally { await browser?.close(); await new Promise(r => server.close(r)); }
