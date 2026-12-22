import { search } from './search.mjs';
import { SETS, PLACES, SHAPES } from './recipes.mjs';
import { traits } from './fingerprint.mjs';
import { writeFileSync } from 'fs';
const w = +process.argv[2],
  N = +process.argv[3],
  ms = +process.argv[4];
const res = [];
const slots = [];
SETS.forEach(([no, name, intro, bundles]) => PLACES.forEach((p, k) => slots.push([no, k, intro, bundles, p])));
for (let s = 0; s < slots.length; s++) {
  if (s % N !== w) continue;
  const [no, k, intro, bundles, p0] = slots[s];
  const cab = Math.ceil(no / 5);
  const sh = { 2: 0.05, 3: 0, 4: -0.03, 5: -0.05 }[cab],
    more = cab >= 4 && [2, 5, 7].includes(k) ? 1 : 0;
  const p = {
    ...p0,
    toys: p0.toys.map((t) => t + more),
    win: k === 0 ? p0.win : k === 7 ? p0.win : p0.win.map((v) => Math.min(1, v + sh)),
  };
  const b = k === 0 ? bundles[0] : bundles[k % bundles.length],
    o = { cols: p.cols, rows: p.rows, toys: p.toys, sleep: p.sleep, train: k === 0 ? [0, 1] : [0, 2] };
  if (b.includes('frog')) o.frog = k === 0 ? [2, 2] : [2, 3];
  if (b.includes('clock')) {
    o.clock = 1;
    o.sleep = [Math.max(2, p.sleep[0]), Math.max(3, p.sleep[1] + 1)];
  }
  if (b.includes('music')) {
    o.music = 1;
  }
  if (b.includes('jack')) o.jacks = k < 2 ? 1 : [1, 2];
  if (b.includes('plates')) o.plates = [1, 2];
  if (b.includes('friends')) o.pairs = [1, p.cols * p.rows > 25 ? 2 : 1];
  if (b.includes('deep')) o.deep = 1;
  const set = SHAPES[`${p.cols}x${p.rows}`];
  const out = [];
  const cause = { music: 'lull', jack: 'beat' };
  let st = 0,
    kept = 0;
  const variants = b.includes('shape') ? set : [undefined];
  let found = [];
  for (const holes of variants) {
    const oo = { ...o, holes };
    if (holes) {
      oo.toys = p.toys.map((t) => Math.max(5, t - Math.ceil(holes.length / 2)));
    }
    const r = search(oo, {
      seed: 1000 + s,
      ms: ms / variants.length,
      tries: 1e9,
      count: Math.ceil(80 / variants.length),
      limit: 30000,
      accept: (q, L) => {
        if (
          q.win < p.win[0] - 1e-9 ||
          q.win > p.win[1] + 1e-9 ||
          q.start > 6 ||
          q.chain < (p.chain ?? 1) ||
          (k > 0 && k < 7 && q.win > 1 - 1e-9)
        )
          return false;
        if (
          b.includes('frog') &&
          !L.toys.some((t, i) => {
            if (t.kind !== 'frog') return false;
            const d = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] }[t.dir];
            const u = q.C.start[t.at[0] + d[0] + (t.at[1] + d[1]) * L.cols];
            return t.at[0] + d[0] >= 0 && t.at[0] + d[0] < L.cols && t.at[1] + d[1] >= 0 && t.at[1] + d[1] < L.rows && u >= 0;
          })
        )
          return false;
        if (k > 0 && k < 7) {
          const need = b.filter((x) => cause[x]).map((x) => cause[x]);
          if (need.length && !need.some((c) => q.cause[c])) return false;
        }
        return true;
      },
    });
    found.push(...r.out);
    st += r.stats.tries;
  }
  res.push({
    set: no,
    place: k + 1,
    id: (no - 1) * 8 + k + 1,
    b,
    tries: st,
    c: found.map(({ L, p }) => ({ L, t: traits(L, p), win: +p.win.toFixed(3), taps: p.taps, states: p.states, cause: p.cause })),
  });
}
writeFileSync(`${process.argv[5]}/trial-${w}.json`, JSON.stringify(res));
