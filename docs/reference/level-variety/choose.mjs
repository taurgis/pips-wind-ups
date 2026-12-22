import { readFileSync, writeFileSync } from 'fs';
import { LEVELS } from '../../../src/levels/index.js';
import { traits, shared, overlap } from './fingerprint.mjs';
const dir = process.argv[2];
const slots = [0, 1, 2, 3].flatMap((w) => JSON.parse(readFileSync(`${dir}/trial-${w}.json`))).sort((a, b) => a.id - b.id);
console.log(
  'slots',
  slots.length,
  'few',
  slots
    .filter((s) => s.c.length < 5)
    .map((s) => `${s.id}(${s.b.join('+')})p${s.place}:${s.c.length}`)
    .join(' ') || 'none',
);
const S = LEVELS.map((L) => ({ L, t: traits(L), id: L.id }));
for (const s of slots) {
  let best = null,
    bv = 1e9;
  for (const c of s.c) {
    let v = 0;
    for (let i = 0; i < S.length; i++) {
      const sh = shared(c.t, S[i].t),
        d = S.length - i;
      v = Math.max(v, sh + (d <= 8 && sh > 7 ? 5 : 0));
      if (v >= bv) break;
    }
    if (v < bv) {
      const ov = Math.max(...S.map((x) => overlap(c.L, x.L).same));
      const vv = v + (ov > 0.45 ? 5 : 0);
      if (vv < bv) {
        bv = vv;
        best = c;
      }
    }
  }
  if (best) S.push({ ...best, id: s.id, b: s.b });
}
const rep = (name, A) => {
  const all = Array(11).fill(0),
    n8 = Array(11).fill(0);
  A.forEach((x, i) => {
    let m = 0,
      q = 0;
    S.forEach((y) => {
      if (x === y) return;
      const sh = shared(x.t, y.t);
      m = Math.max(m, sh);
      if (Math.abs(x.id - y.id) <= 8) q = Math.max(q, sh);
    });
    all[m]++;
    n8[q]++;
  });
  console.log(name, A.length, '| most alike of all 200:', all.join(' '), '| within 8:', n8.join(' '));
};
rep('first 40', S.slice(0, 40));
rep('160 new', S.slice(40));
const c = {};
for (const x of S.slice(40)) c[x.t.cause] = (c[x.t.cause] ?? 0) + 1;
console.log('causes', c);
console.log(
  'states max',
  Math.max(...S.slice(40).map((x) => x.states)),
  'overlap max',
  Math.max(...S.slice(40).map((x, i) => Math.max(...S.filter((y) => y !== x).map((y) => overlap(x.L, y.L).same)))).toFixed(2),
);
writeFileSync(
  `${dir}/drafts.json`,
  `[\n${S.slice(40)
    .map((x) =>
      JSON.stringify({
        id: x.id,
        ideas: x.b,
        expect: { win: x.win, taps: x.taps, chain: x.t.chain, cause: x.t.cause },
        level: x.L,
      }),
    )
    .join(',\n')}\n]\n`,
);
