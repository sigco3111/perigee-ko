// Settings, printed as a form: scales to slide a moon along, words to put a ring round.
import type { Settings } from '../game/api.ts';
import { figure, litPath } from './glyphs.ts';
import { h, type Ctx, type Panel } from './core.ts';
import { fades, paperTile, ring, trim } from './print.ts';

type Opt = [value: Settings[keyof Settings], label: string];
const ROWS: { k: keyof Settings; label: string; opts?: Opt[] }[] = [
  { k: 'music', label: '음악' }, { k: 'sound', label: '소리' },
  { k: 'text', label: '글자', opts: [['normal', '보통'], ['large', '크게']] },
  { k: 'motion', label: '움직임', opts: [['full', '전체'], ['calm', '차분히']] },
  { k: 'rings', label: '조수 고리', opts: [['dragging', '움직일 때'], ['always', '항상'], ['never', '안 함']] },
  { k: 'quality', label: '화질', opts: [['auto', '자동'], ['high', '높음'], ['medium', '중간'], ['low', '낮음']] },
  { k: 'hints', label: '안내', opts: [[true, '켬'], [false, '끔']] },
];
export class SettingsPanel implements Panel {
  el = h('section', 'screen modal set night', '', { role: 'dialog', 'aria-modal': 'true', 'aria-label': '설정' }); cur: HTMLElement | null = null;
  private leaf = h('div', 'leaf'); private rows = h('div', 'rows'); private markEl = h('span', 'mark', figure('child')); private end = h('div', 'end'); private asking = false; private fades = fades(this.rows);
  constructor(private c: Ctx, private done: () => void, private changed: () => void, controls: () => void) {
    this.leaf.style.backgroundImage = paperTile(); trim(this.leaf, 12); this.leaf.append(h('h2', 'cn', '설정'), this.rows, this.end, this.markEl); this.el.append(h('div', 'wash'), this.leaf);
    for (const r of ROWS) this.rows.append(r.opts ? this.choice(r.k, r.label, r.opts) : this.slider(r.k as 'music' | 'sound', r.label));
    const row = h('div', 'row', '<span class="lab"><span>조작법</span></span>'), go = h('button', 'go', '<span>조작법 보기</span>', { 'data-f': '', 'aria-label': '조작법 보기' }); go.onclick = controls; row.append(go); this.rows.append(row, h('p', 'about', '페리지. 등불지기, 달, 그리고 열세 개의 밤. 이 안의 모든 것은 코드로 만들어졌고, 글자는 이지노 마리니의 Fell 서체를 따랐습니다. 밝힌 등불은 이 브라우저만 기억하고, 다른 누구도 기억하지 않습니다.')); this.foot();
    this.rows.addEventListener('scroll', () => { if (this.cur && this.rows.contains(this.cur)) this.stand(this.cur, true); }, { passive: true });
  }
  back = () => { if (this.asking) { this.asking = false; this.foot('erase'); } else this.done(); };
  private put<K extends keyof Settings>(k: K, v: Settings[K]) { this.c.host.set(k, v); this.changed(); }

