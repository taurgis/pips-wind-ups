// node docs/reference/kids-fun/planner.mjs
// How many taps ahead must a child look? A player who counts the trouble it can see coming within `depth` taps
// (a sleeper that dozes off again, a toy lulled to sleep, a mat where nothing can drive) and taps where it sees least.
import { compile, solver } from '../level-variety/rules.mjs';
import { search } from '../level-variety/search.mjs';
import { all } from './measure.mjs';

const trouble = (r, x) => (x.t.dozed ? 1 : 0) + (x.t.lulled & ~r.s.lulled ? 1 : 0) + (x.a.next && !x.a.next.length ? 1 : 0);
export function player(root, depth) {
  const look = new Map();
  const cost = (r, d) => {
    if (!d || !r.next?.length) return 0;
    let m = look.get(r);
    if (!m) look.set(r, (m = []));
    return (m[d] ??= Math.min(...r.next.map((x) => trouble(r, x) + cost(x.a, d - 1))));
  };
  const memo = new Map();
  const win = (r) => {
    if (!r.next) return 1;
    if (!r.next.length) return 0;
    if (memo.has(r)) return memo.get(r);
    const c = r.next.map((x) => (depth ? trouble(r, x) + cost(x.a, depth - 1) : 0));
    const best = Math.min(...c);
    const take = r.next.filter((_, i) => c[i] === best);
    const v = take.reduce((s, x) => s + win(x.a), 0) / take.length;
    memo.set(r, v);
    return v;
  };
  return win(root);
}
export const ahead = (level) => { const { root } = solver(compile(level)); return [0, 1, 2, 3, 4].map((d) => player(root, d)); };

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = all.map((x) => ({ ...x, w: ahead(x.level) }));
  const mean = (l) => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(2);
  const need = (w) => w.findIndex((v) => v > 1 - 1e-9);
  for (const [a, b] of [[1, 8], [9, 24], [25, 40], [41, 80], [81, 120], [121, 160], [161, 200]]) {
    const g = rows.filter((x) => x.id >= a && x.id <= b && x.w[0] < 1 - 1e-9);
    const n = g.map((x) => need(x.w));
    console.log(`levels ${a}-${b}: ${g.length} can go wrong | win looking 0,1,2,3,4 taps ahead: ${[0, 1, 2, 3, 4].map((d) => mean(g.map((x) => x.w[d]))).join(' ')}`,
      `| always safe with 1: ${n.filter((v) => v === 1).length}, needs 2: ${n.filter((v) => v === 2).length}, 3: ${n.filter((v) => v === 3).length}, 4: ${n.filter((v) => v === 4).length}, more: ${n.filter((v) => v < 0).length}`);
  }
  // Can we find levels, with today's rules only, where looking 1 ahead is not enough and 2 is?
  console.log('\nlevels where 1 ahead fails at least half the time and 2 ahead always wins, 20 s per recipe');
  const recipes = [
    ['4x4, sleepers only', { cols: 4, rows: 4, toys: [5, 7], train: [0, 1], sleep: [1, 3] }],
    ['4x6, sleepers only', { cols: 4, rows: 6, toys: [7, 9], train: [0, 2], sleep: [1, 3] }],
    ['5x7, sleepers only', { cols: 5, rows: 7, toys: [10, 13], train: [0, 2], sleep: [2, 4] }],
    ['5x6, frog', { cols: 5, rows: 6, toys: [7, 9], frog: [1, 2], train: [0, 1], sleep: [1, 3] }],
    ['5x6, clock', { cols: 5, rows: 6, toys: [7, 9], clock: 1, train: [0, 1], sleep: [1, 3] }],
    ['5x6, plates', { cols: 5, rows: 6, toys: [7, 9], plates: [1, 2], train: [0, 1], sleep: [1, 3] }],
  ];
  for (const [name, o] of recipes) {
    let two = 0, more = 0;
    const { stats } = search(o, { seed: 7, tries: 1e9, count: 1e9, ms: 20000, accept: (p, L) => {
      if (p.win > 0.85) return false;
      const w = ahead(L);
      if (w[1] > 0.5) return false;
      if (w[2] > 1 - 1e-9) return ++two && true;
      more++;
      return false;
    } });
    console.log(name.padEnd(20), `solvable ${stats.solv}, found ${two}, harder still ${more}`);
  }
}
