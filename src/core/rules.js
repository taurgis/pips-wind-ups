/**
 * @file The rules of docs/design.md section 3. No DOM and no chance: the same tap
 * on the same position always gives the same Outcome.
 *
 * A position is two bitmasks (bit i = toy i): `gone` (in the chest) and `stirred`
 * (deep sleepers that lost their first nightcap).
 *
 * In every path of an Outcome the `dir` of a cell is the way the toy leaves that
 * cell, so a cell with a plate carries the plate's arrow. The last cell of a
 * `Driver.path` carries `exit`.
 */

import { lengthOf } from './toys.js';

export const DIRS = Object.freeze({ R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] });
const SIDES = Object.values(DIRS);

/** The largest mat and the most toys a level may have. */
export const MAX_COLS = 5;
export const MAX_ROWS = 7;
const MAX_TOYS = 16;

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Position} Position */
/** @typedef {import('../contracts.js').Cell} Cell */
/** `by` drives past sleeper `toy` at index `at` of its road (-1: while still parked). */
/** @typedef {{ by: number, toy: number, at: number }} Pass */

/** Cells a toy covers, rear to front. `at` is the rear cell. */
export function cellsOf(toy) {
  const [c, r] = toy.at;
  const [dx, dy] = DIRS[toy.dir];
  return Array.from({ length: lengthOf(toy.kind) }, (_, k) => [c + dx * k, r + dy * k]);
}

/** Everything that is wrong with the data itself, before any toy moves. */
function dataProblems(level) {
  const { cols, rows, toys, plates = [] } = level;
  const whole = (value, max) => Number.isInteger(value) && value >= 1 && value <= max;
  const problems = [];
  if (!whole(cols, MAX_COLS) || !whole(rows, MAX_ROWS)) problems.push(`the mat is ${cols}x${rows}, at most ${MAX_COLS}x${MAX_ROWS}`);
  if (!toys.length || toys.length > MAX_TOYS) problems.push(`${toys.length} toys, from 1 to ${MAX_TOYS} are possible`);
  toys.forEach((toy, i) => {
    if (!DIRS[toy.dir]) problems.push(`toy ${i} faces "${toy.dir}"`);
    if (toy.sleep !== undefined && toy.sleep !== 1 && toy.sleep !== 2) problems.push(`toy ${i} has sleep ${toy.sleep}`);
    if (toy.pair === undefined) return;
    const friend = toys[toy.pair];
    if (!friend || toy.pair === i || friend.pair !== i) problems.push(`toy ${i} has no friend that points back`);
    else if (toy.sleep) problems.push(`toy ${i} is a friend and asleep`);
  });
  for (const plate of plates) if (!DIRS[plate.dir]) problems.push(`a plate points "${plate.dir}"`);
  return problems;
}

/** The road of one toy: the cells in front of it until the edge, turned by plates. */
function roadOf(toy, i, inside, id, plates, problems) {
  const own = cellsOf(toy);
  const seen = new Set(own.map(([c, r]) => id(c, r)));
  const lane = [];
  let dir = toy.dir;
  let [c, r] = own[own.length - 1];
  for (;;) {
    c += DIRS[dir][0];
    r += DIRS[dir][1];
    if (!inside(c, r)) return { lane, exit: dir };
    if (seen.has(id(c, r))) {
      problems.push(`toy ${i} drives over the same cell twice`);
      return { lane, exit: dir };
    }
    seen.add(id(c, r));
    const turn = plates.get(id(c, r));
    if (turn) {
      if (DIRS[turn][0] === -DIRS[dir][0] && DIRS[turn][1] === -DIRS[dir][1]) {
        problems.push(`toy ${i} meets a plate head-on`);
        return { lane, exit: dir };
      }
      dir = turn;
    }
    lane.push({ cell: [c, r], dir });
  }
}

/**
 * Everything about a level that never changes while it is played. A level with
 * `problems` may not be played; the level checker refuses it.
 * @param {Level} level
 */
