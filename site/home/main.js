// Once, Maybe. Two books that disagree. Assembly: hero, two pinned chapters driven by scroll or a scrubber,
// the lost-answer beat, the key, the finale. All numbers come from ../evidence/*.json.
import { $, $$, RM, clamp, impl, RUNS, PG, AMOUNT, money, usd, esc } from './core.js';
import { t, LANG, isPt, setLang, onLang, syncLinks } from './i18n.js';
import { evidenceCopy } from '../i18n-evidence.js';
import { Timeline } from './timeline.js';
import { Giant } from './giant.js';
import { Fix } from './fix.js';
import { finale, verifyHashes } from './finale.js';

const STEP_VH = .55, HOLD_MS = 1150, root = document.documentElement;
const chapters = [];
let FIX;
/* flow mode: nothing is pinned (reduced motion, or a screen too short to hold the stage); the scrubber drives the steps */
const short = matchMedia('(max-height: 699px), (max-width: 359px), (max-width: 820px) and (max-height: 799px)');
const FLOW = () => RM.on || short.matches;
const syncFlow = () => root.classList.toggle('flow', FLOW());
const A = () => ({ a: usd(AMOUNT) });

/* a recorded action, translated for display when a reviewed translation exists; otherwise shown in its original language */
function evLine(s) {
  const pt = isPt(), known = Object.hasOwn(evidenceCopy, s.action), text = pt && known ? evidenceCopy[s.action] : s.action;
  return `<b>${esc(t('actor.' + s.actor))}</b> <span${pt && !known ? ' lang="en"' : ''}>${esc(text)}</span>`;
}

