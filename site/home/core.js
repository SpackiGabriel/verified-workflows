// Shared: evidence, derived facts, small helpers. Evidence is read at runtime from ../evidence/*.json and never written.
import { t } from './i18n.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const RM = { get on() { return mq.matches; } };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const ease = p => 1 - Math.pow(1 - p, 3);
export const smooth = (a, b, v) => { const p = clamp((v - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const get = n => fetch(`evidence/${n}.json`).then(r => { if (!r.ok) throw Error(n); return r.json(); });
export const [impl, formal, manifest] = await Promise.all(['implementation', 'formal', 'manifest'].map(get));
export const RUNS = {};
impl.runs.forEach(r => { RUNS[`${r.scenario}:${r.protocol}`] = r; });
export const PG = impl.summary.postgresVersion;

/* every dollar figure on the page comes from here: provider rows carry the amount; totals are transfers x amount */
export const AMOUNT = RUNS['race:vulnerable'].steps.find(s => s.state.providerRows.length).state.providerRows[0].amount;
export const usd = n => '$' + n;
export const money = transfers => usd(transfers * AMOUNT);

/* what happened where, derived from the recorded steps */
function analyse(run) {
  const S = run.steps, ev = { n: S.length, commits: [], ledger: [], lost: -1, kill: -1, retry: -1, reads: [], completed: -1, firstRed: -1 };
  let pt = 0, pl = 0;
  S.forEach((s, i) => {
    const st = s.state, a = s.action;
    if (st.transfers > pt) ev.commits.push({ i, row: st.providerRows[st.providerRows.length - 1], n: st.transfers });
    if (st.ledger > pl) ev.ledger.push({ i, row: st.ledgerRows[st.ledgerRows.length - 1], n: st.ledger });
    pt = st.transfers; pl = st.ledger;
    if (/response lost/.test(a)) ev.lost = i;
    if (/SIGKILL/.test(a)) ev.kill = i;
    if (/Retry starts a fresh/.test(a)) ev.retry = i;
    if (/reads pending/.test(a)) ev.reads.push({ i, who: s.actor });
    if (ev.completed < 0 && st.status === 'completed') ev.completed = i;
    if (ev.firstRed < 0 && Object.values(s.invariants).includes(false)) ev.firstRed = i;
  });
  ev.silenceFrom = ev.lost >= 0 ? ev.lost : ev.kill;
  return ev;
}
Object.values(RUNS).forEach(r => { r.ev = analyse(r); });

/* a key becomes a shape: same key, same waveform */
export const STABLE = 'transfer:crash-corrected';
export function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function shape(key, nb) { const r = rng(hash(key)); return Array.from({ length: nb }, (_, j) => Math.pow(Math.sin(Math.PI * (j + .5) / nb), .8) * (.28 + .72 * r())); }
/* e (0..1) morphs the waveform toward the stable key's shape */
export function wordSVG(key, cx, w, A, { cls = '', amp = 1, step = 3.4, axisY, e = 0, tint }) {
  const nb = Math.max(5, Math.floor(w / step)), sh = shape(key, nb), x0 = cx - w / 2;
  const target = e ? shape(STABLE, nb) : null;
  let out = '';
  for (let j = 0; j < nb; j++) {
    const v = target ? lerp(sh[j], target[j], e) : sh[j];
    const a = Math.max(2.5, v * A * amp), x = x0 + j * (w / nb);
    out += `<line class="bar ${cls}"${tint ? ` style="stroke:${tint}"` : ''} x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${(axisY - a).toFixed(1)}" y2="${(axisY + a).toFixed(1)}"/>`;
  }
  return out;
}
export const shortKey = k => k.startsWith('transfer:') ? k : k.slice(0, 8) + '…';
export function wirePath(segs, y, tm, still) {
  let d = '';
  segs.forEach(([a, b]) => { for (let x = a; x <= b; x += 5) { const yy = y + (still ? 0 : Math.sin(x * .05 + tm * 1.5) * 1.1 + Math.sin(x * .13 - tm * 2.1) * .6); d += (x === a ? 'M' : 'L') + x.toFixed(1) + ',' + yy.toFixed(2); } });
  return d;
}

/* the recorded request keys seed the misregistration of the second impression */
const keyNum = (k, from) => parseInt(k.replace(/-/g, '').slice(from, from + 4), 16) / 65535;
export function misregistration() {
  const rows = RUNS['race:vulnerable'].steps[5].state.providerRows;
  return { kx: keyNum(rows[0].requestKey, 0), ky: keyNum(rows[1].requestKey, 8), k1: rows[0].requestKey, k2: rows[1].requestKey };
}

export const ARR = '<svg class="arr" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8h9m-4-4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const EXT = '<svg class="arr" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M5 11l6-6M6 5h5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export { t };
