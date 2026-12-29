// Help, in two sizes: the short prompts a chapter hangs on its story, and the button that answers one question: who has to go where, and where must the moon
// stand for it? What the answer is, plan.ts works out; here it is put on the stage, and kept there until it has been followed.
//
// An answer is `up` (words, ring, ghost) until it has been followed, judged by what is seen: discs that lie on one another are in the same place, whatever the
// sphere says. Then the sea and she have their time (`wait`), and if more is wanted the next answer is thought out. It ends with words or with the button going out, never in between.
// One press leads to one thing done: a lamp burns, or somebody stands where she was to go. A hand that goes its own way ends it, whether it turns the world, takes the moon elsewhere or sends somebody somewhere else;
// and if what the player does will do as well, that is taken up (`overtaken`).
//
// Teaching words come before the deed and go when it is done: when what they ask for has been done, and also when things have moved on and they are no longer true (`moot`). The button is offered to
// somebody who is at a loss, that is, when nobody below is getting anywhere and no hand has stirred for a while; never while somebody walks, rows or rides on her way.
import { R, cellAt } from '../core/grid.ts';
import { DEG, TAU, V3, add, angle, cross, damp, dot, norm, rotate, scale, slerp, smooth } from '../core/math.ts';
import { Camera } from '../render/camera.ts';
import type { GameEvent } from '../sim/types.ts';
import { P2 } from '../sim/water.ts';
import type { Walker, World } from '../sim/world.ts';
import { Part, type Rect, moonAt } from './director.ts';
import { type Trip, beyond, hold, lens, onWorld, place, pulled, spot } from './drag.ts';
import { type First, first, heard } from './firsts.ts';
import type { Game } from './game.ts';
import { KN, josa, ko, name as koName } from '../ui/ko.ts';
import { Answer, Planner, THERE, lampName } from './plan.ts';
import { store } from './save.ts';

const LOST = 8;    // s without a hand's turn, and nobody getting anywhere, after which help is offered…
const SUNK = 4;    // …and to somebody who has had her soaked, or run the boat aground, and moved the moon since in vain
const READ = 6.5;  // s a prompt has to itself before the next may take its place
const GOES = 20;   // s of doing nothing after which help that has been followed no longer goes on by itself
const HOLD = 20;   // s an answer stays when nobody does anything about it
const CLOSE = 0.09; // on the scale of distances: near enough to the notch
const ON = 0.6;    // of a radius: two discs that lie so close are one on top of the other…
const LET = 1.7;   // …and let go of so close, one overlapping the other, she was still meant to be there: the rest of the way she goes by herself
const BID = 5;    // …and if the chapter has just asked for her to be sent there, to a wheel or a boat (a lamp is left for the player to find a way to)
const DULL = 12;   // s the sign over somebody asks for the same water, and it comes no nearer to that, after which it is said which way
const PACE = 0.02; // of the window's short side: one step of a hand that is only thought of (`pull`)
const ENOUGH = 7;  // answers to one press of the button. It leads as far as the next lamp, and not to the end of the chapter: then it can be pressed again
interface Help { a: Answer; /** `up`: to be read and followed; `held`: the hand has her in the ring and has not let go; `wait`: done, now the sea and she have to do their part */ state: 'up' | 'held' | 'wait'; t: number; /** s since the player last did anything */ idle: number; /** they have moved the moon since the answer came */ tried: boolean; /** s the hand has kept her in the ring; s nobody has stirred */ on: number; still: number; from: V3; way: V3[]; dir: V3; k: number; /** its lamp was not lit yet (they may all have to come to one that is) */ dark: boolean; /** where the one it is about was bound for */ errand: string; /** the picture for it has been composed */ set: boolean; /** let go of short of the ring, and told so */ short: boolean; /** the words are the right ones for the picture that is coming */ worded: boolean; /** where everybody was bound for when it came */ bound: string[]; /** what it asks for was not to be had yet: when it is, by whatever moon, that will do */ shut: boolean; /** s until that is looked at again */ look: number; /** how far off she was at the best, and whether she has been taken the other way since */ off: number; wrong: boolean }
interface Prompt { e: GameEvent & { type: 'hint' }; /** one of the two in firsts.ts; and how it is said when it is over */ first?: First; past?: string; text: string; until: string; /** s it has been up to be read, and s it has been waiting for its turn */ seen: number; late: number; moon: V3; near: number; lit: number; goals: unknown[]; turned: number; zoomed: number; /** where the hand that shows it goes */ way?: [number, number]; /** …and where in the sky she belongs, if that is known */ to?: { t: number; at: V3 | null }; /** it is about her who waits there, and only as long as she does */ who?: number; /** what it is about lies at the back of the world: the words are about turning that, until this place can be seen */ turnTo?: V3; /** places the ring goes on to, one after the other, when the moon has come to it */ via?: V3[] }

export class Guide {
  /** seconds since anything went right */ stuck = 0; /** seconds a newcomer has had with the moon since first moving it */ private tried = 0;
  /** where the notch on the scale of distances goes while help is showing one */ mark: number | null = null;
  private help: Help | null = null; private thinking: Generator<void, Answer | null> | null = null; private thought = 0; /** answers given since the button was pressed, and how many of them in a row were only "wait" */ private steps = 0; private idles = 0;
  private prompt: Prompt | null = null; private plan: Planner | null = null; private of: World | null = null; private beat = 0; /** for how many beats an answer has been without its words */ private mute = 0; private a = 0; private last: unknown = null; private talking = false; private words = ''; private shown: string | null = null; private glanced: string | null = null; private moon0 = 0; private sung = true; private sought = 0; /** lamps that burned when the button was pressed */ private lit0 = 0; /** where everybody was when anything last changed, and when that was */ private stood: { at: V3[]; sig: string; t: number } | null = null; /** s that is still to be said that nothing helps here */ private sorry = 0; /** strength of the rings of the tide while the words speak of them */ private rings = 0; private open_ = { t: -9, yes: false }; /** since when he has been where the words want him */ private pooled = -1;
  constructor(private g: Game) {}
  reset() { this.end(); this.prompt = this.queue = null; this.shown = null; this.stuck = this.tried = 0; this.plan?.dispose(); this.plan = null; this.of = this.taught = null; this.deed = null; this.dark = 0; this.a = 0; this.sorry = this.rings = 0; this.pooled = -1; this.stood = this.none = this.want = this.before = this.asking = this.bid = null; this.nudged.clear(); this.empty.clear(); this.vain = ''; this.kept = {}; this.open_.t = -9; this.sought = this.g.dir.sought; this.talking = false; const r = this.g.r; r.ghost = null; r.ghostTarget = null; r.fx.pointing = false; r.fx.beckon = null; if (this.moon0) r.moonSize = this.moon0; else this.moon0 = r.moonSize; /* (the finale makes her small) */ }
  /** Something has gone right (k: only a little). */
  progress(k = Infinity) { this.stuck = Math.max(0, this.stuck - k); const h = this.help; if (k === Infinity && h) { if (this.done(h)) this.rest(); else if (h.state === 'up' && h.a.kind === 'moon') this.follow(h); } }
  /** She is saying something just now. */
  get speaking() { return this.talking; }
  /** The answer is on the stage. */
  get showing() { return !!this.thinking || this.sorry > 0 || (!!this.help && this.help.state !== 'wait'); }
  /** Somebody who has never finished a chapter, and wants to be told things. */
  private get green() { return this.g.settings.hints && !Object.keys(this.g.progress.done).length; }
  /** To be had when somebody waits for the sea, or nothing has gone right for a while, once no hand has stirred for some seconds and nobody is getting anywhere by herself: an offer of help while she walks says that something is wrong. A newcomer is first shown how the moon is moved, and then left alone with it for a moment. */
  get canAsk() { const g = this.g; return g.mode === 'play' && !g.finale?.running && !g.world.complete && (this.showing || (!(this.green && g.world.has('moved') && this.tried < 8) && g.world.idle > this.patience && !this.stirs() && (this.stuck > 20 || g.world.walkers.some((w) => (w.state === 'wait' && w.t > (this.green && !g.world.has('moved') ? 16 : 2)) || (!!w.vessel && !!w.goal))))); }
  private get patience() { const w = this.g.world; return w.has('moved') && w.walkers.some((x) => (x.state === 'wait' && w.has('event:swim')) || (!!x.goal && w.boats.some((b) => b.id === x.vessel && !b.afloat))) ? SUNK : LOST; }
  /** The ring that says "send her here" is round this place: a tap in it means just that, whatever else may lie under the finger. */
  get ring(): { to: string | V3; at: V3 } | null { const h = this.help; return h && h.state === 'up' && (h.a.kind === 'send' || h.a.kind === 'go') && h.a.to !== undefined && h.a.who === this.g.world.active ? { to: h.a.to, at: this.where(h.a) } : null; }

  /** What an answer that is still to be followed is about: the place shown for the moon, and the thing with the ring round it. The words keep off both. */
  get about(): { moon: V3 | null; at: V3 | null } | null { const h = this.help; return h && h.state !== 'wait' ? { moon: h.a.moon ?? null, at: this.where(h.a) ?? null } : null; }

