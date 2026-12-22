/**
 * Searches random layouts that fit the range of a level. The same seed gives the
 * same answer: there is no clock and no Math.random() in here.
 */
import { DIRS, MAX_COLS, MAX_ROWS, compile, road } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { LEVELS_PER_SET, SET_ROOMS, levelAt, placeInSet, roomOf, setOf } from '../../src/shared/campaign.js';
import { checkLevel, rangeFor, shapeOf } from './quality.mjs';

/** A small seeded generator (mulberry32). */
export function randomFrom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How many of each thing the level asks for, as [fewest, most]. */
export function recipeFor(id) {
  const set = setOf(id);
  const first = placeInSet(id) === 0;
  const recipe = { sleepers: [0, 0], deep: [0, 0], plates: [0, 0], pairs: [0, 0], chain: 1 };
  if (set === 1) return { ...recipe, sleepers: id <= 3 ? [0, 0] : [1, 2] };
  if (set === 2) return { ...recipe, sleepers: first ? [3, 4] : [2, 4], chain: 3 };
  if (set === 3) return { ...recipe, plates: [1, 3], sleepers: first ? [0, 0] : [1, 3] };
  if (set === 4) return { ...recipe, pairs: first ? [1, 2] : [1, 3], sleepers: first ? [0, 0] : [1, 3] };
  if (first) return { ...recipe, deep: [1, 1] };
  return { ...recipe, deep: [1, 2], sleepers: [1, 3], plates: [0, 2], pairs: [0, 1] };
}

/** The level a search for a whole room aims at: the first one that can go wrong. */
export const levelForRoom = (room) => (room === 1 ? 7 : levelAt(SET_ROOMS.indexOf(room) + 1, 1));

function layout(random, id, recipe, kinds) {
  const range = rangeFor(id);
  const number = (min, max) => min + Math.floor(random() * (max - min + 1));
  const pick = (list) => list[Math.floor(random() * list.length)];
  const cols = number(range.cols.min, Math.min(range.cols.max, MAX_COLS));
  const rows = number(range.rows.min, Math.min(range.rows.max, MAX_ROWS));
  const count = number(range.toys.min, range.toys.max);

  const plates = [];
  const taken = new Set();
  for (let left = number(...recipe.plates); left > 0; left--) {
    const at = [number(0, cols - 1), number(0, rows - 1)];
    if (taken.has(at.join())) continue;
    taken.add(at.join());
    plates.push({ at, dir: pick(Object.keys(DIRS)) });
  }

  /*
   * Toys are placed in the reverse of an order that solves the mat without its
   * sleepers: the road of each new toy avoids the toys that are there already.
   */
  const toys = [];
  const occupied = new Set();
  const roads = []; // cells of each placed toy and its road, for friends
  const tryToy = (at) => {
    const kind = pick(kinds);
    const toy = { kind, at, dir: pick(Object.keys(DIRS)) };
    const [dx, dy] = DIRS[toy.dir];
    const own = kind === 'train' ? [at, [at[0] + dx, at[1] + dy]] : [at];
    if (own.some(([c, r]) => c < 0 || r < 0 || c >= cols || r >= rows || taken.has(`${c},${r}`))) return null;
    const alone = compile({ cols, rows, toys: [toy], plates });
    if (alone.problems.length) return null;
    const lane = road(alone, 0, 0).path.map((cell) => cell.join());
    if (lane.some((cell) => occupied.has(cell))) return null;
    return { toy, own: own.map((cell) => cell.join()), lane };
  };
  const place = ({ toy, own, lane }) => {
    for (const cell of own) {
      taken.add(cell);
      occupied.add(cell);
    }
    toys.push(toy);
    roads.push({ own, lane });
  };
  const anyCell = () => [number(0, cols - 1), number(0, rows - 1)];

  let pairs = number(...recipe.pairs);
  for (let tries = 0; pairs > 0 && tries < 60; tries++) {
    const first = tryToy(anyCell());
    if (!first) continue;
    const [dx, dy] = pick(Object.values(DIRS));
    const second = tryToy([first.toy.at[0] + dx, first.toy.at[1] + dy]);
    if (!second) continue;
    const clash = [...second.own, ...second.lane].some((cell) => first.own.includes(cell) || first.lane.includes(cell))
      || first.lane.some((cell) => second.own.includes(cell));
    if (clash) continue;
    first.toy.pair = toys.length + 1;
    second.toy.pair = toys.length;
    place(first);
    place(second);
    pairs--;
  }
  for (let tries = 0; toys.length < count && tries < 40 * count; tries++) {
    const next = tryToy(anyCell());
    if (next) place(next);
  }
  if (toys.length < count) return null;

  // Put to sleep only toys that someone else can wake; a deep sleeper needs two.
  const level = { id, room: roomOf(id), cols, rows, toys };
  if (plates.length) level.plates = plates;
  const awake = compile(level);
  if (awake.problems.length) return null;
  // With every toy marked, `wakes` of an all-asleep copy says who passes whom.
  const marked = compile({ ...level, toys: toys.map((toy) => ({ ...toy, sleep: 1, pair: undefined })) });
  const passers = (i) => marked.wakes.filter((mask, j) => j !== i && (mask >> i) & 1).length;
  const asleep = (wanted, sleep, needed) => {
    const free = toys.map((_, i) => i)
      .filter((i) => toys[i].pair === undefined && toys[i].kind !== 'train' && !toys[i].sleep && passers(i) >= needed);
    for (let left = wanted; left > 0; left--) {
      if (!free.length) return false;
      toys[free.splice(Math.floor(random() * free.length), 1)[0]].sleep = sleep;
    }
    return true;
  };
  if (!asleep(number(...recipe.deep), 2, 2)) return null;
  if (!asleep(number(...recipe.sleepers), 1, 1)) return null;
  return level;
}

