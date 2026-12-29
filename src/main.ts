import { createAudio } from './audio/index.ts';
import { Game } from './game/game.ts';
import { forget, hasSave, loadSave } from './game/save.ts';
import { Renderer } from './render/renderer.ts';
import { initOcean } from './sim/water.ts';
import { createUi } from './ui/index.ts';

const $ = (id: string) => document.getElementById(id)!, canvas = $('sea') as HTMLCanvasElement, root = $('ui'), plate = $('sorry');
/** The one screen that must work when nothing else does: plain words, and something to press. */
const sorry = (m: string | null, ...ways: [string, () => void][]) => {
  plate.hidden = m === null; if (m === null) return; plate.querySelector('p')!.textContent = m;
  plate.querySelector('div')!.replaceChildren(...ways.map(([t, f]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; return b; })); plate.querySelector('button')?.focus();
};
let late = 0; // lost graphics mostly come back within a second or two, and the chapter goes on: only when they do not is there something to press, so that nobody who is just pressing Enter loses it
addEventListener('keydown', (e) => { if (!plate.hidden) e.stopImmediatePropagation(); }, { capture: true }); // registered before anybody else's: while it is up, Tab and Enter are its own
let failed = false; // once the game could not be set, nothing takes that plate away again
const again: [string, () => void] = ['다시 불러오기', () => location.reload()], afresh: [string, () => void] = ['저장된 게임을 두고 처음부터 시작', () => { forget(); location.reload(); }];
const broke = (e: unknown) => {
  console.error(e); failed = true; const s = String((e as Error)?.message ?? e), ways = hasSave() ? [again, afresh] : [again];
  if (/lost/.test(s) || canvas.getContext('webgl2')?.isContextLost() || /^shader: .*: ?(null|undefined)?$/.test(s.split('\n')[0])) /* a driver that refuses a plate says why; one that has gone says nothing */ sorry('그림을 그리던 중 그래픽 카드가 손을 놓았습니다. 페이지를 다시 불러오면 대개 고쳐집니다.', again);
  else if (/^shader|compile|link/i.test(s)) sorry('이 그래픽 드라이버가 페리지를 찍는 판 중 하나를 받지 못했습니다. 더 새로운 브라우저나 드라이버라면 될 수 있습니다. ' + (s.match(/ERROR:[^\n]{0,120}/)?.[0] ?? ''), again);
  else if (s === 'webgl2') sorry('페리지는 WebGL 2로 바다를 그립니다. 이 브라우저에서는 꺼져 있습니다. 최근 Chrome, Edge, Firefox, Safari 중 아무거나 좋습니다.', again);
  else sorry('조수를 놓는 중 문제가 생겼습니다. ' + s.slice(0, 160), ...ways);
};
// The browser gives lost graphics back only if somebody says beforehand that they are wanted. Come back too late for this page, they are there for the next.
canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { if (!failed) return; try { if (sessionStorage.getItem('perigee.again')) return; sessionStorage.setItem('perigee.again', '1'); } catch { return; } location.reload(); });
(async () => {
  const ui = createUi(), audio = createAudio(), save = loadSave(), game = new Game(canvas, new Renderer(canvas), ui, audio, save); (window as unknown as { perigee: Game }).perigee = game;
  game.trouble = (what, e) => { clearTimeout(late); if (what === 'lost' && !e && !failed) { const m = '그래픽 카드가 그림을 놓았습니다. 대개 잠시면 스스로 돌아옵니다.'; sorry(m); late = window.setTimeout(() => { if (!failed && !plate.hidden) sorry('그래픽 카드가 그림을 놓았고, 아직 돌려주지 않았습니다. ' + (hasSave() ? '진행은 저장되어 있습니다. 페이지를 불러오면 이 장부터 이어갈 수 있습니다.' : '페이지를 다시 불러오면 대개 고쳐집니다.'), again); }, 7000); return; } return (failed ? undefined : what === null ? sorry(null) : what === 'lost' ? sorry('그림을 다시 찍지 못했습니다. ' + (hasSave() ? '진행은 저장되어 있습니다. 페이지를 불러와 이 장부터 이어가세요.' : '페이지를 다시 불러와 주세요.'), again) : broke(e)); };
  ui.mount(root, game); ui.loading(0.05); await initOcean(); ui.loading(0.2); requestAnimationFrame(game.frame); await game.boot();
})().catch(broke);