  // ------------------------------------------------------------ the answer
  ask() { const g = this.g; if (g.mode !== 'play' || g.finale?.running || g.world.complete) return; const on = this.thinking; this.end(); this.steps = this.idles = this.since = 0; this.view = [g.dir.turned, g.dir.zoomed]; this.lit0 = g.world.litCount; this.stuck = Math.min(this.stuck, 21); this.sung = false; const N = this.none, m = g.world.moon; if (N && N.is === this.stood && angle(m.target, N.moon) < 0.05 && Math.abs(m.nearTarget - N.near) < 0.05) this.giveUp(); /* (nothing has changed since it was said) */ else if (on) this.thinking = on; else this.think(); }
  private think() { this.thinking = this.planner().answer(); this.thought = 0; }
  private planner() { const w = this.g.world; if (this.of !== w || !this.plan) { this.of = w; this.plan?.dispose(); this.plan = new Planner(w); } return this.plan; }
  /** `mine`: the player has turned to something else; what glints now glints for them. */
  private end(mine = false) { const g = this.g; if (this.help && !mine) { g.r.fx.beckon = null; g.r.fx.pointing = false; } this.help = null; this.thinking = null; this.mark = null; this.after = null; this.sorry = 0; this.mild = false; if (g.world) g.dir.present(g.world, null); this.hush(); }
  /** how much the world had been turned when the button was pressed */ private view: [number, number] = [0, 0];
  /** The player has taken the picture into their own hands since then. */
  private get turned() { const D = this.g.dir; return D.turned - this.view[0] > 0.12 || Math.abs(D.zoomed - this.view[1]) > 0.15; }
  /** What the answer was about is done. Whoever had to ask for it will most likely have to ask for the next thing too: so it comes by itself, once nobody stirs or speaks, unless they have meanwhile
   *  begun something of their own, or have been looking on for a good while. One press goes as far as the next lamp; then there is quiet, and the button is there again for whoever wants it. It never comes to anyone who has not asked. `again`: there was nothing to say just then. */
  private rest(again = 0) { const w = this.g.world, left = w.lamps.filter((l) => !l.lit), about = this.help ? str(this.help.a.to) ?? str(this.help.a.id) ?? '' : this.after?.about ?? '', on = !this.mild && !this.turned && this.since < GOES && !w.complete && w.litCount === this.lit0 && this.steps < ENOUGH && !(left.length === 1 && w.def.lamps.find((l) => l.id === left[0].id)?.last) /* (the one that has been saved for the end: nobody is hurried to that) */; this.end(); if (!on) this.stuck = Math.max(this.stuck, 15); if (on) this.after = { still: 0, again, moon: w.moon.target, near: w.moon.nearTarget, on: w.walkers.map(errand), sought: this.g.dir.sought, about }; }
  private carry(dt: number) {
    const A = this.after!, g = this.g, w = g.world, m = w.moon; if (w.complete || g.hands.steering || angle(m.target, A.moon) > 0.03 || Math.abs(m.nearTarget - A.near) > 0.02 || g.dir.sought !== A.sought || this.turned || w.walkers.some((x, i) => { const e = errand(x); return e !== '' && e !== A.on[i] && e !== A.about /* (that is where it was going to send somebody) */; })) { this.after = null; this.stuck = Math.max(this.stuck, 15); return; }
    if (this.talking || w.pending || this.stirs()) A.still = 0; else { this.since += dt; if ((A.still += dt) > (A.again ? 3 : 1.6)) { this.idles = A.again; this.think(); } else if (this.since > GOES) this.after = null; }
  }
  /** She is wanted over the world, and is not before it now, but beside it or behind it. (As it will be seen, if a picture is on its way.) */
  private onto(to: V3 | null | undefined): boolean {
    if (!to) return false; const g = this.g, w = g.world, e = g.cam.lay(g.dir['asked'] ?? g.cam).eye, D = Math.hypot(...e), r = Math.hypot(...moonAt(w).p), over = (n: V3) => { const v = n.map((x, i) => x * r - e[i]) as V3, d = Math.hypot(...v), b = dot(e, v) / d; return d * d < D * D - R * R && D * D - b * b < (0.96 * R) ** 2; }; return over(to) && !over(w.moon.dir);
  }
  private down(a: Answer) { return a.kind === 'moon' && !a.lead && this.onto(a.moon); }
  /** what was last done as the help had said it */ private deed: { t: number; moon: V3 } | null = null;
  /** Was it the help that asked for this, a lamp that went out or somebody wet? While what it says is being done, and for a while after, as long as the moon is left there. (The plate does not hold it against the player.) */
  asked(id: string): boolean {
    const h = this.help, w = this.g.world, m = w.moon, D = this.deed; if (h?.a.kind === 'moon' && h.state !== 'wait' && h.tried && (h.a.price?.includes(id) || h.a.risk?.includes(id) || h.on > 0 || (!!h.a.moon && angle(m.dir, h.a.moon) < 0.8 * angle(h.from, h.a.moon)))) return true; return !!D && w.t >= D.t && w.t - D.t < 10 && angle(m.target, D.moon) < THERE * 1.5;
  }
  private hush() { if (this.words) { this.words = ''; this.show(this.prompt?.text ?? null); } }
  private give(a: Answer | null) {
    const g = this.g, w = g.world; if (!a) { if (this.idles < 3 && (this.stirs() || w.still < 4)) this.rest(this.idles + 1); else this.giveUp(); return; } this.after = null; const m = w.moon, dir = a.moon ?? m.dir, b = w.walkers[a.who]; if (a.kind === 'moon' && !b.flame && b.goal?.then && !b.vessel) a = { ...a, id: b.goal.target, at: b.goal.at }; /* (she is on her way for fire: it is that she needs the road for) */
    if (a.kind === 'watch' && this.steps && b.state !== 'wait' && this.idles < 3) { this.rest(this.idles + 1); return; } if (a.kind === 'watch' && (this.steps || this.idles > 2) && (b.state !== 'wait' || ++this.idles > 2)) { this.end(); return; } if (a.kind !== 'watch') this.idles = 0;
    // Round and round: a dozen answers followed, and all this while nobody has got anywhere, nothing burns that did not, no door has moved. Then it is only honest to say so.
    if (this.lost(45) && this.steps > 6) { this.giveUp(); return; }
    if (a.kind !== 'watch' && w.active !== a.who && !g.hands.dragging) g.selectWalker(b.id); // (whoever it is about is the one a tap sends)
    this.steps++; const h: Help = (this.help = { a, state: 'up', t: 0, idle: 0, tried: false, on: 0, still: 0, from: a.moon ? m.dir : dir, way: [...(a.via ?? []), dir], dir: m.dir, k: 0, dark: !!a.id && w.lamps.some((l) => l.id === a.id && !l.lit), errand: errand(b), set: false, short: false, worded: false, bound: w.walkers.map(errand), shut: a.kind === 'moon' && !a.lead && !this.free(a), look: 0.5, off: a.moon ? angle(m.dir, a.moon) : 0, wrong: false }); this.mark = a.near ?? null; if (a.kind !== 'moon') this.a = 0;
    if (a.kind === 'moon' && !a.lead && this.true(h)) { this.follow(h); return; } // she is there already: then it is the sea's turn
    this.words = say(w, a, this.down(a)); this.show(this.words); if (!this.sung) { this.sung = true; if (a.kind === 'moon') g.audio.ui('help', m.dir); else g.audio.ui('ghost', a.at); } g.r.fx.beckon = null; g.r.fx.beckon = a.id ?? null; // (the picture is composed when the words are on the page, in `step`: round them, and not under them)
  }
  /** Can she get there as things are? (Who rides or rows is only asked for something to float on: whether it takes her there is for the sea to show.) */
  private free(a: Answer): boolean { const w = this.g.world, to = a.to ?? a.id; return to !== undefined && !w.def.ice && this.planner().can(w.walkers[a.who], to); }
  /** The player has done something else than what is asked for. True: it is over with this answer. */
  private overtaken(h: Help, dt: number): boolean {
    const g = this.g, w = g.world, a = h.a, to = str(a.to) ?? str(a.id); for (let i = 0; i < w.walkers.length; i++) { const e = errand(w.walkers[i]); if (i === a.who || !e || e === h.bound[i]) continue; h.bound[i] = e; if (e !== to) { this.end(); return true; } h.a = { ...a, kind: 'go', who: i, to: e, id: e }; h.errand = e; this.follow(h); return true; } // (the other one has been sent there: then it is about her from here on)
    if (h.state !== 'up' || a.kind !== 'moon' || !h.tried || g.hands.steering) return false; const m = w.moon; if (h.shut && h.idle > 1 && angle(m.dir, m.target) < 0.02 && (h.look -= dt) <= 0) { h.look = 0.5; if (w.still > 1.5 && this.free(a)) { h.a = { ...a, moon: undefined, near: undefined }; this.follow(h); return true; } } // (another moon than the one that was shown, and the way is open)
    if (a.moon && h.idle > 0.8) { const off = angle(m.target, a.moon); if (off > h.off + 0.2) { if (h.wrong) { this.end(); return true; } h.wrong = h.short = true; h.off = off; h.from = m.dir; h.k = 0; } else if (off < h.off - 0.02) h.off = off; } // (the other way, once: that may be a slip; twice is a plan of their own)
    return false;
  }
  /** What she was sent for has been done: she stands there, or sits in it, or has turned it. (A light for her lantern, or dry ground to wait on, is only the first half of something.) */
  private got(h: Help): boolean { const a = h.a, b = this.g.world.walkers[a.who], to = a.to; if ((a.kind !== 'send' && a.kind !== 'go') || a.back || a.fire || to === undefined) return false; return typeof to === 'string' && this.g.world.sluices.some((s) => s.id === to) ? !b.goal && h.t > 1 : b.vessel === to || (!b.goal && !b.vessel && angle(b.pos, this.where(a)) * R < 1.3); }
  /** Nobody has got anywhere for so long, whatever was done. */
  private lost(secs = 20) { const w = this.g.world, at = [...w.walkers.map((x) => x.pos), ...w.boats.map((x) => x.at), ...w.whales.map((x) => x.at)], sig = w.lamps.map((l) => +l.lit).join('') + w.sluices.map((x) => +x.open).join('') + w.walkers.map((x) => x.vessel ?? '').join(), S = this.stood; if (!S || S.sig !== sig || S.at.some((p, i) => angle(p, at[i]) * R > 1.5)) this.stood = { at, sig, t: w.t }; return w.t - this.stood!.t > secs; }
  private none: { is: unknown; moon: V3; near: number } | null = null;
  private giveUp() { const m = this.g.world.moon; this.lost(); this.none = { is: this.stood, moon: m.target, near: m.nearTarget }; this.end(); this.sorry = 12; this.words = NO_WAY; this.show(NO_WAY); }
  /** Everything the answer is about, in one picture: the place for the moon where a hand can get at it, the moon, the thing with the ring round it, and her. `moon`: the player is looking for her. */
  private stage(moon = false) {
    const g = this.g, w = g.world, h = this.help; if (!h) return; const a = h.a, b = w.walkers[a.who], at = this.where(a), her: Part = { p: up(b.pos, R + 0.45 + b.alt), r: 0.9, k: 3 }, there: Part = { p: up(at, R + 0.45 + w.terrain.height(at)), r: 1, px: 27, k: a.kind === 'moon' && !(a.moon && angle(a.moon, at) > 2) ? 7 : 14 /* (nearly round the world from it: then the picture has to go back for the lamp, or "this lamp" is none that can be seen) */ }, two = angle(at, b.pos) * R > 0.6;
    if (a.kind !== 'moon') { g.dir.present(w, two ? [her, there] : [there]); return; }
    const now: Part = { ...moonAt(w, a.moon ? undefined : a.near), k: moon ? 14 : 5, hand: !a.moon || moon }, T: Part[] = [now]; // (she can be taken hold of on the far half of her sphere too, as long as she can be seen; the place she is to come to has to be on the near one)
    if (a.moon) { const M = moonAt(w, a.near ?? w.moon.near); T.push({ p: up(a.moon, Math.hypot(...M.p)), r: M.r, k: 30, hand: true }); } g.dir.present(w, two ? [...T, there, her] : [...T, { ...her, k: 7 }]);
  }
  private done(h: Help) { return h.dark && this.g.world.lamps.some((l) => l.id === h.a.id && l.lit); }
  /** The moon stands where she should, as the sky has it… */
  private true(h: Help) { const a = h.a, m = this.g.world.moon; return (!a.moon || angle(m.dir, a.moon) < THERE * 0.8) && this.far(h); }
  private far(h: Help) { return h.a.near === undefined || Math.abs(this.g.world.moon.nearTarget - h.a.near) < CLOSE; }
  /** …or as it looks: her disc lies on the ring, or the hand has sent her there and she is on her way. That is all a hand can do about it. */
  private seen(h: Help) {
    const g = this.g, w = g.world, a = h.a, c = g.cam, at = [g.r.disc(w, c), g.r.disc(w, c, w.moon.target)], off = (near: number) => { const G = g.r.disc(w, c, a.moon!, near); return Math.min(...at.map((M) => (G.w > 0.5 && M.w > 0.5 ? Math.hypot((G.x - M.x) * c.aspect, G.y - M.y) / Math.max(G.r, M.r) : 9))); };
    return !a.moon || angle(w.moon.dir, a.moon) < THERE * 0.6 || (h.tried && Math.min(off(a.near ?? w.moon.near), off(w.moon.near)) < (h.idle > 0.4 ? LET : ON));
  }
  /** It has been followed. From here she settles into her place by herself, and nothing more is said until it shows whether more is wanted. */
  private follow(h: Help) { const g = this.g, w = g.world; this.since = 0; if (h.a.moon && !h.a.lead) w.steer(h.a.moon); h.state = 'wait'; h.t = h.still = 0; h.errand = errand(w.walkers[h.a.who]); this.mark = null; this.deed = { t: w.t, moon: h.a.moon ?? w.moon.target }; g.r.fx.pointing = false; g.dir.present(w, null, h.tried && h.a.kind === 'moon'); this.hush(); }
  private step(dt: number) {
    const g = this.g, w = g.world, r = g.r, H = g.hands; if (this.thinking) { const t0 = performance.now(), most = this.thought > 1 ? 12 : this.thought > 0.4 ? 7 : 3; this.thought += dt; let s = this.thinking.next(); while (!s.done && performance.now() - t0 < most) s = this.thinking.next(); if (s.done) { this.thinking = null; this.give(s.value); } }
    if (this.after && !this.thinking) this.carry(dt); if (this.sorry > 0 && (this.sorry -= dt) <= 0) this.end(); const h = this.help; if (h && !h.set && h.state === 'up' && h.t > 0.07) { h.set = true; this.measure(); this.stage(); } if (h && h.set && !h.worded && h.state === 'up' && !g.dir['job']) { h.worded = true; if (h.a.kind === 'moon' && !h.tried) this.show((this.words = say(w, h.a, this.down(h.a)))); } /* (from where the picture is going to be taken she may be before the world, or no longer) */ const P = this.prompt, aim = !h && !this.words && P && P.seen > 0.3 && P.e.mark && /\bthe moon to the ring|\bto the ring on\b/.test(P.text) ? P : null, show = !!aim || (!!h && h.a.kind === 'moon' && h.state === 'up'); this.a = damp(this.a, show ? 1 : 0, show ? 4 : 3, dt); if (r.ghost && !show) { if (this.a < 0.02) r.ghost = null; else r.ghost.a = this.a; } r.ghostTarget = h && h.state === 'up' ? up(this.where(h.a), 1) : null; if (aim) r.ghost = { dir: aim.e.mark!, a: this.a, near: /, and closer\./.test(aim.text) ? w.moon.range[1] : w.moon.nearTarget }; /* (the ring of a prompt is the one of the help: there her disc belongs, not on the ground below it, and a hand that has her in it is taken at its word) */ if (!h) return;
    const a = h.a, m = w.moon, b = w.walkers[a.who], go = errand(b); h.t += dt; if (H.steering && a.kind === 'moon') h.tried = true; h.idle = H.steering || H.idle < 0.3 ? 0 : h.idle + dt; if (this.done(h)) { if (h.state !== 'up' || h.tried || go) this.since = 0; this.rest(); return; }
    // Sent elsewhere by the player, or another lamp looked for: this is not the question any more.
    if (go && go !== h.errand && go !== (str(a.to) ?? str(a.id)) && !(a.to && typeof a.to !== 'string' && b.goal && angle(b.goal.at, a.to) < 0.12)) { this.end(); return; }
    if (this.overtaken(h, dt)) return; if (h.state === 'wait') { this.wait(h, dt); return; }
    if (show) {
      if (a.lead) { const d = this.planner().shade(b); if (d) h.way = [d]; } // the shade goes ahead of her as she walks
      // It leaves her once, along a line of beads, and then waits at the place, breathing.
      const n = h.way.length, T = 1.1 + 0.5 * n; if (h.k < 1 && h.k + dt / T >= 1 && this.steps === 1) g.audio.ui('ghost', h.way[n - 1]); h.k = Math.min(1, h.k + dt / T); const s = smooth(0, 1, h.k) * n, i = Math.min(n - 1, Math.floor(s)), p = i ? h.way[i - 1] : h.from, to = slerp(p, h.way[i], s - i); h.dir = h.k < 1 ? norm(to) : angle(h.dir, h.way[n - 1]) > 1e-3 ? norm(slerp(h.dir, h.way[n - 1], 1 - Math.exp(-3 * dt))) : h.dir;
      r.ghost = { dir: h.dir, a: this.a * (a.moon ? 1 : 0.9), near: a.near ?? m.near };
    }
    // Done as told: she has set out for it, or sits in it already (whoever stands beside the boat is aboard before anybody has seen her go). An errand from before is no answer to this.
    if (a.kind !== 'moon') { if (a.kind === 'watch' ? h.t > 5 : ((go && (go !== h.errand || go === str(a.to))) || (!!b.vessel && b.vessel === a.to)) && h.t > 0.3) { if (a.kind === 'watch') this.next(); else this.follow(h); return; } }
    else if (a.lead) { if (!b.goal) { this.follow(h); return; } }
    else if (this.seen(h)) {
      h.on += dt; if (H.steering) { if (h.state === 'up' && h.on > 0.6 && this.far(h)) { h.state = 'held'; g.r.fx.pointing = false; this.hush(); g.audio.ui('hit', m.dir); } } // in the ring, and the hand is still on her
      else if (this.far(h)) { this.follow(h); return; } else if (a.moon) { w.steer(a.moon); h.a = { ...a, moon: undefined }; h.way = [a.moon]; h.k = 1; this.words = say(w, h.a, this.down(h.a)); this.show(this.words); this.stage(); return; } // there, but not yet as near or as far as she should be
    } else {
      h.on = 0; if (h.state === 'held') { h.state = 'up'; this.words = say(w, a, this.down(a)); this.show(this.words); }
      // Let go of on the way, and not there yet: said once, and the beads run from where she is now.
      if (h.tried && a.moon && !H.steering && h.idle > 1.2 && !h.short && angle(m.dir, m.target) < 0.02) { h.short = true; h.from = m.dir; h.k = 0; this.words = '조금만 더: 고리까지.'; this.show(this.words); } else if (H.steering) h.short = false;
    }
    if (h.idle > HOLD || h.t > 90) this.end();
  }
  /** The sea needs its time, and so does she. When neither stirs any more, there is something else to be done. */
  private wait(h: Help, dt: number) {
    const w = this.g.world, b = w.walkers[h.a.who], busy = this.stirs(); if (this.thinking) return;
    if (this.got(h)) { this.end(); this.stuck = Math.max(this.stuck, 15); return; } h.still = busy ? 0 : h.still + dt; if (this.turned && !busy) { this.end(); return; } if (h.still > (h.a.kind === 'moon' ? (b.goal ? 4 : 1) : 1.4) || h.t > 45) this.next();
  }
  /** The moon, or anybody below, is still on the way. */
  private stirs() { const m = this.g.world.moon; return angle(m.dir, m.target) > 0.02 || Math.abs(m.near - m.nearTarget) > 0.03 || this.under(); }
  /** Somebody walks, rows or rides. */
  private under() { const w = this.g.world; return w.walkers.some((x) => STIRS.has(x.state) || (!!x.goal && [...w.boats, ...w.whales].some((v) => (v.id === x.vessel || v.id === x.goal!.target) && Math.abs(v.v) > 0.3))); }
  private next() { if (this.thinking) return; /* (an answer that takes longer than a frame is not begun anew in every one of them) */ if (this.steps > 40 || this.mild) this.end(); else this.think(); }
  private where(a: Answer): V3 { return (a.id && this.g.world.entityAt(a.id)) || a.at; }

