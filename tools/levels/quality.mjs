/**
 * What makes a level good enough to ship: docs/design.md section 4 and the
 * quality rules of package A1.
 */
import { DIRS, MAX_COLS, MAX_ROWS, canDrive, cellsOf, compile } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { TEACH_KEYS } from '../../src/contracts.js';

export const LEVELS_PER_ROOM = 8;
export const roomOf = (id) => Math.ceil(id / LEVELS_PER_ROOM);

const span = (min, max = min) => ({ min, max });
const within = (value, { min, max }) => value >= min - 1e-9 && value <= max + 1e-9;
const percent = (value) => `${Math.round(value * 100)}%`;
const written = ({ min, max }, show = String) => (min === max ? show(min) : `${show(min)} to ${show(max)}`);

/** Levels 1-8: each group has its own mat, number of toys and difficulty. */
const PLAYROOM = [
  { last: 3, cols: span(4), rows: span(4, 5), toys: span(4, 8), win: span(1) },
  { last: 6, cols: span(4), rows: span(5, 6), toys: span(6, 8), win: span(1) },
  { last: 8, cols: span(4), rows: span(6), toys: span(8, 9), win: span(0.5, 0.8) },
];
/** Rooms 2 to 5. `win` is the range after the first level of the room. */
const ROOMS = {
  2: { cols: span(4, MAX_COLS), rows: span(6, MAX_ROWS), toys: span(9, 12), win: span(0.55, 0.75) },
  3: { cols: span(MAX_COLS), rows: span(MAX_ROWS), toys: span(10, 13), win: span(0.5, 0.7) },
  4: { cols: span(MAX_COLS), rows: span(MAX_ROWS), toys: span(10, 13), win: span(0.5, 0.7) },
  5: { cols: span(MAX_COLS), rows: span(MAX_ROWS), toys: span(11, 14), win: span(0.35, 0.6) },
};

/**
 * The limits of level `id`. The first level of a room cannot go wrong and may be
 * smaller, because it shows only the new idea. The last level of rooms 2 to 5 is
 * a treat, so it may be easier than the rest of its room.
 */
export function rangeFor(id) {
  const room = roomOf(id);
  if (room === 1) return PLAYROOM.find((group) => id <= group.last);
  const range = ROOMS[room];
  if (!range) return null;
  const place = (id - 1) % LEVELS_PER_ROOM;
  if (place === 0) return { cols: span(4, MAX_COLS), rows: span(6, MAX_ROWS), toys: span(8, range.toys.max), win: span(1) };
  if (place === LEVELS_PER_ROOM - 1) return { ...range, win: span(range.win.min, 1) };
  return range;
}

/** The new idea of each room may not show up before it. */
const IDEAS = [
  { room: 3, name: 'a turning plate', in: (level) => Boolean(level.plates?.length) },
  { room: 4, name: 'friends', in: (level) => level.toys.some((toy) => toy.pair !== undefined) },
  { room: 5, name: 'a deep sleeper', in: (level) => level.toys.some((toy) => toy.sleep === 2) },
];

/** What a level does badly, apart from its range. `compiled` has no problems. */
export function qualityProblems(level, compiled) {
  const problems = [];
  const { toys, cols, rows } = level;
  if (new Set(toys.map((toy) => toy.dir)).size < 3) problems.push('fewer than three directions');

  const cells = toys.flatMap(cellsOf);
  const bare = [
    cells.every(([c]) => c !== 0), cells.every(([c]) => c !== cols - 1),
    cells.every(([, r]) => r !== 0), cells.every(([, r]) => r !== rows - 1),
  ].filter(Boolean).length;
  if (bare >= 2) problems.push(`${bare} sides of the mat have an empty outer row or column`);

  const atStart = toys.filter((_, i) => canDrive(compiled, 0, i)).length;
  if (atStart > 6) problems.push(`${atStart} toys can go at the start, at most 6`);

  toys.forEach((toy, i) => {
    if (toy.sleep && !compiled.wakes.some((mask, j) => j !== i && (mask >> i) & 1)) {
      problems.push(`no toy can wake sleeper ${i}`);
    }
  });

  // A plate turns a toy that leaves it in another direction than it arrived.
  for (const { at: [x, y] } of level.plates ?? []) {
    const used = compiled.lanes.some((lane, i) => lane.some(({ cell: [c, r], dir }, k) => (
      c === x && r === y && dir !== (k ? lane[k - 1].dir : toys[i].dir)
    )));
    if (!used) problems.push(`the plate at ${x},${y} turns no toy`);
  }

  const key = ([c, r]) => `${c},${r}`;
  const roadKeys = (i) => compiled.lanes[i].map(({ cell }) => key(cell));
  toys.forEach((toy, i) => {
    const j = toy.pair;
    if (j === undefined || j < i) return;
    const mine = cellsOf(toy);
    const theirs = cellsOf(toys[j]);
    const beside = mine.some(([c, r]) => theirs.some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));
    if (!beside) problems.push(`friends ${i} and ${j} do not stand next to each other`);
    // Neither road may cross the other road, or the friend itself.
    const friendSide = new Set([...roadKeys(j), ...theirs.map(key)]);
    const ownCells = new Set(mine.map(key));
    if (roadKeys(i).some((cell) => friendSide.has(cell)) || roadKeys(j).some((cell) => ownCells.has(cell))) {
      problems.push(`the roads of friends ${i} and ${j} touch`);
    }
  });
  return problems;
}

