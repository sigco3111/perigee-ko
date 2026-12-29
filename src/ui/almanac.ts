// Chapter select: one long strip of paper, a column for every chapter. Moons above, the road with its lamps below, and under that a tide curve that is
// actually right: springs at new and full moon, neaps at the quarters. Ebba walks along the road as you choose, and is the age she was.
import type { Age } from '../sim/types.ts';
import { ARROW, LAMP, figure, moon, phaseOf } from './glyphs.ts';
import { esc, h, span, took, words, yearLine, type Ctx, type Panel } from './core.ts';
import { paperTile, trim } from './print.ts';
import { ko } from './ko.ts';

const AGES: Age[] = ['child', 'youth', 'woman', 'elder', 'old'];
export const ageAt = (index: number): Age => (index < 3 ? 'child' : index < 6 ? 'youth' : index < 9 ? 'woman' : index < 11 ? 'elder' : 'old');
export class Almanac implements Panel {
  el = h('section', 'screen modal alm night', '', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Chapters' }); cur: HTMLElement | null = null;
  private scroll = h('div', 'scroll'); private strip = h('div', 'strip'); private walker = h('div', 'walker', AGES.map((a) => figure(a, 'a-' + a)).join('')); private arrows = [h('button', 'ar l', ARROW('l'), { 'aria-label': '이전', tabindex: '-1' }), h('button', 'ar r', ARROW('r'), { 'aria-label': '다음', tabindex: '-1' })]; private backB = h('button', 'quiet', '<span>Back</span>', { 'data-f': '' }); private told = h('p', 'told', '', { 'aria-live': 'polite' }); private start = 0; private h2: HTMLElement;
  constructor(private c: Ctx, private done: () => void, private left: () => void) {
    this.scroll.append(this.strip); const sheet = h('div', 'sheet'), pap = h('div', 'pap'); pap.style.backgroundImage = paperTile(); trim(pap, 44); pap.append(this.scroll, ...this.arrows); sheet.append(pap); const head = h('div', 'head', '<h2 class="cn">장</h2>'), foot = h('div', 'foot'); this.h2 = head.firstElementChild as HTMLElement; foot.append(this.backB, this.told);
    this.el.append(h('div', 'wash'), head, sheet, foot); this.backB.onclick = () => { this.c.host.sound('back'); this.done(); };
    this.arrows.forEach((b, i) => (b.onclick = () => { this.c.host.sound('page'); this.scroll.scrollBy({ left: (i ? 1 : -1) * this.scroll.clientWidth * 0.7, behavior: this.c.calm() ? 'auto' : 'smooth' }); }));
    this.scroll.addEventListener('scroll', () => this.ends(), { passive: true }); this.scroll.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && this.el.classList.contains('wide')) { this.scroll.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    new ResizeObserver(() => { this.ends(); if (this.cur) this.stand(this.cur, false); }).observe(this.scroll);
  }
  back = () => this.done();
  private ends() { const s = this.scroll, over = s.scrollWidth - s.clientWidth; this.el.classList.toggle('wide', over > 4); this.arrows[0].disabled = s.scrollLeft < 4; this.arrows[1].disabled = s.scrollLeft > over - 4; }
  /** Rebuild from the shell's progress; `at` is the column to stand in. `wander`: the same strip, asked another question. Then a press on a chapter means the place and not its story, and how long it once took is nobody's business. */
  fill(at: number, wander = false) {
    this.h2.textContent = wander ? '어디를 거닐까?' : '장'; this.el.setAttribute('aria-label', this.h2.textContent); this.wander = wander;
    const { levels, progress } = this.c.host; this.start = at; this.strip.replaceChildren(); const n = levels.length;
    levels.forEach((l, i) => {
      const open = i <= progress.unlocked, done = !!progress.done[l.id], col = h('div', 'ch' + (open ? '' : ' no')), go = h('button', 'go', `<span class="num">${i + 1}</span>${moon(phaseOf(i, n))}` + (open ? `<span class="t"><span>${esc(ko(l.title))}</span></span><span class="y">${yearLine(ko(l.year))}</span>${progress.done[l.id]?.secs && !wander ? `<span class="tm" aria-hidden="true">${span(progress.done[l.id].secs)}</span>` : ''}` : ''), { 'aria-label': open ? `${i + 1}장. ${ko(l.title)}. ${ko(l.year).replace(/\.$/, '')}${wander ? '. 여기로 거닐기' : done ? '. 마침' : ''}` : `${i + 1}장. 아직 이르지 못함` }); // locked: only the number and an empty disc
      col.dataset.i = go.dataset.i = String(i); go.disabled = !open; if (open) { go.dataset.f = ''; go.onclick = () => { this.c.host.sound('press'); if (!wander) this.c.host.begin(i); else { this.c.host.freePlay(i); this.left(); } }; } col.append(go);
      this.strip.append(col);
    });
    const road = h('div', 'road'); road.innerHTML = this.sea(n) + levels.map((l, i) => (i <= progress.unlocked ? `<span class="post${progress.done[l.id] ? ' lit' : ''}" style="left:calc(var(--rim) + var(--col)*${i + 0.77})">${LAMP}</span>` : '')).join(''); road.append(this.walker); this.strip.append(road);
  }
  /** Two tides a day for one month, cut as a single block. */
  private sea(n: number) {
    const W = n * 100, H = 100, S = 1560, days = 29.53 * (260 / 360) * (n / (n - 1)), a0 = phaseOf(0, n) - (phaseOf(1, n) - phaseOf(0, n)) / 2; let top = '', mid = '';
    for (let i = 0; i <= S; i++) { const u = i / S, ph = a0 + u * (phaseOf(1, n) - phaseOf(0, n)) * n, spring = 0.6 + 0.4 * Math.cos(2 * ph), tide = Math.cos(u * days * 1.932 * Math.PI * 2) * spring, y = 52 - tide * 34; top += `${i ? 'L' : 'M'}${(u * W).toFixed(1)} ${y.toFixed(1)}`; if (i % 2 === 0) mid += `${i ? 'L' : 'M'}${(u * W).toFixed(1)} ${(66 - tide * 17).toFixed(1)}`; }
    return `<svg class="sea" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path fill="#1d2c5c" d="${top}V${H}H0Z"/><path fill="none" stroke="#f1e9d5" stroke-opacity=".5" stroke-width="1.3" vector-effect="non-scaling-stroke" d="${mid}"/><path fill="none" stroke="#1d2c5c" stroke-width="1.6" vector-effect="non-scaling-stroke" d="M0 .5H${W}"/></svg>`;
  }
  first = () => this.strip.querySelector<HTMLElement>(`button.go[data-i="${this.start}"]`) ?? this.strip.querySelector<HTMLElement>('button.go:not(:disabled)');
  mark = (e: HTMLElement) => { this.el.querySelectorAll('.now').forEach((x) => x.classList.remove('now')); e.classList.add('now'); if (e.dataset.i) { e.parentElement!.classList.add('now'); this.stand(e, !this.c.nav.pointing); } };
  private jumped = false; private wander = false;
  private stand(e: HTMLElement, move: boolean) {
    if (!e.dataset.i) return; const i = +e.dataset.i, r = this.c.host.progress.done[this.c.host.levels[i].id], tell = r?.secs && !this.wander ? took(this.c.host.levels[i], r) : ''; if (this.told.textContent !== tell) this.told.textContent = tell; const col = e.parentElement!, x = col.offsetLeft + col.offsetWidth * 0.36, s = this.scroll; this.walker.style.transform = `translateX(calc(${x.toFixed(1)}px - 50%))`;
    const a = ageAt(i); this.walker.querySelectorAll('.fig').forEach((f) => f.classList.toggle('is', f.classList.contains('a-' + a)));
    if (move || !this.jumped) { const to = col.offsetLeft + col.offsetWidth / 2 - s.clientWidth / 2; if (Math.abs(to - s.scrollLeft) > 2) s.scrollTo({ left: to, behavior: this.jumped && !this.c.calm() && this.el.classList.contains('on') ? 'smooth' : 'auto' }); this.jumped = true; }
  }
  /** Called just before opening so the strip appears already at the right place. */
  settle() { this.jumped = false; }
  key(k: string, at: HTMLElement | null) { // left and right always walk the strip, whichever row you are in
    if (!at?.dataset.i || (k !== 'ArrowLeft' && k !== 'ArrowRight')) return false; const i = +at.dataset.i + (k === 'ArrowLeft' ? -1 : 1), to = this.strip.querySelector<HTMLElement>(`.go[data-i="${i}"]:not(:disabled)`); if (to) this.c.nav.focus(to); return true;
  }
}
