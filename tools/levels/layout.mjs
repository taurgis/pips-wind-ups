/**
 * One random layout for one level: what goes on the mat for its place, placed
 * by chance. Whether it is any good is for find.mjs to see.
 */
import { DIRS, MAX_COLS, MAX_ROWS, cellsOf, compile } from '../../src/core/rules.js';
import { jumps, lengthOf, lulls, wakesAll } from '../../src/core/toys.js';
import { SETS_PER_PAGE, placeInSet, roomOf, setOf } from '../../src/shared/campaign.js';
import { OWN_KIND, SHAPES, bundleOf, rangeFor, roleOf, sleepersFor } from './ranges.mjs';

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

/** How many toys share an edge with each other, so that they can get different colours. */
const touches = (a, b) => cellsOf(a).some(([c, r]) => cellsOf(b).some(([x, y]) => Math.abs(c - x) + Math.abs(r - y) === 1));

/** The colours of the toy palette. */
const COLOURS = 6;

/** Gives each toy a colour that no toy beside it has, the least used one first. */
export function paint(level, random) {
  const used = Array(COLOURS).fill(0);
  level.toys.forEach((toy, i) => {
    const near = new Set(level.toys.slice(0, i).filter((other) => touches(toy, other)).map((other) => other.color));
    const from = Math.floor(random() * COLOURS);
    let best = null;
    for (let k = 0; k < COLOURS; k++) {
      const colour = (from + k) % COLOURS;
      if (near.has(colour)) continue;
      if (best === null || used[colour] < used[best]) best = colour;
    }
    toy.color = best ?? from;
    used[toy.color]++;
  });
}

/** The room's own toy and the playroom's three, as a list to draw from. Trains come less often. */
export function looksFor(id) {
  const own = OWN_KIND[roomOf(id)];
  return ['robot', 'robot', 'mouse', 'mouse', 'train', ...(own ? [own, own] : [])];
}

/** How many of each thing a level asks for, as [fewest, most]. */
export function recipeFor(id) {
  const set = setOf(id);
  const first = placeInSet(id) === 0;
  const none = { sleepers: [0, 0], deep: [0, 0], plates: [0, 0], pairs: [0, 0], jacks: [0, 0], frogs: [0, 0], clock: 0, music: 0, shape: false, chain: 1 };
  if (set === 1) return { ...none, sleepers: id <= 3 ? [0, 0] : [1, 2] };
  if (set === 2) return { ...none, sleepers: first ? [3, 4] : [2, 4], chain: 3 };
  if (set === 3) return { ...none, plates: [1, 3], sleepers: first ? [0, 0] : [1, 3] };
  if (set === 4) return { ...none, pairs: first ? [1, 2] : [1, 3], sleepers: first ? [0, 0] : [1, 3] };
  if (set === 5) {
    if (first) return { ...none, deep: [1, 1] };
    return { ...none, deep: [1, 2], sleepers: [1, 3], plates: [0, 2], pairs: [0, 1] };
  }
  const role = roleOf(id);
  if (!role) throw new Error(`There is no level ${id}`);
  const ideas = new Set(bundleOf(id));
  let sleepers = sleepersFor(id);
  // A clock needs sleepers to wake.
  if (ideas.has('clock')) sleepers = [Math.max(2, sleepers[0]), Math.max(3, sleepers[1] + 1)];
  const show = role === 'show';
  return {
    sleepers,
    deep: ideas.has('deep') ? [1, 1] : [0, 0],
    plates: ideas.has('plates') ? [1, 2] : [0, 0],
    pairs: ideas.has('friends') ? [1, role === 'peak' || role === 'treat' ? 2 : 1] : [0, 0],
    jacks: ideas.has('jack') ? [1, show || role === 'use' ? 1 : 2] : [0, 0],
    frogs: ideas.has('frog') ? [show ? 2 : 1, 3] : [0, 0],
    clock: ideas.has('clock') ? 1 : 0,
    music: ideas.has('music') ? 1 : 0,
    shape: ideas.has('shape'),
    chain: role === 'treat' ? rangeFor(id).chain : 1,
  };
}

/** True when a toy may get a nightcap. */
const canSleep = (toy) => toy.pair === undefined && lengthOf(toy.kind) === 1 && !wakesAll(toy.kind) && !lulls(toy.kind);

/**
 * The same mat with one thing changed: a toy turned or moved, a nightcap given,
 * taken or passed on, or a plate or box changed. Null when that gives no mat.
 *
 * @param {() => number} random
 * @param {Object} level
 * @param {ReturnType<typeof recipeFor>} recipe
 */
export function mutate(random, level, recipe) {
  const next = structuredClone(level);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const cell = () => [Math.floor(random() * next.cols), Math.floor(random() * next.rows)];
  const toy = pick(next.toys);
  const tiles = [...(next.plates ?? []), ...(next.jacks ?? [])];
  const roll = random();
  if (roll < 0.35) toy.dir = pick(Object.keys(DIRS));
  else if (roll < 0.7) toy.at = cell();
  else if (roll < 0.9 || !tiles.length) {
    const asleep = next.toys.filter((one) => one.sleep === 1);
    const awake = next.toys.filter((one) => !one.sleep && canSleep(one));
    const [fewest, most] = recipe.sleepers;
    const change = pick(['pass', ...(asleep.length < most ? ['give'] : []), ...(asleep.length > fewest ? ['take'] : [])]);
    if (change !== 'give' && asleep.length) delete pick(asleep).sleep;
    if (change !== 'take' && awake.length) pick(awake).sleep = 1;
  } else {
    const tile = pick(tiles);
    if (random() < 0.5) tile.at = cell();
    else if (tile.dir) tile.dir = pick(Object.keys(DIRS));
    else tile.up = !tile.up;
  }
  return compile(next).problems.length ? null : next;
}

