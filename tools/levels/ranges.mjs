/**
 * What each place in the game asks for: docs/level-plan.md sections 2 and 3,
 * and docs/design.md section 4 for levels 1 to 40. A level of sets 6 to 25 has a
 * role (its place in the rhythm of its set), and the role and the page give the
 * mat, the number of toys, how often guessing wins and how far a child has to
 * look ahead.
 */
import { LEVELS_PER_SET, SETS, SETS_PER_PAGE, levelAt, placeInSet, setOf } from '../../src/shared/campaign.js';
import { MAX_COLS, MAX_ROWS } from '../../src/core/rules.js';

const span = (min, max = min) => Object.freeze({ min, max });

/** The most toys and kinds of toys one level may have: drawing cost. */
export const MOST_TOYS = 14;
export const MOST_KINDS = 7;
/** The most ideas one level may mix, sleepers not counted. */
export const MOST_IDEAS = 3;

/** Every kind of toy there is. The first three are the playroom's. */
export const PLAIN_KINDS = Object.freeze(['robot', 'mouse', 'train']);
export const ALL_KINDS = Object.freeze([...PLAIN_KINDS, 'duck', 'teapot', 'ladybird', 'horse', 'frog', 'clock', 'music']);
/** The shape of its own that a room brings back; rooms 6 to 10 have their idea instead. */
export const OWN_KIND = Object.freeze({ 2: 'duck', 3: 'teapot', 4: 'ladybird', 5: 'horse' });

export const pageOf = (id) => Math.ceil(setOf(id) / SETS_PER_PAGE);

/* -------------------------------------------------------------- levels 1-40 */

/** Levels 1-8: each group has its own mat, number of toys and difficulty. */
const PLAYROOM = [
  { last: 3, cols: span(4), rows: span(4, 5), toys: span(4, 8), win: span(1) },
  { last: 6, cols: span(4), rows: span(5, 6), toys: span(6, 8), win: span(1) },
  { last: 8, cols: span(4), rows: span(6), toys: span(8, 9), win: span(0.5, 0.8) },
];
/** Sets 2 to 5, by their place in the game. `win` is the range after the first level of the set. */
const FIRST_PAGE = {
  2: { cols: span(4, MAX_COLS), rows: span(6, MAX_ROWS), toys: span(9, 12), win: span(0.55, 0.75) },
  3: { cols: span(MAX_COLS), rows: span(MAX_ROWS), toys: span(10, 13), win: span(0.5, 0.7) },
  4: { cols: span(MAX_COLS), rows: span(MAX_ROWS), toys: span(10, 13), win: span(0.5, 0.7) },
  5: { cols: span(MAX_COLS), rows: span(MAX_ROWS), toys: span(11, 14), win: span(0.35, 0.6) },
};

/* ------------------------------------------------------------ levels 41-200 */

/** The roles of the eight places of a set, in both rhythms. */
export const RHYTHMS = Object.freeze({
  A: Object.freeze(['show', 'use', 'stretch', 'small', 'twist', 'peak', 'breather', 'treat']),
  B: Object.freeze(['show', 'use', 'small', 'stretch', 'breather', 'twist', 'peak', 'treat']),
});

/** @returns {string|null} the role of a level of sets 6 to 25 */
export function roleOf(id) {
  const set = SETS[setOf(id) - 1];
  if (!set || setOf(id) <= SETS_PER_PAGE) return null;
  return RHYTHMS[set.rhythm][placeInSet(id)];
}

/**
 * Per role: the mat, the toys on pages 2-3 and on pages 4-5, how often guessing
 * wins on pages 2, 3, 4 and 5 (in percent) and the sleepers a search puts in.
 */
