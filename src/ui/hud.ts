// What stays on screen while playing: a mark for every lamp, the way to ask for help, the way out, sometimes a scale, sometimes two names, and a small moon at
// the edge when the real one is out of the picture. All of them are buttons, none of them lets a press through to the world, and a drag that begins on one still moves the moon.
import { lampName } from '../game/plan.ts';
import type { HudState } from '../game/api.ts';
import { scale } from '../core/math.ts';
import { ageAt } from './almanac.ts';
import { ASK, LAMP, LANTERN, PAUSE, POST, litPath, palm, person } from './glyphs.ts';
import { cap, esc, h, handOver, letWheelThrough, words, type Box, type Ctx, type Wait } from './core.ts';
import { behind, clearOf, cost, cross, disc, edgeAt, inPicture, onWorld, rings, spots } from './scene.ts';
import type { Gesture } from './verbs.ts';

import { i_ga, ko } from './ko.ts';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), NTH = '첫|두|세|네|다섯|여섯|일곱|여덟|아홉|열'.split('|').map((w) => `${w} 번째`);
const boxOf = (...es: Element[]): Box => { const q = es.map((e) => e.getBoundingClientRect()); return { left: Math.min(...q.map((r) => r.left)), top: Math.min(...q.map((r) => r.top)), right: Math.max(...q.map((r) => r.right)), bottom: Math.max(...q.map((r) => r.bottom)) }; };
const MOON = 'M.2-7.6C4.4-7.6 7.6-4.4 7.6-.1 7.6 4.2 4.3 7.6 0 7.6-4.3 7.6-7.6 4.2-7.6 0-7.6-4.3-4.2-7.6 .2-7.6Z', POINT = 'M13.4-5.9C15.2-3.6 15.8-1.4 15.7 .3 15.6 2.2 14.8 4.2 13.2 6.1L21.4 .2Z';
export class Hud {
  el = h('div', 'hud', '', { role: 'group', 'aria-label': '게임 중' });
  private lamps = h('ul', 'grp lamps', '', { 'aria-label': '등불' }); private tools = h('div', 'grp tools'); private ask = h('button', 'ask off', `<span class="tab">알려줘</span>${ASK}`, { 'aria-label': '어디에 서면 되는지 알려줘' }); private stop = h('button', 'stop', PAUSE, { 'aria-label': '일시정지' });
  private who = h('div', 'grp who', '', { role: 'radiogroup', 'aria-label': '누구를 부를까' }); private near = h('div', 'grp near'); private grab = h('div', 'grab', '', { role: 'slider', tabindex: '0', 'aria-label': '달까지의 거리', 'aria-orientation': 'vertical', 'aria-valuemin': '0', 'aria-valuemax': '100' });
  private away = h('button', 'away', `<svg viewBox="-22 -22 44 44" aria-hidden="true"><path class="hollow" d="${MOON}"/><path class="full" d="${MOON}"/><path class="pt" d="${POINT}"/></svg>`, { 'aria-label': '달 찾기' }); private her = h('button', 'away her', `<svg viewBox="-22 -22 44 44" aria-hidden="true"><g class="one"></g><path class="pt" d="${POINT}"/></svg>`); private hover = h('div', 'hover tab', '', { 'aria-hidden': 'true' }); private news = h('p', 'vh', '', { role: 'status' });
  private next = h('button', 'ahead', `<svg viewBox="-22 -22 44 44" aria-hidden="true"><g class="one" transform="scale(.68) translate(-9 -16.6)">${POST}</g><path class="pt" d="${POINT}"/></svg>`);
  /** Under the row of lamps, in few words: which of them has gone out; or which one it is that was pressed. */ private tell = h('p', 'tell tab', '', { 'aria-hidden': 'true' }); private tellT: Wait | null = null; private gone = new Set<number>();
  /** Once in a game, for somebody who has never moved her: a hand that takes her and draws her across the picture. */ private lead = h('div', 'lead', '<div class="go"><i></i></div>', { 'aria-hidden': 'true' }); private led = '';
  private hd!: HTMLElement; private ghost!: SVGElement; private notch!: HTMLElement;
  private sig = ''; private nearSig = ''; private last: HudState | null = null; private idle = 0; private off: (() => void) | null = null; private about: Gesture | null = null; private taught = 0; private teach = 0;
  private mine: number | null = null; private drag = false; private seen = 0; private still = 0; private lim: [number, number] = [0, 1]; private shown = -1; private ticked = 0; private pressed = false;
  constructor(private c: Ctx) {
    this.tools.append(this.ask, this.stop); this.el.append(this.lamps, this.tools, this.near, this.who, this.away, this.her, this.next, this.tell, this.lead, this.hover, this.news); this.near.hidden = this.who.hidden = true; c.root.append(this.el); letWheelThrough(this.el);
    this.near.innerHTML = `<div class="rail"><svg aria-hidden="true"><path class="ru"/><path class="rd"/><path class="rl"/><path class="gh ru"/><path class="gh rl"/><path class="sea ru"/><path class="sea rl"/></svg><span class="lb f">멀리</span><span class="lb n">가까이</span><span class="notch"><svg viewBox="-26 -26 52 52" aria-hidden="true"><circle class="ring" r="20"/><path class="arrow" d="M30 0 45-8.6 44.6 8.8Z"/></svg></span><span class="hd"><svg viewBox="-26 -26 52 52" aria-hidden="true"><path class="m-lit" d="${litPath(23, Math.PI)}"/></svg></span></div>`; this.near.append(this.grab);
    this.hd = this.near.querySelector('.hd')!; this.ghost = this.near.querySelector('svg')!; this.notch = this.near.querySelector('.notch')!;
    this.stop.onclick = () => { this.c.host.sound('open'); this.c.host.pause(); }; this.ask.onclick = () => { if (!this.last?.canHint) return; this.c.host.sound('press'); this.taught = 9; this.label(false); this.c.host.hint(); this.wake(); };
    this.away.onclick = () => { this.c.host.sound('press'); this.c.host.findMoon(); }; this.her.onclick = () => { this.c.host.sound('press'); this.c.host.findHer?.(); }; this.next.onclick = () => { const i = this.last?.lamps.findIndex((l) => l.id === this.last!.ahead?.id) ?? -1; if (i >= 0) this.turnTo(i, true); }; for (const b of [this.stop, this.ask, this.away, this.her, this.next]) handOver(b);
    this.scaleHands();
    // A mark that was pressed with a pointer does not keep the keyboard: the arrows go on moving the moon.
    this.el.addEventListener('click', (e) => { if (e.detail > 0) (document.activeElement as HTMLElement | null)?.blur?.(); });
    addEventListener('pointermove', (e) => { if (!this.el.classList.contains('on') || e.pointerType !== 'mouse') return; if (!e.buttons) this.pressed = false; if (e.clientY < innerHeight * 0.16 && (e.clientX < innerWidth * 0.34 || e.clientX > innerWidth * 0.78)) this.wake(); else if (!this.near.hidden && e.clientX > innerWidth - 120) this.wake(); }, { passive: true });
    addEventListener('pointerdown', (e) => { this.pressed = true; this.hover.classList.remove('on'); if (e.pointerType !== 'mouse' && (e.clientY < innerHeight * 0.2 || e.clientX > innerWidth * 0.8)) this.wake(); }, { passive: true, capture: true });
    addEventListener('resize', () => (this.box = null)); new ResizeObserver(() => { this.shown = -1; this.nearSig = ''; this.box = null; if (this.last?.near) this.scale(this.last.near); }).observe(this.near); this.el.addEventListener('focusin', () => this.wake());
  }
  /** A lamp's mark was pressed: the world turns to it, and the mark says which it is, whether or not there was anything to turn. */
  private turnTo(i: number, go = false) {
    const l = this.last?.lamps[i]; if (!l) return; this.c.host.sound('press'); if (go && this.c.host.goTo) this.c.host.goTo(l.id); else this.c.host.findLamp(l.id); this.wake(); const li = this.lamps.children[i]; li?.classList.remove('hit'); if (li) void (li as HTMLElement).offsetWidth; li?.classList.add('hit');
    this.gone.clear(); this.say(`${ko(this.c.host.world?.def.lamps.find((x) => x.id === l.id)?.name ?? `${NTH[i] ?? '마지막'} 등불`)}${l.lit ? ' · 밝음' : l.saved ? ' · 마지막에' : ''}`, 2.4); // (in the words it has when it is pointed at)
  }
  private say(text: string | null, secs = 0) {
    this.tellT?.end(); this.tellT = null; if (text !== null) { this.tell.textContent = text; this.hungT = 0.3; /* asked again almost at once: the picture hears of a lamp a moment later than the row does */ this.hang(); } this.tell.classList.toggle('on', text !== null); this.box = null; if (text === null) return;
    const t = (this.tellT = this.c.clock.wait(secs)); void t.p.then(() => { if (this.tellT === t) { this.gone.clear(); this.say(null); } });
  }
  /** Under the row, or under the names where they hang there; and a few steps lower where something is being said just there already, or the moon stands there, or she. `again`: it hangs there, and moves only if one of them has come to lie under it since. */
  private hang(again = false) {
    const w = !this.who.hidden, r = (w ? this.who : this.lamps).getBoundingClientRect(), x = Math.round(w ? r.left : (this.lamps.querySelector('svg')?.getBoundingClientRect().left ?? r.left) - 4), st = this.tell.style; if (!again) { st.width = ''; st.maxWidth = innerWidth - x - 14 + 'px'; const q = document.createRange(); q.selectNodeContents(this.tell); st.width = Math.ceil(q.getBoundingClientRect().width + 2 * parseFloat(getComputedStyle(this.tell).paddingLeft) + 1) + 'px'; } /* (two balanced lines are narrower than their measure) */
    const y0 = Math.round(r.bottom + (w ? 6 : 0)), W = this.tell.offsetWidth, H = this.tell.offsetHeight, S = spots(this.c.host), then = this.c.host.coming, T = then ? spots(this.c.host, then) : S, said = this.c.words();
    const V = [0, 1, 2, 3, 4, 5].map((i) => { const t = y0 + i * 30, b = { left: x, right: x + W, top: t, bottom: t + H }; return i * 1.5 + (cost(b, S) + 2 * cost(b, T)) / 3 + said.reduce((n, q) => n + (cross(b, { left: q.left, right: q.right, top: q.top - 4, bottom: q.bottom + 4 }) > 0 ? 40 : 0), 0); }), best = V.indexOf(Math.min(...V)); if (again && V[this.rung] < V[best] + 10) return;
    this.rung = best; this.box = null; st.transform = `translate(${x}px,${y0 + best * 30}px)`; if (again) this.tell.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease' });
  }
  /** how many steps down it hangs */ private rung = 0; private hungT = 0;
  /** Nothing goes out in silence. Those that went together are named in one breath, and one that burns again is not spoken of any more. */
  private lost() {
    const w = this.c.host.world, L = [...this.gone].sort((a, b) => a - b).map((i) => ko((w && lampName(w, w.def.lamps[i]?.id)) || `${NTH[i] ?? '마지막'} 등불`)); if (!L.length) { this.say(null); return; } // (by the names the help calls them)
    const last = L.pop() ?? ''; const t = `${[...L, i_ga(last)].join(', ')} 꺼졌어요.`; this.say(t, 5.5); this.news.textContent = t;
  }
  wake() { this.idle = 0; this.el.classList.remove('rest'); }
  show(on: boolean) {
    this.el.classList.toggle('on', on); this.el.inert = !on; if (!on) { this.off?.(); this.off = null; this.mine = null; this.drag = false; this.label(false); return; }
    this.wake(); this.off ??= this.c.clock.add((dt) => { if (this.c.clock.held) return; if (this.teach > 0 && (this.teach -= dt) <= 0) this.label(false); if (this.tellT && (this.hungT += dt) > 0.4) { this.hungT = 0; this.hang(true); } if (!this.drag && (this.idle += dt) > 7) this.el.classList.add('rest'); });
  }
  /** The prompt on screen is about this: what it names comes forward, and stays. */
  prompted(g: Gesture | null) { this.about = g; this.el.dataset.about = g ?? ''; if (g) this.wake(); }
  /** The words beside the help mark: the first few times it appears, and whenever the pointer is on it. */
  private label(on: boolean) { this.box = null; const was = !on && this.ask.classList.contains('say'); this.ask.classList.toggle('say', on); this.teach = on ? 7 : 0; if (was) { this.ask.classList.add('was'); clearTimeout(this.wasT); this.wasT = window.setTimeout(() => this.ask.classList.remove('was'), 1100); } } private wasT = 0;