/* ---------- static text ---------- */
function applyI18n() {
  root.lang = LANG;
  document.title = t('doc.title');
  $('meta[name=description]').content = t('doc.desc');
  for (const m of ['og:title', 'twitter:title']) { const el = $(`meta[property="${m}"],meta[name="${m}"]`); if (el) el.content = t('doc.title'); }
  for (const m of ['og:description', 'twitter:description']) { const el = $(`meta[property="${m}"],meta[name="${m}"]`); if (el) el.content = t('doc.desc'); }
  $$('[data-i]').forEach(el => { el.textContent = t(el.dataset.i, { ...A(), n: impl.runs.filter(r => r.protocol === 'vulnerable' && r.steps.at(-1).state.transfers > 1).length }); });
  $$('[data-i-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.iAria)); });
  const pick = $('#site-language'); pick.value = LANG; pick.setAttribute('aria-label', t('lang.aria'));
  $('.topnav').setAttribute('aria-label', t('nav.aria'));
  const unsafe = impl.runs.filter(r => r.protocol === 'vulnerable'), doubled = unsafe.filter(r => r.steps.at(-1).state.transfers > 1).length;
  const top = Math.max(...unsafe.map(r => r.steps.at(-1).state.transfers));
  $('#hero-fact').textContent = t('hero.fact', { n: doubled, m: unsafe.length, a: money(top) });
  syncLinks();
}

/* ---------- hero ---------- */
let heroGiant;
function hero() {
  heroGiant = new Giant($('.hero-giant'), { align: 'left', bottom: true });
  heroGiant.layout();
}

/* ---------- chapter shell ---------- */
const booksOf = line => `<div class="books">${line ? '<p class="bigline"></p><button class="btn send" type="button"></button>' : ''}<p class="book prov"><span class="amt">$0</span><span class="bl"></span></p><p class="book led"><span class="amt">$0</span><span class="bl"></span></p></div>`;
function shell(sec, { strike, fixed }) {
  const n = RUNS[sec.dataset.run].steps.length;
  sec.innerHTML = `<div class="pin${fixed ? ' still' : ''}">
    <div class="zt"><div class="txt"><h2 class="chead" id="h-${sec.id}"></h2><p class="beat"></p>${booksOf(strike)}<p class="ev"></p></div>
      <div class="gwrap"><svg class="giant" role="img"></svg></div></div>
    <div class="tl"><svg role="img" focusable="false"></svg></div>
    ${fixed ? '' : `<div class="scrub"><input class="rng" type="range" min="0" max="${n - 1}" step="1" value="0"><span class="stepn"></span></div>`}
    <p class="provn"></p><p class="sr live" aria-live="polite" aria-atomic="true"></p><div class="flash" aria-hidden="true"></div></div>`;
}

class Chapter {
  constructor(sec, runKey, { strike = false, fixedK = null, head }) {
    this.sec = sec; this.id = sec.id; this.run = RUNS[runKey]; this.n = this.run.steps.length; this.k = fixedK ?? 0;
    this.strike = strike; this.struck = false; this.timer = 0; this.fixedK = fixedK; this.head = head;
    this.tl = new Timeline($('.tl', sec), this.id); this.giant = new Giant($('.giant', sec)); this.giant.layout();
    this.rng = $('.rng', sec);
    if (this.rng) this.rng.addEventListener('input', () => this.goStep(+this.rng.value));
    if (strike) $('.send', sec).addEventListener('click', () => this.press());
    this.size(); this.setK(this.k, false, true);
  }
  size() { this.sec.style.height = FLOW() || this.fixedK != null ? '' : `${innerHeight + (this.n - 1) * innerHeight * STEP_VH + 2}px`; }
  /* the step that is drawn: during the hold before the strike, nothing has happened yet */
  eff() { return this.strike && this.k === 5 && !this.struck ? 4 : this.k; }
  goStep(k) {
    k = clamp(k, 0, this.n - 1);
    if (RM.on) return this.setK(k, false);
    if (FLOW()) return this.setK(k, true);
    scrollTo({ top: this.sec.offsetTop + k * innerHeight * STEP_VH + 2, behavior: 'smooth' });
  }
  setK(k, animate, force) {
    const was = this.k; if (k === was && !force) return;
    this.k = k; const fwd = animate && k > was && k - was <= 2 && !RM.on;
    if (this.strike) {
      if (k < 5) { clearTimeout(this.timer); this.struck = false; this.giant.cancel(); this.giant.set(0); }
      else if (k > 5 || RM.on) { clearTimeout(this.timer); this.struck = true; this.giant.cancel(); this.giant.set(1); }
      else if (was < 5 && !this.struck) { clearTimeout(this.timer); this.timer = setTimeout(() => this.fire(), HOLD_MS); }
      this.sec.classList.toggle('striking', k >= 5 && this.struck);
      this.sec.classList.toggle('big', k === 5); // hold, strike and settle: the glyph is the whole page
      root.classList.toggle('bigmode', k === 5);
    } else {
      const two = this.run.steps[k].state.transfers >= 2;
      if (this.fixedK != null || !fwd) { this.giant.cancel(); this.giant.set(two ? 1 : 0); } else if (two !== !!this.giant.second) this.giant.fade(two ? 1 : 0);
    }
    this.tl.draw(this.run, this.eff(), fwd, null);
    this.text(true);
  }
  fire() {
    if (this.struck || this.k !== 5) return;
    clearTimeout(this.timer); this.struck = true;
    this.sec.classList.add('striking');
    this.giant.strike($('.pin', this.sec), $('.flash', this.sec));
    // the counters flip in the same beat as the impact
    this.tl.draw(this.run, this.eff(), true, null); this.text(true);
    const p = $('.book.prov .amt', this.sec); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump');
  }
  press() { if (this.k === 5 && !this.struck) { clearTimeout(this.timer); this.timer = setTimeout(() => this.fire(), 120); } }
  text(announce) {
    const r = this.sec, S = this.run.steps, k = this.k, s = S[this.eff()], key = this.run.scenario;
    $('.chead', r).textContent = t(this.head);
    let b;
    if (this.fixedK != null) b = t('lost.beat', A()) + ' ' + t('lost.then', A());
    else { const beats = t(key + '.beats'); b = beats[k]; if (this.strike && k === 5 && this.struck) b = beats[6]; }
    b = b.replace(/\{a\}/g, usd(AMOUNT)).replace('{p}', money(s.state.transfers)).replace('{l}', money(s.state.ledger));
    $('.beat', r).textContent = b;
    const bl1 = $('.bigline', r); if (bl1) bl1.textContent = t('strike.line');
    $('.ev', r).innerHTML = evLine(S[this.struck || k !== 5 || !this.strike ? k : 4]);
    const bl = r.querySelectorAll('.bl'); bl[0].textContent = t('book.prov'); bl[1].textContent = t('book.led');
    const p = $('.book.prov .amt', r), l = $('.book.led .amt', r), inv = s.invariants;
    p.textContent = money(s.state.transfers); l.textContent = money(s.state.ledger);
    p.classList.toggle('bad', inv.singleEffect === false); l.classList.toggle('bad', inv.singleLedger === false);
    $('.provn', r).textContent = t('prov.obs', { pg: PG }) + (this.strike && this.k >= 5 && this.struck ? ' ' + t('misreg') : '');
    if (this.rng) {
      $('.stepn', r).textContent = t('step.of', { k: k + 1, n: this.n });
      this.rng.value = k; this.rng.setAttribute('aria-valuetext', t('step.val', { k: k + 1, n: this.n, a: S[k].action }));
      this.rng.setAttribute('aria-label', t('step.aria') + ', ' + t(this.head));
      this.rng.style.setProperty('--v', this.n > 1 ? k / (this.n - 1) : 0);
    }
    const send = $('.send', r); if (send) { const on = k === 5 && !this.struck; send.textContent = t('strike.send'); send.classList.toggle('off', !on); send.tabIndex = on ? 0 : -1; send.setAttribute('aria-hidden', String(!on)); }
    const label = `${t(this.head)}. ${this.fixedK != null ? '' : t('step.of', { k: k + 1, n: this.n }) + '. '}${b}`;
    $('.tl svg', r).setAttribute('aria-label', label);
    $('.giant', r).setAttribute('aria-label', this.giant.second > .5 ? t('strike.live', { p: money(s.state.transfers), l: money(s.state.ledger) }) : usd(AMOUNT));
    if (announce) { const live = $('.live', r), msg = (this.strike && k === 5 && this.struck) ? t('strike.live', { p: money(s.state.transfers), l: money(s.state.ledger) }) : b; if (live.dataset.last !== msg && this.fixedK == null) { live.textContent = msg; live.dataset.last = msg; } }
  }
  redraw() { this.tl.draw(this.run, this.eff(), false, null); this.text(false); }
}

function build() {
  const raceSec = $('#race'); raceSec.dataset.run = 'race:vulnerable'; shell(raceSec, { strike: true });
  const lostSec = $('#lost'); lostSec.dataset.run = 'lost-response:vulnerable'; shell(lostSec, { fixed: true });
  const crashSec = $('#crash'); crashSec.dataset.run = 'crash:vulnerable'; shell(crashSec, {});
  chapters.push(new Chapter(raceSec, 'race:vulnerable', { strike: true, head: 'race.h' }));
  chapters.push(new Chapter(lostSec, 'lost-response:vulnerable', { fixedK: 5, head: 'lost.h' }));
  chapters.push(new Chapter(crashSec, 'crash:vulnerable', { head: 'crash.h' }));
  const fixer = new Fix($('#fix')); if (navigator.webdriver) window.__fix = fixer; FIX = fixer;
  finale($('#fin')); verifyHashes($('#fin'));
  mountContext();
}

/* the author's context lives at the foot of the page, after the evidence */
async function mountContext() { try { await import('../case-study-context.js'); } catch (e) { console.warn('author context unavailable', e); } }

/* ---------- scroll progression ---------- */
let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false; if (FLOW()) return;
    chapters.forEach(ch => {
      if (ch.fixedK != null) return;
      const p = scrollY - ch.sec.offsetTop; if (p < -innerHeight || p > ch.sec.offsetHeight) return;
      ch.setK(clamp(Math.round(p / (innerHeight * STEP_VH)), 0, ch.n - 1), true);
    });
  });
}
addEventListener('scroll', onScroll, { passive: true });
const reflow = () => { syncFlow(); chapters.forEach(c => c.size()); };
addEventListener('resize', reflow); short.addEventListener('change', reflow); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', reflow);

/* ---------- header controls ---------- */
$('#site-language').addEventListener('change', e => setLang(e.target.value));
onLang(() => { applyI18n(); chapters.forEach(c => c.redraw()); FIX.text(); finale($('#fin')); verifyHashes($('#fin')); syncLinks(); document.dispatchEvent(new CustomEvent('site:languagechange', { detail: { language: LANG } })); });
document.addEventListener('site:themechange', () => syncLinks());

/* ---------- boot ---------- */
await document.fonts.load('400 100px "Instrument Serif"').catch(() => {});
syncFlow(); applyI18n(); hero(); build(); applyI18n();
/* test hooks: only for automated browsers */
if (navigator.webdriver) window.__vw = {
  chapters, fix: () => FIX,
  goto: (id, k = 0) => { const ch = chapters.find(c => c.id === id); if (ch && ch.fixedK == null && !FLOW()) scrollTo({ top: ch.sec.offsetTop + k * innerHeight * STEP_VH + 2, behavior: 'instant' }); else $('#' + id).scrollIntoView({ behavior: 'instant' }); }
};
root.dataset.ready = '1';
