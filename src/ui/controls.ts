// Every control there is, on one printed sheet: a column each for mouse, touch, keys and gamepad. Where the four do not fit side by side, one at a time, and the one in your hand first.
import type { Host } from '../game/api.ts';
import { cap, h, type Ctx, type Panel } from './core.ts';
import { ASK, FIGURE, LAMP, PAUSE, figure } from './glyphs.ts';
import { fades, paperTile, ring, trim } from './print.ts';
import type { Device } from './verbs.ts';

const DEVS: [Device, string][] = [['mouse', '마우스'], ['touch', '터치'], ['keys', '키보드'], ['pad', '게임패드']];
/** what · mouse · touch · keys · pad; `from` = the chapter that brings it in (nobody is told about it earlier) */
const ROWS: { what: string; how: [string, string, string, string]; from?: number; /** only where the page may fill the screen */ full?: boolean }[] = [
  { what: '달 옮기기', how: ['달이나 하늘을 끌기', '달이나 하늘을 끌기', '[←] [↑] [↓] [→]', '왼쪽 스틱'] },
  { what: '보내기', how: ['등불이나 장소를 클릭', '등불이나 장소를 누르기', '[Tab] 다음 [Enter]', '범퍼 다음 [A]'] },
  { what: '세상 돌리기', how: ['세상을 끌기', '세상이나 두 손가락으로 끌기', '[Q] [E], 기울이기 [T] [G]', '오른쪽 스틱'] },
  { what: '덜 보기, 더 보기', how: ['휠', '두 손가락으로 벌리기', '[=] [–]', '십자키 위아래'] },
  { what: '달 멀리, 가까이', how: ['오른쪽 눈금', '오른쪽 눈금', '[Z] 멀리, [X] 가까이', '왼쪽·오른쪽 트리거'], from: 6 },
  { what: '다른 사람 부르기', how: ['그녀나 그 이름을 클릭', '그녀나 그 이름을 누르기', '[1] [2]', '[Y]'], from: 11 },
  { what: '등불 찾기', how: ['왼쪽 위 {lamp} 클릭', '왼쪽 위 {lamp} 누르기', '[Tab]', '범퍼'] },
  { what: '안내 받기', how: ['오른쪽 위 {ask} 클릭', '오른쪽 위 {ask} 누르기', '[H]', '[X]'] },
  { what: '그림만 보기', how: ['일시정지 메뉴에서', '일시정지 메뉴에서', '[V]', 'View 버튼'] },
  { what: '전체 화면', how: ['일시정지 메뉴에서', '일시정지 메뉴에서', '[F]', '일시정지 메뉴에서'], full: true },
  { what: '일시정지', how: ['오른쪽 위 {pause} 클릭', '오른쪽 위 {pause} 누르기', '[Esc] 또는 [P]', 'Start'] },
];
const ARROWS: Record<string, string> = { '←': 'M22 16H9M14 10.6 8.4 16 14 21.4', '→': 'M10 16H23M18 10.6 23.6 16 18 21.4', '↑': 'M16 22V9M10.6 14 16 8.4 21.4 14', '↓': 'M16 10V23M10.6 18 16 23.6 21.4 18', '=': 'M9 13H23M9 19H23', '–': 'M9 16H23', '1': FIGURE[1], '2': FIGURE[2] }, SAY: Record<string, string> = { '←': '왼쪽', '→': '오른쪽', '↑': '위', '↓': '아래', '=': '등호', '–': '빼기', '1': '하나', '2': '둘' }, ICON: Record<string, string> = { lamp: LAMP, ask: ASK, pause: PAUSE };
const caps = (s: string) => s.replace(/\[(.+?)\]/g, (_, k: string) => `<kbd>${k.replace(/^[←→↑↓=–12]$/, (c) => `<svg viewBox="4 4 24 24" role="img" aria-label="${SAY[c]}"><path d="${ARROWS[c]}"/></svg>`)}</kbd>`).replace(/\{(\w+)\}/g, (_, k: string) => `<span class="ico i-${k}">${ICON[k]}</span>`);

