/**
 * What makes a level good enough to ship: docs/design.md section 4 for levels 1
 * to 40, docs/level-plan.md sections 2 and 3 from 41 on. The numbers are in
 * ranges.mjs; this file holds a level against them and says why it is refused.
 */
import { DIRS, canDrive, cellsOf, compile } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { createWish } from '../../src/core/wish.js';
import { jumps, lulls, wakesAll } from '../../src/core/toys.js';
import { TEACH_KEYS } from '../../src/contracts.js';
import { SETS_PER_PAGE, levelAt, placeInSet, roomOf, setOf } from '../../src/shared/campaign.js';
import { dotsOf, lookAhead } from './ahead.mjs';
import { OLD_LEVELS, cardOf, ideasOf, shapeOf, tooAlike } from './card.mjs';
import { graphOf } from './graph.mjs';
import { ALL_KINDS, COMING_TEACH_KEYS, IDEAS, MOST_IDEAS, MOST_KINDS, MOST_TOYS, RHYTHMS, bundleOf, lookFor, rangeFor, roleOf } from './ranges.mjs';

const within = (value, { min, max }) => value >= min - 1e-9 && value <= max + 1e-9;
const percent = (value) => `${Math.round(value * 100)}%`;
const written = ({ min, max }, show = String) => (min === max ? show(min) : `${show(min)} to ${show(max)}`);

/** True when some frog has a toy on a tile it jumps over, as the mat starts. */
export function frogJumpsOver(level, compiled) {
  return level.toys.some((toy, i) => {
    if (!jumps(toy.kind)) return false;
    let [c, r] = toy.at;
    let dir = toy.dir;
    for (let k = 0; k <= compiled.lanes[i].length; k++) {
      const skipped = `${c + DIRS[dir][0]},${r + DIRS[dir][1]}`;
      if (level.toys.some((other, j) => j !== i && cellsOf(other).some((cell) => cell.join() === skipped))) return true;
      if (k < compiled.lanes[i].length) ({ cell: [c, r], dir } = compiled.lanes[i][k]);
    }
    return false;
  });
}

/** True when the alarm clock can leave, somewhere on the way to a solved mat, while two or more sleepers are still there to wake. */
function clockWakesTwo(level) {
  const clock = level.toys.findIndex((toy) => wakesAll(toy.kind));
  const { compiled, nodes } = graphOf(level);
  const asleep = (position) => [...level.toys.keys()]
    .filter((i) => !((position.gone >> i) & 1) && ((compiled.sleepers | position.lulled) >> i) & 1).length;
  return nodes.some((node) => node.ok && asleep(node.position) >= 2 && node.moves
    .some(({ node: after }) => after.ok && !((node.position.gone >> clock) & 1) && (after.position.gone >> clock) & 1));
}

