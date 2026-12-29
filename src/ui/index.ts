// The interface. DOM over a canvas the shell owns: nothing here takes a pointer event unless it lands on a control.
//
// Keys: while a panel is open every key it understands is consumed on `window` in the capture phase (preventDefault + stopImmediatePropagation), so real
// keys and the shell's synthetic gamepad keys behave alike: arrows move, Enter/Space choose, Escape goes back. `busy()` stays true for ~140 ms after
// a panel closes, so the key that closed it is not also a move in the game. In play the interface leaves the keyboard alone unless Tab has put the focus on a control.
import type { LevelDef } from '../sim/types.ts';
import type { Host, HudState, Ui } from '../game/api.ts';
import { Almanac, ageAt } from './almanac.ts';
import { ControlsPanel } from './controls.ts';
import { Clock, Nav, cap, esc, h, took, typo, words, yearLine, type Ctx, type Panel, type Wait } from './core.ts';
import { Ending } from './ending.ts';
import { SEAL, figure, moon, phaseOf } from './glyphs.ts';
import { Hud } from './hud.ts';
import { Plates } from './plate.ts';
import { paperTile, trim } from './print.ts';
import { SettingsPanel } from './settings.ts';
import { css } from './style.ts';
import { PAPER, pale, tones } from './tones.ts';
import type { Device } from './verbs.ts';
import { Voice } from './voice.ts';
import { ko } from './ko.ts';
import { Wordmark } from './wordmark.ts';

const markOn = (box: HTMLElement, mark: HTMLElement) => (e: HTMLElement) => { box.querySelectorAll('.now').forEach((x) => x.classList.remove('now')); e.classList.add('now'); mark.style.transform = `translate(${e.offsetLeft}px,${(e.offsetTop + e.offsetHeight / 2 - mark.offsetHeight * 0.54).toFixed(1)}px)`; };