  private slider(k: 'music' | 'sound', label: string) {
    const row = h('div', 'row', `<span class="lab" id="pg-l-${k}"><span>${label}</span></span>`), s = h('div', 'sl', '', { role: 'slider', tabindex: '0', 'data-f': '', 'data-k': k, 'aria-labelledby': 'pg-l-' + k, 'aria-valuemin': '0', 'aria-valuemax': '100' });
    let d = 'M0 20H200'; for (let i = 0; i <= 10; i++) d += `M${i * 20} ${i % 5 ? 14.5 : 10}V20`; s.innerHTML = `<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path class="rl" d="${d}"/></svg><span class="hd"><svg viewBox="-26 -26 52 52" aria-hidden="true"><circle class="m-dark" r="23"/><path class="m-lit"/><circle class="m-rim" r="23"/></svg></span>`;
    let held = false, tick = -1; const to = (v: number) => { v = Math.round(Math.min(1, Math.max(0, v)) * 100) / 100; if (v === this.c.host.settings[k]) return; this.put(k, v); this.show(s, v); const n = Math.round(v * 20); if (n !== tick) { tick = n; this.c.host.sound('tick'); } };
    const at = (e: PointerEvent) => { const r = s.getBoundingClientRect(); to((e.clientX - r.left) / r.width); };
    s.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; s.setPointerCapture(e.pointerId); at(e); }); s.addEventListener('pointermove', (e) => { if (held) at(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) s.addEventListener(t, () => (held = false));
    (s as any).nudge = (n: number) => to(this.c.host.settings[k] + n * 0.05); row.append(s); return row;
  }
  private show(s: HTMLElement, v: number) { const hd = s.querySelector<HTMLElement>('.hd')!; hd.style.left = v * 100 + '%'; hd.querySelector('.m-lit')!.setAttribute('d', litPath(23, Math.max(0.0001, v) * Math.PI)); s.setAttribute('aria-valuenow', String(Math.round(v * 100))); }
  private choice(k: keyof Settings, label: string, opts: Opt[]) {
    const row = h('div', 'row', `<span class="lab" id="pg-l-${k}"><span>${label}</span></span>`), g = h('div', 'opts', '', { role: 'radiogroup', 'aria-labelledby': 'pg-l-' + k, 'data-k': k });
    opts.forEach(([v, name], i) => { const b = h('button', '', `${name}${ring(name.length * 31 + i)}`, { role: 'radio' }); b.onclick = () => { if (this.c.host.settings[k] !== v) { this.c.host.sound('tick'); this.put(k, v as never); } this.sync(); this.c.nav.focus(b, true); }; g.append(b); }); (g as any).opts = opts; row.append(g); return row;
  }
  /** Redraw every control from the shell's settings. Only the ringed word of each row can be focused; left and right move the ring. */
  sync() {
    const s = this.c.host.settings; for (const k of ['music', 'sound'] as const) this.show(this.rows.querySelector(`.sl[data-k=${k}]`)!, s[k]);
    this.rows.querySelectorAll<HTMLElement>('.opts').forEach((g) => { const opts = (g as any).opts as Opt[]; [...g.children].forEach((b, i) => { const on = opts[i][0] === s[g.dataset.k as keyof Settings]; b.setAttribute('aria-checked', String(on)); (b as HTMLElement).tabIndex = on ? 0 : -1; if (on) (b as HTMLElement).dataset.f = ''; else delete (b as HTMLElement).dataset.f; }); });
  }
  first = () => { this.asking = false; this.foot(); this.sync(); return this.rows.querySelector<HTMLElement>('.sl'); };
  private foot(focus?: 'erase') {
    this.end.replaceChildren(); const back = h('button', 'back', '<span>완료</span>', { 'data-f': '' }); back.onclick = () => { this.c.host.sound('back'); this.done(); };
    if (this.asking) {
      const q = h('div', 'ask-erase', '<p>모든 장을 지울까요?</p>', { role: 'group', 'aria-label': '모든 장을 지울까요?' }), keep = h('button', '', '<span>그대로 두기</span>', { 'data-f': '' }), yes = h('button', '', '<span>지우기</span>', { 'data-f': '' });
      keep.onclick = () => { this.c.host.sound('back'); this.asking = false; this.foot('erase'); }; yes.onclick = () => { this.c.host.sound('press'); this.asking = false; this.c.host.erase(); this.changed(); this.foot(); const p = this.end.querySelector('button')!; p.innerHTML = '<span>지웠습니다</span>'; p.disabled = true; this.c.nav.focus(this.end.querySelector<HTMLElement>('.back'), true); };
      q.append(keep, yes); this.end.append(q, back); this.c.nav.focus(keep, true);
    } else { const er = h('button', 'erase', '<span>기록 지우기</span>', { 'data-f': '' }); er.onclick = () => { this.c.host.sound('press'); this.asking = true; this.foot(); }; this.end.append(er, back); if (focus) this.c.nav.focus(er, true); }
  }
  mark = (e: HTMLElement) => {
    this.el.querySelectorAll('.now').forEach((x) => x.classList.remove('now')); const row = e.closest<HTMLElement>('.row'), R = this.rows; (row ?? e).classList.add('now');
    if (row) { const v = R.getBoundingClientRect(), t = row.getBoundingClientRect(), up = t.top - v.top - 14, down = t.bottom - v.bottom + 14; if (up < 0) R.scrollTop += row.previousElementSibling ? up : -R.scrollTop; else if (down > 0) R.scrollTop += row.nextElementSibling ? down : R.scrollHeight; } this.fades(); this.stand(e);
  };
  private stand(e: HTMLElement, quick = false) { const row = e.closest<HTMLElement>('.row'), l = this.leaf.getBoundingClientRect(), base = (row ? row.querySelector('.lab')! : e).getBoundingClientRect(), em = parseFloat(getComputedStyle(this.leaf).fontSize); this.markEl.style.transition = quick ? 'none' : ''; this.markEl.style.transform = `translate(${(Math.max(0.25 * em, base.left - l.left - 1.8 * em) + 1.9 * em).toFixed(1)}px,${(base.top + base.height / 2 - l.top - 1.02 * em).toFixed(1)}px)`; }
  age(a: Parameters<typeof figure>[0]) { this.markEl.innerHTML = figure(a); }
  key(k: string, at: HTMLElement | null) {
    if (at && (k === 'ArrowUp' || k === 'ArrowDown')) { // by row, whatever word in it is ringed; the foot is one row, and it is entered at Done, never at Erase
      const rows: HTMLElement[] = [...this.rows.querySelectorAll<HTMLElement>('[data-f]')], foot = this.end.querySelector<HTMLElement>(this.asking ? '[data-f]' : '.back')!, n = rows.length, i = rows.indexOf(at), j = ((i < 0 ? n : i) + (k === 'ArrowUp' ? -1 : 1) + n + 1) % (n + 1); this.c.nav.focus(j === n ? foot : rows[j]); return true;
    }
    if (!at || (k !== 'ArrowLeft' && k !== 'ArrowRight')) return false; const d = k === 'ArrowLeft' ? -1 : 1;
    if ((at as any).nudge) { (at as any).nudge(d); return true; } const g = at.closest<HTMLElement>('.opts'); if (!g) return false;
    const i = [...g.children].indexOf(at) + d; (g.children[i] as HTMLElement | undefined)?.click(); return true;
  }
}
