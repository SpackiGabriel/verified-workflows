// One horizontal timeline, drawn as a pure function of (run, k, fix). Lanes, top to bottom:
//   provider's book (what was done) / a middle lane (beliefs, or the dead process and the wire) / our book (what we wrote down).
// Every label lives in its own strip or its own row, so nothing collides; bands start at their recorded step and run to "now".
// Spacing is drawn; the order of steps is recorded.
import { RM, clamp, esc, wordSVG, shortKey, usd } from './core.js';
import { t } from './i18n.js';

export function geo(W, H) {
  const m = W < 640, cap = 28, gA = 6, mid = m ? 84 : 100;
  const u = clamp((H - 2 * cap - 2 * gA - mid) / 4, 26, 48);
  const provTop = cap, midTop = cap + 2 * u + gA, midBot = midTop + mid, oursCap = midBot + gA, oursTop = oursCap + cap;
  return { W, H, m, cap, u, bh: u - 6, provTop, midTop, midBot, oursCap, oursTop, rA: midTop + mid * .27, rB: midTop + mid * .7, Ah: Math.min(18, mid * .19) };
}

export class Timeline {
  constructor(layer, id) {
    this.layer = layer; this.svg = layer.querySelector('svg'); this.id = id; this.state = null;
    new ResizeObserver(() => this.redraw()).observe(layer);
  }
  redraw() { if (this.state) this.draw(this.state.run, this.state.k, false, this.state.fix); }
  draw(run, k, animate, fix) {
    this.state = { run, k, fix };
    const W = this.layer.clientWidth, H = this.layer.clientHeight; if (!W || !H) return;
    const g = geo(W, H), { m, u, bh, rA, rB, Ah } = g, ev = run.ev, S = run.steps, n = ev.n;
    const isRace = run.scenario === 'race', fe = fix ? fix.e : 0;
    const sw = W / (n - 1); // step 0 is the job waiting: nothing is drawn there, so the axis starts at step 1
    const cam = 0;
    const slot = i => (i - 1) * sw - cam, X = i => slot(i) + sw * .5, nowX = slot(k + 1);
    const isNew = i => animate && i === k && !RM.on;
    const bx = i => slot(i) + sw * .08;
    const prov = ev.commits.filter(c => c.i <= k), led = ev.ledger.filter(c => c.i <= k);
    const silent = ev.silenceFrom >= 0 && k >= ev.silenceFrom;
    const rowP = c => g.provTop + (2 - c) * u, rowL = c => g.oursTop + (c - 1) * u;
    // captions are estimated at ~6.6px per character and pulled back inside the plot rather than clipped
    const lab = (x, y, text, cls = '') => `<text class="cap ${cls}" x="${clamp(x, 0, Math.max(0, W - text.length * 6.6 - 2)).toFixed(1)}" y="${y.toFixed(1)}">${esc(text)}</text>`;
    let h = `<defs><pattern id="hatch-${this.id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" class="hatch"/></pattern></defs>`;

    // lane captions: fixed, in their own strips
    if (!(fix && fix.nolane)) h += lab(0, g.cap - 9, t('book.prov'), 'lane') + lab(0, g.oursCap + g.cap - 9, t('book.led'), 'lane');
    if (k < n - 1) h += `<line class="now" x1="${nowX}" x2="${nowX}" y1="${g.provTop}" y2="${g.oursTop + 2 * u}"/>`;

    // middle lane
    if (isRace) {
      const [r1, r2] = ev.reads, sx = Math.min(nowX, X(ev.completed)), stale = k >= ev.completed;
      if (k >= r1.i) h += `<g class="${isNew(r1.i) ? 'new fade' : ''}"><line class="belief" x1="${X(r1.i)}" x2="${sx}" y1="${rA}" y2="${rA}"/>${lab(X(r1.i) - 2, rA - 9, t('race.api'), 'dim')}</g>`;
      if (k >= r2.i) h += `<g class="${isNew(r2.i) ? 'new fade' : ''}"><line class="belief" x1="${X(r2.i)}" x2="${sx}" y1="${rB}" y2="${rB}"/>${stale ? `<line class="belief stale" x1="${X(ev.completed)}" x2="${nowX}" y1="${rB}" y2="${rB}"/>` : ''}${lab(X(r2.i) - 2, rB - 9, t(stale ? 'race.workerStale' : 'race.worker'), stale ? 'v' : 'dim')}</g>`;
    } else {
      // the process that held the key, and the wire it spoke on
      const from = ev.reads.length ? ev.reads[0].i : 1, killed = ev.kill >= 0 && k >= ev.kill, e = killed ? X(ev.kill) : nowX, kx = killed ? X(ev.kill) : 0;
      if (k >= from) {
        const mt = t(ev.lost >= 0 ? 'lost.mem' : 'crash.mem');
        h += `<line class="mem" x1="${X(from)}" x2="${e}" y1="${rA}" y2="${rA}"/>${lab(killed ? Math.min(X(from) - 2, kx - 20 - mt.length * 6.6) : X(from) - 2, rA - 9, mt, 'dim')}`;
      }
      if (killed) h += `<g class="${isNew(ev.kill) ? 'new flash' : ''}"><line class="cut" x1="${kx - 8}" x2="${kx + 8}" y1="${rA - 10}" y2="${rA + 10}"/><line class="cut" x1="${kx + 8}" x2="${kx - 8}" y1="${rA - 10}" y2="${rA + 10}"/>${lab(kx + 16, rA + 5, t('crash.kill'), 'v')}</g>`;
      // wire with the silence cut into it
      const c0 = ev.commits[0], xs = X(c0.i) + sw * .22, closed = ev.retry >= 0 && k >= ev.retry, xe = closed ? X(ev.retry) - sw * .22 : nowX;
      const segs = silent ? (closed ? [[0, xs], [xe, nowX]] : [[0, xs]]) : [[0, nowX]];
      h += `<path class="wire" d="${segs.map(([a, b]) => `M${Math.max(0, a).toFixed(1)},${rB}H${b.toFixed(1)}`).join('')}"/>`;
      if (k < n - 1) h += `<line class="future" x1="${nowX}" x2="${W}" y1="${rB}" y2="${rB}"/>`;
      if (silent) {
        const sOp = 1 - fe * .65;
        h += `<rect class="silence ${isNew(ev.silenceFrom) ? 'new fade' : ''}" x="${xs}" y="${rB - Ah - 5}" width="${Math.max(0, xe - xs)}" height="${2 * Ah + 10}" fill="url(#hatch-${this.id})" style="opacity:${sOp}"/>`;
        if (xe - xs > 96) h += `<text class="cap v halo slabel" x="${(xs + xe) / 2}" y="${rB + 7}" text-anchor="middle" style="opacity:${Math.max(sOp, .8)}">${esc(t(ev.lost >= 0 ? 'lost.silence' : 'crash.silence'))}</text>`;
      }
      // words: the key of each request, as a waveform; the hollow word is the answer that never came
      const ww = clamp(sw * .8, 22, 74), step = m ? 2.6 : 3.4, tint = fe ? `color-mix(in srgb,var(--verm) ${Math.round((1 - fe) * 100)}%,var(--teal))` : '';
      prov.forEach((c, idx) => {
        const key = c.row.requestKey, tintB = idx ? tint : (fe ? `color-mix(in srgb,var(--fg) ${Math.round((1 - fe) * 100)}%,var(--teal))` : '');
        h += `<g class="${isNew(c.i) ? 'new burst' : ''}">${wordSVG(key, X(c.i), ww, Ah, { step, axisY: rB, e: fe, tint: tintB })}</g>`;
        if (idx === 0 && silent) h += `<g class="${isNew(ev.silenceFrom) ? 'new fade' : ''}">${wordSVG(key + 'answer', X(c.i) + sw * .5, ww * .5, Ah, { cls: 'hollow', amp: .8, step, axisY: rB })}</g>`;
      });
      if (fix && fix.loop > 0.001 && prov.length > 1) {
        const x0 = X(prov[0].i) - ww / 2 - 16, x1 = X(prov[1].i) + ww / 2 + 16, y0 = rB - Ah - 14, y1 = rB + Ah + 14, r = 16;
        const d = `M ${x1} ${rB} V ${y0 + r} Q ${x1} ${y0} ${x1 - r} ${y0} H ${x0 + r} Q ${x0} ${y0} ${x0} ${y0 + r} V ${y1 - r} Q ${x0} ${y1} ${x0 + r} ${y1} H ${x1 - r} Q ${x1} ${y1} ${x1} ${y1 - r} Z`;
        h += `<path d="${d}" pathLength="1" class="loop" style="stroke-dasharray:${clamp(fix.loop, 0, 1)} 2"/>`;
      }
    }

    // our book: what was written down, and the holes in it (crash and lost response)
    if (!isRace) prov.forEach(c => {
      const booked = led.find(l => l.n === c.n), x0 = bx(c.i), x1 = booked ? bx(booked.i) : nowX;
      if (x1 - x0 < 6) return;
      const unbooked = !booked && c.n >= 2 && S[k].state.status === 'completed' && S[k].state.ledger >= 1, op = unbooked ? 1 - fe : 1;
      h += `<rect class="holes ${unbooked ? '' : 'soft'}" x="${x0}" y="${rowL(c.n) + 3}" width="${x1 - x0}" height="${bh}" style="opacity:${op}"/>`;
      if (unbooked) {
        const full = t('crash.unbooked', { a: usd(c.row.amount) }), short = t('crash.unbookedS', { a: usd(c.row.amount) }), room = x1 - x0 - 24;
        const text = full.length * 6.6 <= room ? full : short.length * 6.6 <= room ? short : '';
        if (text) h += `<text class="cap v" x="${Math.max(x0, 4) + 12}" y="${rowL(c.n) + 3 + bh / 2 + 5}" style="opacity:${op}">${esc(text)}</text>`;
      }
    });
    const band = (cls, x0, y, label, extra = '', style = '') => `<rect class="band-${cls}" x="${x0}" y="${y}" width="${Math.max(2, nowX - x0)}" height="${bh}"/><rect class="edge-${cls}" x="${x0}" y="${y}" width="3" height="${bh}"/><text class="blab ${cls}" x="${Math.max(x0, 0) + 12}" y="${y + bh / 2 + 7}">${label}</text>${extra}`;
    prov.forEach((c, idx) => {
      const x0 = bx(c.i), y = rowP(c.n) + 3, bad = S[c.i].invariants.singleEffect === false, collapse = bad && fix ? fe : 0;
      const key = isRace && !m && nowX - x0 > 230 ? `<text class="mono dim" x="${Math.max(x0, 0) + 88}" y="${y + bh / 2 + 5}">${esc(shortKey(c.row.requestKey))}</text>` : '';
      const inner = band(bad ? 'v' : 'p', x0, y, usd(c.row.amount), key);
      h += `<g class="${isNew(c.i) ? 'new slam' : ''}" ${collapse ? `style="opacity:${(1 - collapse).toFixed(3)};transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(${(.15 + .85 * (1 - collapse)).toFixed(3)})"` : ''}>${inner}</g>`;
    });
    led.forEach(c => {
      const x0 = bx(c.i), y = rowL(c.n) + 3, bad = S[c.i].invariants.singleLedger === false;
      h += `<g class="${isNew(c.i) ? 'new slam' : ''}">${band(bad ? 'v' : 'l', x0, y, usd(c.row.amount))}</g>`;
    });
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.svg.innerHTML = h;
  }
}