export function compile(level) {
  const { cols, rows, toys } = level;
  const problems = dataProblems(level);
  const none = {
    level, cols, rows, n: 0, all: 0, pair: [], sleepers: 0, deep: 0,
    lanes: [], exits: [], blocks: [], passes: [], wakes: [], events: [], standing: new Map(), problems,
  };
  if (problems.length) return none;

  const id = (c, r) => c + r * cols;
  const inside = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
  const standing = new Map();
  toys.forEach((toy, i) => {
    for (const [c, r] of cellsOf(toy)) {
      if (!inside(c, r)) problems.push(`toy ${i} is off the mat`);
      else if (standing.has(id(c, r))) problems.push(`toy ${i} overlaps toy ${standing.get(id(c, r))}`);
      else standing.set(id(c, r), i);
    }
  });
  const plates = new Map();
  for (const { at: [c, r], dir } of level.plates ?? []) {
    if (!inside(c, r)) problems.push('a plate is off the mat');
    else if (plates.has(id(c, r))) problems.push('two plates share a cell');
    else if (standing.has(id(c, r))) problems.push('a toy is parked on a plate');
    plates.set(id(c, r), dir);
  }

  const lanes = [], exits = [], blocks = [], passes = [], wakes = [];
  let sleepers = 0;
  let deep = 0;
  toys.forEach((toy, i) => {
    if (toy.sleep) sleepers |= 1 << i;
    if (toy.sleep === 2) deep |= 1 << i;
    const { lane, exit } = roadOf(toy, i, inside, id, plates, problems);
    let block = 0;
    for (const { cell: [c, r] } of lane) {
      const j = standing.get(id(c, r));
      if (j !== undefined && j !== i) block |= 1 << j;
    }
    // Every sleeper next to a cell the toy starts on (-1) or drives over, first time only.
    const list = [];
    let wake = 0;
    const visit = ([x, y], at) => {
      for (const [dx, dy] of SIDES) {
        if (!inside(x + dx, y + dy)) continue;
        const j = standing.get(id(x + dx, y + dy));
        if (j === undefined || j === i || !toys[j].sleep || (wake >> j) & 1) continue;
        wake |= 1 << j;
        list.push({ by: i, toy: j, at });
      }
    };
    for (const cell of cellsOf(toy)) visit(cell, -1);
    lane.forEach(({ cell }, at) => visit(cell, at));
    lanes.push(lane);
    exits.push(exit);
    blocks.push(block);
    passes.push(list);
    wakes.push(wake);
  });

  const pair = toys.map((toy) => toy.pair ?? -1);
  // What a tap on toy i passes, in the order it happens: friends drive side by side.
  const events = passes.map((list, i) => (pair[i] < 0 ? list : [...list, ...passes[pair[i]]].sort((a, b) => a.at - b.at)));

  return { ...none, n: toys.length, all: 2 ** toys.length - 1, pair, sleepers, deep, lanes, exits, blocks, passes, wakes, events, standing };
}

/** True when nothing stands on the road of toy `i`. */
const isClear = (compiled, gone, i) => !(compiled.blocks[i] & ~gone);

/** True when a tap on toy `i` makes it drive: it is awake, still there, and it and its friend have a clear road. */
export function canDrive(compiled, gone, i) {
  if ((gone >> i) & 1 || (compiled.sleepers >> i) & 1) return false;
  const friend = compiled.pair[i];
  return isClear(compiled, gone, i) && (friend < 0 || isClear(compiled, gone, friend));
}

/** The free part of the road of toy `i` and the first toy in the way (-1: the road is clear). */
export function road(compiled, gone, i) {
  const path = [];
  for (const { cell, dir } of compiled.lanes[i]) {
    const other = compiled.standing.get(cell[0] + cell[1] * compiled.cols);
    if (other !== undefined && !((gone >> other) & 1)) return { by: other, path };
    path.push({ cell, dir });
  }
  return { by: -1, path };
}

/**
 * Tap toy `i` and play the whole chain. Returns the new masks, or null when the
 * tap changes nothing. With `steps` (an array) it also tells what happened; the
 * solver leaves that out, because it only needs the masks.
 */
