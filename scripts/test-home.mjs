import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

// The published entry point: evidence-derived numbers, hold-then-strike, the key, keyboard path, reduced motion,
// EN/PT, light/dark, three widths without horizontal overflow, no console errors, no external requests.
const server = await startServer();
const base = 'http://127.0.0.1:' + server.address().port;
const J = async n => JSON.parse(await readFile(new URL('../site/evidence/' + n + '.json', import.meta.url), 'utf8'));
const impl = await J('implementation'), formal = await J('formal');
const run = (s, p) => impl.runs.find(r => r.scenario === s && r.protocol === p);
const race = run('race', 'vulnerable'), crashV = run('crash', 'vulnerable'), crashC = run('crash', 'corrected');
const out = new URL('../docs/screenshots/redesign/', import.meta.url);
await mkdir(out, { recursive: true });
let browser;
const problems = [];
try {
  browser = await chromium.launch({ headless: true });
  const open = async (opts, q = '') => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', ...opts });
    const page = await ctx.newPage();
    page.on('pageerror', e => problems.push('pageerror ' + e.message));
    page.on('console', m => { if (m.type() === 'error') problems.push('console ' + m.text()); });
    page.on('request', r => { const u = new URL(r.url()); if (u.protocol !== 'data:' && u.origin !== base) problems.push('external request ' + r.url()); });
    await page.goto(base + '/?' + q);
    await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
    return page;
  };
  const text = (p, sel) => p.locator(sel).first().textContent();

  // 1. numbers come from the evidence, nothing hand-typed
  let p = await open({ reducedMotion: 'reduce' }, 'lang=en&theme=dark');
  assert.deepEqual((await p.locator('#fin-sentence b.num').allTextContents()).map(Number), [...formal.summary.checks.map(c => c.distinctStates), impl.summary.propertyRuns]);
  assert.ok((await text(p, '#fin-sentence .seed')).includes(String(impl.summary.propertySeed)));
  // the formal trio is labelled as the model's scenarios, never as the SQL SIGKILL experiment
  assert.ok(!(await text(p, '#fin-sentence')).includes('SIGKILL'));
  // hashes are verified against the bytes this browser loaded
  await p.waitForFunction(() => [...document.querySelectorAll('.vstat')].every(e => e.dataset.ok === '1'), null, { timeout: 5000 });
  assert.match(await p.locator('h1').textContent(), /\$100/);
  assert.ok((await text(p, '#hero-fact')).startsWith('3 of 3'));
  // every recorded race step: totals are transfers x 100 and ledger x 100; the scrubber is a native range
  const rng = p.locator('#race .rng');
  for (let i = 0; i < race.steps.length; i++) {
    await rng.evaluate((el, i) => { el.value = i; el.dispatchEvent(new Event('input', { bubbles: true })); }, i);
    const st = race.steps[i].state;
    assert.equal(await text(p, '#race .book.prov .amt'), '$' + st.transfers * 100, 'provider step ' + i);
    assert.equal(await text(p, '#race .book.led .amt'), '$' + st.ledger * 100, 'ledger step ' + i);
  }
  // reduced motion: flow layout, nothing pinned, the strike is a static frame
  assert.equal(await p.locator('html.flow').count(), 1);
  assert.equal(await p.locator('#race .pin').evaluate(e => getComputedStyle(e).position), 'relative');
  await rng.evaluate(el => { el.value = 5; el.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(await text(p, '#race .book.prov .amt'), '$200');
  await p.waitForFunction(() => Number(getComputedStyle(document.querySelector('#race .gb')).opacity) > .9, null, { timeout: 2000 });
  assert.ok(await p.locator('#race .giant').evaluate(e => e.clientWidth) >= 1150, 'struck frame is at page scale in flow mode too');
  await p.context().close();

  // 2. hold, then strike, with real motion
  p = await open({}, 'lang=en&theme=dark');
  await p.evaluate(() => window.__vw.goto('race', 5));
  await p.waitForFunction(() => window.__vw.chapters[0].k === 5);
  await p.waitForTimeout(350);
  assert.equal(await text(p, '#race .book.prov .amt'), '$100', 'during the hold nothing has happened');
  assert.equal(await p.locator('#race .gb').evaluate(e => getComputedStyle(e).opacity), '0');
  assert.equal(await p.locator('#race .send').evaluate(e => getComputedStyle(e).visibility), 'visible');
  await p.waitForFunction(() => document.querySelector('#race .book.prov .amt').textContent === '$200', null, { timeout: 3000 });
  await p.waitForTimeout(400);
  assert.ok(Number(await p.locator('#race .gb').evaluate(e => getComputedStyle(e).opacity)) > .99);
  assert.ok((await p.locator('#race .live').textContent()).includes('$200'), 'strike is announced');
  // the button can strike early
  await p.evaluate(() => window.__vw.goto('race', 2));
  await p.waitForFunction(() => window.__vw.chapters[0].k === 2);
  await p.evaluate(() => window.__vw.goto('race', 5));
  await p.waitForFunction(() => window.__vw.chapters[0].k === 5);
  await p.evaluate(() => document.querySelector('#race .send').click());
  await p.waitForFunction(() => document.querySelector('#race .book.prov .amt').textContent === '$200', null, { timeout: 1500 });

  // 3. the key: keyboard switch, real numbers from the crash runs, both directions
  await p.evaluate(() => window.__vw.goto('fix'));
  const key = p.locator('#fix .keyo');
  await key.focus();
  assert.equal(await key.getAttribute('role'), 'switch');
  assert.equal(await key.getAttribute('aria-checked'), 'false');
  const vEnd = crashV.steps.at(-2).state, cEnd = crashC.steps.at(-2).state;
  assert.equal(await text(p, '#fix .book.prov .amt'), '$' + vEnd.transfers * 100);
  assert.ok(await key.evaluate(e => e.matches(':focus-visible')), 'visible focus on the key');
  await p.keyboard.press('Space');
  await p.waitForFunction(c => document.querySelector('#fix .book.prov .amt').textContent === c, '$' + cEnd.transfers * 100, { timeout: 4000 });
  assert.equal(await key.getAttribute('aria-checked'), 'true');
  assert.equal(await text(p, '#fix .book.led .amt'), '$' + cEnd.ledger * 100);
  await p.waitForFunction(() => document.querySelector('#fix .live').textContent.length > 0);
  assert.ok(Number(await p.locator('#fix .gb').evaluate(e => getComputedStyle(e).opacity)) < .05, 'doubled glyph is back in register');
  await p.keyboard.press('Enter');
  await p.waitForFunction(c => document.querySelector('#fix .book.prov .amt').textContent === c, '$' + vEnd.transfers * 100, { timeout: 4000 });
  assert.equal(await key.getAttribute('aria-checked'), 'false');
  await p.context().close();

  // 4. keyboard path: skip link first, header controls, a native range per pinned chapter, visible focus
  p = await open({}, 'lang=en&theme=dark');
  await p.keyboard.press('Tab');
  assert.equal(await p.evaluate(() => document.activeElement.className), 'skip');
  const seen = [];
  for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => { const e = document.activeElement; return (e.id || e.className || e.tagName) + (e.matches(':focus-visible') ? '' : ' !nofocus'); })); }
  assert.ok(seen.every(s => !s.includes('!nofocus')), seen.join(','));
  assert.ok(seen.includes('site-language') && seen.some(s => s.includes('theme-toggle')) && seen.some(s => s.includes('cta')));
  await p.focus('#race .rng');
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  await p.waitForFunction(() => window.__vw.chapters[0].k >= 2, null, { timeout: 4000 });
  await p.context().close();

  // 5. language and theme: URL, storage, html attributes, document title, evidence strings kept
  p = await open({}, 'lang=pt-BR&theme=light');
  assert.equal(await p.locator('html').getAttribute('lang'), 'pt-BR');
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'light');
  assert.match(await p.title(), /Um pagamento/);
  assert.match(await p.locator('h1').textContent(), /Um pagamento de \$100/);
  await p.locator('.theme-toggle').click();
  assert.equal(await p.locator('html').getAttribute('data-theme'), 'dark');
  assert.equal(await p.evaluate(() => localStorage.getItem('once-maybe-theme')), 'dark');
  assert.equal(new URL(p.url()).searchParams.get('theme'), 'dark');
  await p.selectOption('#site-language', 'en');
  assert.equal(await p.locator('html').getAttribute('lang'), 'en');
  assert.match(await p.title(), /One payment/);
  assert.equal(new URL(p.url()).searchParams.get('lang'), 'en');
  assert.ok((await p.locator('a[href*="investigation.html"]').first().getAttribute('href')).includes('lang=en'));
  await p.context().close();

  // 6. three widths x two languages x two themes: no horizontal overflow, no text under 13px, menu reachable on small screens
  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) for (const lang of ['en', 'pt-BR']) for (const theme of ['dark', 'light']) {
    p = await open({ viewport: { width: w, height: h }, reducedMotion: theme === 'dark' ? 'no-preference' : 'reduce' }, `lang=${lang}&theme=${theme}`);
    for (const where of ['open', 'race', 'lost', 'crash', 'fix', 'fin']) {
      await p.evaluate(([where]) => window.__vw.goto(where, where === 'race' || where === 'crash' ? 4 : 0), [where]);
      await p.waitForTimeout(120);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow ${w} ${lang} ${theme} ${where}`);
    }
    const small = await p.evaluate(() => {
      const bad = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const e = n.parentElement; if (e.closest('noscript,script,style,.sr,[hidden]')) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 13) bad.push(fs + ' ' + n.data.trim().slice(0, 30)); }
      return bad;
    });
    assert.deepEqual(small, [], `text below 13px at ${w} ${lang}`);
    if (w <= 390) {
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.locator('.menu-btn').click();
      assert.ok(await p.locator('.topnav a[href*="evidence/source-index.html"]').isVisible(), 'Evidence link in the mobile menu');
      assert.ok(await p.locator('.topnav a[href*="investigation.html"]').isVisible());
      await p.keyboard.press('Escape');
    }
    if (process.argv.includes('--shots') && theme === 'dark' && lang === 'en') await p.screenshot({ path: new URL(`home-${w}.png`, out).pathname });
    await p.context().close();
  }
  assert.deepEqual(problems, []);
  console.log('Home passed: evidence-derived numbers, hold then strike, key switch, keyboard path, reduced motion, EN/PT-BR, light/dark, 1440/390/320 without overflow or text under 13px, no console errors, no external requests.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
