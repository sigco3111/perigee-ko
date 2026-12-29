// Full-screen ink: the loading moon and the chapter cards. A plate is brushed on from the left and brushed off to the right.
import type { LevelDef } from '../sim/types.ts';
import { PALETTES } from '../render/palette.ts';
import { MARE, cutPath, figure, litPath, phaseOf } from './glyphs.ts';
import { ageAt } from './almanac.ts';
import { cap, esc, h, typo, words, yearLine, type Ctx, type Wait } from './core.ts';
import { ko } from './ko.ts';
import { brush } from './print.ts';
import { inks, mix } from './tones.ts';

class Sheet {
  el = h('div', 'plate'); cv = document.createElement('canvas'); inn = h('div', 'in'); private anim: Animation | null = null; up = false; colour = '#0b1533';
  constructor(private c: Ctx, cls: string) { this.el.classList.add(cls); this.el.append(this.cv, this.inn); }
  paint(colour: string, seed: number) { this.colour = colour; const W = innerWidth, H = innerHeight; brush(this.cv, W * 1.44, H, W * 1.02, colour, seed); }
  async cover(quick = false) {
    this.up = true; this.anim?.cancel(); this.el.classList.add('on'); this.el.style.opacity = '1'; if (quick) return;
    this.anim = this.c.calm() ? this.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease' }) : this.cv.animate([{ transform: 'translateX(-104%)' }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.45,.02,.2,1)' }); await this.anim.finished.catch(() => {});
  }
  async lift(ms = 1250) {
    if (!this.up) return; this.up = false; this.anim?.cancel(); this.el.style.pointerEvents = 'none';
    this.anim = this.c.calm() ? this.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease', fill: 'forwards' }) : this.cv.animate([{ transform: 'none' }, { transform: 'translateX(104%)' }], { duration: ms, easing: 'cubic-bezier(.5,.02,.35,1)', fill: 'forwards' });
    const a = this.anim; await a.finished.catch(() => {}); if (this.anim === a && !this.up) { this.el.classList.remove('on'); a.cancel(); } this.el.style.pointerEvents = '';
  }
}

