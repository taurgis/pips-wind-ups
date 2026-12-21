// Pure puzzle rules, shared by the game and the level search.
// A toy is { kind, cells: [[col,row], ...] rear to front, dir: [dx,dy], asleep }.
export const COLS = 5;
export const ROWS = 7;

const inside = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
const key = (c, r) => c + ',' + r;

/** Cells in front of a toy, up to the edge of the mat. */
export function lane(toy) {
  const out = [];
  let [c, r] = toy.cells[toy.cells.length - 1];
  for (;;) {
    c += toy.dir[0]; r += toy.dir[1];
    if (!inside(c, r)) return out;
    out.push([c, r]);
  }
}

/** First toy standing in the way, or -1. `gone` is a bitmask of toys already tidied. */
export function blocker(toys, gone, i) {
  const occupied = new Map();
  toys.forEach((t, j) => {
    if (j === i || gone & (1 << j)) return;
    for (const [c, r] of t.cells) occupied.set(key(c, r), j);
  });
  for (const [c, r] of lane(toys[i])) {
    const hit = occupied.get(key(c, r));
    if (hit !== undefined) return hit;
  }
  return -1;
}

/** Sleepers right next to the road a toy drives, nearest first. */
export function passedSleepers(toys, gone, i) {
  const toy = toys[i];
  const road = [...toy.cells, ...lane(toy)];
  const side = [toy.dir[1], toy.dir[0]];
  const found = [];
  for (const [c, r] of road) {
    for (const s of [1, -1]) {
      const k = key(c + side[0] * s, r + side[1] * s);
      toys.forEach((t, j) => {
        if (j === i || !t.asleep || gone & (1 << j) || found.includes(j)) return;
        if (t.cells.some(([x, y]) => key(x, y) === k)) found.push(j);
      });
    }
  }
  return found;
}

/**
 * Tap toy i. Returns null when it cannot go. Otherwise every toy that drives, in
 * order, plus the sleepers that woke but could not leave and dozed off again.
 */
export function play(toys, gone, i) {
  if (gone & (1 << i) || toys[i].asleep || blocker(toys, gone, i) >= 0) return null;
  const drives = [];
  const awake = [];
  const drive = (j) => {
    const woke = passedSleepers(toys, gone, j).filter((s) => !awake.includes(s));
    gone |= 1 << j;
    awake.push(...woke);
    drives.push({ toy: j, woke });
  };
  drive(i);
  for (;;) {
    const next = awake.find((s) => !(gone & (1 << s)) && blocker(toys, gone, s) < 0);
    if (next === undefined) break;
    drive(next);
  }
  const dozed = awake.filter((s) => !(gone & (1 << s)));
  return { gone, drives, dozed };
}

export function makeSolver(toys) {
  const all = (1 << toys.length) - 1;
  const memo = new Map([[all, true]]);
  const solvable = (gone) => {
    let v = memo.get(gone);
    if (v !== undefined) return v;
    v = false;
    for (let i = 0; i < toys.length && !v; i++) {
      const m = play(toys, gone, i);
      if (m) v = solvable(m.gone);
    }
    memo.set(gone, v);
    return v;
  };
  return { all, solvable };
}