/**
 * @param {() => number} random
 * @param {number} id
 * @param {ReturnType<typeof recipeFor>} recipe
 * @param {string[]} looks kinds without a power of their own, to draw from
 * @returns {Object|null} a level, or null when the draw did not work out
 */
export function layout(random, id, recipe, looks) {
  const number = (min, max) => min + Math.floor(random() * (max - min + 1));
  const pick = (list) => list[Math.floor(random() * list.length)];
  const shapes = (range) => SHAPES[`${range.cols.min}x${range.rows.min}`];
  const holes = recipe.shape ? pick(shapes(rangeFor(id))) : undefined;
  const range = rangeFor(id, holes?.length);
  const cols = number(range.cols.min, Math.min(range.cols.max, MAX_COLS));
  const rows = number(range.rows.min, Math.min(range.rows.max, MAX_ROWS));
  const count = number(range.toys.min, range.toys.max);

  const taken = new Set(holes?.map((hole) => hole.join()));
  /** Puts `wanted` things on free tiles that no toy may stand on. */
  const tiles = (wanted, make) => {
    const list = [];
    for (let left = wanted; left > 0; left--) {
      const at = [number(0, cols - 1), number(0, rows - 1)];
      if (taken.has(at.join())) continue;
      taken.add(at.join());
      list.push(make(at));
    }
    return list;
  };
  const plates = tiles(number(...recipe.plates), (at) => ({ at, dir: pick(Object.keys(DIRS)) }));
  const jacks = recipe.jacks[1] ? tiles(number(...recipe.jacks), (at) => ({ at, up: random() < 0.5 })) : [];
  const floor = { cols, rows, plates, jacks, ...(holes ? { holes } : {}) };

  /*
   * Toys are placed in the reverse of an order that solves the mat without its
   * sleepers: the road of each new toy avoids the toys that are there already.
   */
  const toys = [];
  const occupied = new Set();
  const tryToy = (at, kind = pick(looks)) => {
    const toy = { kind, at, dir: pick(Object.keys(DIRS)) };
    const own = cellsOf(toy);
    if (own.some(([c, r]) => c < 0 || r < 0 || c >= cols || r >= rows || taken.has(`${c},${r}`))) return null;
    const alone = compile({ ...floor, toys: [toy] });
    if (alone.problems.length) return null;
    const lane = alone.lanes[0].map(({ cell }) => cell.join());
    if (lane.some((cell) => occupied.has(cell))) return null;
    return { toy, own: own.map((cell) => cell.join()), lane };
  };
  const place = ({ toy, own }) => {
    for (const cell of own) {
      taken.add(cell);
      occupied.add(cell);
    }
    toys.push(toy);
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

  // The toys with a power of their own come at a random moment among the others.
  const special = [
    ...Array(recipe.frogs[1] ? number(...recipe.frogs) : 0).fill('frog'),
    ...(recipe.clock ? ['clock'] : []),
    ...(recipe.music ? ['music'] : []),
  ];
  let left = count - toys.length;
  for (let tries = 0; toys.length < count && tries < 40 * count; tries++) {
    const due = special.length && random() * left < special.length;
    const next = tryToy(anyCell(), due ? special[special.length - 1] : undefined);
    if (!next) continue;
    place(next);
    if (due) special.pop();
    left--;
  }
  if (toys.length < count || special.length) return null;
  // Every level of a room that has a toy of its own shows it.
  const own = setOf(id) > SETS_PER_PAGE ? OWN_KIND[roomOf(id)] : undefined;
  if (own && !toys.some((toy) => toy.kind === own)) {
    const free = toys.filter((toy) => !jumps(toy.kind) && !wakesAll(toy.kind) && !lulls(toy.kind) && lengthOf(toy.kind) === 1);
    if (!free.length) return null;
    pick(free).kind = own;
  }

  const level = { id, room: roomOf(id), cols, rows, toys };
  if (plates.length) level.plates = plates;
  if (jacks.length) level.jacks = jacks;
  if (holes) level.holes = holes.map((hole) => [...hole]);

  // Put to sleep only toys that someone else can wake; a deep sleeper needs two.
  const awake = compile(level);
  if (awake.problems.length) return null;
  const around = toys.map((toy, i) => new Set([...cellsOf(toy), ...awake.lanes[i].map(({ cell }) => cell)]
    .flatMap(([c, r]) => Object.values(DIRS).map(([dx, dy]) => `${c + dx},${r + dy}`))));
  const passes = (i, j) => !lulls(toys[i].kind) && (wakesAll(toys[i].kind) || cellsOf(toys[j]).some((cell) => around[i].has(cell.join())));
  const passers = (j) => toys.filter((_, i) => i !== j && passes(i, j)).length;
  const asleep = (wanted, sleep, needed) => {
    const free = toys.map((_, i) => i).filter((i) => !toys[i].sleep && canSleep(toys[i]) && passers(i) >= needed);
    for (let remain = wanted; remain > 0; remain--) {
      if (!free.length) return false;
      toys[free.splice(Math.floor(random() * free.length), 1)[0]].sleep = sleep;
    }
    return true;
  };
  if (!asleep(number(...recipe.deep), 2, 2)) return null;
  if (!asleep(number(...recipe.sleepers), 1, 1)) return null;
  return level;
}

/** Gives a draft made of robots the looks of its room, and colours. */
export function dress(level, random) {
  const looks = looksFor(level.id).filter((kind) => kind !== 'train');
  for (const toy of level.toys) {
    if (toy.kind === 'robot') toy.kind = looks[Math.floor(random() * looks.length)];
  }
  paint(level, random);
  return level;
}