export function createUi(): Ui {
  let c: Ctx, host: Host, root: HTMLElement, voice: Voice, hud: Hud, plates: Plates, almanac: Almanac, settings: SettingsPanel, controls: ControlsPanel, ending: Ending, word: Wordmark, /** what touched the interface last, and whether a pointer has been seen at all */ hand: Device = 'mouse', pointed = false, def: LevelDef | null = null, free = false;
  const clock = new Clock(), nav = new Nav(() => host), still = matchMedia('(prefers-reduced-motion: reduce)');
  let title: Panel, titleMenu: HTMLElement, titleMark: HTMLElement, pauseP: Panel, pauseMenu: HTMLElement, pauseMark: HTMLElement, doneP: Panel, wordOn = false;

  const look = () => { root.dataset.text = host.settings.text; root.classList.toggle('calm', host.settings.motion === 'calm' || still.matches); requestAnimationFrame(() => { layWord(); const p = nav.top; if (p?.cur) p.mark?.(p.cur); }); };
  const held = () => { const on = nav.stack.length > 0 && !ending.running && nav.top !== doneP; root.classList.toggle('done-open', nav.top === doneP); clock.held = on; root.classList.toggle('held', on); root.classList.toggle('menu-open', on); };
  const open = (p: Panel, quiet = false) => { if (!quiet) host.sound('open'); nav.open(p); held(); }, close = (p?: Panel) => { nav.close(p); held(); };
  const button = (label: string, act: () => void, cls = '', snd: 'press' | 'back' | null = 'press') => { const b = h('button', cls, `<span>${label}</span>`, { 'data-f': '' }); b.onclick = () => { if (snd) host.sound(snd); act(); }; return b; };
  /** The word stands at the same height whatever the menu has in it: the room is measured for three entries, and what a finished game adds hangs below. */
  const hang = () => { const bs = [...titleMenu.querySelectorAll('button')], st = titleMenu.style, many = bs.length > 3; st.marginBottom = ''; titleMenu.classList.remove('many'); if (!many) return; const mid = bs.slice(1, -2); for (const b of mid) b.hidden = true; const three = titleMenu.offsetHeight; for (const b of mid) b.hidden = false; titleMenu.classList.add('many'); const below = parseFloat(getComputedStyle(titleMenu.parentElement!).bottom); st.marginBottom = Math.max(three - titleMenu.offsetHeight, innerHeight > innerWidth ? 8 - below : -1e3) + 'px'; }; // (never out of the window: rather than that, the word gives way)
  const layWord = () => { if (!wordOn) return; hang(); const e = title.el.querySelector<HTMLElement>('.entry')!, w = e.clientWidth, left = e.getBoundingClientRect().left; word.layout(w, left, Math.max(30, Math.min(innerWidth - left - w, w * 0.34))); const r = word.el.getBoundingClientRect(); free_ = innerHeight > innerWidth ? { left: 0, right: innerWidth, top: 0, bottom: r.top + word.head } : { left: r.right, right: innerWidth, top: 0, bottom: innerHeight }; };
  const note = h('p', 'note tab', '', { 'aria-hidden': 'true' }); let noteT: Wait | null = null; let free_: { left: number; right: number; top: number; bottom: number } | null = null; /* what the word leaves of the window: measured with it, not sixty times a second */
  const age = () => ageAt(def ? def.n - 1 : lastPlayed()), openSettings = () => { settings.age(age()); open(settings); }, openControls = () => { controls.age(age()); open(controls); };
  /** The chapter somebody was in most recently. When the story has been told to its end the shell starts counting again from nought, and that end is where they were. */
  const lastPlayed = () => { const p = host.progress, n = host.levels.length - 1; return p.finished && !p.last ? n : Math.min(Math.max(0, p.last | 0), n); };
  /** Take the colours of this chapter for everything that is printed over it. */
  const enter = (d: LevelDef | null) => { def = d; dark = false; const t = d ? tones(d.palette) : {}; for (const k of ['--key', '--say', '--say-w', '--sea', '--sea-w', '--foam', '--deep']) t[k] ? root.style.setProperty(k, t[k]) : root.style.removeProperty(k); if (d) root.dataset.tone = pale(d.palette) ? 'day' : 'night'; else delete root.dataset.tone; };
  /** At noon the light can go: while she stands before the sun, words are printed in paper-white on the violet of her shadow. (The renderer draws the dusk over the same few degrees.) */
  let dark = false; const dusk = () => { const w = host.world, s = w?.sun, on = !!s?.scorch && !!def && w!.moon.dir[0] * s.dir[0] + w!.moon.dir[1] * s.dir[1] + w!.moon.dir[2] * s.dir[2] > Math.cos(((dark ? 4.8 : 4.1) * Math.PI) / 180); if (on === dark) return; dark = on; if (!on) { if (def) enter(def); return; } const t = tones(def!.palette); root.dataset.tone = 'night'; root.style.setProperty('--say', PAPER); root.style.setProperty('--say-w', t['--deep']); };
  const openChapters = (at: number, wander = false) => { almanac.fill(Math.min(at, host.progress.unlocked), wander); almanac.settle(); open(almanac); };
  const leavePanels = () => { nav.clear(); clock.held = false; root.classList.remove('held', 'menu-open', 'done-open'); if (wordOn) { wordOn = false; window.setTimeout(() => { if (!wordOn) word.stop(); }, 700); } };

  function fillTitle() {
    const p = host.progress, L = host.levels, done = p.done ?? {}, any = p.unlocked > 0 || Object.keys(done).length > 0, last = lastPlayed(), at = p.finished ? last : (() => { let i = last; while (i < p.unlocked && done[L[i]?.id]) i++; return i; })() /* (the first one from there that has not been finished) */, go = (i: number) => { title.el.inert = true; host.begin(i); }; // one press, one chapter: the menu goes dead until it has been answered
    titleMenu.replaceChildren(titleMark); titleMark.innerHTML = figure(ageAt(any && !(p.finished && !p.last) ? at : 0)); title.el.inert = false; // when the story is over she is seven again
    if (!any) titleMenu.append(button('시작', () => go(0))); else if (!p.finished || p.last > 0) titleMenu.append(button(`계속<i>${esc(typo(ko(L[at].title)))}</i>`, () => go(at)));
    if (p.finished) titleMenu.append(button('거닐기', () => openChapters(at, true), p.last > 0 ? 'minor' : '', null)); titleMenu.append(button('장', () => openChapters(at), 'minor', null)); if (p.finished) titleMenu.append(button('처음부터', () => go(0), 'minor'));
    titleMenu.append(button('설정', openSettings, 'minor', null)); word.aloof = p.finished ? 210 : 0;
  }
  /** What the end plate says. It is set as soon as the last lamp burns, unseen, so that the closing words know what room it will leave them. */
  let setFor: LevelDef | null = null; const set = (d: LevelDef, isLast: boolean, r?: Host['progress']['done'][string]) => {
    setFor = d; const i = d.n - 1, leaf = doneP.el.querySelector<HTMLElement>('.leaf')!, nx = host.levels[i + 1], menu = h('nav', 'menu', '', { 'aria-label': '다음' });
    leaf.innerHTML = `${SEAL}${moon(phaseOf(i, host.levels.length || 13))}<h2 class="ti cn">${esc(typo(ko(d.title)))}</h2><p class="yr">${yearLine(ko(d.year))}</p>${r ? `<p class="nt">${took(d, r)}</p>` : ''}`;
    menu.append(button(isLast || !nx ? '계속' : `다음: <i>${esc(typo(ko(nx.title)))}</i>`, () => host.next(), 'big'), button('한 번 더', () => host.restart()), button('처음 화면으로', () => host.toTitle(), 'leave')); leaf.append(menu);
  };
  /** The last chapter ends without one, and so does wandering about. */
  const plate = () => { const w = host.world, d = w?.def; if (!w?.complete || !d || d.flora || free || wordOn) return null; if (setFor !== d) set(d, d.n >= host.levels.length, host.progress.done[d.id]); return doneP.el.querySelector('.slip')!.getBoundingClientRect(); };
  const ui: Ui = {
    mount(r, hst) {
      host = hst; root = h('div', 'pg'); const st = document.createElement('style'); st.textContent = css(); document.head.append(st); r.append(root); hand = matchMedia('(pointer:coarse)').matches ? 'touch' : 'mouse'; root.tabIndex = -1; root.style.outline = 'none';
      c = { root, host, clock, nav, calm: () => host.settings.motion === 'calm' || still.matches, device: () => ((host.device ?? 'mouse') !== 'mouse' ? host.device : hand === 'touch' || (!pointed && hand !== 'mouse') ? hand : 'mouse'), marks: () => hud.boxes(), words: () => voice.boxes(), plate }; nav.wire(root);
      root.append(note); hud = new Hud(c); voice = new Voice(c, (g) => hud.prompted(g));
      // title
      word = new Wordmark(clock, c.calm, { touchable: true }); const el = h('section', 'screen title night', '<div class="wash"></div>', { 'aria-label': 'Perigee' }), entry = h('div', 'entry'), h1 = h('h1', '', '<span class="vh">Perigee</span>'); h1.append(word.el); titleMenu = h('nav', 'menu', '', { 'aria-label': 'Title' }); titleMark = h('span', 'mark');
      entry.append(h1, h('p', 'def', '<i>n.</i> 달이 지구에 가장 가까워지는 점.'), titleMenu); el.append(entry); title = { el, first: () => titleMenu.querySelector('button'), mark: (e) => { if (titleMenu.contains(e)) markOn(titleMenu, titleMark)(e); } };
      // pause
      const pe = h('section', 'screen modal pause night', '<div class="wash"></div>', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused' }), body = h('div', 'body', '<h2 class="ti cn"></h2><p class="yr"></p>'); pauseMenu = h('nav', 'menu', '', { 'aria-label': 'Paused' }); pauseMark = h('span', 'mark'); body.append(pauseMenu); pe.append(body);
      pauseP = { el: pe, first: () => pauseMenu.querySelector('button'), back: () => host.resume(), key: (k) => { if (k !== 'p' && k !== 'P') return false; host.sound('back'); host.resume(); return true; }, mark: (e) => { markOn(pauseMenu, pauseMark)(e); if (!nav.pointing) e.scrollIntoView({ block: 'nearest' }); } };
      // end plate
      const de = h('section', 'screen done night', '<div class="wash"></div><div class="slip"><div class="leaf"></div></div>', { role: 'dialog', 'aria-label': 'Chapter finished' }); { const l = de.querySelector<HTMLElement>('.leaf')!; l.style.backgroundImage = paperTile(); trim(l, 31, 1.3); } doneP = { el: de, deaf: 1000, first: () => de.querySelector('.big'), mark: (e) => { de.querySelectorAll('.now').forEach((x) => x.classList.remove('now')); e.classList.add('now'); if (!nav.pointing) e.scrollIntoView({ block: 'nearest' }); } };
      almanac = new Almanac(c, () => close(almanac), () => window.setTimeout(leavePanels, 160)); settings = new SettingsPanel(c, () => { if (nav.stack.includes(title)) { fillTitle(); title.cur = titleMenu.querySelector<HTMLElement>('button:last-of-type'); } close(settings); }, look, openControls); controls = new ControlsPanel(c, () => close(controls), () => hand); ending = new Ending(c);
      plates = new Plates(c); root.append(el, pe, de, almanac.el, settings.el, controls.el, ending.el, plates.front); for (const s of root.querySelectorAll<HTMLElement>('.screen')) s.inert = true; hud.show(false);

      addEventListener('pointerdown', (e) => { hand = e.pointerType !== 'mouse' ? 'touch' : 'mouse'; pointed = true; }, { capture: true, passive: true });
      addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; hand = e.isTrusted ? 'keys' : 'pad'; let used = false; // a gamepad speaks to menus in keys of its own making
        if (plates.active) { if (!/^(Shift|Tab|F\d+)$/.test(e.key)) { plates.skip(); used = true; } } else if (nav.top) used = nav.key(e); else used = hud.key(e.key === ' ' ? 'Enter' : e.key);
        if (used) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });
      addEventListener('keyup', (e) => { if (e.key === ' ' && (nav.top || plates.active) && root.contains(document.activeElement)) e.preventDefault(); }, { capture: true }); // Firefox clicks on keyup
      for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, () => { const s = pauseMenu.querySelector('.full span'); if (s) s.textContent = host.full?.on ? 'Leave full screen' : 'Full screen'; });
      addEventListener('resize', () => { layWord(); const p = nav.top; if (p?.cur) p.mark?.(p.cur); }); still.addEventListener('change', look); for (const f of ['1em Fell', 'italic 1em Fell', '1em "Fell Canon"']) void document.fonts?.load(f).then(look, () => {}); look();
    },
    loading(k) { if (k !== null && !plates.active && nav.stack.length) leavePanels(); plates.load(k); },
    title() {
      plates.abort(); const from = plates.moonAt(), again = nav.stack.length > 0; ending.stop(); leavePanels(); voice.clear(); hud.show(false); hud.reset(); free = false; enter(null); fillTitle(); title.el.classList.toggle('again', again); title.cur = null; nav.open(title); held(); wordOn = true; layWord();
      word.arrive(from); void plates.drop(!!from);
    },
    async card(d) { def = d; setFor = null; free = false; voice.clear(); hud.show(false); hud.reset(); const p = plates.card(d, host.levels.length || 13); window.setTimeout(() => { if (def === d) leavePanels(); }, c.calm() ? 200 : 420); host.sound('page'); await p; if (def === d) enter(d); },
    play() { leavePanels(); const d = host.levels[host.index ?? -1]; if (d && d !== def) enter(d); hud.show(true); // a wander has no card to say where it is
      void plates.drop(); },
    hud(s: HudState) { dusk(); if (s.free !== free) free = s.free; hud.update(s); voice.retune(); },
    say(lines, opt) { return voice.say(lines, opt); },
    hint(t) { voice.hint(t); }, rest: (secs) => clock.wait(secs).p,
    pause(on) {
      if (!on) { const at = nav.stack.indexOf(pauseP); if (at >= 0) { for (const p of nav.stack.slice(at).reverse()) if (p !== doneP) nav.close(p); held(); } return; } // the end plate may have arrived meanwhile, above or below: it stays
      if (nav.stack.includes(pauseP)) return;
      const d = def, i = d ? d.n - 1 : 0; pauseP.el.querySelector('.ti')!.textContent = d ? typo(ko(d.title)) : '일시정지'; pauseP.el.querySelector('.yr')!.innerHTML = free ? '거니는 중' : d ? yearLine(ko(d.year)) : ''; pauseMark.innerHTML = figure(ageAt(i));
      pauseMenu.replaceChildren(pauseMark, button('계속하기', () => host.resume(), '', 'back'), ...(host.alone ? [button('그림만 보기', () => host.alone!(), 'minor')] : []), ...(host.full ? [button(host.full.on ? '전체 화면 끄기' : '전체 화면', () => host.full?.toggle(), 'minor full')] : []), button(free ? '다른 곳 거닐기' : '장', () => openChapters(d ? d.n - 1 : 0, free), 'minor', null), button('조작법', openControls, 'minor', null), button('설정', openSettings, 'minor', null), button(free ? '처음부터' : '이 장 다시 시작', () => host.restart(), 'minor'), button('처음 화면으로', () => host.toTitle(), 'minor')); pauseP.cur = null; nav.open(pauseP); held();
    },
    complete(d, isLast, run) {
      voice.hint(null); set(d, isLast, run ?? host.progress.done[d.id]); voice.linger(); doneP.cur = null; hud.show(false); nav.open(doneP); held(); window.setTimeout(() => { if (nav.top === doneP) host.sound('press'); }, 1080);
    },
    async ending() { voice.clear(); hud.show(false); leavePanels(); const p = ending.play(); held(); await p; held(); },
    clear() { voice.clear(); hud.show(false); if (!nav.stack.includes(title)) leavePanels(); },
    cover() { // the end plate, where it has come to rest
      const o = { left: 0, right: 0, top: 0, bottom: 0 }; if (nav.top !== doneP) return o; const s = doneP.el.querySelector<HTMLElement>('.slip')!, r = s.getBoundingClientRect();
      if (innerWidth > innerHeight) o.right = Math.min(1, Math.max(0, (innerWidth - r.left) / innerWidth)); else o.bottom = Math.min(1, Math.max(0, (innerHeight - r.top) / innerHeight)); return o;
    },
    bare(on) { root.classList.toggle('bare', on); noteT?.end(); noteT = null; note.classList.remove('on'); if (!on) return; const d = c.device(); note.textContent = d === 'touch' ? '눌러서 돌아가기' : d === 'keys' ? 'V 키로 돌아가기' : d === 'pad' ? 'A 버튼으로 돌아가기' : '클릭해서 돌아가기'; note.classList.add('on'); const t = (noteT = clock.wait(3.4, true)); void t.p.then(() => { if (noteT === t) note.classList.remove('on'); }); }, // (told in pictures shown: on a slow card it would have been over before the menu had gone)
    room: () => (wordOn ? free_ : null),
    busy: () => nav.busy || plates.active, hushed: () => nav.hushed && !plates.active,
  };
  return ui;
}