  // ------------------------------------------------------------ the scale
  /** Only the rail itself can be touched. Up and down belong to it; a drag that sets off sideways is meant for the moon. A finger resting on it changes nothing; a click with a mouse is exact enough to be obeyed. */
  private scaleHands() {
    let y0 = 0, k0 = 0, id = -1; const g = this.grab, H = () => this.near.offsetHeight || 1, done = () => { if (this.drag) (document.activeElement as HTMLElement | null)?.blur?.(); this.drag = false; this.still = 0; id = -1; };
    handOver(g, (dx, dy, e) => { if (Math.abs(dx) > Math.abs(dy) * 1.1) return false; { /* she stands behind the scale, and it was she who was taken hold of */ const m = disc(this.c.host), px = e.clientX - dx, py = e.clientY - dy, t = this.near.getBoundingClientRect().top; if (m && this.near.classList.contains('thin') && Math.hypot(px - m.x, py - m.y) < m.r * 0.9 && !(this.about === 'near' && Math.abs(py - t - (this.mine ?? this.last?.near?.value ?? 0.5) * H()) < 22)) return false; } this.drag = true; id = e.pointerId; k0 = this.mine ?? this.last?.near?.value ?? 0.5; y0 = e.clientY - dy; const t = this.near.getBoundingClientRect().top; if (e.pointerType === 'mouse' && Math.abs(y0 - t - k0 * H()) > 22) k0 = (y0 - t) / H(); this.set(k0 + dy / H()); return true; });
    g.addEventListener('pointermove', (e) => { if (this.drag && e.pointerId === id) this.set(k0 + (e.clientY - y0) / H()); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) g.addEventListener(t, done);
    g.addEventListener('click', (e) => { const k = (e.clientY - this.near.getBoundingClientRect().top) / H(); if ((e as PointerEvent).pointerType === 'mouse' && e.detail > 0 && Math.abs(k - (this.mine ?? this.last?.near?.value ?? 0.5)) * H() > 16) this.set(k); this.wake(); });
  }
  /** 0 = top of the rail (far), 1 = bottom (near), from anywhere: finger, keys. */
  private set(k: number) { k = clamp(k, this.lim[0], this.lim[1]); this.mine = k; this.still = 0; this.c.host.near(k); this.place(k); const n = Math.round(k * 20); if (n !== this.ticked) { this.ticked = n; this.c.host.sound('tick'); } this.wake(); }
  key(k: string): boolean {
    const at = document.activeElement as HTMLElement | null; if (!at || !this.el.contains(at)) return false;
    if (at === this.grab) { const v = this.mine ?? this.last?.near?.value ?? 0.5, d = k === 'ArrowDown' || k === 'ArrowRight' ? 0.05 : k === 'ArrowUp' || k === 'ArrowLeft' ? -0.05 : k === 'PageDown' ? 0.2 : k === 'PageUp' ? -0.2 : 0; if (d) { this.set(v + d); return true; } if (k === 'Home') { this.set(0); return true; } if (k === 'End') { this.set(1); return true; } }
    if (k === 'Enter' && at.matches('button')) { at.click(); return true; }
    if (k === 'Escape') { at.blur(); return true; }
    const step = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 0; if (!step) return false;
    const row = [...(at.closest('.grp')?.querySelectorAll<HTMLElement>('button') ?? [])], to = row[row.indexOf(at) + step]; if (to) { to.focus(); if (this.who.contains(at)) to.click(); } return row.length > 0;
  }

  // ------------------------------------------------------------ ten times a second
  update(s: HudState) {
    const was = this.last; this.last = { ...s, lamps: s.lamps.map((l) => ({ ...l })) };
    const sig = s.lamps.map((l) => l.id + +l.lit + +!!l.saved).join() + '|' + s.walkers.map((w) => w.name + +w.flame + +w.active).join() + '|' + +s.canHint + +s.free + +!!s.asking + +!!s.waiting;
    if (sig !== this.sig) { this.sig = sig; this.marks(s, was); if (was) this.wake(); }
    s.lamps.forEach((l, i) => { const c = this.lamps.children[i].classList, on = c.contains('risk'), to = l.lit && !s.done && (l.peril ?? 0) > (on ? 0.15 : 0.3); if (to !== on) { c.toggle('risk', to); this.wake(); } }); // (while the moon is still in the hand, and the lamp very likely round the edge of the world)
    if (!!s.near === this.near.hidden) { this.near.hidden = !s.near; this.mine = null; this.box = null; this.wake(); } if (s.near) this.scale(s.near);
    const m = disc(this.c.host), a = s.moonAway && !this.ringed(s.moonAway, m) ? s.moonAway : null; if (a) this.point(this.away, a, [...this.boxes(), ...this.c.words(), ...rings(this.c.host)]); this.away.classList.toggle('on', !!a); this.away.tabIndex = a ? 0 : -1;
    const e = s.herAway ?? null; if (e) { const r = this.away.offsetWidth * 0.47 || 23, q = a ? this.spot : null; const who = e.id === 'flora' ? 'flora' : ageAt(this.c.host.index ?? 0); if (this.her.dataset.who !== who) { this.her.dataset.who = who; const g = this.her.querySelector<SVGGElement>('.one')!; g.innerHTML = person(who); const b = g.getBBox(), k = Math.min(21 / (b.height || 36), 20 / (b.width || 28)); g.setAttribute('transform', `scale(${k.toFixed(3)}) translate(${(-b.x - b.width / 2).toFixed(1)} ${(-b.y - b.height / 2).toFixed(1)})`); g.style.strokeWidth = (3.4 / k).toFixed(1); /* (a child fills the mark as well as a grown woman does) */ this.her.setAttribute('aria-label', `${who === 'flora' ? '플로라' : '에바'}에게로`); } this.point(this.her, e, [...this.boxes(), ...this.c.words(), ...rings(this.c.host), ...(q ? [{ left: q[0] - r, right: q[0] + r, top: q[1] - r, bottom: q[1] + r }] : [])]); } this.her.classList.toggle('on', !!e); this.her.tabIndex = e ? 0 : -1;
    const n = s.ahead && !s.done && !s.free ? s.ahead : null, ni = n ? s.lamps.findIndex((l) => l.id === n.id && !l.lit) : -1; if (n && ni >= 0) { const r = this.away.offsetWidth * 0.47 || 23, ring = (q: [number, number]): Box => ({ left: q[0] - r, right: q[0] + r, top: q[1] - r, bottom: q[1] + r }); this.next.setAttribute('aria-label', `${NTH[ni] ?? '마지막'} 등불로 가기`); this.point(this.next, n, [...this.boxes(), ...this.c.words(), ...rings(this.c.host), ...spots(this.c.host).filter((p) => p.one || p.air).map((p) => ({ left: p.x - p.r, right: p.x + p.r, top: p.y - p.r, bottom: p.y + p.r })) /* (neither on somebody nor on another lamp) */, ...(a ? [ring(this.spot)] : []), ...(e ? [ring(this.hers)] : [])]); } this.next.classList.toggle('on', ni >= 0); this.next.tabIndex = ni >= 0 ? 0 : -1;
    this.near.classList.toggle('told', typeof s.near?.mark === 'number'); if (this.el.classList.contains('done') !== !!s.done) { this.el.classList.toggle('done', !!s.done); this.box = null; }
    const D = this.c.device(), L = s.lead && m && (D === 'touch' || D === 'mouse') ? s.lead : null; this.lead.classList.toggle('on', !!L); if (L && m) { if (this.led !== D) { this.led = D; this.lead.firstElementChild!.innerHTML = '<i></i>' + palm(D); } const st = this.lead.style; st.transform = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`; st.setProperty('--r', m.r.toFixed(1) + 'px'); st.setProperty('--dx', L[0].toFixed(0) + 'px'); st.setProperty('--dy', L[1].toFixed(0) + 'px'); }
    this.near.classList.toggle('asked', !!s.near && !s.walkers.length && !s.free); // the last act: letting go is the only thing left to do, so the scale never rests
    // Whatever lies across the moon, or across the noon sun, turns to glass there, a name, a lamp of the row or the news: she may have to stand in just that corner, and has to be seen and taken hold of (a drag that begins on a name goes to her). The same for what else may pass behind the names: a wheel, a lamp, one of the two.
    const S = this.who.hidden && this.near.hidden ? [] : spots(this.c.host).filter((p) => !p.moon), gap = (b: Box, p: { x: number; y: number }) => Math.hypot(Math.max(b.left - p.x, 0, p.x - b.right), Math.max(b.top - p.y, 0, p.y - b.bottom));
    const w0 = this.c.host.world, eye = this.c.host.cam?.eye, sun = w0?.sun?.scorch && eye && !behind(eye, scale(w0.sun.dir, w0.moonR)) ? disc(this.c.host, w0.sun.dir) : null, sky = [...(m && !s.moonAway ? [m] : []), ...(sun ? [{ ...sun, r: sun.r * 0.75 }] : [])], glass = [...this.lamps.children, ...this.who.children, this.tell], at = (this.bits ??= glass.map((e) => (e.getClientRects().length ? boxOf(e.querySelector('svg.lamp') ?? e) : null))); glass.forEach((e, i) => { const b = at[i]; e.classList.toggle('over', !!b && sky.some((p) => gap(b, p) < p.r + 2)); });
    if (!this.who.hidden) { const b = (this.whoBox ??= boxOf(this.who)); this.who.classList.toggle('thin', S.some((p) => gap(b, p) < Math.max(12, p.r * 0.7))); }
    // The scale gives way to her, and so does the row of lamps to what is behind it: she may be drawn past the one, and an island must not pass for a lamp in the other.
    if (!this.near.hidden) { const b = (this.nearBox ??= boxOf(this.near, ...this.near.querySelectorAll('.lb'))); this.near.classList.toggle('thin', !this.drag && !!m && !s.moonAway && gap(b, m) < m.r + (s.held ? 60 : 0));
      // Its two words are never printed across anybody, nor across her.
      const lb = this.near.querySelectorAll<HTMLElement>('.lb'), lbs = (this.lbBox ??= [...lb].map((e) => boxOf(e))); lb.forEach((e, i) => e.classList.toggle('under', S.some((p) => p.one && gap(lbs[i], p) < Math.max(14, p.r)) || (!!m && !s.moonAway && gap(lbs[i], m) < m.r)));
      // Nor does it lie across a place where somebody stands: the staff turns to glass there, and the dots, which say no more than that she cannot go so far tonight, for a lamp as well.
      const n = s.near, H = b.bottom - b.top, t = this.near.getBoundingClientRect(), x = (t.left + t.right) / 2, y0 = t.top + (n?.min ?? 0) * t.height, staff = { left: x - 16, right: x + 16, top: y0, bottom: t.bottom }, dots = { left: b.left, right: x + 8, top: b.top, bottom: y0 }, by = (q: Box, p: { x: number; y: number; r: number }) => gap(q, p) < Math.max(14, p.r * 0.8);
      this.near.classList.toggle('glass', !this.drag && S.some((p) => p.one && by(staff, p))); this.near.classList.toggle('short', !this.drag && H > 0 && y0 > t.top + 8 && S.some((p) => p.k > 4 && by(dots, p))); }
    this.remind(s); if (!this.lamps.hidden) { const b = (this.rowBox ??= boxOf(this.lamps)); this.lamps.classList.toggle('thick', onWorld(this.c.host, b) > 0.08 && !sky.some((p) => gap(b, p) < p.r)); }
    const v = s.hover, dev = this.c.device(), on = !!v && dev !== 'touch' && !(dev === 'mouse' && this.pressed) && s.walkers.length > 0; // nobody to send: the last act has begun, and nothing in it wants a label
    this.hover.classList.toggle('on', on);
    if (v && on) { if (this.hover.textContent !== v.text) { this.hover.textContent = v.text; this.hoverW = this.hover.offsetWidth; } const w = this.hoverW, x = clamp(v.x + 16, 8, innerWidth - w - 10), y = clamp(v.y - 34, 8, innerHeight - 34); this.hover.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; }
  }
  /** One lamp is left, and nothing in the picture shows where: its mark at the top, which turns the world to it, stirs, once. Not while she is on her way there, nor in the first moments, when the picture may still be coming round to it. */
  private remind(s: HudState) {
    const left = s.lamps.filter((l) => !l.lit), w = this.c.host.world, id = left.length === 1 && s.lamps.length > 2 && !s.done && !s.free ? left[0].id : null, now = performance.now(), dt = Math.min(0.5, (now - this.remT) / 1000); this.remT = now; if (!id) { this.told = ''; this.unseen = 0; return; } if (this.told === id || !w) return;
    const at = w.lamps.find((l) => l.id === id)?.at, going = w.walkers.some((x) => (x.goal?.then ?? x.goal)?.target === id); this.unseen = at && !going && !s.held && !s.asking && !s.ahead /* (then a small lamp at the edge says it) */ && !this.c.words().length && !inPicture(this.c.host, at) ? this.unseen + dt : 0; if (this.unseen < 3) return;
    this.told = id; const li = this.lamps.children[s.lamps.findIndex((l) => l.id === id)]; li?.classList.remove('due'); li?.classList.add('stir'); this.wake();
  }
  private told = ''; private unseen = 0; private remT = 0;
  private whole = false; private whoBox: Box | null = null; private nearBox: Box | null = null; private rowBox: Box | null = null; private lbBox: Box[] | null = null; private bits: (Box | null)[] | null = null; private hoverW = 0;
  /** Behind the world she is drawn through it, in a broken ring. While that ring can be made out in the picture it says all there is to say, and the little moon would only be printed on top of it. */
  private ringed(a: NonNullable<HudState['moonAway']>, m: ReturnType<typeof disc>) { const inside = m && !this.c.host.world?.complete /* (after the end it is not drawn) */ ? Math.min(m.x, innerWidth - m.x, m.y, innerHeight - m.y) / m.r : -9; return (this.whole = a.hidden && inside > (this.whole ? -0.45 : -0.25)); }
  private get box() { return this.box_; } private set box(b: Box[] | null) { this.box_ = b; this.whoBox = this.nearBox = this.rowBox = this.lbBox = this.bits = null; } private box_: Box[] | null = null;
  /** What the marks along the edges cover, so that neither the words nor the little moon ever land on them. */
  boxes(): Box[] { return (this.box ??= (this.el.classList.contains('done') ? (this.near.classList.contains('asked') ? [this.stop, this.near] : [this.stop]) /* (the rest has gone) */ : [this.lamps, this.ask.classList.contains('off') ? this.stop : this.tools, this.who, this.near, ...(this.tell.classList.contains('on') ? [this.tell] : [])]).filter((e) => !e.hidden && e.getClientRects().length).map((e) => { const b = boxOf(e, ...e.querySelectorAll('.lb,.say .tab')); if (e === this.near) { b.top -= 12; b.bottom += 22; } return b; })); }
  /** The small moon, or the small woman: on the edge of the picture in her direction, or, when it is the world that hides her, on the rim where she went down (the moon hollow, as she is drawn there herself). */
  private point(el: HTMLElement, a: NonNullable<HudState['moonAway']>, keep: Box[]) {
    const l = Math.hypot(a.x, a.y) || 1, x = a.x / l, y = a.y / l, r = el.offsetWidth * 0.47 || 23, p = a.hidden && a.at ? clearOf(a.at.x, a.at.y, r, keep) : edgeAt(x, y, r, keep);
    const first = !el.classList.contains('on'); if (first) el.style.transition = 'none'; el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; if (first) { void el.offsetWidth; el.style.transition = ''; }
    el.classList.toggle('behind', a.hidden); (el.querySelector('.pt') as SVGElement).setAttribute('transform', `rotate(${((Math.atan2(y, x) * 180) / Math.PI).toFixed(1)})`); if (el === this.away) this.spot = p; else if (el === this.her) this.hers = p;
  }
  /** where the small moon is, and the small woman */ private spot: [number, number] = [0, 0]; private hers: [number, number] = [0, 0];
  private marks(s: HudState, was: HudState | null) { this.box = null; const before = [...this.gone].join();
    const kids = this.lamps.children, names = s.lamps.length; while (kids.length > names) kids[kids.length - 1].remove();
    while (kids.length < names) { const i = kids.length, li = h('li'), b = h('button', '', LAMP); b.onclick = () => this.turnTo(i); handOver(b); b.addEventListener('animationend', (e) => { const n = (e as AnimationEvent).animationName; if (n === 'pg-out') li.classList.remove('out'); else if (n === 'pg-stir' || n === 'pg-glow') li.classList.remove('stir', 'hit'); else if (n === 'pg-hit') li.classList.remove('hit'); }); li.append(b); this.lamps.append(li); }
    s.lamps.forEach((l, i) => { const li = kids[i], old = was?.lamps[i]?.id === l.id ? was.lamps[i] : null; li.classList.toggle('lit', l.lit); li.classList.toggle('saved', !!l.saved); if (old?.lit && !l.lit) { li.classList.remove('out'); void (li as HTMLElement).offsetWidth; li.classList.add('out'); if (!s.done) this.gone.add(i); } else if (l.lit) { li.classList.remove('out'); this.gone.delete(i); if (old && !old.lit) this.news.textContent = ''; } if (old?.saved && !l.saved && !l.lit) li.classList.add('due'); else if (l.lit) li.classList.remove('due');
      li.firstElementChild!.setAttribute('aria-label', `${NTH[i] ?? '다음'} 등불, ${l.lit ? '밝음' : l.saved ? '어두움, 마지막에 남겨 둠' : '어두움'}. 그리로 돌리기`); });
    if ([...this.gone].join() !== before) this.lost(); this.lamps.style.setProperty('--n', String(Math.max(1, names))); const n = s.lamps.filter((l) => l.lit).length; this.lamps.setAttribute('aria-label', names ? `등불 ${n}/${names} 밝힘` : ''); this.lamps.hidden = !names;
    const off = this.ask.classList.contains('off'); if (off === s.canHint) { this.ask.classList.toggle('off', !s.canHint); this.label(s.canHint && this.taught++ < 3); } this.ask.tabIndex = s.canHint ? 0 : -1; this.ask.classList.toggle('call', !!s.waiting && !s.asking); this.ask.classList.toggle('going', !!s.asking); this.who.hidden = s.walkers.length < 2;
    if (s.walkers.length > 1) {
      const key = s.walkers.map((w) => w.id).join(); if (this.who.dataset.k !== key) { this.who.dataset.k = key; this.who.replaceChildren(...s.walkers.map((w) => { const b = h('button', 'tab', `<span>${esc(ko(w.name))}</span>${LANTERN}`, { role: 'radio' }); b.onclick = () => { this.c.host.sound('press'); this.c.host.selectWalker(w.id); }; handOver(b); return b; })); }
      const bs = [...this.who.querySelectorAll('button')]; s.walkers.forEach((w, i) => { const b = bs[i]; b.classList.toggle('lit', w.flame); b.setAttribute('aria-checked', String(w.active)); b.tabIndex = w.active ? 0 : -1; b.setAttribute('aria-label', `${ko(w.name)}, 손등불 ${w.flame ? '켜짐' : '꺼짐'}`); });
    }
  }
  private scale(n: NonNullable<HudState['near']>) {
    const H = this.near.offsetHeight, W = this.near.offsetWidth, sig = `${n.min},${n.max},${H},${W}`; if (!H) return;
    if (sig !== this.nearSig) { // the printed part: a gauge staff between the limits, dots where she cannot go
      this.nearSig = sig; this.lim = [n.min, n.max]; const em = parseFloat(getComputedStyle(this.near).fontSize), x = W / 2, y0 = n.min * H, y1 = n.max * H; let d = `M${x} ${y0}V${y1}`; for (let i = 0; i <= 20; i++) { const k = i / 20; if (k < n.min - 1e-3 || k > n.max + 1e-3) continue; const l = i % 10 === 0 ? 0.8 : i % 5 === 0 ? 0.62 : 0.34; d += `M${x} ${k * H}h${-l * em}`; }
      if (n.min > 0.01) d += `M${x - 0.6 * em} ${y0}h${1.2 * em}`; if (n.max < 0.99) d += `M${x - 0.6 * em} ${y1}h${1.2 * em}`; for (const q of ['.ru', '.rl']) this.near.querySelector(q)!.setAttribute('d', d); this.near.querySelector('.rd')!.setAttribute('d', (n.min > 0.01 ? `M${x} 2V${y0 - 6}` : '') + (n.max < 0.99 ? `M${x} ${y1 + 8}V${H}` : '')); this.near.dataset.x = String(x); this.near.dataset.em = String(em);
      this.grab.setAttribute('aria-valuemin', String(Math.round(n.min * 100))); this.grab.setAttribute('aria-valuemax', String(Math.round(n.max * 100))); this.shown = -1;
    }
    // Follow the shell unless a hand is on it. The handle is where she has been asked to go; the short stroke is where she is.
    if (Math.abs(n.value - this.seen) > 0.0015) this.still = 0; else this.still++; this.seen = n.value;
    if (this.mine !== null && !this.drag && (Math.abs(n.value - this.mine) < 0.012 || this.still > 12)) this.mine = null;
    if (typeof n.mark === 'number') { this.notch.style.top = clamp(n.mark, n.min, n.max) * 100 + '%'; this.notch.classList.toggle('met', Math.abs(n.mark - (this.mine ?? n.value)) < 0.06); this.notch.style.setProperty('--s', (0.62 + 0.58 * n.mark).toFixed(3)); }
    for (const g of this.ghost.querySelectorAll('.gh')) g.setAttribute('transform', `translate(0 ${(n.value * H).toFixed(1)})`); this.place(this.mine ?? n.value);
  }
  private place(k: number) {
    if (Math.abs(k - this.shown) < 0.0008) return; this.shown = k; const H = this.near.offsetHeight, x = +(this.near.dataset.x ?? 0), em = +(this.near.dataset.em ?? 16); this.near.style.setProperty('--y', k * 100 + '%');
    this.hd.style.transform = `translateY(${(k * H).toFixed(1)}px) scale(${(0.62 + 0.58 * k).toFixed(3)})`; for (const g of this.ghost.querySelectorAll('.gh')) g.setAttribute('d', `M${x + 0.2 * em} 0h${0.62 * em}`);
    const w = 1.5 * em, up = (0.12 + 0.62 * k * k) * em, y = H + 1.15 * em; for (const q of this.near.querySelectorAll('.sea')) q.setAttribute('d', `M${x - w} ${y}C${x - w * 0.5} ${y} ${x - w * 0.42} ${y - up} ${x} ${y - up}S${x + w * 0.5} ${y} ${x + w} ${y}`); // the sea at the foot of the scale rises as she nears
    this.grab.setAttribute('aria-valuenow', String(Math.round(k * 100))); this.grab.setAttribute('aria-valuetext', k < 0.2 ? '멀리' : k < 0.42 ? '꽤 멀리' : k < 0.58 ? '보통' : k < 0.82 ? '꽤 가까이' : '올 수 있는 만큼 가까이');
  }
  /** A new world: nothing of the last one may be read from the marks, not even for a moment before the first of the new ones are set. */
  reset() { this.el.classList.remove('done'); this.sig = ''; this.last = null; this.mine = null; this.news.textContent = ''; this.lamps.replaceChildren(); this.lamps.hidden = this.who.hidden = this.near.hidden = true; for (const e of [this.away, this.her, this.next, this.lead]) e.classList.remove('on'); this.gone.clear(); this.say(null); this.box = null; }
}
