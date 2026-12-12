// The fix, as an object you can operate: a stored key that slides into a lock.
// The scene is a pure function of two numbers: s (the key's travel, 0..1) and c (its consequence, 0..1).
// On insertion the key arrives and snaps (s = 1), the bracket around both attempts closes, and only then does the
// duplicate collapse and the doubled glyph land back in register (c 0..1). Removing the key runs it in reverse.
import { $, RM, clamp, lerp, ease, smooth, shape, STABLE, RUNS, money } from './core.js';
import { t, LANG } from './i18n.js';
import { Timeline } from './timeline.js';
import { Giant } from './giant.js';

const NS = 'http://www.w3.org/2000/svg';

export class Fix {
  constructor(sec) {
    this.sec = sec; this.s = 0; this.c = 0; this.target = 0; this.tok = 0;
    const V = RUNS['crash:vulnerable'], C = RUNS['crash:corrected'];
    this.V = V; this.C = C; this.vi = V.steps.length - 2; this.ci = C.steps.length - 2; // "Worker writes ledger and marks completed"
    sec.innerHTML = `<div class="pin fixpin">
      <div class="zt">
        <div class="txt">
          <h2 class="chead" id="h-fix"></h2>
          <p class="cap-big"></p><p class="cap-sub"></p>
          <button class="keyo" type="button" role="switch" aria-checked="false"><svg aria-hidden="true" focusable="false"></svg></button>
        </div>
        <div class="gwrap"><svg class="giant" role="img"></svg>
          <div class="books"><p class="book prov"><span class="amt">$0</span><span class="bl"></span></p><p class="book led"><span class="amt">$0</span><span class="bl"></span></p></div></div>
      </div>
      <div class="tl"><svg role="img" focusable="false"></svg></div>
      <p class="provn"></p>
      <p class="sr live" aria-live="polite" aria-atomic="true"></p>
    </div>`;
    this.key = $('.keyo', sec); this.ksvg = $('svg', this.key);
    this.tl = new Timeline($('.tl', sec), 'fix'); this.tl.redraw = () => this.draw();
    this.giant = new Giant($('.giant', sec)); this.giant.layout();
    new ResizeObserver(() => { this.buildKey(); this.draw(); }).observe(this.key);
    this.key.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.toggle(); } });
    this.bindDrag();
    this.text();
  }
  text() {
    const r = this.sec, on = !!this.target;
    $('.chead', r).textContent = t('fix.h');
    $('.cap-big', r).textContent = t(on ? 'fix.capOn' : 'fix.capOff');
    $('.cap-sub', r).textContent = t(on ? 'fix.subOn' : 'fix.subOff');
    const bl = r.querySelectorAll('.bl'); bl[0].textContent = t('book.prov'); bl[1].textContent = t('book.led');
    this.key.setAttribute('aria-label', t('fix.aria')); this.key.setAttribute('aria-checked', on); this.sec.dataset.keyed = on ? '1' : '0';
    const { run, i } = this.state();
    $('.provn', r).textContent = t('fix.discl') + ' ' + t('fix.drag') + ' ' + t('fix.ev', { k: i + 1, n: run.steps.length, proto: t('fix.proto.' + run.protocol) });
    $('.giant', r).setAttribute('aria-label', t(on ? 'fix.capOn' : 'fix.capOff'));
    $('.tl svg', r).setAttribute('aria-label', t('fix.h') + '. ' + t(on ? 'fix.live.on' : 'fix.live.off', { p: money(run.steps[i].state.transfers), l: money(run.steps[i].state.ledger) }));
    this.buildKey(); this.draw();
  }
  state() { return this.target ? { run: this.C, i: this.ci } : { run: this.V, i: this.vi }; }

  /* ---- the object: an ink-drawn key, drawn at its real pixel size so its text is never scaled below legibility ---- */
  buildKey() {
    const Wc = this.key.clientWidth, Hc = this.key.clientHeight; if (!Wc || !Hc) return;
    const m = Wc < 480, cy = Hc * .5, r = m ? 20 : 27, cx = r + 8, slotW = clamp(Wc * .3, 120, 190), slotX = Wc - slotW;
    const neck = cx + r, Ls = Math.min(slotX - neck - 6, m ? 150 : 300), tip = neck + Ls, D = Math.max(40, slotX + 14 - tip), sh = shape(STABLE, 12);
    this.D = D; this.Wc = Wc; this.Hc = Hc;
    let teeth = `M ${tip - Ls * .34} ${cy}`;
    sh.forEach((v, j) => { const x = tip - Ls * .34 + (j + 1) * (Ls * .34 / sh.length), d = 4 + v * (m ? 8 : 13); teeth += ` V ${cy + d} H ${x} V ${cy}`; });
    const fs = m ? 20 : 28;
    this.ksvg.setAttribute('viewBox', `0 0 ${Wc} ${Hc}`);
    this.ksvg.innerHTML = `<g class="slotg"><path class="slotline" d="M ${slotX} ${cy - 30} V ${cy + 30} M ${slotX} ${cy} H ${Wc - 4}"/><rect class="slot-glow" x="${slotX - 6}" y="${cy - 36}" width="${slotW + 2}" height="72" rx="6"/>
        <text class="hint" x="${slotX + 12}" y="${cy - 40}" font-size="${fs}"></text>
        <text class="state" x="${slotX + 12}" y="${cy + 60}" font-size="${m ? 18 : 22}"></text></g>
      <g class="keyg"><circle class="ink" cx="${cx}" cy="${cy}" r="${r}"/><circle class="ink" cx="${cx}" cy="${cy}" r="${r * .36}"/>
        <path class="ink" d="M ${neck} ${cy} H ${tip}"/><path class="ink" d="${teeth}"/>
        <text class="keystr" x="${neck + 10}" y="${cy - 12}" font-size="${m ? 14 : 18}">${STABLE}</text></g>`;
    this.kg = this.ksvg.querySelector('.keyg'); this.paintKey();
  }
  paintKey() {
    if (!this.kg) return;
    const on = this.s >= .995;
    this.kg.setAttribute('transform', `translate(${(this.s * this.D).toFixed(1)} 0)`);
    this.ksvg.querySelector('.hint').textContent = t(on ? 'fix.hintOn' : 'fix.hintOff');
    const st = this.ksvg.querySelector('.state'); st.textContent = t(on ? 'fix.stateOn' : 'fix.stateOff'); st.classList.toggle('on', on);
    this.key.classList.toggle('keyed', on);
  }
  draw() {
    const e = this.c, s = this.s, loop = smooth(.78, 1, s);
    this.tl.draw(this.V, this.vi, false, { e, loop, nolane: true });
    this.giant.set(1, e);
    const st = (e >= .5 ? this.C.steps[this.ci] : this.V.steps[this.vi]).state, r = this.sec;
    const a = $('.book.prov .amt', r), b = $('.book.led .amt', r);
    a.textContent = money(st.transfers); b.textContent = money(st.ledger); a.classList.toggle('bad', st.transfers > 1);
    this.paintKey();
  }

  /* ---- operation ---- */
  toggle() { this.go(this.target ? 0 : 1); }
  tween(from, to, ms, apply, tok) {
    return new Promise(res => {
      if (RM.on || ms <= 0 || from === to) { apply(to); return res(true); }
      const t0 = performance.now();
      const tick = now => { if (tok !== this.tok) return res(false); const q = clamp((now - t0) / ms, 0, 1); apply(lerp(from, to, ease(q))); q < 1 ? requestAnimationFrame(tick) : res(true); };
      requestAnimationFrame(tick);
    });
  }
  wait(ms, tok) { return new Promise(res => setTimeout(() => res(tok === this.tok), RM.on ? 0 : ms)); }
  async go(v) {
    this.target = v; const tok = ++this.tok; this.text();
    const sApply = x => { this.s = x; this.draw(); }, cApply = x => { this.c = x; this.draw(); };
    if (v) {
      if (!await this.tween(this.s, 1, 520 * (1 - this.s) + 80, sApply, tok)) return;
      this.snap();
      if (!await this.wait(150, tok)) return;
      if (!await this.tween(this.c, 1, 620 * (1 - this.c) + 60, cApply, tok)) return;
    } else {
      if (!await this.tween(this.s, 0, 380 * this.s + 60, sApply, tok)) return;
      if (!await this.wait(120, tok)) return;
      if (!await this.tween(this.c, 0, 560 * this.c + 60, cApply, tok)) return;
    }
    this.announce();
  }
  snap() { // the click: the key seats, the slot flashes, the object settles
    if (RM.on) return;
    this.key.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.025) translateX(3px)', offset: .3 }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1)' });
    const g = this.ksvg.querySelector('.slot-glow'); if (g) g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
  }
  announce() {
    const { run, i } = this.state(), st = run.steps[i].state;
    $('.live', this.sec).textContent = t(this.target ? 'fix.live.on' : 'fix.live.off', { p: money(st.transfers), l: money(st.ledger) });
  }
  bindDrag() {
    let d = null;
    this.key.addEventListener('pointerdown', ev => { d = { x: ev.clientX, s0: this.s, moved: false }; this.key.setPointerCapture(ev.pointerId); this.tok++; });
    this.key.addEventListener('pointermove', ev => {
      if (!d) return; const dx = ev.clientX - d.x; if (Math.abs(dx) > 6) d.moved = true;
      if (d.moved) { this.s = clamp(d.s0 + dx / this.D, 0, 1); this.draw(); }
    });
    const end = () => { if (!d) return; const x = d; d = null; if (x.moved) this.go(this.s >= .5 ? 1 : 0); else this.toggle(); };
    this.key.addEventListener('pointerup', end);
    this.key.addEventListener('pointercancel', () => { d = null; this.go(this.target); });
    this.key.addEventListener('click', e => e.preventDefault());
  }
}