export function move(compiled, gone, stirred, i, steps) {
  if (!canDrive(compiled, gone, i)) return null;
  const { pair, deep, n, events } = compiled;
  // Most taps pass no sleeper; the solver asks for thousands of those.
  if (!steps && !events[i].length) {
    return { gone: gone | (1 << i) | (pair[i] < 0 ? 0 : 1 << pair[i]), stirred, dozed: 0 };
  }
  let awake = 0;
  const woken = steps ? [] : null; // in the order they woke, so a chain looks like one

  /** Send one toy off, or two friends together. */
  const drive = (first, second = -1) => {
    gone |= 1 << first;
    if (second >= 0) gone |= 1 << second;
    const drivers = steps && [first, second].filter((j) => j >= 0).map((j) => ({
      toy: j, path: compiled.lanes[j].map(({ cell, dir }) => ({ cell, dir })), exit: compiled.exits[j], wakes: [],
    }));
    for (const pass of (second >= 0 ? events[first] : compiled.passes[first])) {
      const bit = 1 << pass.toy;
      if ((gone | awake) & bit) continue;
      const capped = deep & ~stirred & bit;
      if (capped) stirred |= bit;
      else awake |= bit;
      if (!steps) continue;
      drivers.find((driver) => driver.toy === pass.by).wakes.push({ toy: pass.toy, at: pass.at, effect: capped ? 'cap' : 'awake' });
      if (!capped) woken.push(pass.toy);
    }
    if (steps) steps.push({ kind: 'drive', drivers });
  };

  const ready = (j) => (awake >> j) & 1 && !((gone >> j) & 1) && isClear(compiled, gone, j);

  drive(i, pair[i]);
  for (;;) {
    let next = -1;
    if (woken) next = woken.find(ready) ?? -1;
    else for (let j = 0; j < n && next < 0; j++) if (ready(j)) next = j;
    if (next < 0) break;
    drive(next);
  }

  const dozed = awake & ~gone;
  if (steps) {
    for (const j of woken) {
      if (!((dozed >> j) & 1)) continue;
      const { by, path } = road(compiled, gone, j);
      steps.push({ kind: 'doze', toy: j, by, path });
    }
  }
  return { gone, stirred: stirred & ~gone, dozed };
}

/** The tiles that share an edge with a toy: where another toy must pass to wake it. */
function tilesAround(compiled, i) {
  const own = cellsOf(compiled.level.toys[i]);
  const taken = new Set(own.map((cell) => cell.join()));
  const tiles = [];
  for (const [c, r] of own) {
    for (const [dx, dy] of SIDES) {
      const x = c + dx;
      const y = r + dy;
      if (x < 0 || y < 0 || x >= compiled.cols || y >= compiled.rows || taken.has(`${x},${y}`)) continue;
      taken.add(`${x},${y}`);
      tiles.push([x, y]);
    }
  }
  return tiles;
}

/**
 * What one tap does, as data. `stuck` is always false here: only the solver knows
 * it, and the session fills it in.
 * When only the friend of a tapped toy is blocked, `blocked.toy` is the friend,
 * because that is the toy that bumps.
 * @param {Position} position
 * @returns {import('../contracts.js').Outcome}
 */
export function play(compiled, position, i) {
  const { gone, stirred } = position;
  if (!compiled.level.toys[i] || (gone >> i) & 1) return { type: 'ignored' };
  if ((compiled.sleepers >> i) & 1) return { type: 'asleep', toy: i, tiles: tilesAround(compiled, i) };

  const steps = [];
  const after = move(compiled, gone, stirred, i, steps);
  if (!after) {
    const toy = isClear(compiled, gone, i) ? compiled.pair[i] : i;
    return { type: 'blocked', toy, ...road(compiled, gone, toy) };
  }
  return {
    type: 'drive',
    steps,
    before: { gone, stirred },
    after: { gone: after.gone, stirred: after.stirred },
    solved: after.gone === compiled.all,
    stuck: false,
  };
}
