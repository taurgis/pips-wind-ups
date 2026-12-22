// node docs/reference/kids-fun/feats.mjs [careers]
// Which moments could count as an achievement, and when does a child meet them? Plays levels 1-200 (the
// game's 40 and the drafts) in order, many times, on the game's own rules, with Step back at a dead end as in the
// game. Three players: one who guesses, one who looks a tap ahead but slips one time in four, one who never slips.
import { pathToFileURL } from 'node:url';
import { compile, play, START } from '../../../src/core/rules.js';
import { createSolver } from '../../../src/core/solver.js';
import { rnd } from '../level-variety/search.mjs';
import { compile as proto, solver } from '../level-variety/rules.mjs';
import { player } from './planner.mjs';
import { all } from './measure.mjs';

const N = +(process.argv[2] ?? 200);
const count = (m) => { let c = 0; for (; m; m &= m - 1) c++; return c; };
const key = (p) => `${p.gone},${p.stirred},${p.lulled},${p.beat}`;

/** What one tap that drove shows, besides the position. */
function seen(level, o) {
  const drivers = o.steps.filter((s) => s.kind === 'drive').flatMap((s) => s.drivers);
  const wakes = drivers.flatMap((d) => d.wakes);
  const sent = drivers.length;
  const tapped = drivers[0].toy;
  const plates = (d) => d.path.filter((c, i) => i && c.dir !== d.path[i - 1].dir).length + (d.path[0]?.dir !== level.toys[d.toy].dir ? 1 : 0);
  const out = new Set();
  for (const n of [3, 4, 5, 6, 7]) if (sent >= n) out.add(`chain${n}`);
  if (wakes.some((w) => w.effect === 'cap' && drivers.some((d) => d.toy === w.toy))) out.add('deepInOne');
  if (drivers.some((d) => level.toys[d.toy].pair >= 0 && d.toy !== tapped && level.toys[tapped].pair !== d.toy)) out.add('friendsWoken');
  if (drivers.some((d) => plates(d) >= 2)) out.add('twoPlates');
  if (drivers.some((d) => level.toys[d.toy].kind === 'clock' && d.wakes.length >= 3) && !o.steps.some((s) => s.kind === 'doze')) out.add('clockAllGo');
  if (drivers.some((d) => level.toys[d.toy].kind === 'frog' && d.toy !== tapped)) out.add('frogWoken');
  if (wakes.some((w) => w.effect === 'lull')) out.add('lulled');
  return out;
}

export const levels = all.map(({ id, level }) => {
  const c = compile(level), s = createSolver(c), { root } = solver(proto(level)), a = [0, 1].map((d) => player(root, d));
  const dots = a[0] > 1 - 1e-9 ? 1 : a[1] > 1 - 1e-9 ? 2 : 3;
  const memo = new Map();
  const at = (p) => {
    let n = memo.get(key(p));
    if (!n) {
      const next = [];
      for (let i = 0; i < c.n; i++) {
        if ((p.gone >> i) & 1) continue;
        const o = play(c, p, i);
        if (o.type !== 'drive') continue;
        const doze = o.steps.some((x) => x.kind === 'doze');
        next.push({ o, to: o.after, doze, lull: count(o.after.lulled) > count(p.lulled), seen: seen(level, o) });
      }
      memo.set(key(p), (n = { next, ok: s.isSolvable(p), done: p.gone === c.all }));
    }
    return n;
  };
  return { id, level, dots, at };
});

/** One level by one player: the achievements on the way to an empty mat. `tell` hears every tap,
 *  so that a test can hold these against src/core/feats.js (tests/core/feats.test.js). */
export function run({ level, dots, at }, slip, R, tell) {
  let trail = [START], stuck = 0;
  const got = new Set();
  for (;;) {
    const here = at(trail[trail.length - 1]);
    if (here.done) break;
    if (!here.ok) { stuck++; while (!at(trail[trail.length - 1]).ok) trail.pop(); continue; }
    const calm = here.next.filter((x) => !x.doze && !x.lull && (at(x.to).done || at(x.to).next.length));
    // After three dead ends Pip points at a toy that keeps the mat solvable.
    const from = stuck >= 3 ? here.next.filter((x) => at(x.to).ok) : R() < slip || !calm.length ? here.next : calm;
    const x = from[Math.floor(R() * from.length)];
    x.seen.forEach((f) => got.add(f));
    tell?.({ ...x.o, stuck: !at(x.to).ok });
    trail.push(x.to);
  }
  if (got.has('lulled') === false && level.toys.some((t) => t.kind === 'music') && dots > 1) got.add('musicNobodySleeps');
  got.delete('lulled');
  if (!stuck && dots > 1 && level.jacks?.length) got.add('jackNoStuck');
  if (!stuck && dots === 2) got.add('noStuck2');
  if (!stuck && dots === 3) got.add('noStuck3');
  if (stuck) got.add('backAndDone');
  return got;
}

function print() {
  const players = { guesses: 1, 'slips 1 in 4': 0.25, 'looks ahead': 0 };
  const table = {};
  for (const [who, slip] of Object.entries(players)) {
    const R = rnd(3);
    const first = {}, often = {};
    for (let k = 0; k < N; k++) {
      const mine = new Set();
      for (const l of levels) for (const f of run(l, slip, R)) {
        often[f] = (often[f] ?? 0) + 1;
        if (!mine.has(f)) { mine.add(f); (first[f] ??= []).push(l.id); }
      }
    }
    for (const f of Object.keys(often)) {
      const a = first[f].sort((x, y) => x - y);
      (table[f] ??= {})[who] = `level ${a[Math.floor(a.length / 2)]} (${a[0]}-${a[a.length - 1]}), in ${Math.round(often[f] / N)} levels`;
    }
  }
  console.log(`first time in the middle career (earliest-latest), and in how many of the 200 levels, ${N} careers`);
  console.table(table);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) print();