export class Plates {
  private loadS: Sheet; private cardS: Sheet; private k = 0; private shownK = 0; private loading = false; private offK: (() => void) | null = null; private lit: SVGPathElement; private moonEl: HTMLElement; private waiters: (() => void)[] = [];
  private hold: Wait | null = null; private openAt = 0; active = false; private settleT = 0;
  constructor(private c: Ctx) {
    this.loadS = new Sheet(c, 'loading'); this.cardS = new Sheet(c, 'card'); this.loadS.el.setAttribute('role', 'progressbar'); this.loadS.el.setAttribute('aria-label', '불러오는 중'); this.loadS.el.style.color = '#f3ecd9';
    this.moonEl = h('div', 'load', `<svg class="moon" viewBox="-26 -26 52 52" aria-hidden="true"><g transform="rotate(-20)"><circle class="m-dark" r="23.4"/><path class="m-lit"/><circle class="m-rim" r="23.4"/></g></svg>`); this.lit = this.moonEl.querySelector('.m-lit')!; this.loadS.inn.append(this.moonEl); c.root.append(this.loadS.el); // the card goes above the menus (`front`), the loading plate below them, so that its moon can rise into the title
    this.cardS.el.addEventListener('pointerdown', () => this.skip()); addEventListener('resize', () => { for (const s of [this.loadS, this.cardS]) if (s.up) s.paint(s.colour, 3); });
  }
  get front() { return this.cardS.el; }
  get up() { return this.loadS.up || this.cardS.up; }
  /** Where the loading moon is, so that the title can pick it up. */
  moonAt() { if (!this.loadS.up || this.cardS.up) return null; const r = this.moonEl.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: (r.width / 2) * 0.9 }; }
  load(k: number | null) {
    clearTimeout(this.settleT);
    if (k === null) { this.loading = false; this.k = 1; for (const w of this.waiters.splice(0)) w(); this.cardS.el.querySelector('.wait')?.classList.remove('on'); if (this.loadS.up && !this.active) this.settleT = window.setTimeout(() => void this.drop(), 400); return; }
    if (!this.loading) { this.loading = true; this.shownK = 0; } this.k = k; this.loadS.el.setAttribute('aria-valuenow', String(Math.round(k * 100)));
    if (this.active) { const w = this.cardS.el.querySelector('.wait'); w?.classList.add('on'); w?.querySelector('.m-lit')?.setAttribute('d', litPath(23.4, Math.max(0.02, k) * Math.PI)); return; }
    if (!this.loadS.up) { this.moonEl.style.opacity = '1'; this.loadS.paint('#0d1a3c', 5); void this.loadS.cover(true); }
    this.offK ??= this.c.clock.add((dt) => { this.shownK += (this.k - this.shownK) * (1 - Math.exp(-dt * 7)); this.lit.setAttribute('d', litPath(23.4, Math.max(0.05, this.shownK) * Math.PI)); if (!this.loading && this.shownK > 0.985) { this.lit.setAttribute('d', litPath(23.4, Math.PI)); this.offK?.(); this.offK = null; } });
  }
  /** Take the loading plate away. `carry`: the moon stays behind as something else. */
  async drop(carry = false) { clearTimeout(this.settleT); if (!this.loadS.up) return; if (carry || !this.c.calm()) this.moonEl.style.opacity = carry ? '0' : '1'; if (!carry) this.moonEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then((a) => { this.moonEl.style.opacity = '0'; a.cancel(); }).catch(() => {}); await this.loadS.lift(1500); }
  skip(): boolean { if (!this.active || performance.now() - this.openAt < 600) return false; this.hold?.end(); return true; }

  async card(def: LevelDef, count = 13): Promise<void> {
    const i = def.n - 1, p = inks(PALETTES[def.palette], def.palette), el = this.cardS.el, from = phaseOf(Math.max(0, i - 1), count), to = phaseOf(i, count), two = def.walkers.length > 1; this.active = true; this.openAt = performance.now(); clearTimeout(this.settleT);
    el.classList.remove('show', 'gone'); el.style.color = p.text; el.style.setProperty('--seal', p.fig); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `${def.n}장. ${ko(def.title)}. ${ko(def.year)}`);
    this.cardS.inn.innerHTML = `<div class="disc"><svg viewBox="-26 -26 52 52" aria-hidden="true"><g transform="rotate(-20)"><path fill="${p.dark}" d="${cutPath(23.4, Math.PI, 4)}"/><clipPath id="pg-lit"><path class="lp"/></clipPath><path class="lp" fill="${p.lit}"/><path clip-path="url(#pg-lit)" fill="${mix(p.lit, mix(p.dark, '#a08a5c', 0.6), 0.15)}" d="${MARE}"/></g></svg></div><div class="txt"><p class="n">${def.n}장</p><h2 class="ti cn">${esc(typo(ko(def.title)))}</h2><p class="yr${two ? ' two' : ''}">${figure(ageAt(i))}${two ? figure('flora', 'flo') : ''}${yearLine(ko(def.year))}</p></div>
      <div class="kento" aria-hidden="true">${['tl', 'tr', 'br', 'bl'].map((k) => `<svg class="${k}" viewBox="0 0 24 24"><path d="M1.2 22.6 1 1 22.4 1.1"/></svg>`).join('')}</div><div class="wait"><svg viewBox="-26 -26 52 52" aria-hidden="true"><path class="m-lit"/></svg></div>`;
    const lit = [...el.querySelectorAll('.disc .lp')], cut = (a: number) => { const d = cutPath(23.4, a, 7); for (const l of lit) l.setAttribute('d', d); }; cut(from); this.fit(); this.cardS.paint(p.ground, 11 + i); await this.cardS.cover(); if (this.loadS.up) { void this.loadS.lift(0); }
    void el.offsetWidth; el.classList.add('show'); let t = 0; const off = this.c.clock.add((dt) => { t += dt; const u = this.c.calm() ? 1 : Math.min(1, t / 1.5), e = u * u * (3 - 2 * u); cut(i === 0 ? to * (0.2 + 0.8 * e) : from + (to - from) * e); if (u >= 1) off(); });
    this.hold = this.c.clock.wait(3.2, true); await this.hold.p; this.hold = null; if (this.loading) await new Promise<void>((r) => this.waiters.push(r));
    off(); el.classList.add('gone'); this.active = false; if (!this.c.calm()) await this.c.clock.wait(0.16, true).p; void this.cardS.lift(); // the reveal runs on while the scene begins
  }
  /** The moon on a card gives way to the words: long titles and large type leave it less sky. */
  private fit() {
    const d = this.cardS.el.querySelector<HTMLElement>('.disc'), t = this.cardS.el.querySelector<HTMLElement>('.txt'); if (!d || !t) return; d.style.cssText = ''; if (innerWidth > innerHeight) return;
    const em = parseFloat(getComputedStyle(d).fontSize), a = d.getBoundingClientRect(), hi = 2.4 * em, lo = t.getBoundingClientRect().top - 0.6 * em; if (a.bottom <= lo) return;
    const s = Math.min(a.height, lo - hi); d.style.width = d.style.height = s + 'px'; d.style.top = Math.max(hi + s / 2, Math.min((hi + lo) / 2, lo - s / 2)) + 'px';
  }
  /** Finish the card now, whatever it was waiting for. */
  abort() { this.hold?.end(); for (const w of this.waiters.splice(0)) w(); }
}
