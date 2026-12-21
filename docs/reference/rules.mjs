// Reference implementation of the puzzle rules in docs/design.md section 3.
// Written to check the design, not to ship: package A1 ports it to src/core/.
// `node docs/reference/check.mjs` proves it against reference-levels.json.

export const DIRS = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] };
const SIDES = Object.values(DIRS);

/** Cells a toy covers, rear to front. `at` is the rear cell; a train is two cells long. */
export function cellsOf(toy) {
  const [c, r] = toy.at;
  const [dx, dy] = DIRS[toy.dir];
  return toy.kind === 'train' ? [[c, r], [c + dx, r + dy]] : [[c, r]];
}

/**
 * Everything about a level that never changes while playing, as bitmasks (bit i = toy i).
 * lanes[i]  cells toy i drives over after its own cells, plates included
 * blocks[i] toys standing in that lane
 * wakes[i]  sleepers next to any cell toy i starts on or drives over
 */
export function compile(level) {
  const { cols, rows, toys } = level;
  const id = (c, r) => c + r * cols;
  const inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
  const standing = new Map();
  const problems = [];
  toys.forEach((toy, i) => {
    for (const [c, r] of cellsOf(toy)) {
      if (!inside(c, r)) problems.push(`toy ${i} is off the mat`);
      if (standing.has(id(c, r))) problems.push(`toy ${i} overlaps toy ${standing.get(id(c, r))}`);
      standing.set(id(c, r), i);
    }
  });
  const plates = new Map((level.plates || []).map((p) => [id(...p.at), p.dir]));
  for (const k of plates.keys()) if (standing.has(k)) problems.push('a toy is parked on a plate');

  const lanes = [], blocks = [], wakes = [];
  let sleepers = 0, deep = 0;
  toys.forEach((toy, i) => {
    if (toy.sleep) sleepers |= 1 << i;
    if (toy.sleep === 2) deep |= 1 << i;
    const own = cellsOf(toy);
    const seen = new Set(own.map(([c, r]) => id(c, r)));
    const lane = [];
    let dir = toy.dir;
    let [c, r] = own[own.length - 1];
    for (;;) {
      c += DIRS[dir][0]; r += DIRS[dir][1];
      if (!inside(c, r)) break;
      if (seen.has(id(c, r))) { problems.push(`toy ${i} drives over the same cell twice`); break; }
      seen.add(id(c, r));
      lane.push([c, r]);
      const turn = plates.get(id(c, r));
      if (!turn) continue;
      if (DIRS[turn][0] === -DIRS[dir][0] && DIRS[turn][1] === -DIRS[dir][1]) {
        problems.push(`toy ${i} meets a plate head-on`); break;
      }
      dir = turn;
    }
    let block = 0, wake = 0;
    for (const [x, y] of lane) {
      const j = standing.get(id(x, y));
      if (j !== undefined && j !== i) block |= 1 << j;
    }
    for (const [x, y] of [...own, ...lane]) for (const [dx, dy] of SIDES) {
      if (!inside(x + dx, y + dy)) continue;
      const j = standing.get(id(x + dx, y + dy));
      if (j !== undefined && j !== i && toys[j].sleep) wake |= 1 << j;
    }
    lanes.push(lane); blocks.push(block); wakes.push(wake);
  });
  return {
    n: toys.length, lanes, blocks, wakes, sleepers, deep, problems,
    all: 2 ** toys.length - 1, pair: toys.map((t) => t.pair ?? -1),
  };
}

/**
 * Tap toy i. State is two masks: `gone` (in the chest) and `stirred` (deep sleepers
 * that already lost their first nightcap). Returns null when nothing drives.
 */
export function play(level, gone, stirred, i) {
  const { blocks, wakes, pair, sleepers, deep, n } = level;
  if (gone >> i & 1 || sleepers >> i & 1) return null;
  const friend = pair[i];
  if (blocks[i] & ~gone || (friend >= 0 && blocks[friend] & ~gone)) return null;
  const drives = [];
  let awake = 0;
  const drive = (j) => {
    gone |= 1 << j;
    drives.push(j);
    const passed = wakes[j] & ~gone & ~awake;
    const firstPass = passed & deep & ~stirred;
    stirred |= firstPass;
    awake |= passed & ~firstPass;
  };
  drive(i);
  if (friend >= 0) drive(friend);
  for (;;) {
    let next = -1;
    for (let j = 0; j < n && next < 0; j++) {
      if (awake >> j & 1 && !(gone >> j & 1) && !(blocks[j] & ~gone)) next = j;
    }
    if (next < 0) break;
    drive(next);
  }
  return { gone, stirred: stirred & ~gone, drives, dozed: awake & ~gone };
}

/** Exact answers by walking every reachable state (at most a few thousand for 16 toys). */
export function analyse(level) {
  const memo = new Map();
  const visit = (gone, stirred) => {
    if (gone === level.all) return { win: 1, solvable: true, taps: 0 };
    const key = `${gone}/${stirred}`;
    if (memo.has(key)) return memo.get(key);
    let win = 0, choices = 0, solvable = false, taps = Infinity;
    for (let i = 0; i < level.n; i++) {
      if (level.pair[i] >= 0 && level.pair[i] < i) continue; // a pair is one choice
      const move = play(level, gone, stirred, i);
      if (!move) continue;
      const after = visit(move.gone, move.stirred);
      choices++;
      win += after.win;
      if (after.solvable) { solvable = true; taps = Math.min(taps, after.taps + 1); }
    }
    const result = { win: choices ? win / choices : 0, solvable, taps };
    memo.set(key, result);
    return result;
  };
  const start = visit(0, 0);
  return {
    randomWin: start.win, solvable: start.solvable, minTaps: start.taps, states: memo.size,
    isSolvable: (gone, stirred) => visit(gone, stirred).solvable,
  };
}