/** The new toys of a level must matter. Levels without them have nothing to prove. */
function idleIdeas(level, compiled) {
  const problems = [];
  const has = (test) => level.toys.some((toy) => test(toy.kind));
  if (has(jumps) && !frogJumpsOver(level, compiled)) problems.push('no frog jumps over a toy at the start');
  if (has(wakesAll) && !clockWakesTwo(level)) problems.push('the alarm clock never wakes two sleepers');
  // Where a level shows an idea or is a treat, the idea need not be able to go wrong.
  const free = ['show', 'treat'].includes(roleOf(level.id));
  if (free || level.id <= OLD_LEVELS) return problems;
  if (has(lulls) && !cardOf(level).music) problems.push('the music box cannot cause a dead end');
  if (level.jacks?.length && !cardOf(level).jack) problems.push('no jack-in-the-box can cause a dead end');
  return problems;
}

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
  for (const { at: [x, y] } of level.jacks ?? []) {
    if (!compiled.lanes.some((lane) => lane.some(({ cell: [c, r] }) => c === x && r === y))) {
      problems.push(`the box at ${x},${y} is on nobody's road`);
    }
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

/** The mat, the toys, the chance of guessing and, for a treat, the chain. */
function rangeProblems(level, stats) {
  const range = rangeFor(level.id, level.holes?.length);
  if (!range) return [`level ${level.id} is past the last set of the game`];
  if (level.room !== roomOf(level.id)) return [`level ${level.id} belongs in room ${roomOf(level.id)}, not ${level.room}`];
  const problems = [];
  for (const [name, value] of [['cols', level.cols], ['rows', level.rows]]) {
    if (!within(value, range[name])) problems.push(`${value} ${name}, expected ${written(range[name])}`);
  }
  if (!within(level.toys.length, range.toys)) problems.push(`${level.toys.length} toys, expected ${written(range.toys)}`);
  if (!stats.solvable) return problems;
  if (!within(stats.randomWin, range.win)) {
    problems.push(`random tapping wins ${percent(stats.randomWin)}, expected ${written(range.win, percent)}`);
  }
  if (range.chain && stats.longestChain < range.chain) {
    problems.push(`the longest chain is ${stats.longestChain}, a treat has ${range.chain} or more`);
  }
  return problems;
}

/** Which ideas may show up where, and how many at once. */
function ideaProblems(level) {
  const problems = [];
  const set = setOf(level.id);
  for (const idea of IDEAS) {
    if (set < idea.set && idea.in(level)) problems.push(`has ${idea.name}, which set ${idea.set} introduces`);
    if (level.id === levelAt(idea.set, 0) && !idea.in(level)) {
      problems.push(`is the first level of set ${idea.set} and has no ${idea.name.replace(/^a /, '')}`);
    }
  }
  const ideas = ideasOf(level).filter((idea) => idea !== 'sleep');
  if (ideas.length > MOST_IDEAS) problems.push(`mixes ${ideas.length} ideas (${ideas.join(', ')}), at most ${MOST_IDEAS}`);
  // The first place of a set shows its idea, alone.
  if (set > SETS_PER_PAGE && placeInSet(level.id) === RHYTHMS.A.indexOf('show')) {
    const wanted = bundleOf(level.id).sort().join(', ');
    if (ideas.join(', ') !== wanted) problems.push(`shows ${ideas.join(', ') || 'no idea'}, this place shows ${wanted}`);
  }
  return problems;
}

/** Looking one and two taps ahead, against what the place asks. */
function lookProblems(level) {
  const rule = lookFor(level.id);
  return ['one', 'two'].flatMap((name, i) => {
    const range = rule[name];
    if (!range) return [];
    const win = lookAhead(level)[i + 1];
    if (within(win, range)) return [];
    const expected = range.min === 1 ? 'always' : range.min ? `at least ${percent(range.min)}` : `at most ${percent(range.max)}`;
    return [`looking ${name} ahead wins ${percent(win)}, expected ${expected}`];
  });
}

function wishProblems(level, compiled) {
  const { wish } = level;
  if (wish === undefined) return [];
  const whole = (value, least) => Number.isInteger(value) && value >= least;
  const keys = Object.keys(wish).sort().join();
  const first = keys === 'keys,toy' && whole(wish.keys, 1) && Boolean(level.toys[wish.toy]);
  const parade = keys === 'parade' && whole(wish.parade, 2);
  if (!first && !parade) return [`the wish ${JSON.stringify(wish)} is neither { toy, keys } nor { parade }`];
  return createWish(compiled, wish).canGrant([{ gone: 0, stirred: 0, lulled: 0, beat: 0 }]) ? [] : ['the wish cannot be granted'];
}

/**
 * Every problem of one level on its own, and what the solver found (null when the
 * data is broken). Whether it has its dots, and is unlike the others, is checked
 * by `checkLevels`.
 */
export function checkLevel(level) {
  const compiled = compile(level);
  if (compiled.problems.length) return { problems: compiled.problems, stats: null };
  const stats = createSolver(compiled).analyse();
  const problems = [];
  if (!stats.solvable) problems.push('cannot be solved');

  const kinds = new Set(level.toys.map((toy) => toy.kind));
  for (const kind of kinds) if (!ALL_KINDS.includes(kind)) problems.push(`there is no toy called "${kind}"`);
  if (kinds.size > MOST_KINDS) problems.push(`${kinds.size} kinds of toys, at most ${MOST_KINDS}`);
  if (level.toys.length > MOST_TOYS) problems.push(`${level.toys.length} toys, at most ${MOST_TOYS}`);
  problems.push(...rangeProblems(level, stats), ...ideaProblems(level));
  if (level.id <= 3 && level.toys.some((toy) => toy.sleep)) problems.push('has a sleeper before level 4');

  if (level.teach !== undefined && ![...TEACH_KEYS, ...COMING_TEACH_KEYS].includes(level.teach)) problems.push(`unknown teach key "${level.teach}"`);
  if (level.hand?.some((i) => !level.toys[i])) problems.push('the hand points at a toy that does not exist');
  problems.push(...qualityProblems(level, compiled));

  if (stats.solvable) {
    problems.push(...idleIdeas(level, compiled), ...lookProblems(level), ...wishProblems(level, compiled));
    if (level.dots !== undefined && level.dots !== dotsOf(level)) problems.push(`dots is ${level.dots}, the measure says ${dotsOf(level)}`);
  }
  return { problems, stats };
}

/** How one level is too like an earlier one, as lines without the level's number. */
export function likeness(level, earlier) {
  const lines = [];
  const shape = shapeOf(level);
  const twin = earlier.find((other) => shapeOf(other) === shape);
  if (twin) lines.push(`is level ${twin.id} again, mirrored or turned`);
  for (const other of earlier) {
    const reason = tooAlike(level, other);
    if (!reason) continue;
    lines.push(reason);
    break;
  }
  return lines;
}

/**
 * Every problem of a list of levels, as `level 3: ...` lines. `levels` are the
 * game's, numbered without a gap; `drafts` are levels that are not in the game
 * yet, which may leave numbers out.
 */
export function checkLevels(levels, drafts = []) {
  const lines = [];
  let previous = 0;
  for (const level of levels) {
    if (level.id !== previous + 1) lines.push(`level ${level.id}: comes after level ${previous}; numbers must count up by one`);
    previous = level.id;
    if (COMING_TEACH_KEYS.includes(level.teach) && !TEACH_KEYS.includes(level.teach)) {
      lines.push(`level ${level.id}: "${level.teach}" has no text in the game yet`);
    }
  }
  const sound = [];
  const numbers = new Set();
  for (const level of [...levels, ...drafts].sort((a, b) => a.id - b.id)) {
    const say = (problem) => lines.push(`level ${level.id}: ${problem}`);
    if (numbers.has(level.id)) say('the number is taken twice');
    numbers.add(level.id);
    const { problems, stats } = checkLevel(level);
    problems.forEach(say);
    if (level.dots === undefined && stats?.solvable) say(`has no dots, the measure says ${dotsOf(level)}`);
    // Only a level that can be solved has a card to compare.
    if (!stats?.solvable) continue;
    likeness(level, sound).forEach(say);
    sound.push(level);
  }
  return lines;
}

export { rangeFor, shapeOf };
