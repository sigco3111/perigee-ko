// Small things every screen needs: elements, time, focus.
import type { Host } from '../game/api.ts';
import type { LevelDef } from '../sim/types.ts';
import type { Device } from './verbs.ts';

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = '', attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; for (const k in attrs) e.setAttribute(k, attrs[k]); if (tag === 'button') e.setAttribute('type', 'button'); return e;
}
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Set prose the way a compositor would: real quotes, ellipses, and no lonely "I" or last word at the end of a line. */
export function typo(s: string): string {
  return s.replace(/\.\.\./g, '…').replace(/(^|[\s(\[“])'/g, '$1‘').replace(/'/g, '’').replace(/(^|[\s(\[])"/g, '$1“').replace(/"/g, '”').replace(/\s--\s/g, ' – ').replace(/\b(I|a|A)\s(?=\S)/g, '$1\u00a0');
}
/** "Ebba is seven" stands alone without a stop; "Ebba is sixty. Flora is thirty." keeps both, and never breaks inside either. HTML. */
export const yearLine = (s: string) => { const p = s.trim().match(/[^.]+\.?/g)!.map((x) => x.trim()); return p.length < 2 ? esc(typo(p[0].replace(/\.$/, ''))) : p.map((x) => `<span class="whole">${esc(typo(x))}</span>`).join(' '); };
const ONES = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const words = (n: number): string => (n < 20 ? ONES[n] : n < 100 ? TENS[(n / 10) | 0] + (n % 10 ? '-' + ONES[n % 10] : '') : String(n));
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** One animation loop for the whole interface, running only while something needs it. `held` stops narration time while a menu is open. */
export class Clock {
  private subs = new Set<(dt: number) => void>(); private raf = 0; private last = 0; held = false;
  add(fn: (dt: number) => void): () => void { this.subs.add(fn); if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.tick); } return () => { this.subs.delete(fn); }; }
  private tick = (now: number) => { const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0; this.last = now; for (const f of [...this.subs]) f(dt); this.raf = this.subs.size ? requestAnimationFrame(this.tick) : 0; };
  /** Time that stops when the tab hides, and (unless `always`) when the interface is held. */
  wait(secs: number, always = false): Wait { return new Wait(this, secs, always); }
}
export class Wait {
  readonly p: Promise<void>; private go!: () => void; private off: () => void; private t = 0;
  constructor(clock: Clock, secs: number, always: boolean) { this.p = new Promise((r) => (this.go = r)); this.off = clock.add((dt) => { if (clock.held && !always) return; if ((this.t += dt) >= secs) this.end(); }); if (secs <= 0) this.end(); }
  end() { this.off?.(); this.go(); }
}

export interface Panel {
  el: HTMLElement;
  /** what to focus when it opens */ first?: () => HTMLElement | null;
  /** Escape / gamepad B; absent = nothing happens */ back?: () => void;
  /** the marker follows the focus */ mark?: (to: HTMLElement) => void;
  /** first refusal on keys; true = handled */ key?: (k: string, at: HTMLElement | null) => boolean;
  /** the last focused control */ cur?: HTMLElement | null;
  /** for so long after it has opened nothing on it can be pressed, ms: it came by itself, and the press was meant for what lay there before */ deaf?: number; /** when it opened */ since?: number;
}
/** A rectangle on the screen, CSS px. */
export interface Box { left: number; top: number; right: number; bottom: number }
export interface Ctx { root: HTMLElement; host: Host; clock: Clock; nav: Nav; calm(): boolean; /** what is in the player's hand */ device(): Device; /** the marks along the edges, for the words to keep clear of */ marks(): Box[]; /** the words, for the marker of the moon to keep clear of */ words(): Box[]; /** once the last lamp burns: where the end plate is going to lie, though it is not there yet */ plate(): Box | null }

const sea = () => document.getElementById('sea');
/** A mark in play is a button, but a drag that begins on it belongs to the world behind: once the finger has plainly set off, the canvas is given the press as if
 *  it had landed there, and takes the pointer over. `claim` may keep the drag instead (the distance scale does, when it goes up or down). A press never reaches the world. */
export function handOver(el: HTMLElement, claim?: (dx: number, dy: number, e: PointerEvent) => boolean) {
  let at: { x: number; y: number; id: number } | null = null, gone = false;
  el.addEventListener('pointerdown', (e) => { gone = false; at = e.button ? null : { x: e.clientX, y: e.clientY, id: e.pointerId }; if (at) try { el.setPointerCapture(e.pointerId); } catch { /* synthetic */ } });
  el.addEventListener('pointermove', (e) => {
    if (!at || e.pointerId !== at.id) return; const dx = e.clientX - at.x, dy = e.clientY - at.y; if (Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 5)) return; const a = at; at = null; gone = true; if (claim?.(dx, dy, e)) return; if (document.activeElement === el) el.blur(); // the arrows stay with the moon
    const s = sea(), o = { pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, button: 0, buttons: 1, bubbles: true, cancelable: true }; s?.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: a.x, clientY: a.y })); s?.dispatchEvent(new PointerEvent('pointermove', { ...o, button: -1, clientX: e.clientX, clientY: e.clientY }));
  });
  // A browser makes no click of a finger that rested half a second. Here it is still a press.
  let late = 0, made = -1e9; el.addEventListener('pointerup', (e) => { if (at && e.pointerType === 'touch' && !claim) { clearTimeout(late); late = window.setTimeout(() => { late = 0; made = performance.now(); el.click(); }, 90); } at = null; }); el.addEventListener('pointercancel', () => (at = null));
  el.addEventListener('click', (e) => { clearTimeout(late); late = 0; if ((gone && e.detail > 0) || (e.isTrusted && performance.now() - made < 500)) { e.stopImmediatePropagation(); e.preventDefault(); } gone = false; }, true);
}
/** The wheel zooms wherever the pointer happens to rest. */
export function letWheelThrough(el: HTMLElement) { el.addEventListener('wheel', (e) => { sea()?.dispatchEvent(new WheelEvent('wheel', e)); e.preventDefault(); }, { passive: false }); }

