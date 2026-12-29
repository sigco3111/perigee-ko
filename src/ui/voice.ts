// The narration, and the small practical voice under it. One of them speaks at a time.
//
// The moon's lines come first. A prompt that arrives while she is speaking waits until she has done; one that is up when she begins steps back and returns after her.
// Only the answer to somebody who has asked does not wait: its ghost is in the sky already, and what following it will cost has to be read before it is done. It stands beside her words, clear of them.
// It goes the moment the shell says it has been obeyed (`hint(null)`), and in any case after 25 seconds of being looked at.
import { figure, gesture } from './glyphs.ts';
import { esc, h, typo, type Box, type Ctx, type Wait } from './core.ts';
import { cost, cross, onWorld, spots } from './scene.ts';
import { forDevice, gestureOf, type Device, type Gesture } from './verbs.ts';
import { ko } from './ko.ts';

interface Line { text: string; ebba: boolean; slow: boolean; done?: () => void }
const PROMPT_SECS = 25;
export class Voice {
  el = h('div', 'voice', '', { 'aria-hidden': 'true' }); hintEl = h('div', 'hint', '', { role: 'status' }); private live = h('div', 'vh', '', { 'aria-live': 'polite' });
  private queue: Line[] = []; private running = false; private wait: Wait | null = null; private cur: HTMLElement | null = null; private gen = 0; private side = 'l'; private row = '';
  private want: string | null = null; /** it is an answer */ private asked = false; private shown: string | null = null; private dev: Device = 'mouse'; private going = false; private life: Wait | null = null;
  constructor(private c: Ctx, /** told what the prompt on screen is about, so that the control in question can come forward */ private about: (g: Gesture | null) => void) { c.root.append(this.el, this.hintEl, this.live); addEventListener('resize', () => { if (this.shown !== null) this.print(); if (this.cur) this.place(this.cur, true); }); }

