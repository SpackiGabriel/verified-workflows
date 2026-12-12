// The finale: bounded claims as statements, five provenance classes with their own glyph, raw evidence, doors.
// Every figure is read from the evidence: 19 / 15 / 15 from formal.summary.checks, 60 and the seed from implementation.summary.
import { esc, formal, impl, manifest, ARR, EXT, RUNS } from './core.js';
import { t } from './i18n.js';

const EV = 'evidence/';
const base = p => p.split('/').pop();
const num = n => `<b class="num">${n}</b>`;
const link = (file, dir = 'raw/') => `<a href="${EV}${dir}${file}" lang="en" class="mono">${file}</a>`;

const glyph = type => `<svg viewBox="0 0 96 40" aria-hidden="true" focusable="false">${({
  obs: `<line x1="2" x2="94" y1="20" y2="20" class="g-fg" stroke-width="2"/>${[14, 30, 46, 62, 78].map(x => `<line x1="${x}" x2="${x}" y1="12" y2="28" class="g-fg" stroke-width="2"/>`).join('')}`,
  ce: `<line x1="2" x2="58" y1="20" y2="20" class="g-v" stroke-width="2"/><rect x="58" y="7" width="32" height="26" class="g-v" fill="none" stroke-dasharray="3 3" stroke-width="1.5"/><path d="M68 14 L80 26 M80 14 L68 26" class="g-v" stroke-width="2"/>`,
  wit: `<line x1="2" x2="62" y1="20" y2="20" class="g-t" stroke-width="2" stroke-dasharray="6 5"/><circle cx="76" cy="20" r="13" class="g-t" fill="none" stroke-width="2"/><circle cx="76" cy="20" r="4" class="g-t-f"/>`,
  safe: `<rect x="2" y="3" width="92" height="34" class="g-a" fill="none" stroke-width="1.5"/><path d="M30 21 l9 9 l26 -19" class="g-a" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  gen: Array.from({ length: 28 }, (_, i) => { const a = 3 + ((i * 7 + 3) % 13); return `<line x1="${4 + i * 3.3}" x2="${4 + i * 3.3}" y1="${20 - a}" y2="${20 + a}" class="g-fg" stroke-width="1.6"/>`; }).join('')
})[type]}</svg>`;

/* the runs this page replays; the count shown in the finale is this list's length, the total is implementation.json's */
const REPLAYED = ['race:vulnerable', 'lost-response:vulnerable', 'crash:vulnerable', 'crash:corrected'].filter(k => RUNS[k]);

export function finale(root) {
  const ce = formal.runs.filter(r => r.traceKind === 'counterexample'), wit = formal.runs.filter(r => r.traceKind === 'reachability-witness'), ck = formal.summary.checks, b = formal.summary.bound;
  const sha = f => { const e = manifest[f]; if (!e) throw Error('manifest entry missing: ' + f); return `<span class="vrow" data-file="${f}"><a href="${EV}${f}" lang="en" class="mono">${f}</a> <span class="mono dim">sha-256 ${e.sha256.slice(0, 10)}…, ${e.bytes.toLocaleString('en-US')} bytes</span> <span class="vstat" role="status">${t('fin.vpend')}</span></span>`; };
  const row = (g, name, text, n, links) => `<li class="cls"><div class="cls-g">${glyph(g)}</div><div class="cls-t"><h3>${t(name)}</h3><p>${t(text, { n, t: impl.runs.length })}</p></div><p class="cls-l">${links}</p></li>`;
  root.innerHTML = `<div class="fin-wrap">
    <h2 id="h-fin">${t('fin.h')}</h2>
    <p class="fin-line" id="fin-sentence">${t('fin.sentence', { a: num(ck[0].distinctStates), b: num(ck[1].distinctStates), c: num(ck[2].distinctStates), sa: t('fin.sc.' + ck[0].scenario), sb: t('fin.sc.' + ck[1].scenario), sc: t('fin.sc.' + ck[2].scenario), g: num(impl.summary.propertyRuns), s: `<span class="seed">${t('fin.l2b', { s: impl.summary.propertySeed })}</span>` })}</p>
    <p class="sub">${t('fin.l1s', { i: b.logicalIntents, e: b.executors, a: b.maxAttemptsPerExecutor, f: b.maxFaultsPerScenario })} ${t('fin.l2s')}</p>
    <ul class="nots">${[1, 2, 3, 4, 5].map(i => `<li><p class="not">${t('fin.not' + i)}</p><p class="sub">${t('fin.not' + i + 's')}</p></li>`).join('')}</ul>
    <div class="prov" id="fin-evidence">
      <h3>${t('fin.prov.h')}</h3>
      <ul class="clist">
        ${row('obs', 'fin.p.obs', 'fin.p.obs.s', REPLAYED.length, `<a href="${EV}implementation.json" lang="en" class="mono">implementation.json</a>`)}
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
    <p class="verify"><span class="vh">${t('fin.verify')}</span> ${sha('implementation.json')} ${sha('formal.json')} <span class="vnote">${t('fin.vnote')}</span></p>
  </div>`;
}

/* hashes are checked against the bytes this browser actually loaded (Web Crypto needs a secure context; localhost qualifies) */
export async function verifyHashes(root) {
  for (const row of root.querySelectorAll('.vrow')) {
    const f = row.dataset.file, st = row.querySelector('.vstat');
    try {
      const buf = await (await fetch(EV + f)).arrayBuffer();
      const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
      const ok = hex === manifest[f].sha256;
      st.textContent = t(ok ? 'fin.vok' : 'fin.vbad'); st.dataset.ok = ok ? '1' : '0'; st.classList.toggle('bad', !ok);
    } catch { st.textContent = t('fin.vpend'); }
  }
}
