// The finale: bounded claims as statements, five provenance classes with their own glyph, raw evidence, doors.
// Every figure is read from the evidence: 19 / 15 / 15 from formal.summary.checks, 60 and the seed from implementation.summary.
import { esc, formal, impl, manifest, ARR, EXT } from './core.js';
import { t } from './i18n.js';

const EV = 'evidence/';
const base = p => p.split('/').pop();
const link = (file, dir = 'raw/') => `<a href="${EV}${dir}${file}" lang="en" class="mono">${file}</a>`;

const glyph = type => `<svg viewBox="0 0 96 40" aria-hidden="true" focusable="false">${({
  obs: `<line x1="2" x2="94" y1="20" y2="20" class="g-fg" stroke-width="2"/>${[14, 30, 46, 62, 78].map(x => `<line x1="${x}" x2="${x}" y1="12" y2="28" class="g-fg" stroke-width="2"/>`).join('')}`,
  ce: `<line x1="2" x2="58" y1="20" y2="20" class="g-v" stroke-width="2"/><rect x="58" y="7" width="32" height="26" class="g-v" fill="none" stroke-dasharray="3 3" stroke-width="1.5"/><path d="M68 14 L80 26 M80 14 L68 26" class="g-v" stroke-width="2"/>`,
  wit: `<line x1="2" x2="62" y1="20" y2="20" class="g-t" stroke-width="2" stroke-dasharray="6 5"/><circle cx="76" cy="20" r="13" class="g-t" fill="none" stroke-width="2"/><circle cx="76" cy="20" r="4" class="g-t-f"/>`,
  safe: `<rect x="2" y="3" width="92" height="34" class="g-a" fill="none" stroke-width="1.5"/><path d="M30 21 l9 9 l26 -19" class="g-a" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  gen: Array.from({ length: 28 }, (_, i) => { const a = 3 + ((i * 7 + 3) % 13); return `<line x1="${4 + i * 3.3}" x2="${4 + i * 3.3}" y1="${20 - a}" y2="${20 + a}" class="g-fg" stroke-width="1.6"/>`; }).join('')
})[type]}</svg>`;

export function finale(root) {
  const ce = formal.runs.filter(r => r.traceKind === 'counterexample'), wit = formal.runs.filter(r => r.traceKind === 'reachability-witness'), ck = formal.summary.checks, b = formal.summary.bound;
  const sha = f => { const e = manifest[f]; return e ? `<span><a href="${EV}${f}" lang="en" class="mono">${f}</a> <span class="mono dim">sha-256 ${e.sha256.slice(0, 10)}…, ${e.bytes.toLocaleString('en-US')} bytes</span></span>` : ''; };
  const row = (g, name, text, n, links) => `<li class="cls"><div class="cls-g">${glyph(g)}</div><div class="cls-t"><h3>${t(name)}</h3><p>${t(text, { n })}</p></div><p class="cls-l">${links}</p></li>`;
  root.innerHTML = `<div class="fin-wrap">
    <h2 id="h-fin">${t('fin.h')}</h2>
    <div class="stat" id="fin-states">
      <ul class="trio" aria-label="${esc(t('fin.l1'))}">${ck.map(c => `<li><span class="nm">${c.distinctStates}</span><span class="nl">${t('fin.sc.' + c.scenario)}</span></li>`).join('')}</ul>
      <p class="cap">${t('fin.l1')}</p>
      <p class="sub">${t('fin.l1s', { i: b.logicalIntents, e: b.executors, a: b.maxAttemptsPerExecutor, f: b.maxFaultsPerScenario })}</p>
    </div>
    <div class="stat" id="fin-gen">
      <p class="big"><span class="nm">${impl.summary.propertyRuns}</span><span class="cap">${t('fin.l2a')} <span class="seed">${t('fin.l2b', { s: impl.summary.propertySeed })}</span></span></p>
      <p class="sub">${t('fin.l2s')}</p>
    </div>
    <ul class="nots">${[1, 2, 3, 4].map(i => `<li><p class="not">${t('fin.not' + i)}</p><p class="sub">${t('fin.not' + i + 's')}</p></li>`).join('')}</ul>
    <div class="prov" id="fin-evidence">
      <h3>${t('fin.prov.h')}</h3>
      <ul class="clist">
        ${row('obs', 'fin.p.obs', 'fin.p.obs.s', impl.runs.length, `<a href="${EV}implementation.json" lang="en" class="mono">implementation.json</a>`)}
        ${row('ce', 'fin.p.ce', 'fin.p.ce.s', ce.length, ce.map(r => link(base(r.rawLog))).join(' '))}
        ${row('wit', 'fin.p.wit', 'fin.p.wit.s', wit.length, wit.map(r => link(base(r.rawLog))).join(' '))}
        ${row('safe', 'fin.p.safe', 'fin.p.safe.s', ck.length, ck.map(c => link(base(c.rawLog))).join(' '))}
        ${row('gen', 'fin.p.gen', 'fin.p.gen.s', impl.summary.propertyRuns, `<a href="${EV}implementation.json" lang="en" class="mono">implementation.json</a>`)}
      </ul>
    </div>
    <p class="order">${t('fin.order')}</p>
    <nav class="doors" aria-label="${esc(t('fin.doors'))}">
      <a class="door" href="investigation.html">${t('fin.door')}${ARR}</a>
      <a class="door ghost" href="https://github.com/SpackiGabriel/verified-workflows">${t('fin.repo')}${EXT}</a>
      <a class="door ghost" href="${EV}source-index.html">${t('fin.raw')}${ARR}</a>
    </nav>
    <p class="verify"><span class="vh">${t('fin.verify')}</span> ${sha('implementation.json')} ${sha('formal.json')}</p>
  </div>`;
}
