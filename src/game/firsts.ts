// What a player is told when it happens: that her light has gone out, and what is to be done about it, the first time in every chapter (after that her lantern says it, dark); and once in their life that without it she goes for fire before she goes to any lamp.
// A chapter that has words of its own for either has the first right to it. Never both in one chapter; and it counts as told when it has been up long enough to be read.
import { name as koName } from '../ui/ko.ts';
import type { LevelDef } from '../sim/types.ts';
import type { Walker, World } from '../sim/world.ts';

export type First = 'out' | 'fetch';
/** (all that a save may say) */
export const FIRSTS: readonly First[] = ['out', 'fetch'];
const OF: Record<First, string> = { out: 'event:lantern-out', fetch: 'event:fetch' };
/** What the chapter itself has to say about these. */
const own = (d: LevelDef, f: First) => d.beats.some((b) => (b.say || b.hint) && b.on.split('|').includes(OF[f]));

/** Where a light is to be had: for whoever has nothing else to do; and for one who has been sent somewhere, and turns aside for it by herself. */
const fire = (w: World, b: Walker) => {
  const g = b.goal, f = (g?.then ? g.target : null) ?? w['nearestFire'](b)?.id, o = w.walkers.find((x) => x.id === f);
  // 불이 있는 곳은 사람이거나 화롯불이거나 등불이다: 조사가 그것에 따라 달라진다.
  const at = f === 'hearth' ? '화롯불' : o ? koName(o.id) : '불이 붙은 등불', where = o ? `${at}에게` : `${at}에`, to = o ? `${at}에게` : `${at}로`;
  return g?.then || w.lamps.some((l) => l.id === g?.target) || g?.target === 'hearth' ? `먼저 ${where} 가야 해요.` : `그녀를 ${to} 보내세요.`;
};

/** Whoever stands there without a light, and the first of these that is to be said. `late`: the same, for when she has fire again before anybody could say it (the moon was speaking): what they have seen her do wants explaining all the more. */
export function first(w: World, told: readonly string[]): { id: First; who: Walker; text: string; late: string } | null {
  const b = w.walkers.find((x) => !x.flame && !x.vessel && x.state !== 'swim'); if (!b) return null; const whose = w.walkers.length > 1 ? `${koName(b.id)}의` : '그녀의';
  if (w.has(OF.out) && !own(w.def, 'out')) return { id: 'out', who: b, text: `${whose} 손등불이 꺼졌어요. ${fire(w, b)}`, late: `${whose} 손등불이 꺼졌었어요. 불을 가지러 돌아갔어요.` };
  if (!told.includes('fetch') && b.goal?.then && w.has(OF.fetch) && !own(w.def, 'fetch') && !own(w.def, 'out')) return { id: 'fetch', who: b, text: `${whose} 손등불이 꺼져서, 먼저 불을 가지러 가요.`, late: `${whose} 손등불이 꺼져서, 먼저 불을 가지러 갔어요.` };
  return null;
}
/** What this chapter has said in its own words since. */
export const heard = (w: World, hints: boolean): First[] => FIRSTS.filter((f) => w.has(OF[f]) && w.def.beats.some((b) => ((hints && b.hint) || /\blight\b/i.test(String(b.say ?? ''))) && b.on.split('|').includes(OF[f])));
