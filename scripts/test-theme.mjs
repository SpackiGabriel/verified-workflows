import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

// Theme contract (home and investigation): ?theme= wins over the stored choice, which wins over the system;
// reading an explicit URL never writes storage; the toggle is a native button that keeps focus, writes storage and
// replaces only the theme parameter; the head bootstrap works without the module; without JS the system decides.
const server = await startServer();
const base = 'http://127.0.0.1:' + server.address().port;
const key = 'once-maybe-theme';
const expected = { light: 'rgb(241, 237, 227)', dark: 'rgb(10, 13, 16)' };
const errors = [];
let browser;
const rgb = v => v.match(/[\d.]+/g).slice(0, 3).map(Number);
const lum = v => { const c = rgb(v).map(n => { n /= 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }); return c[0] * .2126 + c[1] * .7152 + c[2] * .0722; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
async function context(options = {}) { return browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', ...options }); }
async function page(c, path = '/') {
  const p = await c.newPage();
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(base + path);
  await p.locator('.theme-toggle, h1').first().waitFor({ state: 'attached' });
  return p;
}
const ground = p => p.evaluate(() => { const b = getComputedStyle(document.body).backgroundColor; return b === 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.documentElement).backgroundColor : b; });
const resolved = async (p, theme) => {
  await p.waitForFunction(t => document.documentElement.dataset.theme === t, theme);
  assert.equal(await p.locator('html').evaluate(e => getComputedStyle(e).colorScheme), theme);
  assert.equal(await ground(p), expected[theme]);
  assert.equal(await p.locator('meta[name="color-scheme"]').getAttribute('content'), theme);
};
try {
  browser = await chromium.launch({ headless: true });
  for (const [page_, ready] of [['/', () => document.documentElement.dataset.ready === '1'], ['/investigation.html', () => !!document.querySelector('#next')]]) {
    // explicit query beats storage and system, writes nothing; toggle by keyboard keeps focus, other params and hash
    const c = await context({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await c.addInitScript(({ key }) => { if (!sessionStorage.getItem('t')) { localStorage.setItem(key, 'dark'); sessionStorage.setItem('t', '1'); } }, { key });
    const p = await page(c, page_ + '?theme=light&lang=pt-BR&x=1&x=2#main');
    await p.waitForFunction(ready);
    await resolved(p, 'light');
    assert.equal(await p.evaluate(k => localStorage.getItem(k), key), 'dark', 'reading the URL must not write storage');
    const b = p.locator('.theme-toggle');
    await p.setViewportSize({ width: 1440, height: 900 });
    await b.focus();
    assert.ok(await b.evaluate(e => e === document.activeElement && e.matches(':focus-visible')));
    const focus = await b.evaluate(e => ({ s: getComputedStyle(e).outlineStyle, w: getComputedStyle(e).outlineWidth }));
    assert.deepEqual(focus, { s: 'solid', w: '3px' });
    assert.equal(await b.getAttribute('aria-label'), 'Alternar para o tema escuro');
    await p.keyboard.press('Enter');
    await resolved(p, 'dark');
    assert.ok(await b.evaluate(e => e === document.activeElement), 'focus stays on the toggle');
    assert.equal(await p.evaluate(k => localStorage.getItem(k), key), 'dark');
    const u = new URL(p.url());
    assert.equal(u.searchParams.get('theme'), 'dark'); assert.equal(u.searchParams.get('lang'), 'pt-BR');
    assert.deepEqual(u.searchParams.getAll('x'), ['1', '2']); assert.equal(u.hash, '#main');
    await p.keyboard.press('Space');
    await resolved(p, 'light');
    assert.equal(await p.evaluate(k => localStorage.getItem(k), key), 'light');
    // stored choice beats the system; another tab's storage event is followed when no URL override exists
    await p.goto(base + page_); await p.waitForFunction(ready);
    await resolved(p, 'light');
    await p.emulateMedia({ colorScheme: 'dark' }); await resolved(p, 'light');
    const second = await c.newPage(); await second.goto(base + page_);
    await second.evaluate(k => localStorage.setItem(k, 'dark'), key);
    await resolved(p, 'dark');
    await c.close();

    // system preference, invalid values, live system changes; no write on read
    const sys = await context({ colorScheme: 'light' });
    const sp = await page(sys, page_ + '?theme=invalid');
    await resolved(sp, 'light');
    await sp.emulateMedia({ colorScheme: 'dark' }); await resolved(sp, 'dark');
    assert.equal(await sp.evaluate(k => localStorage.getItem(k), key), null);
    await sys.close();

    // the head bootstrap resolves the theme without the module
    const early = await context({ colorScheme: 'dark' });
    await early.route('**/theme.js', r => r.abort());
    const ep = await early.newPage(); await ep.goto(base + page_ + '?theme=light');
    await resolved(ep, 'light');
    assert.equal(await ep.locator('.theme-toggle').count(), 0);
    await early.close();

    // without JavaScript the system decides and content is present
    for (const scheme of ['light', 'dark']) {
      const njs = await context({ colorScheme: scheme, javaScriptEnabled: false });
      const np = await njs.newPage(); await np.goto(base + page_);
      assert.equal(await ground(np), expected[scheme]);
      await njs.close();
    }
    // storage can be denied without breaking rendering or the manual toggle
    const blocked = await context({ colorScheme: 'dark' });
    await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }));
    const bp = await page(blocked, page_);
    await resolved(bp, 'dark');
    await bp.getByRole('button', { name: 'Switch to light theme' }).click();
    await resolved(bp, 'light');
    await blocked.close();
  }

  // contrast (AA) of the tokens that carry text and the meaning colours, both themes, on the real ground
  for (const theme of ['light', 'dark']) {
    const c = await context({ reducedMotion: 'reduce' });
    const p = await page(c, '/?theme=' + theme);
    await p.waitForFunction(() => document.documentElement.dataset.ready === '1');
    const t = await p.evaluate(() => { const s = getComputedStyle(document.documentElement); const g = n => s.getPropertyValue(n).trim(); return { ink: g('--ink'), fg: g('--fg'), dim: g('--dim'), amber: g('--amber'), teal: g('--teal'), verm: g('--verm'), faint: g('--faint'), focus: g('--focus') }; });
    const hex = v => { const h = v.slice(1); return 'rgb(' + h.match(/../g).map(x => parseInt(x, 16)).join(',') + ')'; };
    const report = {};
    for (const [name, min] of [['fg', 4.5], ['dim', 4.5], ['amber', 4.5], ['teal', 4.5], ['verm', 4.5], ['focus', 3], ['faint', 3]]) {
      const r = ratio(hex(t[name]), hex(t.ink)); report[name] = +r.toFixed(2);
      assert.ok(r >= min, `${theme} ${name} ${r.toFixed(2)} < ${min}`);
    }
    console.log(theme + ' contrast ' + JSON.stringify(report));
    await c.close();
  }
  assert.deepEqual(errors, []);
  console.log('Theme tests passed: precedence, bootstrap, storage, system, keyboard, URL, EN/PT-BR label, focus, no-JS, blocked storage, contrast, on both the home and the investigation.');
} finally {
  await browser?.close();
  await new Promise(r => server.close(r));
}