  // ------------------------------------------------------------ prompts
  /** one answer has been seen to: the next is on its way */ private after: { still: number; again: number; moon: V3; near: number; on: string[]; sought: number; about: string } | null = null; /** s of idleness since help was asked for, or was last followed */ private since = 0;
  private queue: Prompt | null = null;
  /** A chapter's own prompt. One that has been obeyed before it is given is not given. */
  tell(e: GameEvent & { type: 'hint' }) {
    const g = this.g, w = g.world; if (!g.settings.hints || w.complete) return; /* the last lamp is lit: there is nothing left to teach */ const until = e.until ?? 'seconds:9';
    if (until.split('|').some((u) => !/^(moved|called|near|lamp|boarded|zoomed|turned|seconds:.*)$/.test(u) && w.has(u))) return;
    if (/^tap a lamp/i.test(e.text) && w.walkers.length === 1 && (w.walkers[0].goal || w.litCount > w.def.lamps.filter((l) => l.lit).length)) return; // (she has been sent already: whoever did that does not have to be told how)
    if (this.prompt && this.prompt.e.text !== e.text && this.green && /^seconds/.test(until) && !/^seconds/.test(this.prompt.until)) return; // for somebody who has never done any of it a reminder of everything does not push out the one thing that has still to be tried
    this.put({ e, text: e.text, until, seen: 0, late: 0, moon: w.moon.target, near: w.moon.nearTarget, lit: w.litCount, goals: w.walkers.map((x) => x.goal), turned: g.dir.turned, zoomed: g.dir.zoomed });
  }
  /** One thing at a time, and time to read it; and nothing that is not so just now. What is asked for counts as done from the moment it was first to be said. */
  private put(p: Prompt) { p.text = this.wording(p); if ((this.prompt && this.prompt.seen < READ && this.prompt.text !== p.text) || this.moot(p)) { this.queue = p; return; } this.prompt = p; const g = this.g, w = g.world, one = /^(?:the gate is shut\. |first )?send (\w+) (?!and\b)/i.exec(p.text), i = one ? w.walkers.findIndex((x) => x.id === one[1].toLowerCase()) : -1; if (i >= 0 && w.active !== i && !g.hands.dragging && !this.showing) g.selectWalker(w.walkers[i].id); /* (named in it: then a tap has to send her, and not the other one) */ if (!this.words) this.show(p.text); }
  /** Two were to be sent, and one of them is there: then it is about the other. */
  private wording(p: Prompt): string {
    let t = p.e.text; { const far = this.behind(p); p.turnTo = far?.at; if (far) return `{세상을 끌어 돌리세요|세상을 끌어 돌리세요|Q와 E로 세상을 돌리세요|오른쪽 스틱으로 세상을 돌리세요}. ${far.what} 화면 가운데로 더 올 때까지.`; } const w = this.g.world, m = w.moon, near = m.range[1], scale = near - m.range[0] > 0.01, thing = /\bcloser\b/i.test(t) && scale && !p.first ? this.over(p) : null; if (thing) { // two things are asked for in one breath, the place and the distance: whichever has been done is not asked for again
      const ring = /\bdashed\b/i.test(t); if (m.nearTarget > near - 0.08) { /* (the Korean already asks for both in one breath) */ } else if (!ring && angle(m.dir, thing) < THERE * 1.3 && angle(m.target, thing) < THERE * 1.3) return `조금 더 가까이. ${SCALE}`; }
    const over = /\b(bring|drag) the moon (closer, )?(right |high )?over\b/i; if (over.test(t) && this.onto(this.over(p))) { /* (the Korean says it as it stands) */ } // (whoever has her in the sky beside the world, and drags her there above the thing, has her over nothing)
    const f = w.def.finish, q = /^send (?:ebba and flora|them both) (to .*)\.$/i.exec(t); if (!q || !f || w.walkers.length < 2) return t; const L = w.walkers.filter((x) => angle(x.pos, f.at) * R >= (f.r ?? 0.8) && !this.sent(x)); return L.length === 1 ? `${koName(L[0].id)}도 함께 보내세요.` : t; }
  /** What the words want the moon over lies behind the world as it is seen, or so far round that a hand could only bring her near it: nobody can do as they are told before the world has been turned. (Once that has been said, a little further than it need be: or the words would change with every breath of the picture.) */
  private behind(p: Prompt): { at: V3; what: string } | null {
    const g = this.g, w = g.world, t = p.e.text, past = /\bon past the lamp\b/i.test(t), a = w.walkers[w.active]; if (p.first || p.who !== undefined || w.sun?.scorch || !(past || /^lead him in at the gate/i.test(t) || (/\b(the moon|bring him)\b/i.test(t) && /\b(over (?!the open sea|her road)|to the (jetty|gate)|outside the gate|back to him)\b/i.test(t)))) return null; if (g.hands.dragging) return p.turnTo ? { at: p.turnTo, what: this.named(t) } : null;
    const at = past ? w.lamps.find((l) => l.id === a.goal?.target)?.at : /\bto him\b/i.test(t) ? w.whales[0]?.at : this.over(p); if (!at) return null; const c = g.cam, to = g.dir['asked'], e = to ? c.lay(to).eye : c.eye, D = Math.hypot(...e), M = w.moonR, rim = w.whales.length ? 52 * DEG /* (she hangs so far before the world that, drawn over a lamp near its edge, she is still a good way short of it: he stops there, and past the lamp is only sky) */ : Math.max(48 * DEG, 1.397 - Math.asin(Math.min(1, (0.985 * M) / D))) /* (where she comes to the edge of what can be seen of her sphere) */, s = c.see(scale(at, R + 0.3));
    return angle(at, norm(e)) > rim - (p.turnTo ? 0.12 : 0) || (!to && !!p.turnTo && Math.max(Math.abs(s[0]), Math.abs(s[1])) > 0.95) ? { at, what: this.named(t) } : null;
  }
  private named(t: string) { if (/\bto him\b/i.test(t)) return '고래가'; if (/\bover her\b/i.test(t)) return '그녀가'; const m = /\b(?:the|this) (?:jetty|gate|(?:\w+ )?lamp|whale|boat|raft|closed flower|bowl|harbour|Rock)\b/i.exec(t); if (!m) return '고리가'; const K: Record<string, string> = { jetty: '부두', gate: '성문', whale: '고래', boat: '배', raft: '뗏목', 'closed flower': '닫힌 꽃', bowl: '그릇', harbour: '항구', rock: '바위섬' }; const base = K[m[0].replace(/^(the|this)\s+/i, '').toLowerCase()] ?? '등불'; return base + josa(base, '이', '가'); }
  /** She has been told to go to where they are all to come together: by the place, or by the lamp that stands there. */
  private sent(x: Walker) { const g = x.goal?.then ?? x.goal, f = this.g.world.def.finish; return !!g && !!f && (g.target === 'finish' || angle(g.at, f.at) * R < 1); }
  /** What the words want her over. */
  private over(p: Prompt): V3 | null {
    const w = this.g.world, t = /\bover (.*)$/i.exec(p.e.text)?.[1] ?? '', a = w.walkers[w.active], near = (L: { at: V3 }[]) => L.reduce<{ at: V3 } | null>((q, x) => (!q || angle(x.at, a.pos) < angle(q.at, a.pos) ? x : q), null)?.at ?? null, all = p.e.text;
    return p.e.mark ?? (/^her\b/i.test(t) ? a.pos : /^the whale/i.test(t) ? near(w.whales) : /\bboat\b/i.test(all) ? near(w.boats.filter((b) => !b.afloat)) : /flower/i.test(t) ? near(w.blooms.filter((b) => !b.solid).map((b) => ({ at: b.mid }))) : /\braft\b/i.test(all) ? near(w.rafts.map((r) => ({ at: w.entityAt(r.id)! }))) : w.lamps.find((l) => p.until.split(/[|:]/).includes(l.id))?.at ?? null);
  }
  /** The way to where the one the player is with has been sent, or to the lamp the words are about, lies open. Looked at twice a second. */
  private opened(p: Prompt): boolean {
    const w = this.g.world, O = this.open_; if (Math.abs(w.t - O.t) < 0.5) return O.yes; O.t = w.t; const a = w.walkers[w.active], g = a.goal, can = (x: Walker, at: V3) => !x.vessel && !!at && w.canWalk(x, at), L = p.until.split('|').filter((u) => u.startsWith('lamp:')).map((u) => w.lamps.find((l) => l.id === u.slice(5) && !l.lit)).find((l) => !!l), free = (l: World['lamps'][number]) => w.floorAt(l.cell) <= l.ground + Math.min(l.h, 0.5) && w.wetAt(l.cell) <= l.h, aim = g && w.lamps.find((l) => l.id === g.target);
    return (O.yes = g ? (!aim || free(aim)) && can(a, g.at) : !!L && free(L) && w.walkers.some((x) => can(x, L.at)));
  }
  /** Is there nothing in it any more, as things stand? The words themselves say what they are about. */
  private moot(p: Prompt): boolean {
    const w = this.g.world, t = p.text, a = w.walkers[w.active], to = a.goal?.then?.target ?? a.goal?.target, moon = /\b(the moon|dashed (ring|line))\b/i.test(t) && /^(drag|bring|pull|send|take|now|move|the sea has)/i.test(t), bound = (L: { id: string }[]) => L.some((x) => x.id === to || x.id === a.goal?.target || x.id === a.vessel);
    if (/^(the boat is aground|he is aground)/i.test(t)) return /^he/i.test(t) ? w.whales.every((x) => !x.stranded) : w.boats.every((x) => x.afloat);
    { const m = w.moon, end = /^send the moon further away/i.test(t) ? m.range[0] : /^(bring|pull) the moon closer\./i.test(t) ? m.range[1] : NaN; if (Math.abs(m.nearTarget - end) < 0.08 || (/^send the moon further away\. so near/i.test(t) && m.nearTarget < 0.93)) return true; } // (she stands there already)
    if (p.who !== undefined) return w.walkers[p.who].state !== 'wait' && !w.lacks(w.walkers[p.who]); if (p.first) return p.seen ? p.seen > 4 && w.walkers.every((x) => x.flame || !!x.vessel) : p.late > 25; if (/^lead him in/i.test(t)) return !a.vessel; // (nobody leads him anywhere while she stands on the shore)
    if (/^(when her lantern is out|the sea put a lantern out)/i.test(t)) return w.walkers.every((x) => x.flame);
    if (/^flora needs a light/i.test(t)) return !!w.walkers.find((x) => x.id === 'flora')?.flame;
    if (/^tap the boat/i.test(t)) return !!a.goal || bound(w.boats); // (sent anywhere across the water, she takes it by herself)
    if (/^tap the whale/i.test(t)) return bound(w.whales);
    if (/\beach of them to the wheel/i.test(t) && (w.lamps.some((l) => !l.lit && !w.def.lamps.find((d) => d.id === l.id)?.last) || w.def.sluices?.some((s, i) => s.court && w.sluices[i].open) /* (then it is only one of them) */)) return true; // (the sea has had one of their lamps since. Not the one at the table: that is dark, of course, and as long as it counted here none of this was ever shown)
    if (/^now drag the moon a long way/i.test(t) && w.whales.length) { const L = w.lamps.find((l) => p.until.split(/[|:]/).includes(l.id)); if (!L || !w.whales.some((h) => angle(h.at, L.at) * R < 3)) this.pooled = -1; else if (this.pooled < 0) this.pooled = w.t; if (this.pooled < 0 || w.t - this.pooled < 1 || (L && angle(w.moon.target, L.at) > 60 * DEG)) return true; } // (not before he is right inside: any sooner and he is shut out)
    if (/\bhe comes in at the gate\b/i.test(t)) { const L = w.lamps.find((l) => p.until.split(/[|:]/).includes(l.id)); return !!L && w.whales.some((h) => angle(h.at, L.at) * R < 2.2); }
    if (/\bin front of the sun\b/i.test(t) && (a.state === 'walk' || !w.lamps.some((l) => !l.lit && angle(l.at, a.pos) * R < 3))) return true; // (she has first to stand where it counts)
    if (/^tap (a|the) lamp/i.test(t)) return (/in the boat/i.test(t) && !a.vessel) || (w.walkers.length === 1 && bound(w.lamps));
    if (/^shut the gate|\bgate has to be shut\b|\bto shut the gate\b|\bthe gate is open\b/i.test(t)) return w.sluices.every((s) => !s.open); // (turned a second time it would stand open again)
    { const q = /^(?:the gate is shut\. )?send (\w+) to (?:the other wheel|the wheel (?:on|inside) the wall|shut the gate)/i.exec(t); if (q && w.walkers.some((x) => x.id === q[1].toLowerCase() && x.state !== 'wait' && w.sluices.some((s) => s.id === x.goal?.target))) return true; } // (she is on her way to it, or it has been turned: `until` only knows whether it ever was, and for a word that comes again that is not enough)
    if (/^send \w+ to the other wheel/i.test(t)) return !!w.def.sluices?.every((s, i) => !s.court || w.sluices[i].open);
    if (/^the (gate is shut|sea stands against the gate)\b/i.test(t) && w.sluices.length === 1) return w.sluices[0].open;
    if (/^tap the wheel/i.test(t)) return a.state === 'crank' || bound(w.sluices);
    if (/^send .* to the table/i.test(t) && w.lamps.some((l) => !l.lit && !w.def.lamps.find((d) => d.id === l.id)?.last)) return true; // (one that has gone out comes first)
    if (/^send .* to the (top|table)/i.test(t) && w.def.finish && w.walkers.length > 1 && w.walkers.every((x) => this.sent(x) || angle(x.pos, w.def.finish!.at) * R < (w.def.finish!.r ?? 0.8))) return true; // (they are both on their way: whatever keeps them now, it is not that)
    // What the moon should do for somebody's road, while she is walking on it.
    if (/^(drag|bring|pull|send|now drag) the moon/i.test(t) && /\b(road|cross)\b/i.test(t) && a.state === 'walk' && a.t > 0.8 && !!a.goal) return true;
    // …or has dried it, or when there is nobody left who waits for it.
    if (moon && !w.sun?.scorch && !w.walkers.some((x) => x.vessel) && (/\broad\b/i.test(t) || /\blamp:/.test(p.until)) && (this.opened(p) || (/\baway from the road\b/i.test(t) && !w.walkers.some((x) => x.state === 'wait')))) return true;
    if (/\bbring him\b/i.test(t) && /\bcliff\b/i.test(t)) return !!a.vessel || (a.state === 'walk' && bound(w.whales)); // (she has found a way to him)
    return false;
  }
  private show(t: string | null) { if (t === this.shown) return; this.shown = t; this.g.ui.hint(t); this.g.r.fx.pointing = !!t && /\blamps?\b/i.test(t); }
  private obeyed(p: Prompt, u: string): boolean {
    const g = this.g, w = g.world, H = g.hands; switch (u.split(':')[0]) {
      case 'seconds': return p.seen > +u.slice(8);
      case 'moved': { if (/\baground\b/i.test(p.e.text)) return false; /* (until there is water under it, wherever the moon has been put) */ const q = angle(w.moon.target, p.moon); return H.idle < 0.3 && (q > 0.14 || (q > 0.05 && w.walkers.some((x) => x.state === 'walk' && !!x.goal))); } // (a small move that has opened the road is all that was asked)
      case 'there': { if (!p.e.mark || angle(w.moon.target, p.e.mark) > THERE * 0.8) return false; if (!p.via?.length) return !g.hands.dragging; p.e.mark = p.via.shift()!; p.seen = Math.min(p.seen, 4); return false; } // (to the ring; and it may lead on from there)
      case 'near': return u === 'near' ? Math.abs(w.moon.nearTarget - p.near) > 0.05 : w.has(u);
      case 'called': return w.walkers.some((x, i) => !!x.goal && x.goal !== p.goals[i]);
      case 'lamp': return u === 'lamp' ? w.litCount > p.lit : w.has(u);
      case 'boarded': return w.walkers.some((x) => !!x.vessel);
      case 'turned': return g.dir.turned > p.turned + 0.3; case 'zoomed': return Math.abs(g.dir.zoomed - p.zoomed) > 0.12;
      default: return w.has(u);
    }
  }
  /** Shown to those who have not yet finished a chapter, while they are being asked to drag her and have not: which way a hand would take her, CSS px. To where it dries the road of whoever is waiting, and where there is room. */
  lead(): [number, number] | null {
    const g = this.g, w = g.world, p = this.prompt; const boat = p && /^the boat is aground/i.test(p.text) ? w.boats.find((b) => !b.afloat) : undefined, onto = p && /\bdown onto the world\b/i.test(p.text) ? this.over(p) : null; if (!p || p.seen < 0.7 || this.words || this.talking || g.hands.dragging || (!boat && !onto && (!/^drag the moon/i.test(p.text) || (!p.until.split('|').includes('moved') && w.has('moved')) || !this.green))) { if (p) p.way = undefined; return null; }
    const W = g.canvas.clientWidth || innerWidth, H = g.canvas.clientHeight || innerHeight, d = g.r.disc(w, g.cam), x = ((d.x + 1) * W) / 2, y = ((1 - d.y) * H) / 2, r = (d.r * H) / 2; if (d.w <= 0.5 || (!d.front && d.over > 0.5) || x < 0 || y < 0 || x > W || y > H) return null;
    // Where she belongs is known, over the boat or between somebody and the noon sun: then straight there, or as far as the hand goes.
    const a0 = w.walkers[w.active], T = boat ? boat.at : onto ? onto : w.sun?.scorch && a0.goal ? ((p.to && w.t - p.to.t < 0.5) || (p.to = { t: w.t, at: this.planner().shade(a0) }), p.to.at) : null, q = T && g.r.disc(w, g.cam, T); if (q && q.w > 0.5) { const s = boat && q.front ? g.cam.see(scale(boat.at, R + boat.alt + 0.2)) : [q.x, q.y] /* (high over the boat she stands a good way beside it in the picture: the hand ends on the boat itself, and that floats it as well) */, X = ((s[0] + 1) * W) / 2 - x, Y = ((1 - s[1]) * H) / 2 - y, l = Math.hypot(X, Y); if (l < 24) return null; const k = onto && q.front && Math.max(Math.abs(q.x), Math.abs(q.y)) < 0.9 ? 1 /* (all the way down, or it would let go of her in the sky) */ : Math.min(1, Math.min(200, Math.min(W, H) * 0.42) / l); return [X * k, Y * k]; }
    if (!p.way) { const a = w.walkers[w.active], h = Camera.on(g.cam.lay(g.cam), scale(a.pos, R + a.alt)), u = [x - ((h[0] + 1) * W) / 2, y - ((1 - h[1]) * H) / 2], l = Math.hypot(...u) || 1, far = Math.min(170, Math.max(90, Math.min(W, H) * 0.3)), mid = a.goal && norm(slerp(a.pos, a.goal.at, 0.5)), L = lens(g.cam, W, H), dry = mid ? P2(dot(w.moon.dir, mid)) : 0; let best = -99;
      for (const F of mid ? [far, far * 0.6] : [far]) for (let i = 0; i < 16; i++) { const c = Math.cos(i * TAU / 16), s = Math.sin(i * TAU / 16), X = x + c * F, Y = y + s * F, out = Math.max(0, r - X, X - W + r, r * 0.8 + 30 - Y, Y - H * 0.8 + r * 0.8), v = (mid ? 8 * (dry - P2(dot(spot(L, w.moonR, X, Y, false).n, mid))) /* (to where it lets the sea fall lowest, half way along her road) */ : (c * u[0] + s * u[1]) / l) + 0.3 * Math.abs(c) - 0.4 * smooth(100, 30, Math.min(X, W - X, Y, H * 0.8 - Y)) /* (with room round it, so that it can be seen to have got somewhere) */ - out / 14; if (v > best) { best = v; p.way = [c * F, s * F]; } } }
    return p.way ?? null;
  }
  /** The one thing a prompt is about, that is to glint while it is up: the wheel, the boat. (Lamps have a mark of their own.) */
  private meant(p: Prompt): string | null {
    const w = this.g.world, a = w.walkers[w.active].pos, near = (L: { id: string; at: V3 }[]) => L.reduce<{ id: string; at: V3 } | null>((q, x) => (!q || angle(x.at, a) < angle(q.at, a) ? x : q), null)?.id ?? null, named = (L: { id: string; at: V3 }[]) => L.find((x) => p.until.split(/[|:]/).includes(x.id))?.id ?? near(L);
    if (p.first) { const b = w.walkers.find((x) => !x.flame && !x.vessel); return (b?.goal?.then ? str(b.goal.target) : b && w['nearestFire'](b)?.id) ?? null; } // (the fire she wants)
    return /\bwheel\b/i.test(p.text) ? named(w.sluices) : /^tap the boat|^the boat is aground/i.test(p.text) ? named(w.boats.filter((b) => !b.rider || /aground/.test(p.text))) : /^tap the whale/i.test(p.text) ? named(w.whales) : null;
  }
  /** the chapter in which one of the two in firsts.ts has been said: enough for one chapter */ private taught: World | null = null; private dark = 0;
  /** (four times a second) */
  private teach() {
    const g = this.g, w = g.world, T = (g.progress.told ??= []), on = g.settings.hints, told = (f: First) => { if (!T.includes(f)) { T.push(f); store(g['save']); } }; for (const f of heard(w, on)) told(f);
    if (this.prompt?.first && this.prompt.seen > 2.5) { told(this.prompt.first); this.taught = w; } if (!on || w.complete || this.taught === w || this.prompt?.first || this.queue?.first || this.help) return;
    const q = first(w, T); if (!q) { this.dark = 0; return; } if ((this.dark += 0.25) < 1) return; /* (when she has shaken the water off) */ const e: Prompt['e'] = { type: 'hint', text: q.text, until: 'seconds:8' }; this.put({ e, first: q.id, past: q.late, text: e.text, until: 'seconds:8', seen: 0, late: 0, moon: w.moon.target, near: w.moon.nearTarget, lit: w.litCount, goals: w.walkers.map((x) => x.goal), turned: g.dir.turned, zoomed: g.dir.zoomed });
  }
  private look = 0; /** what the sign over somebody has been asking for, how long, and how near to it the tide has come where she waits */ private want: { who: number; goal: unknown; kind: Want; t: number; best: number; /** the furthest the moon has stood meanwhile */ near: number; last: number } | null = null; /** …the last time, if a wave has come in between */ private before: Guide['want'] = null; private nudged = new Set<string>(); /** where she went when somebody had just been told to send her */ private bid: unknown = null; /** which way it is, being worked out */ private asking: { run: Generator<void, Way>; W: NonNullable<Guide['want']>; said: string[]; /** where the moon stood when it was asked */ moon: V3; /** for one of two people: the place has to suit both */ two?: boolean; /** it is the whole help that was asked, and not only for a tide */ onward?: boolean } | null = null;
  /** Somebody has been waiting for lower water, or for higher, and the player has not found which way that is: said once, in words, with no ring and no ghost. Only when the chapter has nothing to say itself. (four times a second) */
  private nudge() {
    const g = this.g, w = g.world, m = w.moon; if (!g.settings.hints || w.complete || w.pending || this.showing || this.help || this.after) { this.want = this.asking = null; return; }
    { const now = w.litCount + w.sluices.map((s) => +s.open).join(); if (now !== this.lately) { this.lately = now; this.long = 0; } if (w.walkers.length > 1 && w.walkers.some((x, k) => (x.state === 'wait' || !!w.lacks(x)) && !!g.r.fx.asks(k))) this.long += 0.25; if (this.prompt || this.words) this.long = Math.min(this.long, 24); }
    const mine = w.walkers[w.active], other = w.walkers.findIndex((x, k) => x !== mine && (x.state === 'wait' || !!w.lacks(x)) && !!g.r.fx.asks(k)), i = (mine.state === 'wait' || w.lacks(mine)) && (other < 0 || (!!g.r.fx.asks(w.active) && this.vain !== this.told(mine))) ? w.active : other, b = w.walkers[i], kind = b && g.r.fx.asks(i) /* (which of the signs it is, as far as the height of the water goes) */; if (!b?.goal || !kind) { if (this.want && (this.want.t -= 1) < 0) this.want = null; return; } // (a swell takes the sign away for a moment)
    const tide = this.tide(b.pos, m.dir, m.near), good = kind === 'down' ? -tide : tide, same = (q: Guide['want'] | undefined) => (q && q.who === i && q.goal === b.goal && q.kind === kind ? q : null), old = w.walkers.length > 1 ? same(this.kept[i + kind]) : null /* (it is looked at the one and at the other by turns) */, W = same(this.want) ?? (this.want = old && w.t - old.last < 8 ? old : { who: i, goal: b.goal, kind, t: i !== w.active && this.vain === this.told(mine) ? DULL - 4 : 0, best: good, near: this.before && this.before.who === i && this.before.kind === kind && w.t - this.before.last < 25 ? Math.min(this.before.near, m.nearTarget) : m.nearTarget, last: w.t }); this.before = this.kept[i + kind] = W; W.last = w.t; if (!g.hands.dragging) W.t += 0.25; if (good > W.best + 0.08) { W.best = good; W.t = Math.min(W.t, 3); } W.near = Math.min(W.near, m.nearTarget);
    if (this.prompt || this.words) W.t = Math.min(W.t, DULL - 6); /* (what the chapter has just said has its time to work) */ if (this.prompt || this.queue || this.words || this.talking || g.hands.dragging || this.asking) return; if (w.walkers.length > 1 && this.long > 20 && w.still > 1.5 && !w.walkers.some((x) => w.first(x)) /* (that is said first) */ && w.walkers.every((x, k) => !((x.state === 'wait' || w.lacks(x)) && g.r.fx.asks(k)) || w.t - (this.empty.get(this.told(x)) ?? -99) < 60)) { this.long = 12; this.asking = { run: this.found(this.planner().answer()), W, said: [], moon: m.target, onward: true }; return; } /** the scale has been pulled near, and that has made it worse */ const worse = m.nearTarget > W.near + 0.12 && good < -0.1 && (kind === 'up' || kind === 'down') && W.t > 1 && w.still > 1, id = b.id + errand(b) + kind + (w.walkers.length > 1 ? b.pos.map((x) => Math.round(x * 3)).join() : '') /* (a long road may take two tides) */; if (!worse && (W.t < (b.goal === this.bid ? BID : this.long > 30 ? 5 : DULL) || w.still < 2)) return; if (this.long > 40) this.nudged.delete(id); /* (she may not have read it) */ if (this.nudged.has(worse ? 'near' : id)) return; const said = [id, ...(worse ? ['near'] : [])];
    const V = [...w.boats, ...w.whales].find((x) => x.id === b.vessel); if (V) { if (w.lacks(b) === 'lift' && ('freed' in V ? V.stranded : !V.afloat)) { const way = this.pull(V.at, false), over = way.length > 0 && angle(way[way.length - 1], V.at) < THERE; this.advise({ a: { kind: 'moon', who: i, at: V.at, id: V.id, ...(angle(m.dir, V.at) < THERE && m.range[1] > m.nearTarget + 0.1 ? { near: m.range[1] } : { moon: V.at }) }, by: over ? 'over' : null }, W, said, 'freed' in V ? 'him' : 'the boat'); } else W.t = 0; return; } // (it lies dry: that is no matter of roads)
    const to = b.goal.target ?? b.goal.at, two = w.walkers.length > 1 && !worse; this.asking = { run: two ? this.found(this.planner().spare(i, to, (at) => this.clear(at), kind === 'up', undefined, (at) => this.across(at))) : this.which(i, to, kind), W, said, moon: m.target, two };
  }
  private *found(run: Generator<void, Answer | null>): Generator<void, Way> { return { a: yield* run, by: null };
  }
  /** s somebody has waited, first the one and then the other, since anything was won: then it need not first stand still for so long */ private long = 0; private lately = ''; private kept: Record<string, Guide['want']> = {};
  /** Can that place on the globe be seen just now? */
  private sees(at: V3) { const q = this.g.r.disc(this.g.world, this.g.cam, at); return q.w > 0.5 && (!!q.front || q.over < 0.5) && Math.max(Math.abs(q.x), Math.abs(q.y)) < 1; }
  /** …and with nothing printed over it, neither now nor when the words are up? */
  private clear(at: V3) { const g = this.g, q = g.r.disc(g.world, g.cam, at), wide = g.canvas.clientWidth > g.canvas.clientHeight; return this.sees(at) && Math.abs(q.x) < 0.9 && q.y < 0.9 && q.y > (wide ? -0.42 : -0.66) && !g.dir.taken.some((b) => q.x > b[0] && q.x < b[1] && q.y > b[2] && q.y < b[3]); }
  /** Where a hand takes the moon through that brings her there straight across the window: over the world she is before it, whatever has gone before (drag.ts). */
  private across(at: V3): V3[] {
    const g = this.g, w = g.world, W = g.canvas.clientWidth || innerWidth, H = g.canvas.clientHeight || innerHeight, L = lens(g.cam, W, H), [a, b] = [w.moon.target, at].map((v) => g.r.disc(w, g.cam, v)); if (a.w < 0.5 || b.w < 0.5) return [0.2, 0.35, 0.5, 0.65, 0.8].map((k) => norm(slerp(w.moon.dir, at, k))); let far = beyond(L, w.moonR, w.moon.target);
    return [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((k) => { const x = ((a.x + (b.x - a.x) * k + 1) * W) / 2, y = ((1 - a.y - (b.y - a.y) * k) * H) / 2; if (onWorld(L, R, x, y)) far = false; return spot(L, w.moonR, x, y, far).n; });
  }
  /** How far the moon alone lifts the sea there. */
  private tide(at: V3, moon: V3, near: number) { return (near < 0.5 ? 0.45 + 1.1 * near : 1 + 1.5 * (near - 0.5)) * P2(dot(at, moon)); }
  /** what no moon alone could do anything for: then the other one is spoken of, if she waits, too */ private vain = '';
  private told(b: Walker) { const w = this.g.world; return b.id + errand(b) + w.litCount + w.sluices.map((s) => +s.open).join(); }
  /** …and when the last search found nothing for whom */ private empty = new Map<string, number>();
  /** The sea alone can do nothing for either of them, wherever I stand: then it is told what the help would show first, if it were asked. */
  private onward(a: Answer | null, W: NonNullable<Guide['want']>, moved: boolean) {
    const w = this.g.world, m = w.moon; if (!a || a.kind === 'watch' || a.price || a.back /* (that is only the first half of a plan) */ || this.prompt || this.words || (a.kind === 'moon' && (!a.moon || moved || (a.near !== undefined && a.near < m.nearTarget - CLOSE)))) return;
    const text = a.kind !== 'moon' ? say(w, a) : say(w, a).replace(/달을 이리로 가져오세요(, 그리고 더 가까이)?\./, (_m, near = '') => (a.via ? '달을 고리로, 그다음 그 너머로 끌어가세요.' : `달을 ${this.sees(a.moon!) ? '고리로' : '돌려 반대편 고리로'} 끌어가세요${near}.`)), until = a.kind === 'moon' ? 'there|seconds:20' : 'called|seconds:14', via = a.kind === 'moon' && a.via ? [...a.via.slice(1), a.moon!] : undefined;
    this.long = 0; this.put({ e: { type: 'hint', text, until, mark: a.kind === 'moon' ? a.via?.[0] ?? a.moon : typeof a.to === 'string' ? undefined : a.at }, text, until, seen: 0, late: 0, moon: m.target, near: m.nearTarget, lit: w.litCount, goals: w.walkers.map((x) => x.goal), turned: this.g.dir.turned, zoomed: this.g.dir.zoomed, who: W.who /* (it stands as long as she waits) */, via });
  }
  /** Where there are two. */
  private both(a: Answer | null, W: NonNullable<Guide['want']>, said: string[]) {
    const w = this.g.world, m = w.moon, b = w.walkers[W.who]; W.t = 0; if (!a || a.kind === 'watch' || a.price) { this.vain = this.told(b); W.t = DULL - 3; if (!a) this.empty.set(this.vain, w.t); } if (!a || !(a.kind === 'moon' || a.back) || b.goal !== W.goal || this.prompt || this.words) return; const her = koName(b.id), now = angle(m.dir, b.pos) / DEG, then = a.moon ? angle(a.moon, b.pos) / DEG : now, near = a.near !== undefined && a.near > m.nearTarget + 0.1, down = W.kind === 'down', still = down ? '조금 더 낮게. ' : W.kind === 'ice' ? '여기는 아직 바다가 열려 있어요. ' : '조금 더 높게. ';
    // (the place that was found has to be the way the words say, and to bring what they promise)
    const way = then > now + 8 ? (then > 125 && !down && W.kind !== 'ice' ? `달을 돌려 ${her} 반대편으로 옮기세요.` : now > 40 ? `달을 ${her}에게서 더 멀리 끌어가세요.` : `달을 ${her}에게서 멀리 끌어가세요.`) : then < now - 8 ? (then < 20 ? `달을 ${her} 바로 위로 끌어가세요.` : `달을 ${her} 쪽으로 다시 끌어가세요.`) : near ? SCALE : a.near !== undefined && a.near < m.nearTarget - 0.1 ? '달을 더 멀리 보내세요.' : '', name = (i: string) => koName(i);
    // Where there are two, a direction is not enough: on the way she might come to stand over the other one, or over a lamp. The place gets a ring; or it is said what stands against it.
    const put = (text: string, until: string, mark?: V3, via?: V3[]) => { for (const x of said) if (!via && !a.back) this.nudged.add(x); this.long = 0; this.put({ e: { type: 'hint', text, until, mark }, text, until, seen: 0, late: 0, moon: m.target, near: m.nearTarget, lit: w.litCount, goals: w.walkers.map((x) => x.goal), turned: this.g.dir.turned, zoomed: this.g.dir.zoomed, who: W.who, via }); };
    if (a.back) { const o = name(w.walkers[a.who].id); if (a.who !== W.who) put(`${her}의 길을 열려면 ${o}가 서 있는 곳에서 바다가 올라와야 해요. 먼저 ${o}를 이리로 보내세요.`, 'called|seconds:14', a.at); return; }
    if (a.price) { const L = w.lamps.filter((l) => a.price!.includes(l.id)), F = w.walkers.find((x, i) => i !== W.who && a.price!.includes(x.id)), what = L.length > 1 ? '등불 둘' : L.length ? ko(lampName(w, L[0].id) ?? '등불 하나') : ''; if (what || F) put(`${her}의 길을 여는 조수는 ${what ? `${what}${josa(what, '을', '를')} 꺼뜨릴` : `${koName(F!.id)}에게 닿을`} 거예요.`, 'called|seconds:9'); return; }
    const low = down ? '낮은' : '높은', scale = !a.moon ? way : ''; if (W.kind !== 'ice' && (scale || (a.moon && angle(m.dir, a.moon) > 0.14))) { put(`물을 ${low} 곳에 두어야 해요. ` + (scale || (a.via ? '달을 고리로, 그다음 그 너머로 끌어가세요.' : `달을 ${this.sees(a.moon!) ? '고리로' : '돌려 반대편 고리로'} 끌어가세요${near ? ', 그리고 더 가까이' : ''}.`)) + (a.risk ? ` ${koName(a.risk[0])}가 가는 길에 젖을 수 있어요.` : ''), scale ? 'near|seconds:14' : 'there|seconds:20', a.via?.[0] ?? a.moon, a.via && a.moon && [...a.via.slice(1), a.moon]); return; }
    if (!way || (a.moon && way !== SCALE && W.kind !== 'ice' && (this.tide(b.pos, a.moon, a.near ?? m.nearTarget) - this.tide(b.pos, m.dir, m.nearTarget)) * (down ? -1 : 1) < 0.05)) return;
    this.long = 0; for (const x of said) this.nudged.add(x); const text = still + way; this.put({ e: { type: 'hint', text, until: 'moved|near|seconds:14' }, text, until: 'moved|near|seconds:14', seen: 0, late: 0, moon: m.target, near: m.nearTarget, lit: w.litCount, goals: w.walkers.map((x) => x.goal), turned: this.g.dir.turned, zoomed: this.g.dir.zoomed, who: W.who });
  }
  /** Where the moon comes to under a hand that takes her toward this place on the screen, or away from it, step after step, as far as there is room. Nothing, if it cannot be seen. */
  private pull(at: V3, off: boolean): V3[] {
    const g = this.g, w = g.world, W = g.canvas.clientWidth || innerWidth, H = g.canvas.clientHeight || innerHeight, S = Math.min(W, H), L = lens(g.cam, W, H), M = w.moonR, p = place(L, scale(w.moon.dir, M)), h = place(L, scale(at, R + 0.3)), out: V3[] = [], room = (x: number, y: number) => x > 12 && y > 12 && x < W - 12 && y < H - 12;
    if (dot(at, L.eye) < R || !room(h[0], h[1]) || p[2] < 1) return out; let x = p[0], y = p[1], n = w.moon.dir; const l = Math.hypot(h[0] - x, h[1] - y) || 1, u = (((h[0] - x) / l) * (off ? -1 : 1)) * PACE * S, v = (((h[1] - y) / l) * (off ? -1 : 1)) * PACE * S, T: Trip = { back: beyond(L, M, n), in: 0, over: 0 };
    for (let k = 1; k <= 60 && (off || k * PACE * S <= l + 0.5 * PACE * S); k++) { pulled(L, T, x, y, u, v); x += u; y += v; if (off && (!room(x, y) || spot(L, M, x, y, T.back).over > 40)) break; n = hold(L, M, R, T, n, x, y); out.push(n); }
    if (off) { const c = place(L, [0, 0, 0]), C = g.cam.lay(g.cam), ax = norm(cross(C.dir, add(scale(C.right, x - c[0]), scale(C.top, c[1] - y)))); let e = C.dir; for (let k = 0; k < 10 && dot(at, e) > 0.3; k++) { e = rotate(e, ax, 0.07); n = rotate(n, ax, 0.07); out.push(n); } } /* (held against the edge of the window, or past her outline, she goes on, and the world turns under her) */ return out;
  }
  /** Which way out there is, and how to say it so that it is true for a hand on the picture as it lies. On the sphere the moon may have to come nearer to the girl, and on the screen that is the other way about, because she hangs behind the world. So both pulls are tried,
   *  toward the girl and away from her: one of them is named if it opens her road, or brings the water most of the way it has to go, and leaves it like that when the hand is as far as it can go (it is mostly there before the sea is, and before she has begun to walk), and drowns nothing on the way there. Else no direction is worth giving, and the place itself is shown. */
  private *which(i: number, to: string | V3, kind: Want): Generator<void, Way> {
    const P = this.planner(), a = yield* P.opens(i, to); if (a?.kind !== 'moon' || !a.moon) return { a, by: null }; const w = this.g.world, m = w.moon, at = w.walkers[i].pos, up = kind === 'down' ? -1 : 1, now = up * this.tide(at, m.dir, m.nearTarget), need = 0.6 * (up * this.tide(at, a.moon, a.near ?? m.nearTarget) - now), sea = kind !== 'ice' && need > 0.03;
    if (sea && a.near !== undefined && a.near > m.nearTarget + 0.1 && up * this.tide(at, m.dir, a.near) - now > need) return { a, by: 'near' }; if (sea && a.near !== undefined && a.near < m.nearTarget - 0.1 && up * this.tide(at, m.dir, a.near) - now > need) return { a: { ...a, moon: undefined }, by: null }; /* (it is the distance alone that stands in her way) */ let by: Way['by'] = null, best = 0;
    for (const off of [true, false]) {
      const way = this.pull(at, off), S = way.length ? yield* P.along(i, to, way) : []; let from = S.length, open = false; for (let k = 0; k < S.length; k++) { const more = sea ? up * this.tide(at, way[k], m.nearTarget) - now : 0; if ((!S[k] && k > 2) || more < -0.06) { from = S.length; break; } if (S[k] === 2) open = true; if (S[k] === 2 || (S[k] && sea && more > need)) from = Math.min(from, k); else from = S.length; }
      const v = from < S.length ? (open ? 2 : 1) + 1 / (1 + from) : 0; if (v > best) { best = v; by = off ? 'off' : from > 0.7 * S.length ? 'over' : 'to'; }
    } return { a, by };
  }
  private advise({ a, by }: Way, W: NonNullable<Guide['want']>, said: string[], it?: string) {
    const w = this.g.world, m = w.moon, b = w.walkers[W.who], worse = said.includes('near'); W.t = 0; if (worse) W.near = m.nearTarget; /* (not again before a while has gone by) */ if (!a || a.kind !== 'moon' || b.goal !== W.goal || this.prompt || this.words) return; const two = w.walkers.length > 1, her = it ?? (two ? koName(b.id) : '그녀'), down = W.kind === 'down', still = worse ? '가까울수록 만조는 더 높아지고 간조는 더 낮아져요.' : W.kind === 'ice' ? '여기는 아직 바다가 열려 있어요.' : b.goal === this.bid ? `먼저 이곳의 바다가 ${down ? '내려가야' : '올라와야'} 해요.` : down ? '조금 더 낮게.' : '조금 더 높게.';
    // (it has to bring what it promises)
    if (a.moon && !worse && W.kind !== 'ice' && (this.tide(b.pos, a.moon, a.near ?? m.nearTarget) - this.tide(b.pos, m.dir, m.nearTarget)) * (down ? -1 : 1) < 0.05) return; for (const x of said) this.nudged.add(x);
    const way = by === 'over' ? `달을 ${her} 바로 위로 끌어가세요.` : by === 'to' ? `달을 ${her} 쪽으로 끌어가세요.` : by === 'near' ? SCALE : by === 'off' ? (angle(m.dir, b.pos) > 40 * DEG ? `달을 ${her}에게서 더 멀리 끌어가세요.` : `달을 ${her}에게서 멀리 끌어가세요.`) : a.moon ? '' : a.near! > m.nearTarget ? SCALE : '달을 더 멀리 보내세요.'; if (!way) { this.offer(a, still); return; } // (nothing to drag her toward, or away from)
    const text = `${still} ${way}`; this.long = 0; this.put({ e: { type: 'hint', text, until: 'moved|near|seconds:14' }, text, until: 'moved|near|seconds:14', seen: 0, late: 0, moon: m.target, near: m.nearTarget, lit: w.litCount, goals: w.walkers.map((x) => x.goal), turned: this.g.dir.turned, zoomed: this.g.dir.zoomed, who: W.who });
  }
  /** nobody has asked for this answer: it is one, and goes no further */ private mild = false;
  /** Shown to somebody who has not asked, as to one who has: the place, and what comes of it. */
  private offer(a: Answer, why: string) { const g = this.g; this.end(); this.steps = this.idles = this.since = 0; this.view = [g.dir.turned, g.dir.zoomed]; this.lit0 = g.world.litCount; this.sung = this.mild = true; this.give({ ...a, why, brief: true }); }
  private stepPrompt(dt: number) {
    const A = this.asking; if (A) { const t0 = performance.now(); let s = A.run.next(); while (!s.done && performance.now() - t0 < 4) s = A.run.next();
      if (s.done) {
        this.asking = null; const w = this.g.world, a = s.value.a, b = w.walkers[A.W.who], moved = angle(A.moon, w.moon.target) >= 0.1;
        if (A.onward) this.onward(a, A.W, moved); else if (!A.two && !moved) this.advise(s.value, A.W, A.said); else if (A.two && (!moved || !a) /* (no moon at all: then none from there, either) */) this.both(a, A.W, A.said);
        else if (A.two && a?.kind === 'moon' && a.moon && A.W === this.want && A.W.goal === b.goal) this.asking = { ...A, run: this.found(this.planner().spare(A.W.who, b.goal!.target ?? b.goal!.at, (at) => this.clear(at), A.W.kind === 'up', a.moon, (at) => this.across(at))), moon: w.moon.target };
        else A.W.t = Math.min(A.W.t, DULL - 3); /* (she has been moved meanwhile: the place is as good as it was, but the way there is another) */
      } }
    const Q = this.queue; if (Q && ((Q.late += dt) > 25 || Q.until.split('|').some((u) => !/^seconds/.test(u) && this.obeyed(Q, u)))) this.queue = null; // (done before it was said, or too long ago)
    const p = this.prompt; if (p) {
      if (p.first && !p.seen) { p.late += dt; if (p.past && p.text !== p.past && this.g.world.walkers.every((x) => x.flame || !!x.vessel)) { p.text = p.past; if (!this.words) this.show(p.text); } }
      if (!this.talking && !this.words) { // (the interface keeps it back while she speaks; that time does not count)
        if (!this.help && p.seen % (p.seen < 9 ? 3.4 : 5) < dt) { const id = this.meant(p); if (id) { this.g.r.fx.beckon = null; this.g.r.fx.beckon = id; } } p.seen += dt;
      }
      if (!p.first && p.who === undefined && (this.look -= dt) <= 0) { this.look = 0.3; const t = this.wording(p); if (t !== p.text) { p.text = t; p.seen = Math.min(p.seen, 12); p.way = undefined; if (!this.words) this.show(t); } } if (!this.help && !this.words) this.mark = !p.seen ? null : p.text.includes(SCALE) ? this.g.world.moon.range[1] : /(달을 더 멀리 보내세요|send the moon further away)/i.test(p.text) && this.g.world.moon.range[0] < this.g.world.moon.range[1] ? this.g.world.moon.range[0] : null; /* (what the words say about the scale is shown on it, and no sooner than they are) */
      if (/^tap the (wheel|boat)\b/i.test(p.text)) { const x = this.g.world.walkers[this.g.world.active].goal; if (x && x !== p.goals[this.g.world.active]) this.bid = x; }
      if (p.seen > 25 || this.moot(p) || p.until.split('|').some((u) => this.obeyed(p, u))) { this.prompt = null; if (!this.words) { this.show(null); if (!this.help) this.mark = null; } }
    }
    if (this.queue && !this.moot(this.queue) && (!this.prompt || this.prompt.seen >= READ)) { const q = this.queue; this.queue = this.prompt = null; this.put(q); }
  }

  private missed: Element | null = null;
  /** Told to tap a lamp, somebody has tapped what is none: the lighthouse, as like as not. Then the lamp answers. (four times a second) */
  private astray() { const p = this.prompt, q = p && !this.help && /^tap a lamp\b/i.test(p.text) ? document.querySelector('.miss') : null; if (!q || q === this.missed) return; this.missed = q; const id = this.planner().ahead(); if (id) { this.g.r.fx.beckon = null; this.g.r.fx.beckon = id; } }
  /** What is printed over the picture: where the scale of distances begins, and the box round the words. Read from the page itself, four times a second. */
  private measure() {
    const g = this.g, D = g.dir, W = g.canvas.clientWidth || innerWidth, H = g.canvas.clientHeight || innerHeight, box = (q: string) => { const e = document.querySelector(q), r = e?.getBoundingClientRect(); return r && r.width > 1 ? r : null; };
    let x = Infinity; for (const e of document.querySelectorAll('.hud.on .near:not([hidden]), .hud.on .near:not([hidden]) .lb')) { const r = e.getBoundingClientRect(); if (r.width > 1) x = Math.min(x, r.left); } D.scale = x < Infinity ? (2 * x) / W - 1 : 1;
    const all = (q: string[]) => q.map(box).filter((r) => !!r).map((r): Rect => [(2 * r.left) / W - 1, (2 * r.right) / W - 1, 1 - (2 * r.bottom) / H, 1 - (2 * r.top) / H]); D.words = all(['.voice .ln:not(.old)']); D.taken = [...D.words, ...all(['.hint.on', '.hud.on .lamps', '.hud.on .tools', '.hud.on .ask.say .tab', '.hud.on .who', '.hud.on .tell.on'])];
    // In a tall window an answer may find no place beside what she is saying, and waits for her to finish: the picture leaves it one, over her words, and it is offered again.
    const L = D.words[0]; this.mute = L && H > W && this.words && !box('.hint.on') ? this.mute + 1 : 0; if (this.mute) { const y = L[2] > 0 ? -0.93 : L[3] + 0.02; D.taken.push([-0.9, 0.9, y, y + 190 / H]); if (this.mute % 5 === 4) g.ui.hint(this.words); }
  }
  /** How much of the window the end plate covers; and from the moment the last lamp burns, how much it is going to: the last pictures are composed for it, and do not have to make room when it comes. (It is filled and laid out unseen by then, as large as the type and its words make it.) */
  private cover() {
    const g = this.g, w = g.world, c = g.ui.cover?.(); if ((c && c.left + c.right + c.top + c.bottom > 0) || !w?.complete || w.def.flora || g.mode !== 'play' || w.completeT < 0.6) return c;
    const s = document.querySelector('.done .slip')?.getBoundingClientRect(), wide = innerWidth > innerHeight; return !s || s.width < 2 || s.height < 60 ? c : { left: 0, top: 0, right: wide ? Math.min(0.5, (innerWidth - s.left) / innerWidth) : 0, bottom: wide ? 0 : Math.min(0.7, (innerHeight - s.top) / innerHeight) };
  }

  update(dt: number) {
    const g = this.g, D = g.dir, w = g.world; D.mode = g.mode; D.cover = this.cover() ?? D.cover; if (!w || dt <= 0) return; if (!this.under()) this.stuck += dt; /* (to watch her walk is not to be stuck) */ if (w.has('moved') && !g.hands.dragging) this.tried += dt;
    { const s = g['speech'] as Promise<void>; if (s !== this.last) { this.last = s; this.talking = true; void s.then(() => { if (this.last === s) this.talking = false; }); } D.talking = this.talking || w.pending; }
    if (D.glance !== this.glanced) { this.glanced = D.glance; if (D.glance && !this.help) g.r.fx.beckon = D.glance; }
    if (D.sought !== this.sought) { this.sought = D.sought; const h = this.help; if (D.what !== 'moon') { if (h && h.state === 'up' && h.a.id && w.entityAt(h.a.id) === D.what) this.stage(); else if (this.showing || h) this.end(true); } else if (h && h.state === 'up' && h.a.kind === 'moon') this.stage(true); }
    if ((this.beat -= dt) <= 0) { this.beat = 0.25; this.measure(); this.lost(); if (g.mode === 'play') { this.planner().follow(); D.aim = this.planner().ahead(); this.teach(); this.nudge(); this.astray(); } }
    if (g.mode === 'play' ? w.complete && (this.showing || this.help) : this.showing || this.help) this.end();
    if (w.complete && this.prompt && g.mode === 'play' && !g.finale) { this.prompt = this.queue = null; this.show(null); }
    // Whatever goes wrong in here, nothing may be left standing over the picture: least of all over an eclipse.
    try { this.step(dt); } catch (e) { this.end(); this.a = 0; g.r.ghost = null; g.r.ghostTarget = null; throw e; }
    this.stepPrompt(dt); { const f = w.def.finish, p = this.prompt; if (f && p && !this.help && !this.words && p.seen > 0.3 && /^send .* to the (top|table)/i.test(p.text)) g.r.ghostTarget = up(f.at, 1); if (p?.e.mark && !this.help && !this.words && p.seen > 0.3 && !/\bthe moon\b/.test(p.text)) g.r.ghostTarget = up(p.e.mark, 1); } // (the place they are to come to, ringed)
    // What the words speak of can be seen while they are up: the ring where the sea lies lowest.
    const say = !!this.shown && /\bdashed (ring|line)\b/i.test(this.shown) && !/\bwill show\b/i.test(this.shown) && g.settings.rings !== 'never' && g.mode === 'play'; this.rings = damp(this.rings, w.t < w.ring && g.settings.rings !== 'never' && g.mode === 'play' ? 1 : say ? 0.85 : 0, 2, dt); if (this.rings > 0.02) g.r.planet.pull = Math.max(g.r.planet.pull, this.rings);
  }
}
type Want = 'up' | 'down' | 'near' | 'ice';
/** `by`: which way a hand has to pull her on the screen: toward her who waits, right over her, or off from her; or nearer to the world, where she stands. */
interface Way { a: Answer | null; by: 'to' | 'over' | 'off' | 'near' | null }
const STIRS = new Set<Walker['state']>(['walk', 'light', 'crank', 'hop', 'flee', 'swim']);
/** Where somebody has been sent, whatever they turn aside for. */
const errand = (b: Walker) => { const g = b.goal?.then ?? b.goal; return g && !(b.vessel && g.target === b.vessel) ? g.target ?? g.at.map((x) => x.toFixed(2)).join() : ''; };
const up = (d: ArrayLike<number>, r: number): V3 => [d[0] * r, d[1] * r, d[2] * r];

/** (the scale of distances has its near end at the bottom) */ const SCALE = '{오른쪽 눈금을 가까이로 끌어내리세요.|오른쪽 눈금을 가까이로 끌어내리세요.|X를 눌러 달을 가까이 당기세요.|오른쪽 트리거를 눌러 달을 가까이 당기세요.}';
const NO_WAY = '여기서는 나아갈 길을 찾지 못하겠어요. 일시정지 메뉴에서 이 장을 다시 시작할 수 있어요.';
/** The answer in words, in the voice of the prompts. */
export function say(w: World, a: Answer, /** she is beside the world or behind it, and the place is before it */ down = false): string {
  const b = w.walkers[a.who], two = w.walkers.length > 1, nm = koName(b.id), her = two ? nm : '그녀', She = her,
    kind = (id?: string) => (!id ? '' : w.lamps.some((l) => l.id === id) ? 'lamp' : w.boats.some((x) => x.id === id) ? 'boat' : w.whales.some((x) => x.id === id) ? 'whale' : w.sluices.some((x) => x.id === id) ? 'wheel' : id === 'hearth' ? 'fire' : w.rafts.some((x) => x.id === id) ? 'raft' : ''),
    k = kind(a.id), to = kind(str(a.to)), old = w.lamps.some((l) => l.id === a.to && l.lit);
  const o = w.walkers.find((x) => x.id === a.to), who = o ? koName(o.id) : '', this_ = ko(lampName(w, a.kind === 'moon' ? a.id : str(a.to) ?? a.id) ?? '이 등불'),
    K = (x: string) => KN[x] ?? x, why = a.why ? a.why + ' ' : a.fire ? `${two ? `${nm}의` : '그녀의'} 손등불이 꺼졌어요. ` : '';
  if (a.back) return w.water.open[cellAt(b.pos)] === 0 ? `${her} 밑의 얼음이 곧 녹을 거예요. 먼저 ${her}를 이리로 보내세요.` : `${her}가 서 있는 곳의 바다가 곧 올라올 거예요. 먼저 ${her}를 이리로 보내세요.`;
  if (to === 'wheel' && !b.vessel && angle(b.pos, w.entityAt(str(a.to)!)!) * R < 1.1) return `${why}수레바퀴를 한 번 더 누르세요. ${She}가 돌릴 거예요.`; // (she stands at it)
  if (a.fire && (a.kind === 'send' || a.kind === 'go')) return `${why}먼저 ${her}를 ${to === 'fire' ? '화롯불로' : to === 'lamp' ? `${this_} 쪽으로 불을 얻으러` : who ? `${who}에게로` : '이리로'} 보내세요.`;
  if (a.kind === 'send' || a.kind === 'go') return why + (old ? `${her}를 이리로 보내세요${two ? ', 둘 다' : ''}.` : to === 'lamp' ? (a.kind === 'go' && !why ? `길이 열렸어요. ${her}를 ${this_} 쪽으로 보내세요.` : `${her}를 ${this_} 쪽으로 보내세요${w.def.lamps.some((l) => l.id === a.to && l.both) && w.walkers.some((x) => x !== b && (x.goal?.target === a.to || angle(x.pos, a.at) * R < 1.5)) ? ', 둘 다' : ''}.`) : a.to === 'finish' ? `${her}를 이리로 보내세요${two ? ', 둘 다' : ''}.` : to ? `먼저 ${her}를 ${K(to)} 쪽으로 보내세요.` : who ? `먼저 ${her}를 ${who}에게로 보내세요.` : `먼저 ${her}를 이리로 보내세요.`);
  if (a.kind === 'watch') return b.state === 'walk' || (!!b.vessel && [...w.boats, ...w.whales].some((x) => x.id === b.vessel && Math.abs(x.v) > 0.3)) ? `${She}는 가는 중이에요.` : '바다가 잠잠해지기를 잠깐 기다려요.';
  const cost = () => dear(w, a) + (a.risk ? ` ${a.risk.length > 1 ? '두 사람 다' : w.walkers.length < 2 || a.risk[0] === b.id ? '그녀가' : `${koName(a.risk[0])}가`} 가는 길에 젖을 수 있어요.` : '');
  // (얼음은 두 번에 나눠 말한다: 물을 올리는 일과, 얼리는 일)
  if (w.def.ice && a.moon && !a.raft && a.near === undefined) { const far = (angle(a.moon, a.at) * 180) / Math.PI; return why + (far < (w.def.ice.thaw ?? 66) - 4 || angle(a.moon, b.pos) < 0.5 ? `${down ? '먼저 달을 세상 위로 끌어내려' : '먼저 달을 이리로 가져와'}${far < 25 ? ` ${k === 'lamp' ? this_ : '그곳'} 위로` : down ? ', 여기로' : ''}. 얼음이 녹고 바다가 올라와요.` : `달을 저리로, 여기까지 데려가세요.${a.brief ? '' : ' 바다가 그 자리에서 얼고, 그러면 그녀가 그 위로 건널 수 있어요.'}`) + cost(); }
  const m = w.moon, far = a.near !== undefined && Math.abs(a.near - m.nearTarget) > CLOSE ? (a.near < m.nearTarget ? -1 : 1) : 0,
    put = a.lead ? '달을 이리로 가져오세요.' : a.moon && angle(a.moon, m.dir) > 0.05 ? (far < 0 && !down ? '달을 이리로 옮기고, 더 멀리 보내세요.' : `${down ? `달을 세상 위로 끌어내려 ${angle(a.moon, a.at) < 0.24 && /lamp|boat|whale/.test(k) ? `${k === 'lamp' ? this_ : `그 ${K(k)}`} 위로` : '여기로'}` : '달을 이리로 가져오세요'}${far ? (far < 0 ? ', 그리고 더 멀리' : ', 그리고 더 가까이') : ''}.`) : far ? (far < 0 ? '달을 더 멀리 보내세요.' : '달을 더 가까이 당기세요.') : '달을 이리로 가져오세요.';
  const then = a.lead ? '그러면 그녀가 그 그늘을 따라 걸어갈 수 있어요.' : a.part ? '그러면 그녀가 길의 일부만큼은 갈 수 있어요.' : a.raft ? '그러면 그녀가 뗏목에서 내릴 수 있어요.' : b.vessel ? (k === 'boat' ? '그러면 배가 뜰 거예요.' : k === 'whale' || w.whales.some((x) => x.id === b.vessel) ? (w.whales.some((x) => x.id === a.id && x.stranded) ? '그러면 고래가 헤엄칠 수 있어요.' : '고래가 그걸 따라와요.') : k === 'lamp' ? `그러면 배가 ${this_}까지 갈 수 있어요.` : '그러면 배가 이리로 올 수 있어요.') : k === 'boat' ? '그러면 배가 뜰 거예요.' : k === 'whale' ? (w.whales.some((x) => x.id === a.id && !x.stranded) ? (a.moon && angle(a.moon, b.pos) < 0.5 ? `고래가 ${her}에게로 들어와요.` : '고래가 그걸 따라와요.') : '그러면 고래가 헤엄칠 수 있어요.') : !b.flame && (b.goal?.then || a.fire) && (k === 'lamp' || k === 'fire') ? (w.lamps.some((l) => l.id === a.id && l.lit) ? `그러면 ${this_}에서 불을 얻을 수 있어요.` : '그러면 불을 얻으러 돌아갈 수 있어요.') : k === 'lamp' ? `그러면 ${this_}까지 건너갈 수 있어요.` : k === 'raft' ? '그러면 뗏목에 올라설 수 있어요.' : k === 'wheel' && (b.goal || angle(b.pos, a.at) * R > 1.1 /* (else she has turned it) */) ? '그러면 수레바퀴를 돌릴 수 있어요.' : k && k !== 'wheel' ? `그러면 ${K(k)}까지 갈 수 있어요.` : '그러면 계속 나아갈 수 있어요.';
  return why + put + (a.brief ? '' : ' ' + then) + cost();
}
/** What it will cost, in the same breath: whoever has been told that a lamp will go out has put it out with open eyes. */
const dear = (w: World, a: Answer): string => {
  const P = a.price ?? [], L = w.lamps.filter((l) => P.includes(l.id)), F = w.walkers.filter((x) => P.includes(x.id)), one = w.walkers.length < 2; if (!P.length) return '';
  const lamp = L.length === 1 ? ko(lampName(w, L[0].id) ?? '등불 하나') : L.length === 2 ? '등불 둘' : L.length ? '등불 몇' : '';
  const out = L.length ? `${lamp}${josa(lamp, '이', '가')} 꺼질 거예요.${F.length ? '' : ` ${one ? '그녀가' : '두 사람이'} 나중에 다시 밝힐 수 있어요.`}` : '';
  const wet = F.length ? `${F.length > 1 ? '두 사람 다' : `${koName(F[0].id)}도`} 길에서 젖을 수 있어요.` : '';
  return [out, wet].filter(Boolean).join(' ');
};
const str = (x: string | V3 | undefined) => (typeof x === 'string' ? x : undefined);
