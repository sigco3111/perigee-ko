// The player's hands inside the world: holding the moon, picking what lies under a finger, naming it, and going from thing to thing by key.
import { R, cellAt } from '../core/grid.ts';
import { V3, angle, clamp, damp, dot, mad, norm, scale, smooth, sub, turnToward } from '../core/math.ts';
import { LAMP_TOP } from '../render/models/cast-things.ts';
import { STEP, type Lamp, type World } from '../sim/world.ts';
import type { HudState } from './api.ts';
import { type Lens, type Trip, atRim, beyond, hold, lens, onWorld, out, pass, place, pulled, roll, sight, spot, tug } from './drag.ts';
import type { Game } from './game.ts';
import type { Guide } from './guide.ts';
import type { Renderer } from '../render/renderer.ts';
import { Marks } from './marks.ts';
import { ko } from '../ui/ko.ts';

const NAMES: Record<string, string> = { ebba: '에바', flora: '플로라' }, NTH = '첫|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두'.split('|').map((w) => `${w} 번째`);
/** Something she can be sent to, as an upright of some thickness: from `lo` to `hi` above the sphere's surface, `half` to either side. `last`: gives way to its neighbours. */
interface Thing { id: string; at: V3; lo: number; hi: number; half: number; last: number }
/** A picture that has been: through what lens, what stood in it, the marks on it, the moon, and the ring of the help. */
interface Snap { t: number; L: Lens; T: Thing[]; M: Renderer['fx']['shown']; moon: ReturnType<Hands['moonSight']>; ring: Guide['ring'] }
/** s: what was under the finger so long ago is what it means */ const LATE = 0.6;
const HALF: Record<string, number> = { post: 0.13, stone: 0.17, shrine: 0.2, light: 0.4 };

export class Hands {
  dragging = false; /** seconds since the moon was last steered by hand */ idle = 0; /** what the keys have chosen; Enter sends her there */ choice: string | null = null;
  /** s since a mouse was last moved */ private atT = 0; /** the hand has the world and not the moon */ private turning = false; /** the drag began on open sky, and she is still coming to the hand */ private afar = false; /** where she was let go of, until the sea has come after her */ private sent: V3 | null = null; private trip: Trip = { back: false, in: 0, over: 0 }; private swing = false; private grip: [number, number] = [0, 0]; private finger: [number, number] = [0, 0]; private push = 0; private led = 0; private at: { x: number; y: number } | null = null; private order: string[] = []; private orderT = 0; private seekT = 0; private over: string | null = null; private raftT = 0; private marks = new Marks();
  constructor(private g: Game) {}
  private get vh() { return this.g.canvas.clientHeight || innerHeight; }
  private get vw() { return this.g.canvas.clientWidth || innerWidth; }
  private get lens() { return lens(this.g.cam, this.vw, this.vh); }
  private get touch() { return this.g.input.last === 'touch'; }
  /** The last act: nothing here can be picked, named or pointed at until the title comes round again. */
  get aside() { const F = this.g.finale; return !!F && F.running && F.phase !== 'letgo'; }
  reset() { this.dragging = this.turning = this.afar = this.swing = this.side = false; this.past = []; this.pressed = this.dark = null; this.sent = this.seen = null; this.slip = [0, 0]; this.give = 0; this.far = 1; if (this.swell !== 1) { this.swell = 1; this.g.r.moonSize = this.own; } this.choice = null; this.order = []; this.at = null; this.over = null; this.led = 0; this.under_ = null; this.strain = 0; this.zoomT = 9; this.aimed = this.about = false; this.marks.clear(); }
  /** Somebody else is being sent now: what was chosen for the one before, and the order it was gone through in, mean nothing to her. */
  forget() { this.aimed = this.about = false; this.choice = null; this.order = []; this.orderT = 0; this.fresh = 2.5; }
  /** What there was to be seen in the last moments, the latest last. The picture turns by itself now and then, and a finger that has already set out comes down where something was: that is what it means. (Not while the hand itself turns it.) */
  private past: Snap[] = []; /** …from the instant a press came down backwards */ private pressed: Snap[] | null = null;
  private snap(): Snap { const g = this.g, L = this.lens; return { t: g.time, L, T: g.world.complete && g.mode === 'play' ? [] : this.things(), M: g.r.fx.shown.slice(), moon: this.moonSight(L), ring: g.guide.ring }; }
  private keep() { const P = this.past, t = this.g.time; if (!this.g.inPlay || this.turning || this.dragging) { P.length = 0; return; } if (P.length && t - P[P.length - 1].t < 0.07) return; P.push(this.snap()); while (P[0].t < t - LATE) P.shift(); }
  press() { this.pressed = this.g.inPlay ? [...this.past.filter((s) => s.t > this.g.time - LATE), this.snap()].reverse() : null; }
  /** In the hand, or let go of, and the sea still on its way after her: some chapters are slow. */
  get moving() { return this.dragging || this.idle < 0.35 || !!this.sent; }
  /** Under the finger itself, and not on a string. */
  get held() { return this.dragging && !this.afar; }
  /** Being steered this instant, by finger, key or stick. */
  get steering() { return this.dragging || Math.hypot(this.g.input.moon.x, this.g.input.moon.y) > 0.1; }
  private canvasXY(x: number, y: number): [number, number] { const b = this.g.canvas.getBoundingClientRect(); return [x - b.left, y - b.top]; }