const ROLES = {
  show: { mat: [4, 5], toys: [[5, 7], [5, 7]], win: [[100, 100], [100, 100], [100, 100], [100, 100]], sleepers: [0, 1] },
  use: { mat: [5, 6], toys: [[7, 9], [7, 9]], win: [[70, 95], [65, 90], [62, 87], [60, 85]], sleepers: [1, 2] },
  stretch: { mat: [5, 7], toys: [[9, 11], [10, 12]], win: [[50, 75], [45, 70], [42, 67], [40, 65]], sleepers: [2, 3] },
  small: { mat: [4, 4], toys: [[5, 7], [5, 7]], win: [[45, 80], [40, 75], [37, 72], [35, 70]], sleepers: [1, 3] },
  twist: { mat: [4, 6], toys: [[6, 9], [6, 9]], win: [[50, 75], [45, 70], [42, 67], [40, 65]], sleepers: [1, 2] },
  peak: { mat: [5, 7], toys: [[10, 13], [11, 14]], win: [[35, 60], [30, 55], [27, 52], [25, 50]], sleepers: [2, 4] },
  breather: { mat: [5, 5], toys: [[7, 9], [7, 9]], win: [[55, 85], [50, 80], [47, 77], [45, 75]], sleepers: [1, 3] },
  treat: { mat: [5, 7], toys: [[10, 13], [10, 14]], win: [[60, 100], [60, 100], [60, 100], [60, 100]], sleepers: [4, 6] },
};
/** Rhythm B ends on a smaller treat. */
const B_TREAT_MAT = [5, 6];
/** The chain a treat of sets 6 to 25 has at least. */
const TREAT_CHAIN = 5;

const ALWAYS = span(1);
const OFTEN = span(0.95, 1);

/**
 * How often a player wins who looks one or two taps ahead and avoids the trouble
 * they see coming (tools/levels/ahead.mjs). A missing key is no rule.
 */
export function lookFor(id) {
  const role = roleOf(id);
  const set = setOf(id);
  if (role === 'use' || role === 'breather') return { one: ALWAYS, two: ALWAYS };
  if (role === 'small' || (role === 'peak' && set >= 9)) return { one: span(0, 0.65), two: OFTEN };
  if (role === 'stretch' || role === 'twist' || role === 'peak') return { two: OFTEN };
  return {};
}

/** True for the places that need two taps ahead: two in every set from set 9, one before. */
export const needsTwoAhead = (id) => Boolean(lookFor(id).one && lookFor(id).one.max < 1);

/**
 * The limits of level `id`, or null past the game. `win` is how often random
 * tapping may clear the mat. On a shaped mat `rangeFor(id, holes)` asks one toy
 * less for every two missing tiles.
 *
 * In levels 1 to 40 the first level of a room cannot go wrong and may be smaller,
 * because it shows only the new idea. The last level of rooms 2 to 5 is a treat,
 * so it may be easier than the rest of its room.
 */
export function rangeFor(id, holes = 0) {
  const set = setOf(id);
  if (set === 1) return PLAYROOM.find((group) => id <= group.last);
  const place = placeInSet(id);
  if (set <= SETS_PER_PAGE) {
    const range = FIRST_PAGE[set];
    if (!range) return null;
    if (place === 0) return { cols: span(4, MAX_COLS), rows: span(6, MAX_ROWS), toys: span(8, range.toys.max), win: span(1) };
    if (place === LEVELS_PER_SET - 1) return { ...range, win: span(range.win.min, 1) };
    return range;
  }
  const role = roleOf(id);
  if (!role) return null;
  const page = pageOf(id);
  const { mat, toys, win } = ROLES[role];
  const [cols, rows] = role === 'treat' && SETS[set - 1].rhythm === 'B' ? B_TREAT_MAT : mat;
  const fewer = Math.floor(holes / 2);
  const [fewest, most] = toys[page <= 3 ? 0 : 1];
  const [low, high] = win[page - 2];
  return {
    cols: span(cols),
    rows: span(rows),
    toys: span(fewest - fewer, most - fewer),
    win: span(low / 100, high / 100),
    ...(role === 'treat' ? { chain: TREAT_CHAIN } : {}),
  };
}

/**
 * Lines of the new toys (docs/level-plan.md section 5). A level that is not in the
 * game yet may name one; L8 adds them, with their texts, to the game's TEACH_KEYS.
 */
export const COMING_TEACH_KEYS = Object.freeze(['play.teach.frog', 'play.teach.clock', 'play.teach.music', 'play.teach.jack']);

/* ------------------------------------------------------------------- ideas */

