// The giant "$100": one persistent glyph. The first impression is the intention. A second impression, struck
// from the second recorded request key, lands misregistered; where the two overlap, a third tone is composed
// from the same glyph with a mask, so the overlap is exact. No SVG filters: edges stay crisp at any DPR.
// "Ink" is a soft bleed (a faint same-colour stroke) and a vector tooth pattern inside the letterforms.
import { RM, misregistration, smooth, clamp, AMOUNT } from './core.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

export class Giant {
  constructor(svg, { align = 'left', bottom = false } = {}) {
    this.svg = svg; this.align = align; this.bottom = bottom; this.id = 'g' + (++uid); this.second = 0; this.reg = 0; this.anims = [];
    this.mis = misregistration();
    new ResizeObserver(() => this.layout()).observe(svg);
  }
  size() { return { W: this.svg.clientWidth, H: this.svg.clientHeight }; }
  layout() {
    const { W, H } = this.size(); if (!W || !H) return;
    const { kx, ky } = this.mis;
    // a deliberate offset, wider than tall: seeded from the two recorded request keys
    const DX = .4, DY = .17, dxr = (kx - .5) * DX, dyr = (ky - .5) * DY;
    // the strike beat: the glyph is the whole page. Its pair of impressions spans >= 80% of the width, is centred, upright,
    // unclipped, and leaves a reserved band at the bottom for the counters, so nothing overlaps the letters.
    const big = !!this.svg.closest('.big');
    let f, x, y, anchor = 'start';
    if (big) {
      const T = W < 640 ? 74 : 24, reserve = W < 640 ? Math.min(H * .3, 250) : Math.max(160, Math.min(H * .235, 215)), avail = H - reserve - T;
      f = Math.min(avail / (.83 + Math.abs(dyr)), W * .95 / (1.42 + Math.abs(dxr)));
      const total = .83 * f + Math.abs(dyr) * f;
      y = T + Math.max(0, (avail - total) / 2) + .83 * f - Math.min(0, dyr * f);
      x = W / 2 - dxr * f / 2; anchor = 'middle';
    } else {
      f = Math.min(H / (this.bottom ? 1.02 : 1.12), W / 1.5); const center = this.align === 'center';
      x = center ? W / 2 : f * .035; anchor = center ? 'middle' : 'start';
      y = this.bottom ? H - f * .15 : H / 2 + f * .36;
    }
    if (this.bottom) this.svg.parentElement.style.setProperty('--gbase', (f * .15).toFixed(1) + 'px');
    this.f = f; this.dx = dxr * f; this.dy = dyr * f; const center = anchor === 'middle';
    const word = '$' + AMOUNT, id = this.id, bleed = Math.max(.7, f * .0036).toFixed(2);
    const txt = (cls, extra = '') => `<text class="gt ${cls}" x="${x}" y="${y}" text-anchor="${anchor}" font-size="${f.toFixed(1)}" ${extra}>${word}</text>`;
    const bled = cls => txt(cls + ' bleed', `stroke-width="${bleed}" paint-order="stroke" stroke-linejoin="round"`) ;
    // vector ink tooth: a tile of tiny paper-coloured specks, drawn only inside the glyph
    let r = 12345, rnd = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296, specks = '';
    for (let i = 0; i < 46; i++) specks += `<circle cx="${(rnd() * 80).toFixed(1)}" cy="${(rnd() * 80).toFixed(1)}" r="${(.35 + rnd() * .7).toFixed(2)}" fill="var(--h-bg)" fill-opacity="${(.05 + rnd() * .11).toFixed(2)}"/>`;
    this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    this.svg.innerHTML = `<defs><pattern id="tooth-${id}" width="80" height="80" patternUnits="userSpaceOnUse">${specks}</pattern>
        <mask id="mA-${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><text class="gt" x="${x}" y="${y}" text-anchor="${anchor}" font-size="${f.toFixed(1)}" fill="#fff">${word}</text></mask></defs>
      <g class="ga">${bled('gA')}${txt('gA')}${txt('tooth', `fill="url(#tooth-${id})"`)}</g>
      <g class="gb"><g class="gb-in">${bled('gB')}${txt('gB')}<g mask="url(#mA-${id})">${txt('gC')}</g>${txt('tooth', `fill="url(#tooth-${id})"`)}</g></g>`;
    this.gb = this.svg.querySelector('.gb'); this.gbIn = this.svg.querySelector('.gb-in');
    this.gb.style.transformOrigin = `${x + (center ? 0 : f * .7)}px ${y - f * .3}px`;
    this.apply();
  }
  /* second: 0..1 visibility of the second impression; reg: 0..1 registration (1 = lands exactly on the first) */
  set(second, reg = 0) { this.second = second; this.reg = reg; this.apply(); }
  apply() {
    if (!this.gb) return;
    const k = 1 - this.reg;
    this.gbIn.setAttribute('transform', `translate(${(this.dx * k).toFixed(2)} ${(this.dy * k).toFixed(2)})`);
    if (!this.anims.length) this.gb.style.opacity = (this.second * (1 - smooth(.62, 1, this.reg))).toFixed(3);
  }
  cancel() { this.anims.forEach(a => a.cancel()); this.anims = []; }
  /* the beat: a second impression stamps in 170 ms, the whole layer jolts */
  strike(layer, flash) {
    this.cancel(); this.second = 1; this.reg = 0; this.apply();
    const dx = this.dx, dy = this.dy, o = { fill: 'none' };
    this.anims = [
      // the second impression overshoots its offset, then settles into it
      this.gb.animate([{ opacity: 0, transform: 'translate(-3%,-4%) scale(1.07)' }, { opacity: 1, transform: `translate(${dx * .55}px,${dy * .55}px) scale(1)`, offset: .24 }, { transform: `translate(${-dx * .08}px,${-dy * .08}px)`, offset: .58 }, { opacity: 1, transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2,.9,.2,1)', ...o }),
      // hit-stop: the page takes the blow and holds it for ~150 ms before it settles
      layer.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(0,9px)', offset: .05 }, { transform: 'translate(0,9px)', offset: .3 }, { transform: 'translate(0,-4px)', offset: .55 }, { transform: 'translate(0,1px)', offset: .8 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }),
      flash.animate([{ opacity: .26 }, { opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)' })
    ];
    this.anims[0].onfinish = () => { this.anims = []; this.apply(); };
  }
  /* quieter fade for the crash chapter, where the same doubling happens without the hold */
  fade(to) {
    if (RM.on) { this.set(to, this.reg); return; }
    this.cancel();
    const from = this.second, a = this.gb.animate([{ opacity: from }, { opacity: to }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
    this.anims = [a]; this.second = to;
    a.onfinish = () => { this.anims = []; this.apply(); a.cancel(); };
  }
}
