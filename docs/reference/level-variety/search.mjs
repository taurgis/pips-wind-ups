import { compile, DIRS, cellsOf, canDrive, START } from './rules.mjs';
import { profile } from './fingerprint.mjs';
export function rnd(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const D = Object.keys(DIRS);
// o: cols,rows,toys,sleep,deep,pairs,plates,switches,jacks,frog,clock,music,turtle,train,holes
export function layout(R, o) {
  const int = (a, b) => a + Math.floor(R() * (b - a + 1)),
    pick = (l) => l[Math.floor(R() * l.length)],
    n = (v) => (Array.isArray(v) ? int(...v) : (v ?? 0));
  const cols = n(o.cols ?? 5),
    rows = n(o.rows ?? 7),
    taken = new Set((o.holes ?? []).map(String)),
    L = { cols, rows, toys: [] };
  if (o.holes) L.holes = o.holes;
  const cell = () => [int(0, cols - 1), int(0, rows - 1)];
  const tile = (k, f) => {
    const a = [];
    for (let i = n(o[k]), t = 0; i > 0 && t < 50; t++) {
      const c = cell();
      if (taken.has(String(c))) continue;
      taken.add(String(c));
      a.push(f(c));
      i--;
    }
    if (a.length) L[k] = a;
  };
  tile('plates', (at) => ({ at, dir: pick(D) }));
  tile('switches', (at) => {
    const a = pick(D);
    let b;
    do b = pick(D);
    while (b === a);
    return { at, dirs: [a, b] };
  });
  tile('jacks', (at) => ({ at, up: R() < 0.5 }));
  const want = [];
  for (const k of ['frog', 'clock', 'music', 'turtle', 'train']) for (let i = n(o[k]); i > 0; i--) want.push(k);
  const total = n(o.toys);
  while (want.length < total) want.push('robot');
  for (const kind of want) {
    let ok = false;
    for (let t = 0; t < 60 && !ok; t++) {
      const toy = { kind, at: cell(), dir: pick(D) };
      const cs = cellsOf(toy);
      if (cs.some(([c, r]) => c < 0 || r < 0 || c >= cols || r >= rows || taken.has(`${c},${r}`))) continue;
      // never face each other head-on along a straight lane: cheap filter
      const [dx, dy] = DIRS[toy.dir];
      let [c, r] = cs.at(-1),
        bad = false;
      for (;;) {
        c += dx;
        r += dy;
        if (c < 0 || r < 0 || c >= cols || r >= rows) break;
        const j = L.toys.find((u) => cellsOf(u).some(([x, y]) => x === c && y === r));
        if (
          j &&
          DIRS[j.dir][0] === -dx &&
          DIRS[j.dir][1] === -dy &&
          !L.plates &&
          !L.switches &&
          kind !== 'frog' &&
          j.kind !== 'frog'
        ) {
          bad = true;
          break;
        }
      }
      if (bad) continue;
      cs.forEach((x) => taken.add(String(x)));
      L.toys.push(toy);
      ok = true;
    }
    if (!ok) return null;
  }
  const plain = () =>
    L.toys
      .map((_, i) => i)
      .filter((i) => ['robot', 'frog'].includes(L.toys[i].kind) && !L.toys[i].sleep && L.toys[i].pair === undefined);
  for (let i = n(o.deep); i > 0; i--) {
    const p = plain();
    if (!p.length) return null;
    L.toys[pick(p)].sleep = 2;
  }
  for (let i = n(o.sleep); i > 0; i--) {
    const p = plain();
    if (!p.length) return null;
    L.toys[pick(p)].sleep = 1;
  }
  for (let i = n(o.pairs); i > 0; i--) {
    const p = plain().filter((i) => L.toys[i].kind === 'robot');
    const a = pick(p);
    if (a === undefined) return null;
    const b = p.find(
      (j) => j !== a && Math.abs(L.toys[a].at[0] - L.toys[j].at[0]) + Math.abs(L.toys[a].at[1] - L.toys[j].at[1]) === 1,
    );
    if (b === undefined) return null;
    L.toys[a].pair = b;
    L.toys[b].pair = a;
  }
  return L;
}
export function quality(L, C) {
  const dirs = new Set(L.toys.map((t) => t.dir)).size;
  if (dirs < 3) return false;
  const cs = L.toys.flatMap(cellsOf);
  const bare =
    [0, L.cols - 1].filter((x) => cs.every(([c]) => c !== x)).length +
    [0, L.rows - 1].filter((y) => cs.every(([, r]) => r !== y)).length;
  if (bare >= 2) return false;
  for (const t of ['plates', 'switches'])
    for (const p of L[t] ?? []) {
      const k = p.at[0] + p.at[1] * L.cols;
      const users = C.lanes[0].filter((l) => l.includes(k)).length;
      if (users < (t === 'switches' ? 2 : 1)) return false;
    }
  for (const p of L.jacks ?? []) {
    const k = p.at[0] + p.at[1] * L.cols;
    if (!C.lanes[0].some((l) => l.includes(k))) return false;
  }
  return true;
}
export function search(o, { seed = 1, tries = 200000, count = 20, accept = () => true, ms = 60000, limit = 60000 } = {}) {
  const R = rnd(seed),
    out = [];
  const t0 = performance.now();
  let made = 0,
    valid = 0,
    solv = 0,
    i = 0;
  for (; i < tries && out.length < count && performance.now() - t0 < ms; i++) {
    const L = layout(R, o);
    if (!L) continue;
    made++;
    const C = compile(L);
    if (C.problems.length || !quality(L, C)) continue;
    if (!L.toys.some((_, j) => canDrive(C, START(), j))) continue;
    valid++;
    const p = profile(L, limit);
    if (!p.ok) continue;
    solv++;
    if (accept(p, L)) out.push({ L, p });
  }
  return { out, stats: { tries: i, made, valid, solv, kept: out.length, s: ((performance.now() - t0) / 1000).toFixed(1) } };
}
const A = { R: '>', L: '<', D: 'v', U: '^' },
  K = { robot: 'R', train: 'T', frog: 'F', clock: 'C', music: 'M', turtle: 'S' };
export function draw(L) {
  const g = Array.from({ length: L.rows }, () => Array(L.cols).fill('  .  '));
  for (const [c, r] of L.holes ?? []) g[r][c] = '     ';
  for (const p of L.plates ?? []) g[p.at[1]][p.at[0]] = ` [${A[p.dir]}] `;
  for (const p of L.switches ?? []) g[p.at[1]][p.at[0]] = `{${A[p.dirs[0]]}/${A[p.dirs[1]]}}`;
  for (const p of L.jacks ?? []) g[p.at[1]][p.at[0]] = p.up ? ' (J) ' : ' ( ) ';
  L.toys.forEach((t, i) => {
    const cs = cellsOf(t);
    const [c, r] = cs.at(-1);
    g[r][c] =
      String(i).padStart(2) + K[t.kind] + A[t.dir] + (t.sleep === 2 ? 'Z' : t.sleep ? 'z' : t.pair !== undefined ? '&' : ' ');
    if (cs[1]) g[cs[0][1]][cs[0][0]] = String(i).padStart(2) + '== ';
  });
  return g.map((r) => r.join(' ')).join('\n');
}
