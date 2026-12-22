/**
 * Searches random layouts that fit a place in the game: its range, its ideas,
 * how far one has to look ahead, and not too like the levels there are. The same
 * seed gives the same answer: there is no clock and no Math.random() in here.
 */
import { START, compile } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { LEVELS_PER_SET, placeInSet, roomOf, setOf } from '../../src/shared/campaign.js';
import { dotsOf, lookAhead } from './ahead.mjs';
import { createClimb } from './climb.mjs';
import { graphOf } from './graph.mjs';
import { dress, layout, looksFor, paint, randomFrom, recipeFor } from './layout.mjs';
import { bundleOf, levelForRoom, lookFor, needsTwoAhead, rangeFor, roleOf } from './ranges.mjs';
import { checkLevel, frogJumpsOver, likeness, qualityProblems, shapeOf } from './quality.mjs';
import { ideasOf } from './card.mjs';

export { levelForRoom, randomFrom };

/** Kinds that levels 1 to 40 are searched with. */
const FIRST_LOOKS = ['robot', 'robot', 'mouse', 'mouse', 'train'];

const within = (value, { min, max }) => value >= min - 1e-9 && value <= max + 1e-9;

/** The cheap questions first: most layouts fail on solvability or difficulty. */
function fits(level, range, chain) {
  const compiled = compile(level);
  if (compiled.problems.length || qualityProblems(level, compiled).length) return false;
  if (level.toys.some((toy) => toy.kind === 'frog') && !frogJumpsOver(level, compiled)) return false;
  if (!createSolver(compiled).isSolvable(START)) return false;
  const { root, nodes } = graphOf(level);
  if (!within(root.win, range.win)) return false;
  if (chain > 1 && !nodes.some((node) => node.moves.some(({ sent }) => sent >= chain))) return false;
  const look = lookFor(level.id);
  return ['one', 'two'].every((name, i) => !look[name] || within(lookAhead(level)[i + 1], look[name]));
}

/** What a found level answers about itself. */
function statsOf(level) {
  const stats = createSolver(compile(level)).analyse();
  return { ...stats, ahead: lookAhead(level), dots: dotsOf(level) };
}

/**
 * @param {Object} options
 * @param {number} options.level the level whose place the layouts must fit
 * @param {number} [options.count] how many layouts to return
 * @param {number} [options.seed]
 * @param {number} [options.tries] layouts to try before giving up
 * @param {string[]} [options.kinds] kinds to draw from; a repeated kind comes more often
 * @param {number} [options.toys] exact number of toys
 * @param {number} [options.sleepers] exact number of plain sleepers
 * @param {number} [options.chain] smallest longest chain
 * @param {Object[]} [options.against] levels the layouts may not be too like; the one of the same number is left out
 * @param {(level: Object) => void} [options.onFound] told each layout as it is found
 * @returns {{ level: Object, stats: Object }[]}
 */
export function find({ level: id, count = 20, seed = 1, tries = 500000, kinds, toys, sleepers, chain, against = [], onFound }) {
  if (!rangeFor(id)) throw new Error(`There is no level ${id}`);
  const recipe = recipeFor(id);
  if (sleepers !== undefined) recipe.sleepers = [sleepers, sleepers];
  // The last level of sets 2 to 5 is a treat with a long chain; later treats have it in their range.
  const oldTreat = setOf(id) > 1 && !roleOf(id) && placeInSet(id) === LEVELS_PER_SET - 1;
  const wanted = chain ?? (oldTreat ? 4 : recipe.chain);
  const looks = kinds ?? (roleOf(id) ? looksFor(id) : FIRST_LOOKS);
  const others = against.filter((other) => other.id !== id);
  const random = randomFrom(seed);
  // Colours come from their own stream, so that they do not change what is found.
  const colours = randomFrom(seed + 1);
  const found = [];
  const seen = new Set();
  // Places that need two taps ahead are too rare to draw: the search walks to them.
  const draw = needsTwoAhead(id) ? createClimb(random, id, recipe, looks) : () => layout(random, id, recipe, looks);
  for (let attempt = 0; attempt < tries && found.length < count; attempt++) {
    const level = draw();
    if (!level || (toys !== undefined && level.toys.length !== toys)) continue;
    if (!fits(level, rangeFor(id, level.holes?.length), wanted)) continue;
    const shape = shapeOf(level);
    if (seen.has(shape)) continue;
    if (checkLevel(level).problems.length || likeness(level, others).length) continue;
    seen.add(shape);
    paint(level, colours);
    level.dots = dotsOf(level);
    found.push({ level, stats: statsOf(level) });
    onFound?.(level);
  }
  return found;
}

/**
 * The drafts of the research that fit a place, renumbered and dressed for its
 * room. A draft of rhythm A fits the place of the same role in rhythm B too.
 *
 * @param {{ level: number, drafts: { id: number, level: Object }[], against?: Object[], seed?: number }} options
 * @returns {{ from: number, level: Object, stats: Object }[]}
 */
export function fitting({ level: id, drafts, against = [], seed = 1 }) {
  if (!roleOf(id)) return [];
  const others = against.filter((other) => other.id !== id);
  const wanted = bundleOf(id).sort().join();
  const room = roomOf(id);
  const fit = [];
  const seen = new Set();
  for (const draft of drafts) {
    const level = { id, room, ...structuredClone(draft.level) };
    if (ideasOf(level).filter((idea) => idea !== 'sleep').join() !== wanted) continue;
    // A draft of another size is not worth playing through.
    const range = rangeFor(id, level.holes?.length);
    if (level.cols !== range.cols.min || level.rows !== range.rows.min) continue;
    const shape = shapeOf(level);
    if (seen.has(shape) || checkLevel(level).problems.length || likeness(level, others).length) continue;
    seen.add(shape);
    dress(level, randomFrom(seed));
    level.dots = dotsOf(level);
    fit.push({ from: draft.id, level, stats: statsOf(level) });
  }
  return fit;
}