/** A stack of panels. Arrow keys go to whatever is nearest in that direction, so the same rule serves a menu, a form and the almanac. */
export class Nav {
  stack: Panel[] = []; private quiet = 0; /** where the mouse is, and where it lay when the page under it last changed: until it has plainly moved from there it is pointing at nothing */ private at: [number, number] = [-99, -99]; private rest: [number, number] | null = null; /** the focus is following a mouse, so nothing should move under it */ pointing = false;
  constructor(private host: () => Host) {}
  get top(): Panel | undefined { return this.stack[this.stack.length - 1]; }
  /** Stays true for a moment after closing so that the key which closed a panel is not also a move in the game. */
  get busy() { return this.stack.length > 0 || performance.now() < this.quiet; }
  /** …only that moment, and nothing else: a press that begins in it is no tap any more, but it may still become a drag. */ get hushed() { return !this.stack.length && this.busy; }
  /** Too soon after a panel has come up of itself to take a press for an answer. */
  private get deaf() { const p = this.top; return !!p?.deaf && performance.now() - (p.since ?? 0) < p.deaf; }
  open(p: Panel, focus = true) {
    if (this.stack.includes(p)) return; const under = this.top; if (under) { under.el.classList.remove('on'); under.el.inert = true; }
    p.since = performance.now(); this.rest = this.at; this.stack.push(p); p.el.inert = false; p.el.classList.add('on'); if (focus) this.focus(p.first?.() ?? this.items(p)[0], true);
  }
  close(p = this.top) {
    if (!p) return; const was = this.top === p; this.stack = this.stack.filter((q) => q !== p); this.rest = this.at; p.el.classList.remove('on'); p.el.inert = true; this.quiet = performance.now() + 140;
    if (was && this.top) { this.top.el.inert = false; this.top.el.classList.add('on'); this.focus(this.top.cur ?? this.items(this.top)[0], true); } else if (!this.top) (document.activeElement as HTMLElement | null)?.blur?.();
  }
  clear() { while (this.stack.length) { const p = this.stack.pop()!; p.el.classList.remove('on'); p.el.inert = true; this.quiet = performance.now() + 140; } if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.pg')) document.activeElement.blur(); }
  items(p: Panel): HTMLElement[] { return [...p.el.querySelectorAll<HTMLElement>('[data-f]')].filter((e) => !(e as HTMLButtonElement).disabled && e.getClientRects().length > 0 && !e.closest('[inert]')); }
  focus(e: HTMLElement | null | undefined, silent = false) { if (!e) return; const p = this.top; if (p) { if (p.cur !== e && !silent) this.host().sound('move'); p.cur = e; p.mark?.(e); } if (document.activeElement !== e && !(window.parent !== window && !document.hasFocus())) e.focus({ preventScroll: true }); } // (a guest in somebody's page does not take the keys from under their hands: it waits for the first press)
  wire(root: HTMLElement) {
    addEventListener('focus', () => { const e = this.top?.cur; if (e && !root.contains(document.activeElement)) this.focus(e, true); });
    root.addEventListener('focusin', (ev) => { const e = (ev.target as HTMLElement).closest<HTMLElement>('[data-f]'), p = this.top; if (e && p && p.el.contains(e) && p.cur !== e) this.focus(e); });
    // The browser also says "over" when something slides in under a mouse that lies still. Only a hand that moves means it.
    for (const k of ['pointerover', 'pointermove'] as const) addEventListener(k, (ev) => {
      if (ev.pointerType !== 'mouse') return; const x = ev.clientX, y = ev.clientY, still = x === this.at[0] && y === this.at[1]; if (!still) this.at = [x, y]; const p = this.top; if (still || ev.buttons || !p) return; if (this.rest && Math.hypot(x - this.rest[0], y - this.rest[1]) < 6) return; this.rest = null;
      const e = ev.target instanceof Element ? ev.target.closest<HTMLElement>('[data-f]') : null; if (e && p.el.contains(e) && !(e as HTMLButtonElement).disabled && p.cur !== e) { this.pointing = true; this.focus(e); this.pointing = false; }
    }, { capture: true, passive: true });
    root.addEventListener('click', (ev) => { if (this.deaf) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  }
  /** Returns true when the key was used. */
  key(ev: KeyboardEvent): boolean {
    const p = this.top; if (!p || ev.ctrlKey || ev.metaKey || ev.altKey) return false; const k = ev.key === ' ' || ev.key === 'Spacebar' ? 'Enter' : ev.key; const items = this.items(p);
    const at = (p.cur && items.includes(p.cur) ? p.cur : items[0]) ?? null;
    if (k === 'Tab') { if (!items.length) return true; const i = at ? items.indexOf(at) : 0; this.focus(items[(i + (ev.shiftKey ? -1 : 1) + items.length) % items.length]); return true; }
    if (k === 'Escape' || k === 'Backspace' || k === 'BrowserBack') { if (!p.back || ev.repeat) return !!p.back; this.host().sound('back'); p.back(); return true; }
    if (p.key?.(k, at)) return true;
    if (k === 'Enter') { if (!ev.repeat && at && !this.deaf) { if (document.activeElement !== at) this.focus(at, true); const f = at.onclick; at.click(); at.onclick = null; setTimeout(() => (at.onclick ??= f)); } return true; } // a gamepad's Enter is followed by a click of its own: one press, one action
    const d = k === 'ArrowUp' ? [0, -1] : k === 'ArrowDown' ? [0, 1] : k === 'ArrowLeft' ? [-1, 0] : k === 'ArrowRight' ? [1, 0] : null;
    if (d) { if (at) this.focus(this.toward(items, at, d[0], d[1]) ?? at); return true; }
    if (k === 'Home' || k === 'End') { this.focus(items[k === 'Home' ? 0 : items.length - 1]); return true; }
    return false;
  }
  private toward(items: HTMLElement[], at: HTMLElement, dx: number, dy: number): HTMLElement | null {
    const a = at.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2; let best: HTMLElement | null = null, s = Infinity, far: HTMLElement | null = null, fs = 0;
    for (const e of items) { if (e === at) continue; const r = e.getBoundingClientRect(), along = dx ? dx * ((r.left + r.right) / 2 - ax) : dy * ((r.top + r.bottom) / 2 - ay);
      const across = dx ? (Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 0.4 * Math.min(a.height, r.height) ? 0 : Math.abs((r.top + r.bottom) / 2 - ay)) : Math.max(0, r.left - a.right, a.left - r.right);
      if (along > 3) { const v = along + across * 4 + (across ? 60 : 0); if (v < s) { s = v; best = e; } } else if (dy && -along > fs && !across) { fs = -along; far = e; } }
    return best ?? far;
  }
}
/** How long, in as few words as a column of the almanac has room for. */
export const span = (secs: number): string => { const m = Math.round(secs / 60); return secs < 50 || m <= 1 ? '1분 남짓' : m < 55 ? `${m}분` : m < 75 ? '한 시간' : '밤의 대부분'; };
/** A plain sentence about how long it took. There is no score; it is only an observation. (And under two of the ends there is nothing to be counted: the night of the wreck, and the last one.) */
export function took(d: LevelDef, r: { secs: number; swims: number; douses: number }): string {
  const { secs } = r, who = d.walkers.length > 1 ? '두 사람은' : '그녀는', [swims, douses] = d.id === 'the-wreck' || d.id === 'perigee' ? [0, 0] : [r.swims, r.douses], b = span(secs), t = secs < 50 ? '1분이 채 되지 않았다.' : `약 ${b}쯤.`;
  const times = (n: number) => (n === 1 ? '한 번' : n === 2 ? '두 번' : `${n}번`); return t + (swims > 0 && swims < 20 ? ` ${who} ${times(swims)} 젖었다.` : douses > 0 && douses < 20 ? ` 등불 ${douses}개를 다시 밝혀야 했다.` : '');
}