export class ControlsPanel implements Panel {
  el = h('section', 'screen modal set ctl night', '', { role: 'dialog', 'aria-modal': 'true', 'aria-label': '조작법' }); cur: HTMLElement | null = null;
  private leaf = h('div', 'leaf'); private pick = h('div', 'opts', '', { role: 'radiogroup', 'aria-label': '조작 방법' }); private rows = h('div', 'rows', '', { tabindex: '-1' }); private end = h('div', 'end'); private markEl = h('span', 'mark', figure('child')); private dev: Device = 'mouse'; private doneB: HTMLElement; private fades = fades(this.rows);
  constructor(private c: Ctx, private done: () => void, private hand: () => Device) {
    this.leaf.style.backgroundImage = paperTile(); trim(this.leaf, 23); const head = h('div', 'top'); head.append(h('h2', 'cn', '조작법'), this.pick); this.doneB = h('button', 'back', '<span>완료</span>', { 'data-f': '' }); this.doneB.onclick = () => { this.c.host.sound('back'); this.done(); };
    this.end.append(this.doneB); this.leaf.append(head, this.rows, this.end, this.markEl); this.el.append(h('div', 'wash'), this.leaf);
    DEVS.forEach(([d, name], i) => { const b = h('button', '', `${name}${ring(name.length * 17 + i)}`, { role: 'radio' }); b.dataset.d = d; b.onclick = () => { if (this.dev !== d) this.c.host.sound('tick'); this.show(d); this.c.nav.focus(b, true); }; this.pick.append(b); });
  }
  back = () => this.done();
  first = () => { this.fill(this.c.host); this.show(this.hand()); return this.narrow ? this.pick.querySelector<HTMLElement>('[data-f]') : this.doneB; };
  private get narrow() { return getComputedStyle(this.pick).display !== 'none'; }
  private fill(host: Host) {
    const far = Math.max(host.progress.unlocked, host.progress.finished ? 12 : 0) + 1; this.rows.replaceChildren(); const t = h('table'), hd = h('tr', '', '<th></th>' + DEVS.map(([d, n]) => `<th scope="col" data-d="${d}">${n}</th>`).join('')); t.append(hd);
    for (const r of ROWS) if ((!r.from || far >= r.from) && (!r.full || host.full)) t.append(h('tr', '', `<th scope="row">${cap(r.what)}</th>` + r.how.map((s, i) => `<td data-d="${DEVS[i][0]}">${caps(s)}</td>`).join(''))); this.rows.append(t);
  }
  private show(d: Device) { this.dev = d; this.leaf.dataset.d = d; for (const b of this.pick.children as unknown as HTMLElement[]) { const on = b.dataset.d === d; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; if (on) b.dataset.f = ''; else delete b.dataset.f; } this.rows.scrollTop = 0; requestAnimationFrame(this.fades); }
  age(a: Parameters<typeof figure>[0]) { this.markEl.innerHTML = figure(a); }
  mark = (e: HTMLElement) => { this.el.querySelectorAll('.now').forEach((x) => x.classList.remove('now')); e.classList.add('now'); const l = this.leaf.getBoundingClientRect(), b = e.getBoundingClientRect(), em = parseFloat(getComputedStyle(this.leaf).fontSize), foot = this.end.contains(e); this.markEl.style.opacity = foot ? '1' : '0'; this.markEl.style.transform = `translate(${(b.left - l.left - 0.05 * em).toFixed(1)}px,${(b.top + b.height / 2 - l.top - 1.02 * em).toFixed(1)}px)`; };
  key(k: string, at: HTMLElement | null) {
    if (k === 'PageDown' || k === 'PageUp') { this.rows.scrollBy({ top: (k === 'PageDown' ? 0.8 : -0.8) * this.rows.clientHeight }); return true; } if (!this.narrow) { if (k !== 'ArrowDown' && k !== 'ArrowUp') return false; this.rows.scrollBy({ top: (k === 'ArrowDown' ? 0.5 : -0.5) * this.rows.clientHeight }); return true; }
    if (at && this.pick.contains(at) && (k === 'ArrowLeft' || k === 'ArrowRight')) { (this.pick.children[[...this.pick.children].indexOf(at) + (k === 'ArrowLeft' ? -1 : 1)] as HTMLElement | undefined)?.click(); return true; }
    if (k === 'ArrowDown' && at !== this.doneB && this.rows.scrollTop + this.rows.clientHeight < this.rows.scrollHeight - 4) { this.rows.scrollBy({ top: this.rows.clientHeight * 0.7 }); return true; } return false; // read to the foot of the sheet before leaving it
  }
}
