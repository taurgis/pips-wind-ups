// Prototype of the rules in docs/research/level-variety.md section 5. It gives the same answers as src/core/ on levels 1-40.
// It also knows the turtle and the switch, which are in reserve. Compare with it; do not copy it into src/.
export const DIRS = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] };
const SIDES = Object.values(DIRS);
export const cellsOf = (t) => (t.kind === 'train' ? [t.at, [t.at[0] + DIRS[t.dir][0], t.at[1] + DIRS[t.dir][1]]] : [t.at]);
export function compile(L) {
  const { cols, rows, toys } = L,
    P = [],
    n = toys.length,
    id = (c, r) => c + r * cols;
  const holes = new Set((L.holes ?? []).map(([c, r]) => id(c, r)));
  const inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !holes.has(id(c, r));
  const start = new Int8Array(cols * rows).fill(-1);
  toys.forEach((t, i) =>
    cellsOf(t).forEach(([c, r]) => {
      if (!inside(c, r)) P.push('off');
      else if (start[id(c, r)] >= 0) P.push('overlap');
      else start[id(c, r)] = i;
    }),
  );
  const plates = new Map((L.plates ?? []).map((p) => [id(...p.at), p.dir]));
  const switches = L.switches ?? [];
  const swAt = new Map(switches.map((s, k) => [id(...s.at), k]));
  const jacks = L.jacks ?? [];
  const jackAt = new Map(jacks.map((s, k) => [id(...s.at), k]));
  for (const k of [...plates.keys(), ...swAt.keys(), ...jackAt.keys()])
    if (start[k] >= 0 || holes.has(k)) P.push('parked on tile');
  if (new Set([...plates.keys(), ...swAt.keys(), ...jackAt.keys()]).size !== plates.size + swAt.size + jackAt.size)
    P.push('two tiles');
  if (P.length) return { problems: P, L };
  const S = 1 << switches.length;
  // lanes[sw][i] = [{c,sw:switchIndex|-1}] ids
  const lanes = [],
    flips = [];
  for (let sw = 0; sw < S; sw++) {
    const ls = [],
      fs = [];
    toys.forEach((t, i) => {
      const own = cellsOf(t);
      const seen = new Set(own.map((c) => id(...c)));
      let d = t.dir,
        [c, r] = own.at(-1);
      const lane = [];
      let flip = 0;
      const step = t.kind === 'frog' ? 2 : 1;
      for (;;) {
        c += DIRS[d][0] * step;
        r += DIRS[d][1] * step;
        if (!inside(c, r)) {
          // a frog may land beyond a hole only outside the mat
          break;
        }
        const k = id(c, r);
        if (seen.has(k)) {
          P.push('loop ' + i);
          break;
        }
        seen.add(k);
        lane.push(k);
        let turn = plates.get(k);
        if (swAt.has(k)) {
          const q = swAt.get(k);
          turn = switches[q].dirs[(sw >> q) & 1];
          flip |= 1 << q;
        }
        if (turn) {
          if (DIRS[turn][0] === -DIRS[d][0] && DIRS[turn][1] === -DIRS[d][1]) {
            P.push('head-on ' + i);
            break;
          }
          d = turn;
        }
      }
      ls.push(lane);
      fs.push(flip);
    });
    lanes.push(ls);
    flips.push(fs);
  }
  if (P.length) return { problems: P, L };
  const near = Array.from({ length: cols * rows }, (_, k) => {
    const c = k % cols,
      r = (k / cols) | 0;
    return SIDES.map(([x, y]) => [c + x, r + y])
      .filter(([x, y]) => inside(x, y))
      .map(([x, y]) => id(x, y));
  });
  let sleepers = 0,
    deep = 0;
  toys.forEach((t, i) => {
    if (t.sleep) sleepers |= 1 << i;
    if (t.sleep === 2) deep |= 1 << i;
  });
  const turtles = toys.map((t, i) => (t.kind === 'turtle' ? i : -1)).filter((i) => i >= 0);
  const own = toys.map((t) => cellsOf(t).map((c) => id(...c)));
  toys.forEach((t, i) => {
    const special = ['turtle', 'music', 'clock'].includes(t.kind);
    if (special && (t.sleep || t.pair !== undefined)) P.push('special asleep/friend');
    if (t.kind === 'turtle')
      for (const ls of lanes) for (const k of ls[i]) if (plates.has(k) || swAt.has(k) || jackAt.has(k)) P.push('turtle on tile');
    if (t.sleep) for (const ls of lanes) for (const k of ls[i]) if (swAt.has(k)) P.push('sleeper over switch');
    if (t.kind === 'music')
      for (const ls of lanes) {
        for (const k of [...own[i], ...ls[i]])
          for (const q of near[k]) {
            const j = start[q];
            if (j >= 0 && j !== i && (toys[j].pair !== undefined || ['turtle', 'music'].includes(toys[j].kind)))
              P.push('music beside friend/turtle');
          }
        for (const u of turtles)
          for (const k of ls[i])
            if (lanes[0][u].includes(k) || lanes[0][u].some((q) => near[k].includes(q))) P.push('music beside turtle road');
      }
  });
  if (P.length) return { problems: [...new Set(P)], L };
  return {
    L,
    n,
    all: 2 ** n - 1,
    lanes,
    flips,
    near,
    own,
    start,
    sleepers,
    deep,
    turtles,
    jackAt,
    jacks,
    swAt,
    problems: [],
    pair: toys.map((t) => t.pair ?? -1),
    kinds: toys.map((t) => t.kind),
    cells: cols * rows,
  };
}
export const START = () => ({ gone: 0, stirred: 0, lulled: 0, sw: 0, beat: 0, prog: 0 });
export function keyOf(C, s) {
  // compact
  let d = 0,
    b = 1;
  for (let i = 0; i < C.n; i++)
    if ((C.deep >> i) & 1) {
      if ((s.stirred >> i) & 1) d += b;
      b *= 2;
    }
  return s.gone + 65536 * (d + 8 * (s.prog + 512 * (s.sw + 4 * (s.beat + 4 * s.lulled))));
}
const progOf = (C, s, i) => {
  const k = C.turtles.indexOf(i);
  return k < 0 ? 0 : (s.prog >> (3 * k)) & 7;
};
function board(C, s) {
  const b = new Int8Array(C.cells).fill(-1);
  for (let i = 0; i < C.n; i++) {
    if ((s.gone >> i) & 1) continue;
    const p = progOf(C, s, i);
    if (p) b[C.lanes[0][i][p - 1]] = i;
    else for (const k of C.own[i]) b[k] = i;
  }
  for (const [k, q] of C.jackAt) if (((C.jacks[q].up ? 1 : 0) ^ s.beat) & 1) b[k] = 99;
  return b;
}
export function free(C, s, b, i) {
  // free cells ahead, and by
  const lane = C.lanes[s.sw][i],
    p = progOf(C, s, i);
  let f = 0;
  for (let k = p; k < lane.length; k++) {
    const o = b[lane[k]];
    if (o >= 0 && o !== i) return { f, by: o };
    f++;
  }
  return { f, by: -1 };
}
const asleep = (C, s, i) => ((C.sleepers | s.lulled) >> i) & 1;
export function canDrive(C, s, i, b = board(C, s)) {
  if ((s.gone >> i) & 1 || asleep(C, s, i)) return false;
  const r = free(C, s, b, i);
  if (C.kinds[i] === 'turtle') return r.by < 0 || r.f > 0;
  if (r.by >= 0) return false;
  const p = C.pair[i];
  return p < 0 || free(C, s, b, p).by < 0;
}
// order: optional picker for chain order (confluence test)
export function move(C, s0, i, pick, log) {
  let b = board(C, s0);
  if (!canDrive(C, s0, i, b)) return null;
  const s = { ...s0 };
  let awake = 0;
  const queue = [];
  const visit = (k, by, seen) => {
    for (const q of C.near[k]) {
      const j = b[q];
      if (j < 0 || j === 99 || j === by || (s.gone >> j) & 1 || (seen >> j) & 1) continue;
      seen |= 1 << j;
      touch(j, by);
    }
    return seen;
  };
  const touch = (j, by) => {
    const bit = 1 << j;
    if (C.kinds[by] === 'music') {
      if (!asleep(C, s, j)) {
        s.lulled |= bit;
      }
      return;
    }
    if (!asleep(C, s, j) || awake & bit) return;
    if (C.deep & ~s.stirred & bit && !(s.lulled & bit)) {
      s.stirred |= bit;
      return;
    }
    awake |= bit;
    queue.push(j);
  };
  const drive = (ids) => {
    // friends together: sleepers see them as one toy each
    const partial = C.kinds[ids[0]] === 'turtle' ? free(C, s, b, ids[0]) : null;
    const jobs = [];
    for (const j of ids) {
      const p = progOf(C, s, j);
      const from = p ? [C.lanes[0][j][p - 1]] : C.own[j];
      const lane = C.lanes[s.sw][j].slice(p, partial ? p + partial.f : undefined);
      jobs.push([j, from, lane]);
    }
    if (partial && partial.by >= 0) {
      const k = C.turtles.indexOf(ids[0]);
      const p = progOf(C, s, ids[0]);
      s.prog = (s.prog & ~(7 << (3 * k))) | ((p + partial.f) << (3 * k));
    } else
      for (const j of ids) {
        s.gone |= 1 << j;
        const k = C.turtles.indexOf(j);
        if (k >= 0) s.prog &= ~(7 << (3 * k));
      }
    for (const [j, from, lane] of jobs) {
      let seen = 1 << j;
      if (C.kinds[j] === 'clock')
        for (let t = 0; t < C.n; t++)
          if (t !== j && !((s.gone >> t) & 1)) {
            seen |= 1 << t;
            touch(t, j);
          }
      for (const k of [...from, ...lane]) seen = visit(k, j, seen);
    }
    for (const [j] of jobs) s.sw ^= C.flips[s0.sw][j] & (partial ? 0 : ~0);
    b = board(C, s);
  };
  drive(C.pair[i] < 0 ? [i] : [i, C.pair[i]]);
  for (;;) {
    const ready = queue.filter((j) => !((s.gone >> j) & 1) && free(C, s, b, j).by < 0);
    if (!ready.length) break;
    const j = pick ? ready[pick(ready.length)] : ready[0];
    s.lulled &= ~(1 << j);
    drive([j]);
  }
  const dozed = awake & ~s.gone;
  s.stirred &= ~s.gone;
  s.lulled &= ~s.gone;
  if (C.jacks.length) s.beat ^= 1;
  if (log) log.dozed = dozed;
  s.dozed = dozed;
  return s;
}
export const bits = (m) => {
  let c = 0;
  for (; m; m &= m - 1) c++;
  return c;
};
export function solver(C, limit = Infinity) {
  const memo = new Map();
  const choices = [];
  for (let i = 0; i < C.n; i++) if (C.pair[i] < 0 || C.pair[i] > i) choices.push(i);
  let over = false;
  const visit = (s) => {
    if (s.gone === C.all) return { win: 1, taps: 0, ok: true };
    const k = keyOf(C, s);
    let r = memo.get(k);
    if (r) return r;
    if (memo.size > limit) {
      over = true;
      return { win: 0, taps: Infinity, ok: false };
    }
    r = { win: 0, taps: Infinity, ok: false, s, next: [] };
    memo.set(k, r);
    const b = board(C, s);
    for (const i of choices) {
      if (!canDrive(C, s, i, b)) continue;
      const t = move(C, s, i);
      const a = visit(t);
      r.next.push({ i, t, a });
      r.win += a.win;
      r.taps = Math.min(r.taps, a.taps + 1);
      if (a.ok) r.ok = true;
    }
    if (r.next.length) r.win /= r.next.length;
    return r;
  };
  const root = visit(START());
  return { root, memo, over, choices };
}