  // ------------------------------------------------------------ the moon that is seen, and the moon that is felt
  /** Where a hand has her she is drawn under it, however quick it is. The sea cannot be so quick: it has a moon of its own, the same one, who comes after her at the pace the chapter gives. Everywhere else
   *  `moon.dir` is the one that is seen; inside the world's step it is the one that is felt. As soon as the second has caught up with the first there is only one again, and `seen` is null. */
  private seen: V3 | null = null; private felt: V3 = [0, 0, 1]; private pace = 0;
  /** One step of the world. */
  step(w: World) {
    const m = w.moon, two = !!this.seen && m.dir === this.seen; /* (or else somebody has put her elsewhere, and there she is) */ if (two) { m.dir = this.felt; m.seen = this.seen; } else this.seen = null; w.step(); m.seen = null; if (!two) return; this.felt = m.dir; let s = this.seen!;
    if (!this.dragging) { const a = angle(s, m.target); this.pace = damp(this.pace, Math.min(w.def.moon.speed ?? 1.5, a * 7), 9, STEP); s = turnToward(s, m.target, Math.min(a, this.pace * STEP)); if (angle(s, this.felt) < 3e-4) { this.seen = null; return; } } // let go of, she stays where the hand has left her; sent on by somebody else, she goes at her own pace
    this.seen = m.dir = s;
  }
  /** Put her somewhere else in the picture. (What the sea feels goes on coming after her as before.) */
  put(n: V3) { const m = this.g.world.moon; if (this.seen === m.dir) this.seen = n; m.dir = n; }
  /** How far the sea has still to go, radians. */
  private get lag() { const m = this.g.world.moon; return angle(this.seen ? this.felt : m.dir, m.target); }
  /** px she has still to come to the finger that has called her, by her sign or by the sky, from out of the picture or from behind the world */ private slip: [number, number] = [0, 0]; /** the half of her way she was last drawn on: the far one? */ private side = false;
  /** Between the two places under one finger she looks near or far: her size takes a moment to go from the one to the other. */ private swell = 1; private own = 1.9; /** px the string has given, and what that makes of her distance */ private give = 0; private far = 1; /** how fast she is seen to move, rad/s */ speed = 0; private was: V3 = [0, 0, 1];
  /** The last thing before a picture is drawn: she is put where the hand is in this very picture, for the camera has moved since the sea was asked. Pulled past her outline she gives a little, slowly, and swings back when she is let go of. */
  seat(dt: number) {
    const g = this.g, w = g.world, m = w.moon, M = w.moonR; let past = 0, hop = false;
    if (this.dragging && !g.finale?.locked) {
      const L = this.lens, was = this.side, x = this.finger[0] + this.grip[0], y = this.finger[1] + this.grip[1], S = this.slip; m.target = this.follow(); const back = (this.side = this.trip.back); S[0] = damp(S[0], 0, 16, dt); S[1] = damp(S[1], 0, 16, dt);
      const at = Math.hypot(...S) > 0.5 ? spot(L, M, x + S[0], y + S[1], back) : { n: m.target, over: spot(L, M, x, y, back).over }; past = at.over; if (!this.seen || this.seen !== m.dir) this.felt = m.dir; this.seen = m.dir = at.n;
      if ((hop = was !== back)) { if (this.swell === 1) this.own = g.r.moonSize; const size = (far: boolean) => g.r.disc(w, g.cam, spot(L, M, x + S[0], y + S[1], far).n).r; this.swell *= size(was) / size(back); }
    }
    if (this.swell !== 1) { this.swell = 1 + (this.swell - 1) * Math.exp(-12 * dt); if (Math.abs(this.swell - 1) < 0.003) this.swell = 1; g.r.moonSize = this.own * this.swell; }
    { const G = 0.6 * this.lens.pin, F = g.finale, free = F?.phase === 'letgo' || F?.phase === 'gone'; /* (at the very end nothing holds her back) */ this.give = damp(this.give, free ? past : G * (1 - Math.exp(-past / (2 * G))), past > 0 ? 7 : free ? 2 : 11, dt); this.far = out(this.lens, M, m.dir, this.give); } if (!hop) this.speed = dt > 0 ? Math.min(3, angle(this.was, m.dir) / dt) : 0; this.was = m.dir;
  }
  /** Draw something with her as far out as the string has let her. */
  drawn(w: World, f: () => void) { const r = w.recede; if (this.far > 1) w.recede = ((1 + r * 3.8) * this.far - 1) / 3.8; try { f(); } finally { w.recede = r; } }

