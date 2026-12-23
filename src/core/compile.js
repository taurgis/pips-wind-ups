/**
 * @file Level data turned into everything about it that never changes while it is
 * played: the road of each toy, what stands or may pop up on it, and who it
 * passes. A level with `problems` may not be played; the level checker refuses it.
 *
 * Toys are numbered as in the level, and a mask holds one bit per toy or per box.
 */

import { jumps, lengthOf, lulls, wakesAll } from './toys.js';

export const DIRS = Object.freeze({ R: [1, 0], L: [-1, 0], D: [0, 1], U: [0, -1] });
export const SIDES = Object.freeze(Object.values(DIRS));

/** The largest mat and the most toys a level may have. */
export const MAX_COLS = 5;
export const MAX_ROWS = 7;
const MAX_TOYS = 16;

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Cell} Cell */
/** @typedef {import('../contracts.js').RoadCell} RoadCell */
/** `by` passes toy `toy` at index `at` of its road (-1: while still parked). */
/** @typedef {{ by: number, toy: number, at: number }} Pass */

/**
 * Cells a toy covers, rear to front. `at` is the rear cell.
 * @param {{ kind: string, at: Cell, dir: import('../contracts.js').Dir }} toy
 * @returns {Cell[]}
 */
export function cellsOf(toy) {
  const [c, r] = toy.at;
  const [dx, dy] = DIRS[toy.dir];
  return Array.from({ length: lengthOf(toy.kind) }, (_, k) => [c + dx * k, r + dy * k]);
}

/** Everything that is wrong with the data itself, before any toy moves. */
function dataProblems(level) {
  const { cols, rows, toys, plates = [], jacks = [] } = level;
  const whole = (value, max) => Number.isInteger(value) && value >= 1 && value <= max;
  const problems = [];
  if (!whole(cols, MAX_COLS) || !whole(rows, MAX_ROWS)) problems.push(`the mat is ${cols}x${rows}, at most ${MAX_COLS}x${MAX_ROWS}`);
  if (!toys.length || toys.length > MAX_TOYS) problems.push(`${toys.length} toys, from 1 to ${MAX_TOYS} are possible`);
  toys.forEach((toy, i) => {
    if (!DIRS[toy.dir]) problems.push(`toy ${i} faces "${toy.dir}"`);
    if (toy.sleep !== undefined && toy.sleep !== 1 && toy.sleep !== 2) problems.push(`toy ${i} has sleep ${toy.sleep}`);
    if (wakesAll(toy.kind) || lulls(toy.kind)) {
      if (toy.sleep) problems.push(`toy ${i} is a ${toy.kind} and asleep`);
      if (toy.pair !== undefined) problems.push(`toy ${i} is a ${toy.kind} and a friend`);
    }
    if (toy.pair === undefined) return;
    const friend = toys[toy.pair];
    if (!friend || toy.pair === i || friend.pair !== i) problems.push(`toy ${i} has no friend that points back`);
    else if (toy.sleep) problems.push(`toy ${i} is a friend and asleep`);
  });
  if (toys.filter((toy) => wakesAll(toy.kind)).length > 1) problems.push('more than one alarm clock');
  if (toys.filter((toy) => lulls(toy.kind)).length > 1) problems.push('more than one music box');
  for (const plate of plates) if (!DIRS[plate.dir]) problems.push(`a plate points "${plate.dir}"`);
  for (const jack of jacks) if (typeof jack.up !== 'boolean') problems.push(`a box has up "${jack.up}"`);
  return problems;
}

/** Where everything on the mat is. Adds to `problems` what is off the mat or on top of something. */
function placesOf(level, problems) {
  const { cols, rows, toys, plates = [], jacks = [], holes = [] } = level;
  const id = (c, r) => c + r * cols;
  const onGrid = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows;
  const missing = new Set();
  for (const [c, r] of holes) {
    if (!onGrid(c, r)) problems.push('a missing tile is off the mat');
    else missing.add(id(c, r));
  }
  const inside = (c, r) => onGrid(c, r) && !missing.has(id(c, r));

  const standing = new Map();
  toys.forEach((toy, i) => {
    for (const [c, r] of cellsOf(toy)) {
      if (!inside(c, r)) problems.push(`toy ${i} is off the mat`);
      else if (standing.has(id(c, r))) problems.push(`toy ${i} overlaps toy ${standing.get(id(c, r))}`);
      else standing.set(id(c, r), i);
    }
  });
  const turns = new Map();
  for (const { at: [c, r], dir } of plates) {
    if (!inside(c, r)) problems.push('a plate is off the mat');
    else if (turns.has(id(c, r))) problems.push('two plates share a cell');
    else if (standing.has(id(c, r))) problems.push('a toy is parked on a plate');
    turns.set(id(c, r), dir);
  }
  const jackAt = new Map();
  jacks.forEach(({ at: [c, r] }, k) => {
    if (!inside(c, r)) problems.push('a box is off the mat');
    else if (jackAt.has(id(c, r))) problems.push('two boxes share a cell');
    else if (turns.has(id(c, r))) problems.push('a plate and a box share a cell');
    else if (standing.has(id(c, r))) problems.push('a toy is parked on a box');
    jackAt.set(id(c, r), k);
  });
  return { id, inside, standing, turns, jackAt };
}