/**
 * @param {Object} options
 * @param {number} options.level the level whose range the layouts must fit
 * @param {number} [options.count] how many layouts to return
 * @param {number} [options.seed]
 * @param {number} [options.tries] layouts to try before giving up
 * @param {string[]} [options.kinds] kinds to draw from; a repeated kind comes more often
 * @param {number} [options.toys] exact number of toys
 * @param {number} [options.sleepers] exact number of plain sleepers
 * @param {number} [options.chain] smallest longest chain
 * @returns {{ level: Object, stats: Object }[]}
 */
export function find({ level: id, count = 20, seed = 1, tries = 500000, kinds, toys, sleepers, chain }) {
  if (!rangeFor(id)) throw new Error(`There is no level ${id}`);
  const recipe = recipeFor(id);
  if (sleepers !== undefined) recipe.sleepers = [sleepers, sleepers];
  // The last level of sets 2 to 5 is a treat with a long chain.
  const treat = setOf(id) > 1 && placeInSet(id) === LEVELS_PER_SET - 1;
  const wanted = chain ?? (treat ? 4 : recipe.chain);
  const range = rangeFor(id);
  const random = randomFrom(seed);
  const found = [];
  const seen = new Set();
  for (let attempt = 0; attempt < tries && found.length < count; attempt++) {
    const level = layout(random, id, recipe, kinds ?? ['robot', 'robot', 'mouse', 'mouse', 'train']);
    if (!level || (toys !== undefined && level.toys.length !== toys)) continue;
    // Cheap answers first: most layouts fail on solvability or difficulty.
    const compiled = compile(level);
    if (compiled.problems.length) continue;
    const solver = createSolver(compiled);
    if (!solver.isSolvable({ gone: 0, stirred: 0 })) continue;
    const stats = solver.analyse();
    if (stats.randomWin < range.win.min - 1e-9 || stats.randomWin > range.win.max + 1e-9 || stats.longestChain < wanted) continue;
    if (checkLevel(level).problems.length) continue;
    const shape = shapeOf(level);
    if (seen.has(shape)) continue;
    seen.add(shape);
    found.push({ level, stats });
  }
  return found;
}