  // ------------------------------------------------------------ the moon
  /** Her place in the picture, by the size she is really drawn. Covered: nothing of her stands out over the edge of the world but, at most, a hair. */
  private moonSight(L: Lens, n: V3 = this.g.world.moon.dir, k = 1) { const w = this.g.world, d = this.g.r.disc(w, this.g.cam, n), px = d.r * this.vh * 0.5, r = d.w > 0.5 ? (px * d.w) / L.f : 1.75, s = sight(L, w.moonR * k, n, r, R); return { ...s, covered: s.far && !d.front && (1 - d.over) * 2 * px < 3, disc: px }; }
  /** What is touched is what moves. The moon, by her disc, or by the sign that stands in for her at the edge: she is under that finger from then on. The world: it turns, and the sea is left in peace. The sky
   *  belongs to her: she goes as the hand goes, on a string that is drawn, and it is wound in a little with every movement, so that in the end she is under it. */
  dragStart(x: number, y: number) {
    const g = this.g, w = g.world; if (g.finale?.locked) return; const mark = !!document.elementFromPoint(x, y)?.closest('.away:not(.her)'); [x, y] = this.canvasXY(x, y); this.over = null; const L = this.lens, s = this.moonSight(L), disc = this.onMoon(s, x, y), late = !disc && !mark && !!this.pressed?.some((q) => !q.moon.covered && this.onMoon(q.moon, x, y)); /* (she was here a moment ago: she comes to the hand as she does when her sign is taken) */ this.pressed = null;
    if ((this.turning = !disc && !mark && !late && (atRim(L, R, x, y, this.touch ? 20 : 9) || !!this.surface(x, y) || !!this.thingAt(x, y)))) return; /* (a hill or a lamp that stands against the sky stands on the world) */ this.dragging = this.aimed = true; this.sent = null; this.finger = [x, y]; const seen = s.z > 0.5 && !s.covered && s.outside < 0; this.afar = !disc && !mark && !late && seen;
    this.grip = disc || this.afar ? [s.x - x, s.y - y] : [0, 0]; if (disc || this.afar) w.steer(w.moon.dir); this.trip = { back: (this.side = beyond(L, w.moonR, w.moon.dir)), in: 0, over: 0 };
    { const d = s.disc + 8, u = x - this.vw / 2, v = y - this.vh / 2, l = Math.hypot(u, v) || 1; this.slip = disc || this.afar ? [0, 0] : s.z > 0.5 ? [clamp(s.x, -d, this.vw + d) - x, clamp(s.y, -d, this.vh + d) - y] : [(u / l) * 2 * d, (v / l) * 2 * d]; } // (from as far out as she can just not be seen)
  }
  /** On the title page there is nothing to do with her, and everybody tries it all the same: she can be taken there too, and goes where the hand goes. */
  idly(el: HTMLElement) {
    const g = this.g, on = () => g.mode === 'title' && !!g.world && !document.querySelector('.modal.on') /* (a page lies over it) */, over = (e: PointerEvent) => on() && e.target === el && this.onMoon(this.moonSight(this.lens), ...this.canvasXY(e.clientX, e.clientY)); let id = -1, x = 0, y = 0;
    el.addEventListener('pointerdown', (e) => { if (e.button || !over(e)) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* synthetic */ } this.dragStart((x = e.clientX), (y = e.clientY)); });
    addEventListener('pointermove', (e) => { if (e.pointerId === id && this.dragging) { if (!on()) { this.dragEnd(); id = -1; return; } this.drag(e.clientX - x, e.clientY - y, (x = e.clientX), (y = e.clientY)); } else if (e.pointerType === 'mouse') this.idler = over(e); }, { passive: true });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if ((e as PointerEvent).pointerId === id) { id = -1; if (g.mode === 'title') this.dragEnd(); } });
  }
  private idler = false;
  /** On her disc, with a finger's or an arrow's width to spare. Of the broken ring that shows through the world only the inside counts: round it is the world. */
  private onMoon(s: ReturnType<Hands['moonSight']>, x: number, y: number) { return s.z > 0.5 && Math.hypot(s.x - x, s.y - y) < s.disc + (s.far && onWorld(this.lens, R, x, y) ? 0 : this.touch ? 30 : 16); }
  /** In the hand, she belongs under the finger: wherever it goes, and though the camera moves while it is still. Laid on the ring of the help, or before the sun, she is meant to be where those are. */
  private follow(): V3 {
    const g = this.g, w = g.world, L = this.lens, M = w.moonR, x = this.finger[0] + this.grip[0], y = this.finger[1] + this.grip[1];
    const ring = g.r.ghost && g.r.ghost.a > 0.2 ? g.r.ghost.dir : null; for (const n of [ring, w.sun?.scorch ? w.sun.dir : null]) if (n) { const s = this.moonSight(L, n); if (s.z > 0.5 && (!s.covered || n === ring) && Math.hypot(s.x - x, s.y - y) < 0.9 * s.disc) { this.trip.back = beyond(L, M, n); return spot(L, M, x, y, this.trip.back).n; } }
    return hold(L, M, R, this.trip, w.moon.target, x, y);
  }
  drag(dx: number, dy: number, x: number, y: number) {
    const g = this.g, w = g.world; if (g.finale?.locked) return; if (this.turning) { this.orbit(dx, dy, x, y); return; } if (!this.dragging) return; [x, y] = this.canvasXY(x, y); this.part(dx, dy); pulled(this.lens, this.trip, this.finger[0] + this.grip[0], this.finger[1] + this.grip[1], dx, dy); this.finger = [x, y]; this.idle = 0;
    if (this.afar) { const l = Math.hypot(...this.grip), k = Math.max(0, 1 - (0.3 * Math.hypot(dx, dy)) / Math.max(1, l)), m = 24, X = clamp(x + this.grip[0] * k, Math.min(m, x), Math.max(this.vw - m, x)), Y = clamp(y + this.grip[1] * k, Math.min(m, y), Math.max(this.vh - m, y)); this.grip = [X - x, Y - y]; if (Math.hypot(...this.grip) < 1) this.afar = false; } // (never out of the picture: from afar nobody means that)
    w.steer(this.follow());
  }
  dragEnd() { if (this.dragging && this.lag > 0.03) this.sent = this.g.world.moon.target; this.dragging = this.turning = this.afar = false; }
  /** px the hand has taken her away from the world since somebody last asked, or, less than nothing, back to it. Across the land she is not taken away from it. */ private gone = 0; /** …and how much of that was a fling: sideways off the world counts half */ private flew = 0;
  private part(dx: number, dy: number) { const L = this.lens, x = this.finger[0], y = this.finger[1], c = place(L, [0, 0, 0]), l = Math.hypot(x - c[0], y - c[1]) || 1, u = (dx * (x - c[0]) + dy * (y - c[1])) / l, k = smooth(0.9 * R, 1.2 * R, pass(L, x, y)); this.gone += u * k; if (u > 0) this.flew += Math.max(u, 0.5 * Math.hypot(dx, dy)) * k; }
  /** …and how hard the hand is at it when it can go no further, 0..1: against the string, or against the edge of the window. */
  parted(): [number, number, number] { const o = this.gone, f = this.flew, [x, y] = this.finger; this.gone = this.flew = 0; return [o, Math.max(Math.min(1, this.give / (0.6 * this.lens.pin)), !this.dragging || onWorld(this.lens, R, x, y) ? 0 : 1 - smooth(16, 44, Math.min(x, this.vw - x, y, this.vh - y))), f]; }
  /** Keys and sticks, held; and the weight she has under any hand. Once per frame. */
  hold(dt: number) {
    this.keep(); this.onward(dt); const g = this.g, w = g.world, i = g.input, mx = i.moon.x, my = i.moon.y, m = Math.min(1, Math.hypot(mx, my)), top = w.def.moon.speed ?? 1.5; this.idle += dt; this.orderT -= dt; this.fresh -= dt; this.zoomT += dt;
    if (g.finale?.phase === 'letgo' && m > 0.02) { // at the very end a key is a hand like any other: over the rim she would only come round to the front, and what is asked for is that she goes
      const s = this.moonSight(this.lens), r = s.disc, v = 0.3 * Math.min(this.vw, this.vh) * dt, dx = mx * v, dy = -my * v; if (!this.push) { this.finger = [s.x, s.y]; this.grip = [0, 0]; this.trip = { back: beyond(this.lens, w.moonR, w.moon.dir), in: 0, over: 0 }; } this.push = 1; const [x, y] = this.finger; this.part(dx, dy); pulled(this.lens, this.trip, x, y, dx, dy);
      this.finger = [clamp(x + dx, Math.min(r, x), Math.max(this.vw - r, x)), clamp(y + dy, Math.min(r, y), Math.max(this.vh - r, y))]; /* (it would push her out of the picture, and nobody would see her go) */ w.steer(this.follow()); this.idle = 0;
    } else if (g.inPlay && m > 0.02 && !g.finale?.locked) {
      const L = this.lens; if (!this.push) { const s = this.moonSight(L, w.moon.target); this.trip = { back: s.far && s.z > 0.5 && !s.covered && s.outside < 0, in: 0, over: 0 }; } this.push = Math.min(1, this.push + dt / 0.25);
      const a = Math.min(1.15, top * 1.05) * m * (0.3 + 0.7 * this.push) * dt, was = this.trip.back; if (this.swing) this.swing = angle(w.moon.dir, w.moon.target) > 0.5; // (on her way round to the front: the keys wait for her)
      if (!this.swing) w.steer(was ? tug(L, w.moonR, R, w.moon.target, this.trip, mx, my, a) : roll(L, w.moonR, w.moon.target, mx, my, a)); if (was && !this.trip.back) this.swing = angle(w.moon.dir, w.moon.target) > 0.5; this.idle = 0;
    } else this.push = 0;
    if (this.dragging) w.moon.target = this.follow(); else if (this.sent && (this.push || this.sent !== w.moon.target || this.lag < 0.03)) this.sent = null; /* (there, or somebody else has the say) */ w.moon.held = g.inPlay && this.moving; // (she is heavy, but she is in the hand)
    if (i.cam.x || i.cam.y) g.dir.orbit(-i.cam.x * 1.3 * dt, -i.cam.y * 1.1 * dt); if (i.zoomAxis) this.zoom(Math.exp(i.zoomAxis * dt * 1.6)); if (i.near && w.moon.range[1] - w.moon.range[0] > 0.01) g.near(w.moon.nearTarget + i.near * dt * 0.6);
  }
  /** The last lamp burns, and the pictures of the end have begun: those are not the player's. */
  private get ended() { const g = this.g, w = g.world; return g.mode === 'play' && w.complete && !w.def.flora && w.completeT > 0.9; }
  /** Turning the world: what is under the finger stays under it, near or far. (With two fingers, or the other button, it can be turned from beside it as well. There is nothing under the hand then: it goes as far as the hand does, as it would in the middle of it.) */
  orbit(dx: number, dy: number, x: number, y: number) {
    if (this.ended || (this.zoomT < 0.3 && this.g.dir.turning(this.g.world))) return; [x, y] = this.canvasXY(x, y); this.under_ = null; const [X, Y] = this.ndc(x, y), G = this.grasp, D = Math.hypot(...this.g.cam.eye), on = G && Math.hypot(G.x - x + dx, G.y - y + dy) < 1.5, L = this.lens;
    if (on ? !G.p : pass(L, x - dx, y - dy) > R && !this.surface(x - dx, y - dy)) { const r = (R * L.f) / Math.sqrt(Math.max(1, D * D - R * R)); this.grasp = { p: null, x, y }; this.g.dir.orbit(dx / r, -dy / r); return; }
    const p = on && G.p && dot(norm(G.p), this.g.cam.eye) > 0.35 * D ? G.p : this.ground(x - dx, y - dy); this.grasp = { p, x, y }; this.g.dir.grab(p, X, Y);
  }
  /** the place the hand has the world by (none: it has it from beside it) */ private grasp: { p: V3 | null; x: number; y: number } | null = null;
  private ndc(x: number, y: number): [number, number] { return [(x / this.vw) * 2 - 1, 1 - (y / this.vh) * 2]; }
  /** What lies under a point of the canvas, land or sea; beside the world, its nearest edge. */
  private ground(x: number, y: number): V3 {
    const c = this.g.cam, w = this.g.world, [X, Y] = this.ndc(x, y), d = c.ray(X, Y), b = dot(c.eye, d), q = b * b - dot(c.eye, c.eye) + (R + 5) * (R + 5); if (q > 0) for (let s = Math.max(0.1, -b - Math.sqrt(q)), n = 0; n < 220 && s < -b + 1; n++, s += 0.07) { const p = mad(c.eye, d, s), r = Math.hypot(...p), k = cellAt(scale(p, 1 / r)); if (r < R + w.water.surf[k]) return p; if (r > R + 5.1) break; }
    return scale(c.hit(X, Y, R, true) ?? c.focus, R);
  }
  /** Closer, and what is under the fingers (or the arrow) stays there, for that is what is being looked at. A key has no place: it goes in where the picture stands. Further off it is the whole that is wanted, and the globe goes back to its place. */
  zoom(f: number, x?: number, y?: number) {
    const g = this.g, w = g.world; if (this.ended) return; const live = g.inPlay && !this.dragging && !g.finale?.running, at = x !== undefined && y !== undefined && live ? this.canvasXY(x, y) : null, go_on = this.zoomT < 0.6; this.zoomT = 0;
    // A place is meant if there is one under the arrow or the fingers, and they have been brought there. The sky is none, nor is where the mouse happened to lie when the chapter began, or on the name of whoever has just been called upon: then it is she who is meant.
    if (at) { if (!(this.about && (this.touch ? go_on : !this.aimed || Math.hypot(at[0] - this.aboutAt[0], at[1] - this.aboutAt[1]) < 6))) { const far = this.thingAt(...at) ? 0 : pass(this.lens, ...at); this.about = (!this.touch && !this.aimed) || far >= R; this.rim = far > 0.92 * R; this.aboutAt = at; } if ((this.about && f > 1) || g.dir.turning(w)) { this.under_ = null; g.dir.nearer(w, f); return; } }
    else if (live && g.dir.turning(w)) { g.dir.nearer(w, f); return; }
    if (at && f > 1 && !this.rim /* (bare sea at the edge of the world: to bring that under the hand would turn the world a long way) */) { [x, y] = at; const [X, Y] = this.ndc(x, y), u = this.under_; if (u && Math.hypot((u.x - X) * this.vw, (u.y - Y) * this.vh) < 12) u.t = 0; /* (the same place still, whatever has come in front of it) */
      else { const near = g.world.walkers.map((a) => ({ p: scale(a.pos, R + a.alt + 0.35), d: 0 })).map((q) => { const s = g.cam.see(q.p); q.d = s[2] > 0.5 && dot(norm(q.p), norm(g.cam.eye)) > 0.1 ? Math.hypot(((s[0] - X) / 2) * this.vw, ((s[1] - Y) / 2) * this.vh) : 1e9; return q; }).sort((a, b) => a.d - b.d)[0], him = near && near.d < 26, p = him ? near.p : this.ground(x, y) /* (somebody is meant, and not the hill behind them) */; if (!u) g.dir.toward(p); const s = g.cam.see(p); this.under_ = { p, x: him ? s[0] : X, y: him ? s[1] : Y, t: 0 }; } } else if (f < 1 || this.rim) this.under_ = null;
    g.dir.zoomBy(f); g.finale?.zoomed(f);
  }
  /** s since it was last brought closer or taken further off; the mouse has been moved, in this chapter and since somebody was last called upon; it is she who is being looked at more closely, and where the hand was then */ private zoomT = 9; private aimed = false; private about = false; private rim = false; private aboutAt: [number, number] = [0, 0]; private lay_: { x: number; y: number } | null = null;
  private fresh = 0; /** the place that is being looked at more closely, and where in the window it was */ private under_: { p: V3; x: number; y: number; t: number } | null = null;
  /** (A wheel comes in lumps, and the camera takes them slowly: until it is there the place is held where it was.) */
  steady(dt: number) { const u = this.under_, D = this.g.dir; if (!u) return; if ((u.t += dt) > (D.nearing ? 4 : 0.5) || !D.own || this.dragging || this.ended) { this.under_ = null; return; } D.grab(u.p, u.x, u.y, false); }
  /** s that the hand has wanted her further than she can go */ private strain = 0; /** where the finger has come to rest */ private restAt: [number, number] = [-99, -99];
  /** The hand wants her further than this picture goes. Pulled past her outline, or on its way along the edge, she waits there and nothing else stirs: whoever pulls her far out wants her far out, and not the world round. Only a finger that rests at the very edge of the window for a while is asking for more:
   *  a close picture steps back for her, the whole world turns on under her, and both so slowly that one can see what the sea makes of it and stop. (Keys have no finger to rest: they push, and the picture goes along.) */
  private onward(dt: number) {
    const g = this.g, w = g.world, L = this.lens, keys = !this.dragging && !!this.push; let k = 0, cut = 0, u = 0, v = 0;
    if ((keys || (this.dragging && !this.afar)) && g.inPlay && !g.finale?.running && !g.guide.showing && !this.ended) {
      const s = this.moonSight(L), c = place(L, [0, 0, 0]), [fx, fy] = this.finger, x = keys ? s.x : fx + this.grip[0], y = keys ? s.y : fy + this.grip[1], l = Math.hypot(x - c[0], y - c[1]) || 1, m = g.input.moon; u = (x - c[0]) / l; v = (y - c[1]) / l; const seen = !s.covered && s.z > 0.5, out = smooth(-2.05 * s.px, -1.2 * s.px, s.outside);
      if (keys) { if (seen && m.x * u - m.y * v > 0.2) { k = cut = out; if (k > 0) this.strain = 1; } }
      else { const edge = (d: number, away: number) => (away > 0.35 ? 1 - smooth(8, 18, d) : 0); k = Math.max(edge(fx, -u), edge(L.w - fx, u), edge(fy, -v), edge(L.h - fy, v)); if (Math.hypot(fx - this.restAt[0], fy - this.restAt[1]) > 9) { this.restAt = [fx, fy]; k = 0; this.strain = 0; } cut = seen && k > 0 ? out : 0; }
    }
    const pull = Math.max(k, cut); this.strain = pull > 0 ? Math.min(1, this.strain + dt / (keys ? 0.7 : 1.5)) : Math.max(0, this.strain - dt / 0.15); const by = smooth(keys ? 0.2 : 0.6, 1, this.strain) * dt; if (by < 1e-6) return;
    if (!(cut > 0 && g.dir.back((keys ? 1.1 : 0.4) * cut * by)) && k > 0) g.dir.onward(w, u, -v, (keys ? 1.05 : 0.17) * k * by);
  }

  // ------------------------------------------------------------ pointing
  private things(): Thing[] {
    const w = this.g.world, e = w.walkers[w.active], T: Thing[] = [], at = (id: string, p: V3, lo: number, hi: number, half: number, last: number) => T.push({ id, at: p, lo, hi, half, last });
    for (const l of w.lamps.slice(0, w.def.lamps.length)) at(l.id, l.at, l.ground, l.ground + (LAMP_TOP[l.kind] ?? LAMP_TOP.post), HALF[l.kind] ?? HALF.post, !l.lit ? 0 : e.flame ? 0.35 : 0.1);
    for (const b of w.boats) if (!b.rider) at(b.id, b.at, b.alt, b.alt + 0.3, 0.42, 0.15); for (const h of w.whales) if (!h.rider) at(h.id, h.at, h.alt, h.alt + 0.35, 0.85, 0.15);
    for (const s of w.sluices) { const h = w.terrain.height(s.at); at(s.id, s.at, h, h + 0.6, 0.25, 0.1); } if (w.hearth) { const h = w.terrain.height(w.hearth); at('hearth', w.hearth, h, h + 0.4, 0.2, e.flame ? 0.4 : 0); } if (w.def.finish) { const h = w.terrain.height(w.def.finish.at); at('finish', w.def.finish.at, h, h + 0.3, 0.25, 0.3); }
    for (const q of w.walkers) at('@' + q.id, q.pos, q.alt, q.alt + 0.6, 0.16, 0.2); return T;
  }
  /** Foot and head on the window, px, and whether the head can be seen at all: past the curve of the world a lamp is there as long as its light is. */
  private stand(L: Lens, t: Thing) {
    const h = scale(t.at, R + t.hi), a = place(L, scale(t.at, R + t.lo)), b = place(L, h), px = L.f / Math.max(0.1, b[2]), v = sub(h, L.eye), q = dot(v, v), s = -dot(v, L.eye) / q; const c = mad(L.eye, v, clamp(s, 0, 1));
    return { a, b, px, seen: b[2] > 0.3 && !(s < 1 && Math.hypot(...c) < R - 0.12), v };
  }
  /** A hill between the eye and it: it can still be meant, but what stands in front comes first. */
  private behindHill(t: Thing, v: V3) { const w = this.g.world, d = norm(v), p = scale(t.at, R + t.hi); for (let s = 0.3; s < 3.4; s += 0.3) { const q = mad(p, d, -s), r = Math.hypot(...q); if (w.terrain.height(scale(q, 1 / r)) + R > r) return true; } return false; }
  /** The thing drawn at a point of the canvas: anywhere on it from foot to lantern, a little beside it, and never less than a fingertip's width. */
  private thingAt(x: number, y: number, L = this.lens, T = this.things(), M = this.g.r.fx.shown): Thing | null {
    const slack = this.touch ? 27 : 14; let best: Thing | null = null, low = 1.2;
    for (const t of T) {
      const { a, b, px, seen, v } = this.stand(L, t), m = M.find((q) => q.id === t.id && !q.off); if (!seen && !m) continue; const ux = b[0] - a[0], uy = b[1] - a[1], k = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / Math.max(1e-6, ux * ux + uy * uy), 0, 1), e = m ? Math.hypot(m.x - x, m.y - y) : 1e9 /* (its mark may have stepped aside for another, or look over the edge of the world) */, D = seen ? Math.hypot(a[0] + ux * k - x, a[1] + uy * k - y) : 1e9, d = Math.min(D, e), wide = t.half * px, out = Math.min((D - wide) / slack, m ? (e - m.r) / (0.5 * slack) : 9); if (out > 1) continue;
      const s = Math.max(0, out) * 0.7 + t.last * 0.6 + (0.2 * d) / (wide + slack) + ((!m || e > m.r) && this.behindHill(t, v) ? 0.25 : 0); if (s < low) { low = s; best = t; }
    }
    return best;
  }
  /** March the view ray against land, decks and sea, so a tap lands where it looks as if it lands. */
  private surface(x: number, y: number): V3 | null {
    const cam = this.g.cam, d = cam.ray((x / this.vw) * 2 - 1, 1 - (y / this.vh) * 2), e = cam.eye, b = dot(e, d), hi = R + 2.6, c = dot(e, e) - hi * hi, q = b * b - c; if (q < 0) return null; let s = Math.max(0, -b - Math.sqrt(q)); const w = this.g.world;
    for (let i = 0; i < 90; i++) { const p: V3 = [e[0] + d[0] * s, e[1] + d[1] * s, e[2] + d[2] * s], r = Math.hypot(...p), n: V3 = [p[0] / r, p[1] / r, p[2] / r], g = Math.max(w.terrain.height(n), w.footing(n), w.water.surfaceAt(n)) + R, gap = r - g; if (gap < 0.02) return n; if (dot(p, d) > 0 && r > hi) return null; s += Math.max(0.03, gap * 0.45); }
    return null;
  }
  private raftAt(p: V3 | null) { const c = p ? cellAt(p) : -1; return c < 0 ? undefined : this.g.world.rafts.find((r) => r.cells.includes(c)); }
  /** What lies under a point of the window: a thing before the ground, a raft before the water it rides on. */
  under(x: number, y: number): { id?: string; at: V3 | null } { [x, y] = this.canvasXY(x, y); const t = this.thingAt(x, y); if (t) return { id: t.id, at: t.at }; const at = this.surface(x, y), r = this.raftAt(at); return r && at && angle(at, r.at) * R < 0.7 ? { id: r.id, at: r.at } : { at }; }
  /** Would the lowest tide there is ever let her stand here? Generous: a wave trough, a boat or a whale might. */
  private everDry(p: V3) {
    const w = this.g.world, c = cellAt(p); if (w.boats.length || w.whales.length || w.def.ice || w.dyn[c] || w.water.open[c] === 0 || w.wetAt(c) <= 0.5) return true; /* a way across may float, flower or freeze */ const n = w.moon.range[1], amp = w.amp * (n < 0.5 ? 0.45 + 1.1 * n : 1 + 1.5 * (n - 0.5)); return w.floorAt(c) > w.sea - 0.95 * amp - 0.6 * (w.sun?.amp ?? 0) - 0.4;
  }
  hover(at: { x: number; y: number } | null) { if (at) { this.atT = 0; const l = this.lay_; if (l && Math.hypot(at.x - l.x, at.y - l.y) > 3) this.aimed = true; if (!l || this.aimed) this.lay_ = { ...at }; } this.at = at; if (!at) this.over = null; }
  /** Four answers: ground she can go to (a ring on it), a thing (a ring closes round it), a lamp kept for later (the ring shakes its head), nothing (a small ring, and it is gone). */
  tap(x: number, y: number) {
    const g = this.g, w = g.world, fx = g.r.fx; if (this.aside) return; this.choice = null; this.order = [];
    const [X, Y] = this.canvasXY(x, y), S = this.pressed ?? [this.snap()], done = w.complete && g.mode === 'play'; this.pressed = null;
    // The help has put a ring round the place she should go to. Whoever taps the ring means that, whatever else lies under the finger.
    { const ring = g.guide.ring; if (ring && !done) for (const s of S) { const q = place(s.L, scale(ring.at, R + w.terrain.height(ring.at) + 0.3)); if (s.ring?.to === ring.to && q[2] > 0.3 && Math.hypot(q[0] - X, q[1] - Y) < (this.touch ? 27 : 21)) { if (typeof ring.to === 'string') this.send(ring.to); else w.call(ring.to); return; } } }
    // What was there when the finger came down, or a moment before, if it is the picture that has moved since (nobody means the place she has just walked away from); and a mark at the edge of the world, that stands for something behind it.
    for (const s of S) { const t = this.thingAt(X, Y, s.L, s.T, s.M), o = this.offAt(X, Y, s.M, !!t); if (s !== S[0] && !o) { if (!t || (t.id[0] === '@' && w.walkers.length < 2)) continue; const p = scale(t.at, R + t.lo), a = place(s.L, p), b = place(S[0].L, p); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 8) continue; } if (o) return this.go(o); if (t) return this.send(t.id); }
    const u = done ? { id: undefined, at: this.surface(X, Y) } : this.under(x, y), at = u.at;
    if (!done && !u.id && (!at || !this.everDry(at))) { const l = this.darkNear(X, Y); if (l) return this.send(l); } // (nothing else there: then it was the lamp beside it)
    if (!at) { this.marks.miss(X, Y); g.audio.ui('miss'); return; }
    if (u.id) return this.send(u.id); if (done || !this.everDry(at)) { fx.ripple(at, 'miss'); g.audio.ui('miss'); return; }
    const l = this.besideDark(at)?.id ?? this.amiss(X, Y, at); if (l) this.send(l); else w.call(at);
  }
  /** The mark at the edge of the world under a point: on it (and not on the mark of something that is there itself), or, with nothing else there, a little beside it. */
  private offAt(x: number, y: number, M: Snap['M'], other: boolean): string | null { if (other && M.some((q) => !q.off && Math.hypot(q.x - x, q.y - y) < q.r)) return null; let id: string | null = null, low = other ? 0 : this.touch ? 14 : 7; for (const q of M) if (q.off) { const d = Math.hypot(q.x - x, q.y - y) - q.r; if (d < low) { low = d; id = q.id; } } return id; }
  /** Something that cannot be seen has a mark that can, and that was pressed: she goes there, and the world turns with her. A lamp that burns, and that the sea is about to put out, is only shown. */
  go(id: string) { const g = this.g, w = g.world; if (w.complete && g.mode === 'play') return; if (w.lamps.some((l) => l.id === id && l.lit)) { g.findLamp(id); g.audio.ui('hit'); } else this.send(w.walkers.some((q) => q.id === id) ? '@' + id : id); }
  /** A dark lamp within a few steps of the place: whoever points there means the lamp, or she would stand beside it with her flame and do nothing. */
  private besideDark(at: V3): Lamp | null { const w = this.g.world; let best: Lamp | null = null, d = 1.1 / R; for (const l of w.lamps) if (!l.lit && !w.saved(l)) { const a = angle(l.at, at); if (a < d) { d = a; best = l; } } return best; }
  /** A tap that has just missed a dark lamp: nearer to it than to anything else, on ground from where she could walk over to it now, by no long way. She is as well off there, and lights it. (A place that the sea, a wall or a cliff parts from the lamp is a place of its own, and so is any, while she has no fire to bring.) */
  private amiss(x: number, y: number, at: V3): string | null { const w = this.g.world, id = w.walkers[w.active].flame ? this.darkNear(x, y, this.touch ? 64 : 44, true) : null, l = w.lamps.find((q) => q.id === id); if (!l || w.wetAt(cellAt(at)) > 0.05) return null; const r = w['walk'](cellAt(at), l.cell, 0.55); return r.reached && r.cost < 0.8 + 1.6 * R * angle(at, l.at) ? l.id : null; }
  /** The dark lamp nearest to a point of the canvas, no more than a thumb's width off. `only`: and nothing else is nearer. */
  private darkNear(x: number, y: number, d = 50, only = false): string | null { const w = this.g.world, L = this.lens; let best: string | null = null; for (const t of this.things()) { const l = w.lamps.find((q) => q.id === t.id), other = !l || l.lit || w.saved(l); if (other && !only) continue; const { a, b, px, seen } = this.stand(L, t); if (!seen) continue; let e = Math.min(Math.hypot(a[0] - x, a[1] - y), Math.hypot(b[0] - x, b[1] - y), Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y)); if (other) e -= t.half * px; if (e < d) { d = e; best = other ? null : t.id; } } return best; }
  /** Send her to a thing, or say why not. */
  private send(id: string) {
    const g = this.g, w = g.world; if (id[0] === '@') { const q = w.walkers.find((e) => e.id === id.slice(1)); if (q) { g.selectWalker(q.id); g.r.fx.ripple(q.pos, 'hit', q.id); g.audio.ui('hit'); } return; }
    if (w.walkers[w.active].vessel === id) { g.r.fx.ripple(w.entityAt(id)!, 'hit', id); g.audio.ui('hit'); return; } // (what carries her already: no new order, or she would forget which lamp she was to step off at)
    const l = w.lamps.find((q) => q.id === id); if (l && !l.lit && w.saved(l)) g.r.fx.ripple(l.at, 'no', id); w.call(id); if (id === 'finish') this.choice = null; // (kept for the end: she shakes her head, and the world says why. Sent to the meeting place, they need no ring over them)
  }

  // ------------------------------------------------------------ from thing to thing by key
  private targets(): Thing[] { const w = this.g.world, e = w.walkers[w.active], T = this.things().filter((t) => { if (t.id[0] === '@') return false; const l = w.lamps.find((q) => q.id === t.id); return l ? !l.lit || !e.flame : t.id !== 'hearth' || !e.flame; }); for (const r of w.rafts) T.push({ id: r.id, at: r.at, lo: r.alt, hi: r.alt + 0.1, half: 0.45, last: 0 }); return T; }
  private inPicture(L: Lens, t: Thing) { const { b, seen } = this.stand(L, t), m = 34; /* room for its ring */ return seen && b[0] > m && b[0] < L.w - m && b[1] > m && b[1] < L.h - m ? b[0] : null; }
  /** What can be seen first, left to right as it is read; then the rest of the world, nearest to her first. It begins with what is nearest to her, for that is most often what is meant, and goes on from there.
   *  The order holds while somebody is going through it, though the picture turns. (Just after another has been called upon, the picture is still on its way to her: then it goes by nearness alone.) */
  cycle(d: number) {
    const g = this.g, w = g.world; if (this.aside || !g.inPlay || (w.complete && g.mode === 'play')) return; const T = this.targets(), L = this.lens; if (!T.length) return; const has = (id: string | null) => T.some((t) => t.id === id), e = w.walkers[w.active].pos, seen = (t: Thing) => (this.fresh > 0 ? null : this.inPicture(L, t));
    if (this.orderT <= 0 || this.order.length !== T.length || !this.order.every(has)) { const key = (t: Thing) => seen(t) ?? 1e5 + angle(t.at, e) * 1e3; this.order = T.map((t) => [key(t), t.id] as const).sort((a, b) => a[0] - b[0]).map((t) => t[1]); }
    this.orderT = 8; const n = this.order.length, i = this.choice && has(this.choice) ? this.order.indexOf(this.choice) : -1; if (i >= 0) this.choice = this.order[(i + d + n) % n]; else { // (what is kept for the end comes last: she would only shake her head)
      const far = (t: Thing) => angle(t.at, e) + (seen(t) === null ? 9 : 0), kept = (id: string) => +w.lamps.some((l) => l.id === id && !l.lit && w.saved(l)), j = this.order.indexOf(T.reduce((a, b) => (kept(b.id) - kept(a.id) || far(b) - far(a)) < 0 ? b : a).id);
      this.order = [...this.order.slice(j), ...this.order.slice(0, j)].sort((a, b) => kept(a) - kept(b)); this.choice = this.order[0]; } g.audio.ui('move');
    this.seekT = 2.4; this.seek(L, T);
  }
  /** The picture only turns if what was chosen is not in it, or is about to leave it with a move that had already begun. */
  private seek(L: Lens, T: Thing[]) { const t = T.find((q) => q.id === this.choice); if (this.seekT > 0 && t && this.inPicture(L, t) === null) { this.seekT = 0; this.g.dir.find(this.g.world, t.at); } }
  /** Enter: go there. With nothing chosen yet it only chooses, so nobody is ever sent somewhere unseen. */
  callChosen() { const g = this.g; if (this.aside || (g.world.complete && g.mode === 'play')) return; if (!this.choice || !this.targets().some((t) => t.id === this.choice)) { this.choice = null; this.cycle(1); return; } this.send(this.choice); }
  walker(i: number) { const w = this.g.world.walkers; if (w.length > 1 && !this.aside) this.g.selectWalker(w[i < 0 ? (this.g.world.active + 1) % w.length : Math.min(i, w.length - 1)].id); }
  /** The chapter may have a name for it. If not, lamps are counted as they are along the top of the screen, and the rest only when there are several. */
  private label(id: string): string {
    const w = this.g.world, D = w.def, nth = (a: { id: string; name?: string }[] | undefined, word: string) => { const i = a?.findIndex((x) => x.id === id) ?? -1; return i < 0 ? '' : a![i].name ? ko(a![i].name!) : a!.length > 1 ? `${NTH[i] ?? '마지막'} ${word}` : word; };
    const l: Lamp | undefined = w.lamps.find((x) => x.id === id); if (l) { const d = D.lamps.find((x) => x.id === id), s = d?.name ? ko(d.name) : (l.kind === 'light' && w.lamps.filter((x) => x.kind === 'light').length === 1 ? '등대' : nth(D.lamps, '등불')); return s + (l.lit ? ', 밝음' : w.saved(l) ? ', 마지막에' : ''); }
    if (id === 'hearth') return '집 화롯불'; if (id === 'finish') return '만나는 곳'; if (id[0] === '@') return NAMES[id.slice(1)] ?? ''; return nth(D.boats, '배') || nth(D.whales, '고래') || nth(D.sluices, '수문 바퀴') || nth(D.rafts, '뗏목');
  }

  // ------------------------------------------------------------ what the interface needs to know about all this
  /** No part of her can be seen: which way she is, and, if it is the world that hides her, where on its rim she went down. */
  away(): HudState['moonAway'] {
    const g = this.g, w = g.world; if (g.finale?.locked || this.aside || (w.complete && !g.finale && g.mode !== 'free')) return null; /* nothing left to do with her */ const L = this.lens, s = this.moonSight(L); if (!s.covered && s.outside < (this.dragging ? 0 : -0.3 * s.px)) return null; /* (a sliver of her at the edge is no moon to anybody who looks for her) */
    const p = scale(w.moon.dir, w.moonR), v = sub(p, L.eye); let x = dot(v, L.right), y = -dot(v, L.top); if (s.z > 0.5) { x = s.x - L.w / 2; y = s.y - L.h / 2; } let at: { x: number; y: number } | undefined;
    if (s.covered && s.z > 0.5 && s.x > 0 && s.x < L.w && s.y > 0 && s.y < L.h) {
      // Where she went down: the rim of the world nearest to her, or the edge of the picture if that comes first; and from there it points to where she is, behind it all.
      const D = Math.hypot(...L.eye), e = scale(L.eye, 1 / D), side = mad(w.moon.dir, e, -dot(w.moon.dir, e)); if (Math.hypot(...side) > 0.12) { // (straight behind there is no nearest)
        const a = norm(side), k = R / D, q = place(L, [0, 1, 2].map((i) => R * (e[i] * k + a[i] * Math.sqrt(1 - k * k))) as V3), dx = q[0] - s.x, dy = q[1] - s.y, m = 26, t = Math.max(0, Math.min(1, dx > 0 ? (L.w - m - s.x) / dx : dx < 0 ? (m - s.x) / dx : 1, dy > 0 ? (L.h - m - s.y) / dy : dy < 0 ? (m - s.y) / dy : 1));
        at = { x: s.x + dx * t, y: s.y + dy * t }; if (Math.hypot(dx, dy) * t > 4) { x = -dx; y = -dy; }
      }
    }
    const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, hidden: s.covered, at };
  }
  /** The same of the one the player is with. */
  strayed(): HudState['herAway'] { const g = this.g, w = g.world; return this.aside || (w.complete && g.mode !== 'free') ? null : g.dir.strayed(w, this.dragging || g.guide.showing ? 2 : 0.5); /* (a hand passes over her now and then, and the help may have to look elsewhere for a moment) */ }
  /** …and of the lamp that is next, when there is none to be seen that could be lit. */
  ahead(): HudState['ahead'] {
    const g = this.g, w = g.world, D = g.dir, fx = g.r.fx, find = (id: string | null) => w.lamps.find((l) => l.id === id && !l.lit && !w.saved(l)); if (this.aside) return null;
    // One that has just been pointed out, because it is next or because it has gone out, and cannot be seen: it has its sign at once, and keeps it until it has been in the picture. Somebody on her way elsewhere is not told twice.
    const b = find(fx.beckon); if (b) this.dark = b.id; const l = find(this.dark); if (!l || fx.sees(l) || w.walkers.some((x) => (x.goal?.then ?? x.goal)?.target === l.id)) this.dark = null; if (this.dragging || g.guide.showing) return null; const n = l && this.dark && (b || !w.walkers[w.active].goal) ? l : null, C = g.coming, look = D['look'];
    if (!n || w.complete || !g.inPlay || D['held'] > 0 || (look && !look.keep) || D['search'] || (C && fx.sees(n, C))) this.darkT = g.time; /* (the picture is on its way there, or has something to show first) */ else if (g.time - this.darkT > 0.3) { const p = scale(n.at, R + n.ground + 0.6), e = g.cam.eye; return D['mark'](p, dot(norm(p), norm(e)) < R / Math.hypot(...e), n.id); }
    const a = n ? null : D.ahead(w), q = a && find(a.id); return q && !fx.sees(q, undefined, 28) ? a : null; // (what can be seen needs no sign to it; at the very edge of the window nobody sees it)
  }
  /** a dark lamp that has been pointed out and not been seen yet */ private dark: string | null = null; private darkT = 0;
  /** The name of what is pointed at, or chosen, hung on the thing itself; and the marks of the hand. Once per frame. */
  point(dt: number): HudState['hover'] {
    const g = this.g, w = g.world, c = g.canvas.style, keys = g.input.last === 'keys' || g.input.last === 'pad', off = this.aside || g.mode === 'ending', live = g.inPlay && !g.paused && !off; this.atT += dt; let cur = off || (live && keys) || (g.bared && this.atT > 1.5 && !this.dragging) ? 'none' : this.dragging || this.turning ? 'grabbing' : g.mode === 'title' && this.idler ? 'grab' : 'default', name: HudState['hover'] = null; const L = this.lens; this.marks.calm = g.dir.calm;
    if (this.choice && ((w.complete && g.mode !== 'free') || !this.targets().some((t) => t.id === this.choice))) this.choice = null; // (that lamp is lit: Enter must not send her back to it)
    const hang = (t: Thing) => { const { b, px, seen } = this.stand(L, t); return seen ? { x: b[0], y: b[1] - Math.min(10, 0.1 * px), text: this.label(t.id) } : null; };
    { const T = live && keys && this.choice ? this.targets() : null, t = T?.find((q) => q.id === this.choice); if (T && (this.seekT -= dt) > 0) this.seek(L, T); const s = t ? this.stand(L, t) : null; if (t && s?.seen && !g.bared) { name = hang(t); const m = 13; this.marks.choose({ id: t.id, x: (s.a[0] + s.b[0]) / 2, y: (s.a[1] + s.b[1]) / 2, rx: Math.max(17, t.half * s.px + m), ry: Math.max(17, Math.abs(s.a[1] - s.b[1]) / 2 + m) }); } else this.marks.choose(null); }
    if (!live || g.input.last !== 'mouse' || this.dragging || !this.at || !w.walkers.length || (w.complete && g.mode === 'play')) this.over = null;
    else { const [x, y] = this.canvasXY(this.at.x, this.at.y), t = this.thingAt(x, y); if (t) { this.over = t.id; name = hang(t); } else if (w.rafts.length && (this.raftT -= dt) <= 0) { this.raftT = 0.1; this.over = this.raftAt(this.surface(x, y))?.id ?? null; } else if (!w.rafts.length) this.over = null; if (!t && this.over) { const r = w.rafts.find((q) => q.id === this.over); if (r) name = hang({ id: r.id, at: r.at, lo: r.alt, hi: r.alt + 0.1, half: 0.45, last: 0 }); } if (this.over) cur = 'pointer'; else if (!g.finale?.locked && this.onMoon(this.moonSight(L), x, y)) cur = 'grab'; }
    if (c.cursor !== cur) c.cursor = cur; { const d = document.documentElement.style, v = off && !g.paused ? 'none' : ''; if (d.cursor !== v) d.cursor = v; } // the credits too are watched, not pointed at
    // Under a key she can be slower than she is told: then the place she is making for is shown. And when she is not under the hand, because the hand is past her outline or she is only being called to it
    // from afar, a string says whose hand it is.
    { let a = 0, b = 0, s = null as ReturnType<Hands['moonSight']> | null; if (live && this.moving) { const h = this.moonSight(L, w.moon.dir, this.far), t = (s = this.dragging ? h : this.moonSight(L, w.moon.target)); if (!t.covered && t.z > 0.5) { a = smooth(20, 60, Math.hypot(h.x - t.x, h.y - t.y)) * 0.95; if (this.dragging) { const dx = this.finger[0] - t.x, dy = this.finger[1] - t.y, l = Math.hypot(dx, dy) || 1, k = (t.disc + 5) / l; b = smooth(t.disc + 12, t.disc + 44, l) * 0.9; if (b > 0) this.marks.tie(t.x + dx * k, t.y + dy * k, this.finger[0], this.finger[1], b); if (a > 0) a = Math.max(a, b); /* (a string has something at both ends) */ } } }
      if (!b) this.marks.tie(0, 0, 0, 0, 0); this.led = damp(this.led, a, a > this.led ? 14 : 6, dt); if (s) this.marks.ahead(s.x, s.y, Math.max(8, s.disc), this.led); else this.marks.ahead(0, 0, 0, (this.led = 0)); }
    return name;
  }
  walkers(): HudState['walkers'] { const w = this.g.world; return this.g.finale?.running ? [] : w.walkers.slice(0, w.def.walkers.length) /* (who only comes in at the end is nobody's to send) */.map((x, i) => ({ id: x.id, name: NAMES[x.id] ?? x.id, flame: x.flame, active: i === w.active })); }
}