/** The road of one toy: the cells it drives or jumps to until the edge, turned by plates. */
function roadOf(toy, i, { inside, id, turns }, problems) {
  const own = cellsOf(toy);
  const seen = new Set(own.map(([c, r]) => id(c, r)));
  const hop = jumps(toy.kind);
  const stride = hop ? 2 : 1;
  const lane = [];
  let dir = toy.dir;
  let [c, r] = own[own.length - 1];
  for (;;) {
    c += DIRS[dir][0] * stride;
    r += DIRS[dir][1] * stride;
    if (!inside(c, r)) return { lane, exit: dir };
    if (seen.has(id(c, r))) {
      problems.push(`toy ${i} drives over the same cell twice`);
      return { lane, exit: dir };
    }
    seen.add(id(c, r));
    const turn = turns.get(id(c, r));
    if (turn) {
      if (DIRS[turn][0] === -DIRS[dir][0] && DIRS[turn][1] === -DIRS[dir][1]) {
        problems.push(`toy ${i} meets a plate head-on`);
        return { lane, exit: dir };
      }
      dir = turn;
    }
    lane.push(hop ? { cell: [c, r], dir, hop } : { cell: [c, r], dir });
  }
}

/**
 * The toys next to toy `i` while it is parked (at -1) and while it drives, each
 * once, at the first moment. Only toys in the mask `wanted` count.
 * @returns {Pass[]}
 */
function neighbours(toy, i, lane, wanted, { inside, id, standing }) {
  const list = [];
  let found = 0;
  const visit = ([x, y], at) => {
    for (const [dx, dy] of SIDES) {
      if (!inside(x + dx, y + dy)) continue;
      const j = standing.get(id(x + dx, y + dy));
      if (j === undefined || j === i || !((wanted >> j) & 1) || (found >> j) & 1) continue;
      found |= 1 << j;
      list.push({ by: i, toy: j, at });
    }
  };
  for (const cell of cellsOf(toy)) visit(cell, -1);
  lane.forEach(({ cell }, at) => visit(cell, at));
  return list;
}

const maskOf = (list) => list.reduce((mask, { toy }) => mask | (1 << toy), 0);

/** @param {Level | import('../contracts-mats.js').Mat} level */
export function compile(level) {
  const { cols, rows, toys, jacks = [] } = /** @type {Level} */ (level);
  const problems = dataProblems(level);
  const none = {
    level, cols, rows, n: 0, all: 0, pair: [], sleepers: 0, deep: 0,
    lanes: [], exits: [], blocks: [], boxes: [], up: [0, 0], flip: 0, lulls: [], passes: [], wakes: [], events: [],
    standing: new Map(), jackAt: new Map(), inside: () => false, problems,
  };
  if (problems.length) return none;

  const places = placesOf(level, problems);
  const { id, inside, standing, jackAt } = places;
  const roads = toys.map((toy, i) => roadOf(toy, i, places, problems));
  const lanes = roads.map((road) => road.lane);

  const all = 2 ** toys.length - 1;
  let sleepers = 0;
  let deep = 0;
  toys.forEach((toy, i) => {
    if (toy.sleep) sleepers |= 1 << i;
    if (toy.sleep === 2) deep |= 1 << i;
  });

  // What a music box puts to sleep, when: every toy it passes that is not a sleeper already.
  const lulled = toys.map((toy, i) => (lulls(toy.kind) ? neighbours(toy, i, lanes[i], all & ~sleepers, places) : []));
  // A friend beside its road would leave the other friend awake and alone.
  for (const { toy } of lulled.flat()) {
    if (toys[toy].pair !== undefined) problems.push(`friend ${toy} stands next to the road of the music box`);
  }
  // Who can be asleep at some moment: only they can be woken.
  const sleepy = lulled.reduce((mask, list) => mask | maskOf(list), sleepers);

  const passes = toys.map((toy, i) => {
    if (lulls(toy.kind)) return [];
    if (!wakesAll(toy.kind)) return neighbours(toy, i, lanes[i], sleepy, places);
    return toys.map((_, j) => ({ by: i, toy: j, at: -1 })).filter(({ toy: j }) => j !== i && (sleepy >> j) & 1);
  });

  const blocks = [];
  const boxes = [];
  lanes.forEach((lane, i) => {
    let block = 0;
    let box = 0;
    for (const { cell: [c, r] } of lane) {
      const j = standing.get(id(c, r));
      if (j !== undefined && j !== i) block |= 1 << j;
      const k = jackAt.get(id(c, r));
      if (k !== undefined) box |= 1 << k;
    }
    blocks.push(block);
    boxes.push(box);
  });
  // The boxes that are up, as a mask, before and after they have changed.
  const upNow = jacks.reduce((mask, jack, k) => (jack.up ? mask | (1 << k) : mask), 0);
  const up = [upNow, upNow ^ (2 ** jacks.length - 1)];

  const pair = toys.map((toy) => toy.pair ?? -1);
  // What a tap on toy i passes, in the order it happens: friends drive side by side.
  const events = passes.map((list, i) => (pair[i] < 0 ? list : [...list, ...passes[pair[i]]].sort((a, b) => a.at - b.at)));

  return {
    ...none, n: toys.length, all, pair, sleepers, deep, lanes, exits: roads.map((road) => road.exit), blocks, boxes, up,
    flip: jacks.length ? 1 : 0, lulls: lulled, passes, wakes: passes.map(maskOf), events, standing, jackAt, inside,
  };
}