  say(lines: string[], opt: { speaker?: 'moon' | 'ebba'; slow?: boolean } = {}): Promise<void> {
    const ls = lines.map((s) => ko(s.trim())).filter(Boolean); if (!ls.length) return Promise.resolve();
    return new Promise((done) => { ls.forEach((text, i) => this.queue.push({ text, ebba: opt.speaker === 'ebba', slow: !!opt.slow, done: i === ls.length - 1 ? done : undefined })); if (!this.running) void this.run(); });
  }
  private async run() {
    this.running = true; const gen = this.gen; let fresh = true; if (this.shown !== null) { this.settle(); await (this.wait = this.c.clock.wait(0.3)).p; if (gen !== this.gen) return; }
    if (!this.cur) { await (this.wait = this.c.clock.wait(0.1)).p; if (gen !== this.gen) return; } // (what is said and what is shown with it are ordered in one breath: by now the picture knows where it is going)
    while (this.queue.length && gen === this.gen) {
      const l = this.queue.shift()!, text = typo(l.text), prev = this.cur, k = l.slow ? 1.55 : 1, step = 0.075 * k;
      if (prev) { this.retire(prev); await (this.wait = this.c.clock.wait(0.34)).p; if (gen !== this.gen) { l.done?.(); return; } }
      const ws = text.split(' '), e = h('p', 'ln' + (l.ebba ? ' ebba' : ''), (l.ebba ? figure('old') : '') + `<span class="tx"><span class="bk"><i data-t="${esc(text)}"></i></span>` + ws.map((w, i) => `<span class="w" style="animation-delay:${(0.12 + i * step).toFixed(3)}s">${esc(w)}</span>`).join(' ') + '</span>');
      const needs = Math.max(2.5, ws.length * step * 0.55 + 1.3 + text.length * 0.056 + (l.ebba ? 0.9 : 0)) * k; this.age = this.under = 0; this.needs = needs; this.cur = e; this.el.append(e); this.place(e, fresh); if (this.shown !== null) { this.shift(false, true); if (this.full) this.giveWay(); } else if (this.want !== null && this.c.host.about) { this.asked = true; this.settle(); } /* (the picture has been composed for it since: there may be room now) */ fresh = false; this.live.textContent = text;
      await (this.wait = this.c.clock.wait(needs)).p; if (gen !== this.gen) { l.done?.(); return; }
      l.done?.();
    }
    if (gen !== this.gen) return; this.running = false; const last = this.cur; // the last line stays a little longer than it must, unless somebody has something practical to say
    if (last) { await (this.wait = this.c.clock.wait(this.want !== null ? 1.1 : 1.8)).p; if (gen !== this.gen || this.running) return; if (this.cur === last && this.c.plate() && !this.c.host.world!.pending) this.stay(last); else if (this.cur === last) { this.retire(last); this.cur = null; if (this.want !== null) { await this.c.clock.wait(0.4).p; if (gen !== this.gen || this.running) return; } } }
    this.settle();
  }
  /** What is worth seeing, as it lies now and as it will when the picture has come to rest: a place for words is judged by both, and more by where they are going to stand. */
  private hides() { const H = this.c.host, S = spots(H), then = H.coming, T = then ? spots(H, then) : null, marks = this.c.marks(); return (b: Box, more: Box[] = []) => { let s = 0; for (const m of marks) if (cross(b, m) > 0) s += 40; for (const m of more) if (cross(b, m) > 0) s += 40; return s + (T ? (cost(b, S) + 2 * cost(b, T)) / 3 : cost(b, S)); }; }
  /** How high along the top something may stand that reaches from `l` to `r`: under whatever hangs there, the row of lamps, the names, the help. */
  private roof(l: number, r: number) { const M = this.c.marks(); return M.reduce((y, m) => (m.bottom < innerHeight * 0.5 && m.left < r + 8 && m.right > l - 8 ? Math.max(y, m.bottom + 12) : y), Math.max(16, innerHeight * 0.03, ...M.map((m) => (m.bottom < innerHeight * 0.5 ? m.top + 8 : 0)))); }
  /** Choose a place for a line, a lower corner if it can be, and its measure: whichever hides least of what matters. Inside one speech the place only changes for a good reason, and while a line stands it does not. Once the last lamp burns the end plate is reckoned with,
   *  long before it comes: beside it, or over it in a tall window, where the words can stay when it does. (Only where all of that would hide too much do they go to the foot of a tall window after all, and leave when the plate wants the place.) */
  private place(e: HTMLElement, fresh: boolean) {
    const hides = this.hides(), marks = this.c.marks(), slip = this.laid(this.shown !== null ? this.hintEl : null)[0], ws = [...e.querySelectorAll('.w')], P = this.c.plate(), tall = innerHeight > innerWidth, edge = P && !tall ? P.left : innerWidth, room = edge - 16, rows = tall && P ? ['', ' over', ' top'] : ['', ' top'], on = this.c.host.world, /** walking home in the first of two last pictures they come up a tall one, to where its top is */ home = tall && on?.complete && on.def.closing?.first && on.walkers.some((e) => e.goal) ? 20 : 0; let best = Infinity, pick = ['l', '', '', '0'];
    const px = (k: string, v: number | null) => e.style.setProperty(k, v === null ? '' : Math.round(v) + 'px'); px('--vl', P && tall ? Math.max(24, P.left + 4) : null); px('--vr', !P ? null : tall ? Math.max(24, innerWidth - P.right + 4) : innerWidth - edge + 30); px('--vo', P && tall ? innerHeight - P.top + 18 : null); e.classList.toggle('late', !!P);
    for (const slim of [false, true]) {
      e.dataset.at = 'l' + (slim ? ' slim' : ''); e.style.width = ''; const x0 = e.getBoundingClientRect().left; e.style.maxWidth = edge < innerWidth ? Math.max(150, room - x0) + 'px' : ''; const cut = () => (e.style.width = Math.ceil(Math.max(...ws.map((x) => x.getBoundingClientRect().right)) - x0 + 1) + 'px'); let w = cut();
      { const q = e.getBoundingClientRect(), m = marks.filter((k) => k.left < q.right + 6 && k.right > q.left && k.top < q.bottom && k.bottom > q.top && k.left > x0 + 130); if (m.length) { e.style.width = ''; e.style.maxWidth = Math.min(...m.map((k) => k.left)) - x0 - 8 + 'px'; w = cut(); } } // the distance scale comes down this far on a small telephone: stop short of it
      // a balanced paragraph is narrower than its measure: shrink the box to the words
      for (const row of rows) for (const side of ['l', 'r']) { // (a tall window has room at the top too, for when the moon is down where the words go)
        e.dataset.at = side + row + (slim ? ' slim' : ''); e.style.margin = ''; const high = row === ' top'; let q = e.getBoundingClientRect(), vt = ''; if (high && !P) { px('--vt', this.roof(q.left, q.right)); vt = e.style.getPropertyValue('--vt'); q = e.getBoundingClientRect(); }
        // (a step or two further in, over the moon or under her, if it is she who hangs there)
        for (let i = 0; i < 3; i++) {
          const d = i * 44 * (high ? 1 : -1), b = { left: q.left, top: q.top + d, right: q.right, bottom: q.bottom + d }, h = hides(b), v = h + i * 2 + (slim ? 2.5 : 0) + (!P ? (row ? (tall ? 4 : 5) : 0) : !tall ? (row ? 9 : 0) : high ? 1.5 : row ? 0 : 12) + (high ? home : 0) + (side === 'r' ? 1.2 : 0) + (side !== this.side ? (fresh ? 0.6 : 3) : 0) + (!fresh && row !== this.row ? (P ? 2.5 : 3.5) : 0) + onWorld(this.c.host, b, false, this.c.host.coming ?? undefined) * 3 + (slip && cross(b, slip) > 0 ? 14 : 0) /* (an answer on its slip would make way for them; but it is being read, and there is mostly another place) */ + (q.right > room ? 99 : 0);
          if (v < best) { best = v; pick = [e.dataset.at!, w, vt, d ? (high ? d + 'px 0 0' : '0 0 ' + -d + 'px') : '']; } if (h < 1) break;
        }
      }
    }
    e.dataset.at = pick[0]; e.style.width = pick[1]; e.style.setProperty('--vt', pick[2]); e.style.margin = pick[3]; this.side = pick[0][0]; this.row = /over/.test(pick[0]) ? ' over' : /top/.test(pick[0]) ? ' top' : ''; this.up = 0; this.ink(e); let t = 0; this.look ??= this.c.clock.add((dt) => { if (!this.cur) { this.look?.(); this.look = null; } else if ((t += dt) > 0.3) { this.up += t; this.age += t; this.stepAside(this.cur, t); t = 0; this.ink(this.cur); } });
  }
  /** A line keeps its place while it is being read. But where she or the lamp she is at has come to lie under one that has hardly begun, or that has been up long enough and only stands there still, it makes room, once, if there is a place that is truly free. */
  private stepAside(e: HTMLElement, dt: number) {
    if (this.come || this.under < 0 || (this.age > 2.1 && this.age < this.needs)) return; const H = this.hides(), at = () => { const q = e.getBoundingClientRect(); return H({ left: q.left, top: q.top, right: q.right, bottom: q.bottom }); }, h = at(); this.under = h < 20 ? 0 : this.under + dt; if (this.under < 0.5) return;
    this.under = -1; const D = e.dataset, was = [D.at, e.style.cssText, this.side, this.row, this.up] as const; this.place(e, true); if (at() > h - 12) { D.at = was[0]; e.style.cssText = was[1]; this.side = was[2]; this.row = was[3]; this.up = was[4]; this.under = 0; /* (nowhere better yet: it is asked again) */ } else e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease' });
  }
  private age = 0; private under = 0; private needs = 0;
  /** What the words lie on decides their wash and their ink; and it is asked again while they stand, for the picture often draws in under a line that has just begun. (Once they have been half read their colour changes no more, unless the world goes from under them altogether.) */
  private ink(e: HTMLElement) { const q = e.getBoundingClientRect(), on = onWorld(this.c.host, q), sea = onWorld(this.c.host, q, true), go = this.deep ? 0.15 : 0, set = (k: string, v: boolean) => { if (e.classList.contains(k) !== v) e.classList.toggle(k, v); }; if (this.up < 1.5 || on < 0.4) this.deep = on > 0.88 - go && sea > 0.5 - go; set('on-sea', on > 0.15); set('on-foam', sea > (e.classList.contains('on-foam') ? 0.1 : 0.18)); set('on-deep', this.deep); }
  private up = 0; private look: (() => void) | null = null;
  private retire(e: HTMLElement) { e.classList.add('old'); const off = this.c.clock.wait(0.7, true); void off.p.then(() => e.remove()); }
  get speaking() { return this.running; }
  /** The plate has come: what she said last can still be read beside it for a while. (A line that was up before the last lamp burned may stand where the plate is now.) */
  linger() { this.come = true; const e = this.cur; if (!e) return; const b = e.getBoundingClientRect(), P = this.c.plate(); if (P && !/top|over/.test(e.dataset.at ?? '') && innerHeight <= innerWidth && b.right > P.left - 12) this.place(e, true); if (!this.running) this.stay(e); }
  /** The very last line waits for the plate, however long that takes, and stands beside it for some seconds more. */
  private stay(e: HTMLElement) { if (!this.come) return; const gen = this.gen; void this.c.clock.wait(6).p.then(() => { if (gen === this.gen && this.cur === e) { this.retire(e); this.cur = null; } }); }
  private come = false; /** the last line was printed in white on open water, and the next goes on so if it halfway can */ private deep = false;

