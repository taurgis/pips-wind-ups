/**
 * @file STUB for package A1. Straight roads only: no waking, plates or friends.
 * A1 ports `docs/reference/rules.mjs` here and keeps the Outcome shape of `contracts.js`.
 */

const STEP = { R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] };

/** Cells a toy covers, rear to front. */
export function cellsOf(toy) {
  const [c, r] = toy.at;
  const [dx, dy] = STEP[toy.dir];
  return toy.kind === 'train' ? [[c, r], [c + dx, r + dy]] : [[c, r]];
}

/** @param {import('../contracts.js').Level} level */
export function compile(level) {
  const standing = new Map();
  level.toys.forEach((toy, i) => {
    for (const cell of cellsOf(toy)) standing.set(cell.join(), i);
  });
  const lanes = level.toys.map((toy) => {
    const own = cellsOf(toy);
    const [dx, dy] = STEP[toy.dir];
    let [c, r] = own[own.length - 1];
    const lane = [];
    for (;;) {
      c += dx;
      r += dy;
      if (c < 0 || r < 0 || c >= level.cols || r >= level.rows) return lane;
      lane.push([c, r]);
    }
  });
  return { level, standing, lanes, n: level.toys.length, all: 2 ** level.toys.length - 1 };
}

/** The free cells in front of toy `i` and the toy in the way (-1: the road is clear). */
export function road(compiled, gone, i) {
  const path = [];
  for (const cell of compiled.lanes[i]) {
    const other = compiled.standing.get(cell.join());
    if (other !== undefined && !((gone >> other) & 1)) return { by: other, path };
    path.push(cell);
  }
  return { by: -1, path };
}