/**
 * The same layout seen in a mirror or turned around gives the same text.
 * Kinds and colours do not count; the length of a train does.
 */
export function shapeOf(level) {
  const nameOf = ([x, y]) => (x === 1 ? 'R' : x === -1 ? 'L' : y === 1 ? 'D' : 'U');
  const texts = [];
  for (let turn = 0; turn < 8; turn++) {
    const mirror = turn & 1;
    const flip = turn & 2;
    const swap = turn & 4;
    const cols = swap ? level.rows : level.cols;
    const rows = swap ? level.cols : level.rows;
    const place = ([c, r]) => {
      const x = mirror ? level.cols - 1 - c : c;
      const y = flip ? level.rows - 1 - r : r;
      return swap ? `${y},${x}` : `${x},${y}`;
    };
    const face = (dir) => {
      const [dx, dy] = DIRS[dir];
      const x = mirror ? -dx : dx;
      const y = flip ? -dy : dy;
      return nameOf(swap ? [y, x] : [x, y]);
    };
    const one = (toy) => `${cellsOf(toy).map(place).join('+')}${face(toy.dir)}${toy.sleep ?? ''}`;
    const toys = level.toys.map((toy) => one(toy) + (toy.pair === undefined ? '' : `&${one(level.toys[toy.pair])}`));
    const plates = (level.plates ?? []).map((plate) => `${place(plate.at)}${face(plate.dir)}`);
    texts.push(`${cols}x${rows}|${toys.sort().join(' ')}|${plates.sort().join(' ')}`);
  }
  return texts.sort()[0];
}

/** Every problem of one level on its own, and what the solver found (null when the data is broken). */
export function checkLevel(level) {
  const compiled = compile(level);
  if (compiled.problems.length) return { problems: compiled.problems, stats: null };
  const stats = createSolver(compiled).analyse();
  const problems = [];
  if (!stats.solvable) problems.push('cannot be solved');

  const range = rangeFor(level.id);
  if (!range || level.room !== roomOf(level.id)) {
    problems.push(`level ${level.id} belongs in room ${roomOf(level.id)}, not ${level.room}`);
  } else {
    for (const [name, value] of [['cols', level.cols], ['rows', level.rows]]) {
      if (!within(value, range[name])) problems.push(`${value} ${name}, expected ${written(range[name])}`);
    }
    if (!within(level.toys.length, range.toys)) problems.push(`${level.toys.length} toys, expected ${written(range.toys)}`);
    if (stats.solvable && !within(stats.randomWin, range.win)) {
      problems.push(`random tapping wins ${percent(stats.randomWin)}, expected ${written(range.win, percent)}`);
    }
  }
  for (const idea of IDEAS) {
    if (level.room < idea.room && idea.in(level)) problems.push(`has ${idea.name}, which room ${idea.room} introduces`);
    if (level.id === (idea.room - 1) * LEVELS_PER_ROOM + 1 && !idea.in(level)) {
      problems.push(`is the first level of room ${idea.room} and has no ${idea.name.replace(/^a /, '')}`);
    }
  }
  if (level.id <= 3 && level.toys.some((toy) => toy.sleep)) problems.push('has a sleeper before level 4');

  if (level.teach !== undefined && !TEACH_KEYS.includes(level.teach)) problems.push(`unknown teach key "${level.teach}"`);
  if (level.hand?.some((i) => !level.toys[i])) problems.push('the hand points at a toy that does not exist');

  return { problems: [...problems, ...qualityProblems(level, compiled)], stats };
}

/** Every problem of a list of levels, as `level 3: ...` lines. */
export function checkLevels(levels, standIn = null) {
  const lines = [];
  const shapes = new Map();
  let previous = 0;
  for (const level of levels) {
    if (level.id !== previous + 1) lines.push(`level ${level.id}: comes after level ${previous}; numbers must count up by one`);
    previous = level.id;
    // The stand-in of package A0 only has to work; package B3 replaces it.
    if (standIn && JSON.stringify(level) === standIn) continue;
    const { problems } = checkLevel(level);
    lines.push(...problems.map((problem) => `level ${level.id}: ${problem}`));
    if (compile(level).problems.length) continue;
    const shape = shapeOf(level);
    if (shapes.has(shape)) lines.push(`level ${level.id}: is level ${shapes.get(shape)} again, mirrored or turned`);
    else shapes.set(shape, level.id);
  }
  return lines;
}