  hint(text: string | null) { this.asked = text !== null && !!this.c.host.about; if (text !== null && text === this.want) { this.renew(); this.settle(); return; } this.want = text; this.settle(); }
  /** Bring what is on screen into line with what is wanted. */
  private settle() {
    const t = (this.running || this.cur) && !this.asked ? null : this.want; if (t === this.shown) return;
    if (this.shown !== null) { // the slip keeps its words until it cannot be seen any more, however slowly the pictures come
      this.shown = null; this.life?.end(); this.life = null; this.watch?.(); this.watch = null; this.hintEl.classList.remove('on'); this.about(null); this.going = true; void Promise.allSettled(this.hintEl.getAnimations().map((a) => a.finished)).then(() => { this.going = false; this.hintEl.replaceChildren(); this.settle(); }); return;
    }
    if (t === null) return; // (a click may bring a prompt, but what she has just said keeps its time)
    if (this.going) return; // (the one before has not quite gone: this one comes after it)
    this.shown = t; this.print(); if (this.full) { this.shown = null; this.asked = false; this.hintEl.replaceChildren(); return; } this.hintEl.classList.add('on'); this.about(gestureOf(t)); this.renew(); let since = 0; this.watch = this.c.clock.add((dt) => { if (!this.c.clock.held && (since += dt) > 0.5) { since = 0; this.shift(); if (this.full) this.giveWay(); } });
  }
  private giveWay() { this.asked = false; this.settle(); }
  private renew() { if (this.shown === null) return; this.life?.end(); const l = (this.life = this.c.clock.wait(PROMPT_SECS)); void l.p.then(() => { if (this.life === l && this.shown !== null && this.shown === this.want) this.hint(null); }); }
  private print() { this.dev = this.c.device(); const t = this.shown!, g = gestureOf(t, this.dev); this.hintEl.innerHTML = (g ? gesture(g, this.dev) : '') + `<p>${esc(typo(forDevice(ko(t), this.dev)))}</p>`;
    // The slip is cut to its longest line, not to the measure; and in two narrower ways, of a line or two more, for a low window where a long strip would lie across the whole world.
    const e = this.hintEl, q = e.lastElementChild as HTMLElement, r = document.createRange(); r.selectNodeContents(q); let n = 0, all = 0; this.cuts = [];
    for (let i = 0; i < 3; i++) {
      q.style.width = ''; q.style.maxWidth = i ? Math.ceil((all / (n + i)) * 1.14 + 8) + 'px' : ''; const L = [...r.getClientRects()], w = L.length > 1 ? Math.ceil(Math.max(...L.map((b) => b.right)) - q.getBoundingClientRect().left + 1) : 0; if (!i) { n = L.length; all = L.reduce((v, b) => v + b.width, 0); }
      q.style.maxWidth = ''; q.style.width = w ? w + 'px' : ''; if (i && (w < 110 || e.offsetHeight > innerHeight * 0.3)) break; this.cuts.push({ p: q.style.width, w: e.offsetWidth, h: e.offsetHeight });
    }
    this.spot = this.cut = 0; this.late = 0; this.shift(true); }
  private watch: (() => void) | null = null; private spot = 0; private late = 0;
  /** A prompt belongs at the foot of the picture, in the middle. It gives way to what it would hide (her, a dark lamp, the noon sun), and moves over if one of them comes to stand behind it: not for a trifle, and not twice in a row. Going up a row costs more the lower the window is: there the second row is the middle of the picture, and beside the world is better than across it. (Middle, left, right; at the foot, one row up, and two, or over her words where they stand; and along the top.) */
  private shift(first = false, /** her words have just been laid on it */ pressed = false) {
    const e = this.hintEl, W = innerWidth, foot = e.offsetTop + e.offsetHeight, hidden = this.hides(), said = this.laid(this.cur), at = (i: number, { w, h }: { w: number; h: number }): [number, number] => { const side = Math.min((W - w) / 2, Math.max(14, W * 0.054)); const x = i % 3 === 1 ? side : i % 3 ? W - w - side : (W - w) / 2; return [x, i > 8 ? this.roof(x, x + w) + h - foot : i < 3 ? 0 : i < 6 ? -(h + 10) : said.length ? said[0].top - 10 - foot : -2 * (h + 10)]; };
    const all: { c: number; i: number; on: boolean; hides: number; v: number }[] = []; this.cuts.forEach((q, c) => { for (let i = 0; i < 12; i++) { const [x, y] = at(i, q), b = foot + y, box = { left: x, top: b - q.h, right: x + q.w, bottom: b }; const hides = hidden(box, said); all.push({ c, i, on: said.some((k) => cross(k, box) > 0), hides, v: hides + (i < 3 ? [0, 2, 2.2][i] : (i > 8 ? 4 + 2 * +(i > 9) : 2 - (14 * y) / innerHeight) + (i < 3 ? 2 : 4) * onWorld(this.c.host, box, false, this.c.host.coming ?? undefined)) + (i > 5 && i < 9 && !said.length ? 9 : 0) + c * 2.4 }); } });
    const best = all.reduce((a, b) => (b.v < a.v ? b : a)), now = all[this.cut * 12 + this.spot]; this.full = said.length > 0 && best.hides > 12; if (!first) { if (best === now || best.v + (best.c === now.c ? 3 : 5) + (said.length && !now.on ? 4 : 0) /* (two things to read are enough: neither jumps about) */ > now.v) { this.late = this.late < 0 ? this.late + 1 : 0; return; } if (++this.late < 2 && !(pressed && now.on)) return; this.late = -6; }
    const [x, y] = at(best.i, this.cuts[best.c]), set = first || best.c !== this.cut || said.length > 0; this.spot = best.i; this.cut = best.c; (e.lastElementChild as HTMLElement).style.width = this.cuts[best.c].p; e.style.transitionProperty = set ? 'opacity' : ''; e.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; if (set && !first) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease' }); // (cut anew, or with her words in its way, it is laid down afresh and does not slide)
  }
  /** there is no place for it beside her words but on something that has to be seen: then it waits its turn after all */ private full = false;
  private cuts: { p: string; w: number; h: number }[] = []; private cut = 0;
  /** The player put down the mouse and picked up something else. */
  retune() { if (this.shown !== null && this.c.device() !== this.dev) this.print(); }
  /** Where words are printed just now. */
  boxes(): Box[] { return this.laid(this.cur, this.shown !== null ? this.hintEl : null); }
  private laid(...L: (HTMLElement | null)[]): Box[] { const o: Box[] = []; for (const e of L) if (e?.isConnected) { const r = e.getBoundingClientRect(); if (r.width) o.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }); } return o; }
  clear() { this.gen++; this.come = this.deep = false; const q = this.queue; this.queue = []; this.running = false; this.wait?.end(); this.wait = null; if (this.cur) this.retire(this.cur); this.cur = null; this.live.textContent = ''; for (const l of q) l.done?.(); this.hint(null); }
}
