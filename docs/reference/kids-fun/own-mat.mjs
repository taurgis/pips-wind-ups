// node docs/reference/kids-fun/own-mat.mjs
// A child puts toys on a mat without a plan. How often can it be solved, and how often does turning one toy repair it?
import { cellsOf, compile, DIRS, solver } from '../level-variety/rules.mjs';
import { rnd } from '../level-variety/search.mjs';

const D = Object.keys(DIRS);
const R = rnd(11);
const int = (a, b) => a + Math.floor(R() * (b - a + 1));
const solvable = (L) => { const C = compile(L); return !C.problems.length && solver(C).root.ok; };
function build(cols, rows, n, sleepers) {
  const taken = new Set(), toys = [];
  while (toys.length < n) {
    const toy = { kind: R() < 0.2 ? 'train' : 'robot', at: [int(0, cols - 1), int(0, rows - 1)], dir: D[int(0, 3)] };
    const cs = cellsOf(toy);
    if (cs.some(([c, r]) => c < 0 || r < 0 || c >= cols || r >= rows || taken.has(`${c},${r}`))) continue;
    cs.forEach((c) => taken.add(String(c)));
    toys.push(toy);
  }
  for (let i = 0; i < sleepers; i++) toys[i].sleep = 1;
  return { cols, rows, toys };
}
for (const [cols, rows, n, z] of [[4, 5, 4, 0], [4, 5, 6, 0], [4, 5, 6, 1], [4, 5, 8, 2], [5, 6, 8, 1], [5, 6, 10, 2]]) {
  const N = 4000;
  let ok = 0, turn = 0, wakeOrTurn = 0, worst = 0;
  for (let i = 0; i < N; i++) {
    const L = build(cols, rows, n, z);
    if (solvable(L)) { ok++; continue; }
    const t0 = performance.now();
    const tries = L.toys.flatMap((t, j) => t.kind === 'train' ? [] : D.filter((d) => d !== t.dir).map((d) => ({ ...L, toys: L.toys.map((u, k) => (k === j ? { ...u, dir: d } : u)) })));
    const wake = L.toys.flatMap((t, j) => (t.sleep ? [{ ...L, toys: L.toys.map((u, k) => (k === j ? { ...u, sleep: undefined } : u)) }] : []));
    if (tries.some(solvable)) { turn++; wakeOrTurn++; } else if (wake.some(solvable)) wakeOrTurn++;
    worst = Math.max(worst, performance.now() - t0);
  }
  const pc = (v) => `${Math.round((100 * v) / N)}%`;
  console.log(`${cols}x${rows}, ${n} toys, ${z} asleep: solvable ${pc(ok)}, after turning one toy ${pc(ok + turn)}, or waking one ${pc(ok + wakeOrTurn)}, slowest search for a repair ${worst.toFixed(1)} ms`);
}