/**
 * The ideas of each new set, in three bundles used in turn (`shape` is a mat
 * with missing tiles). A set with one bundle has one new idea.
 */
const BUNDLES = {
  6: ['frog'],
  7: ['frog', '', 'frog plates'],
  8: ['clock'],
  9: ['clock', 'frog', ''],
  10: ['shape', 'shape frog', 'shape clock'],
  11: ['plates frog', 'plates shape', 'plates'],
  12: ['music'],
  13: ['friends clock', 'friends music', 'friends frog'],
  14: ['frog music', 'frog', 'frog shape'],
  15: ['jack'],
  16: ['deep clock', 'deep jack', 'deep'],
  17: ['clock jack', 'clock frog', 'music clock'],
  18: ['music', 'frog jack', 'shape jack'],
  19: ['music plates', 'music deep', 'music jack'],
  20: ['jack', 'frog clock', 'jack frog'],
  21: ['shape friends', 'shape music', 'shape deep'],
  22: ['plates jack', 'plates music', 'plates clock'],
  23: ['jack deep', 'jack frog', 'jack music'],
  24: ['friends jack', 'friends frog plates', 'friends music'],
  25: ['deep music frog', 'deep clock jack', 'music jack plates'],
};

/**
 * The bundle of a level of sets 6 to 25. It goes with the role, so that a layout
 * made for a role in one rhythm has the right ideas in the other.
 * @returns {string[]}
 */
export function bundleOf(id) {
  const role = roleOf(id);
  if (!role) return [];
  const bundles = BUNDLES[setOf(id)];
  return bundles[RHYTHMS.A.indexOf(role) % bundles.length].split(' ').filter(Boolean);
}

const has = (kind) => (level) => level.toys.some((toy) => toy.kind === kind);

/** Each new idea: the set that brings it, its name, and whether a level has it. No level has it before that set. */
export const IDEAS = Object.freeze([
  { key: 'plates', set: 3, name: 'a turning plate', in: (level) => Boolean(level.plates?.length) },
  { key: 'friends', set: 4, name: 'friends', in: (level) => level.toys.some((toy) => toy.pair !== undefined) },
  { key: 'deep', set: 5, name: 'a deep sleeper', in: (level) => level.toys.some((toy) => toy.sleep === 2) },
  { key: 'frog', set: 6, name: 'a jumping frog', in: has('frog') },
  { key: 'clock', set: 8, name: 'an alarm clock', in: has('clock') },
  { key: 'shape', set: 10, name: 'a shaped mat', in: (level) => Boolean(level.holes?.length) },
  { key: 'music', set: 12, name: 'a music box', in: has('music') },
  { key: 'jack', set: 15, name: 'a jack-in-the-box', in: (level) => Boolean(level.jacks?.length) },
]);

/** Shapes of mats with missing tiles that a search tries, by size. */
export const SHAPES = Object.freeze({
  '5x7': [[[2, 3]], [[0, 0], [4, 0], [0, 6], [4, 6]], [[0, 3], [4, 3]], [[0, 0], [1, 0], [3, 6], [4, 6]], [[0, 3], [1, 3], [2, 3], [3, 3], [4, 3]]],
  '5x6': [[[2, 2], [2, 3]], [[0, 0], [4, 0], [0, 5], [4, 5]], [[2, 0], [2, 5]]],
  '5x5': [[[2, 2]], [[0, 0], [4, 0], [0, 4], [4, 4]], [[0, 0], [1, 0], [0, 1]]],
  '4x6': [[[0, 0], [3, 5]], [[1, 2], [2, 2], [1, 3], [2, 3]]],
  '4x5': [[[0, 0], [3, 0]], [[0, 4], [3, 0]]],
  '4x4': [[[0, 0], [3, 3]], [[0, 0]]],
});

/** The sleepers a search puts in for a role. */
export const sleepersFor = (id) => ROLES[roleOf(id)].sleepers;

/** The level a search for a whole room aims at: the first one that can go wrong. */
export const levelForRoom = (room) => {
  if (room === 1) return 7;
  return levelAt(SETS.findIndex((set) => set.room === room) + 1, 1);
};
