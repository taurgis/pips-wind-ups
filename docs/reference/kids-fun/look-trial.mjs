// node docs/reference/kids-fun/look-trial.mjs <worker> <workers> <seconds per place> <folder>
// Can every new set have two levels where looking one tap ahead is not enough, and two taps is?
// Places 4 (small and sly) and 6 (peak) of the 20 new sets, with the recipes of ../level-variety/.
import { writeFileSync } from 'node:fs';
import { PLACES, SETS, SHAPES } from '../level-variety/recipes.mjs';
import { search } from '../level-variety/search.mjs';
import { ahead } from './planner.mjs';

const [w, N, seconds, folder] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]];
const slots = SETS.flatMap(([no, , , bundles]) => [3, 5].map((k) => ({ no, k, b: bundles[k % bundles.length] })));
const out = [];
slots.forEach(({ no, k, b }, s) => {
  if (s % N !== w) return;
  const p = PLACES[k];
  const o = { cols: p.cols, rows: p.rows, toys: p.toys, sleep: p.sleep, train: [0, 2] };
  if (b.includes('frog')) o.frog = [1, 3];
  if (b.includes('clock')) { o.clock = 1; o.sleep = [Math.max(2, p.sleep[0]), Math.max(3, p.sleep[1] + 1)]; }
  if (b.includes('music')) o.music = 1;
  if (b.includes('jack')) o.jacks = [1, 2];
  if (b.includes('plates')) o.plates = [1, 2];
  if (b.includes('friends')) o.pairs = 1;
  if (b.includes('deep')) o.deep = 1;
  const shapes = b.includes('shape') ? SHAPES[`${p.cols}x${p.rows}`] : [undefined];
  let found = [], tries = 0;
  for (const holes of shapes) {
    const r = search(holes ? { ...o, holes, toys: p.toys.map((t) => Math.max(5, t - Math.ceil(holes.length / 2))) } : o, {
      seed: 5000 + s, tries: 1e9, count: 30, ms: (seconds * 1000) / shapes.length, limit: 20000,
      accept: (q, L) => {
        if (q.win < 0.25 || q.win > 0.75 || q.start > 6) return false;
        const a = ahead(L);
        if (a[1] > 0.65 || a[2] < 0.95) return false;
        q.a = a;
        return true;
      },
    });
    found = found.concat(r.out);
    tries += r.stats.tries;
  }
  out.push({ id: (no - 1) * 8 + k + 1, ideas: b, tries, found: found.length, best: found.slice(0, 3).map(({ L, p: q }) => ({ win: +q.win.toFixed(3), taps: q.taps, ahead: q.a.slice(0, 3).map((v) => +v.toFixed(2)), level: L })) });
});
writeFileSync(`${folder}/look-${w}.json`, JSON.stringify(out));
