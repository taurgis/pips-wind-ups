// node docs/reference/kids-fun/wishes.mjs [level]
// A second goal on the same mat. For each level: which wishes are possible, and how often does someone reach
// them who only guesses, or who only follows the simple rule "never wake a sleeper that cannot leave"?
//   parade N   one tap that sends N toys, and the mat still ends empty
//   first X    toy X in the chest within K taps, the fewest possible, and the mat can still be emptied
//   last X     toy X goes alone, as the very last one
import { bits, compile, solver } from '../level-variety/rules.mjs';
import { all } from './measure.mjs';

const calm = (r) => {
  const c = r.next.filter((x) => !x.t.dozed);
  return c.length ? c : r.next;
};
/** Chance to reach the wish; `state` folds what happened so far, `done` judges the end or an early stop. */
function chance(root, pick, step, done, start) {
  const memo = new Map();
  const visit = (r, s) => {
    const d = done(r, s);
    if (d !== null) return d;
    const next = pick(r).map((x) => [x.a, step(s, r, x)]);
    if (!next.length) return 0;
    let m = memo.get(r);
    if (!m) memo.set(r, (m = new Map()));
    if (m.has(s)) return m.get(s);
    const v = next.reduce((sum, [a, t]) => sum + visit(a, t), 0) / next.length;
    m.set(s, v);
    return v;
  };
  return visit(root, start);
}
const sent = (r, x) => bits((r.next ? x.t.gone : 0) & ~r.s.gone);
export function wishes(level) {
  const C = compile(level);
  const { root, memo } = solver(C);
  const every = (r) => r.next ?? [];
  const both = (step, done, start) => ({ guess: chance(root, every, step, done, start), rule: chance(root, (r) => (r.next?.length ? calm(r) : []), step, done, start) });
  // parade: the longest one that a solution can hold
  const parade = (n) => both((s, r, x) => s || sent(r, x) >= n, (r, s) => (r.next ? null : s ? 1 : 0), false);
  let longest = 0;
  for (const r of memo.values()) if (r.ok) for (const x of r.next) if (x.a.ok) longest = Math.max(longest, sent(r, x));
  const list = [];
  if (longest >= 3) list.push({ wish: 'parade', n: longest, ...parade(longest) });
  for (let i = 0; i < C.n; i++) {
    const bit = 1 << i;
    // fewest taps to bring toy i home while the mat stays solvable
    let layer = new Set([root]);
    let k = 0;
    let found = false;
    while (layer.size && !found) {
      k++;
      const nextLayer = new Set();
      for (const r of layer) for (const x of r.next ?? []) {
        if (!x.a.ok) continue;
        if ((x.t.gone >> i) & 1) found = true;
        else if (x.a.next) nextLayer.add(x.a);
      }
      layer = nextLayer;
    }
    if (found && k >= 3) {
      const K = k;
      list.push({ wish: 'first', toy: i, n: K, ...both((s) => s + 1, (r, s) => {
        const home = r.next ? (r.s.gone >> i) & 1 : 1;
        return home ? (r.ok ? 1 : 0) : s >= K ? 0 : null;
      }, 0) });
    }
    if (!level.toys[i].sleep && !(level.toys[i].pair >= 0)) {
      const alone = C.all & ~bit;
      const last = both((s) => s, (r) => (!r.next ? 0 : r.s.gone === alone ? 1 : (r.s.gone >> i) & 1 ? 0 : null), 0);
      if (last.guess > 0) list.push({ wish: 'last', toy: i, n: 1, ...last });
    }
  }
  return list;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[2]) for (const w of wishes(all.find((x) => x.id === +process.argv[2]).level)) console.log(JSON.stringify(w));
  else for (const [a, b] of [[1, 40], [41, 200]]) for (const kind of ['parade', 'first', 'last']) {
    const g = all.filter((x) => x.id >= a && x.id <= b);
    const have = g.map((x) => wishes(x.level).filter((w) => w.wish === kind)).filter((l) => l.length);
    const w = have.flat();
    const m = (k) => (w.reduce((s, x) => s + x[k], 0) / w.length).toFixed(2);
    const sly = have.filter((l) => l.some((x) => x.rule < 0.5 && x.rule > 0)).length;
    console.log(`levels ${a}-${b}`, kind, `on ${have.length}/${g.length} levels`, `guess ${m('guess')} rule ${m('rule')}`, `levels where the simple rule reaches it less than half the time: ${sly}`);
  }
}
