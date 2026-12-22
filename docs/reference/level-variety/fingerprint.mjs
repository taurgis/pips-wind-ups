import { compile, solver, bits, cellsOf } from './rules.mjs';
export function profile(L, limit) {
  const C = compile(L);
  if (C.problems.length) return { problems: C.problems };
  const { root, memo, over } = solver(C, limit);
  if (over) return { over: true };
  let chain = 0;
  const cause = { doze: 0, lull: 0, flip: 0, stop: 0, beat: 0, other: 0 };
  let trapDepth = Infinity;
  for (const r of memo.values()) for (const { i, t } of r.next) chain = Math.max(chain, bits(t.gone & ~r.s.gone));
  // breadth first over solvable positions, for depth of first trap and causes
  const depth = new Map([[root, 0]]);
  const q = [root];
  for (let h = 0; h < q.length; h++) {
    const r = q[h];
    for (const { i, t, a } of r.next ?? []) {
      if (r.ok && !a.ok) {
        trapDepth = Math.min(trapDepth, depth.get(r) + 1);
        const k = C.kinds[i];
        const c = t.dozed
          ? 'doze'
          : k === 'music' && t.lulled !== r.s.lulled
            ? 'lull'
            : t.sw !== r.s.sw
              ? 'flip'
              : k === 'turtle' && !((t.gone >> i) & 1)
                ? 'stop'
                : C.jacks.length
                  ? 'beat'
                  : 'other';
        cause[c]++;
      }
      if (a.ok && a.next && !depth.has(a)) {
        depth.set(a, depth.get(r) + 1);
        q.push(a);
      }
    }
  }
  // expected number of choice moments along careful play (uniform over good taps)
  const memoC = new Map();
  const cm = (r) => {
    if (!r.next || !r.next.length) return 0;
    if (memoC.has(r)) return memoC.get(r);
    const good = r.next.filter((x) => x.a.ok);
    let v = good.length < r.next.length ? 1 : 0;
    v += good.reduce((s, x) => s + cm(x.a), 0) / good.length;
    memoC.set(r, v);
    return v;
  };
  const moments = root.ok ? cm(root) : 0;
  const relevant = countRelevant(L, C);
  return {
    ok: root.ok,
    win: root.win,
    taps: root.taps,
    states: memo.size,
    chain,
    trapDepth,
    cause,
    moments,
    start: root.next?.length ?? 0,
    relevant,
    C,
    root,
  };
}
// a toy matters if it sleeps, wakes someone, or (directly or through others) must leave before a sleeper's road is clear
function countRelevant(L, C) {
  const n = C.n;
  const lanes = C.lanes[0];
  const blockers = (i) => new Set(lanes[i].map((k) => C.start[k]).filter((j) => j >= 0 && j !== i));
  const asleep = (i) => L.toys[i].sleep;
  const m = new Set();
  L.toys.forEach((t, i) => {
    if (asleep(i) || ['music', 'clock', 'turtle'].includes(t.kind)) m.add(i);
  });
  for (let i = 0; i < n; i++)
    for (const k of [...C.own[i], ...lanes[i]])
      for (const q of C.near[k]) {
        const j = C.start[q];
        if (j >= 0 && j !== i && asleep(j)) m.add(i);
      }
  const need = new Set([...m]);
  const stack = [...m];
  while (stack.length) {
    for (const j of blockers(stack.pop()))
      if (!need.has(j)) {
        need.add(j);
        stack.push(j);
      }
  }
  return { wake: m.size, need: need.size };
}
const ideas = (L) =>
  ['plates', 'switches', 'jacks', 'holes']
    .filter((k) => L[k]?.length)
    .concat(
      [...new Set(L.toys.map((t) => (['frog', 'clock', 'music', 'turtle'].includes(t.kind) ? t.kind : null)).filter(Boolean))],
      L.toys.some((t) => t.pair !== undefined) ? ['friends'] : [],
      L.toys.some((t) => t.sleep === 2) ? ['deep'] : [],
      L.toys.some((t) => t.sleep) ? ['sleep'] : [],
    )
    .sort()
    .join('+');
export function traits(L, p = profile(L)) {
  const band = (v, ...e) => e.filter((x) => v >= x).length;
  return {
    mat: `${L.cols}x${L.rows}${L.holes ? 'h' + JSON.stringify(L.holes) : ''}`,
    ideas: ideas(L),
    toys: L.toys.length,
    asleep: L.toys.filter((t) => t.sleep).length,
    long: Math.min(2, L.toys.filter((t) => t.kind === 'train').length),
    start: p.start,
    chain: p.chain,
    trap: Math.min(p.trapDepth, 3),
    moments: band(p.moments, 0.5, 1.5, 2.5),
    cause:
      Object.entries(p.cause)
        .filter(([, v]) => v)
        .map(([k]) => k)
        .join('+') || 'none',
  };
}
const near1 = new Set(['toys', 'asleep', 'start', 'chain']);
export const shared = (a, b) => Object.keys(a).filter((k) => (near1.has(k) ? Math.abs(a[k] - b[k]) <= 1 : a[k] === b[k])).length;
// layout overlap: share of toys at the same cell with the same direction, best of 8 symmetries
export function overlap(A, B) {
  let best = 0,
    bestCells = 0;
  const setB = new Map(B.toys.flatMap((t) => cellsOf(t).map((c) => [c.join(), t.dir])));
  const cb = setB.size;
  for (let s = 0; s < 8; s++) {
    const cols = s & 4 ? A.rows : A.cols,
      rows = s & 4 ? A.cols : A.rows;
    if (Math.abs(cols - B.cols) > 1 || Math.abs(rows - B.rows) > 1) continue;
    let hit = 0,
      cell = 0,
      ca = 0;
    for (const t of A.toys)
      for (let [c, r] of cellsOf(t)) {
        ca++;
        let x = s & 1 ? A.cols - 1 - c : c,
          y = s & 2 ? A.rows - 1 - r : r;
        let d = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] }[t.dir];
        let dx = s & 1 ? -d[0] : d[0],
          dy = s & 2 ? -d[1] : d[1];
        if (s & 4) {
          [x, y] = [y, x];
          [dx, dy] = [dy, dx];
        }
        const o = setB.get(`${x},${y}`);
        if (o === undefined) continue;
        cell++;
        const dir = dx === 1 ? 'R' : dx === -1 ? 'L' : dy === 1 ? 'D' : 'U';
        if (o === dir) hit++;
      }
    best = Math.max(best, hit / Math.max(ca, cb));
    bestCells = Math.max(bestCells, cell / Math.max(ca, cb));
  }
  return { same: best, cells: bestCells };
}
