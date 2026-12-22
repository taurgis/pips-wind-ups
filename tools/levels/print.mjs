/** A level as text: the mat, what was measured, and the data as it goes into a level file. */
import { START, canDrive, cellsOf, compile, move } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';
import { placeInSet, roomOf, setOf } from '../../src/shared/campaign.js';
import { dotsOf, lookAhead } from './ahead.mjs';
import { cardOf } from './card.mjs';
import { RHYTHMS, bundleOf, roleOf } from './ranges.mjs';
import { describeWish, wishesOf } from './wishes.mjs';

const ARROW = { R: '>', L: '<', D: 'v', U: '^' };
/** One letter per kind: N is the music box, because of its notes. */
const LETTER = { robot: 'R', mouse: 'M', train: 'T', duck: 'D', teapot: 'P', ladybird: 'L', horse: 'H', frog: 'F', clock: 'C', music: 'N' };
const percent = (value) => `${Math.round(value * 100)}%`;

export const describe = (stats) => `random tapping wins ${percent(stats.randomWin)}, ${stats.minTaps} taps, longest chain ${stats.longestChain}`
  + (stats.dots ? `, ${stats.dots} dot(s), looking 1 and 2 ahead ${percent(stats.ahead[1])} and ${percent(stats.ahead[2])}` : '');

/**
 * The mat, one cell per box of five characters: the number of the toy, the letter
 * of its kind and its arrow. `z` is a sleeper, `Z` a deep sleeper, `&` a friend.
 * The rear of a long toy is `=`; a plate is `[>]`; a jack-in-the-box is `(J)`
 * when it is up and `( )` when it is down. A missing tile is left blank.
 */
export function drawMat(level) {
  const grid = Array.from({ length: level.rows }, () => Array(level.cols).fill('  .  '));
  for (const [c, r] of level.holes ?? []) grid[r][c] = '     ';
  for (const { at: [c, r], dir } of level.plates ?? []) grid[r][c] = ` [${ARROW[dir]}] `;
  for (const { at: [c, r], up } of level.jacks ?? []) grid[r][c] = up ? ' (J) ' : ' ( ) ';
  level.toys.forEach((toy, i) => {
    const flag = toy.sleep === 2 ? 'Z' : toy.sleep ? 'z' : toy.pair === undefined ? ' ' : '&';
    const cells = cellsOf(toy);
    const [fc, fr] = cells[cells.length - 1];
    grid[fr][fc] = `${String(i).padStart(2)}${LETTER[toy.kind] ?? '?'}${ARROW[toy.dir]}${flag}`.slice(-5).padEnd(5);
    for (const [c, r] of cells.slice(0, -1)) grid[r][c] = `${String(i).padStart(2)}== `;
  });
  const edge = `+${'-'.repeat(level.cols * 6 + 1)}+`;
  return [edge, ...grid.map((row) => `| ${row.join(' ')} |`), edge].join('\n');
}

/** One solution: the hint again and again. */
export function solutionOf(level) {
  const compiled = compile(level);
  const solver = createSolver(compiled);
  const taps = [];
  let position = { ...START };
  for (;;) {
    const i = solver.hint(position);
    if (i === null) return taps;
    taps.push(i);
    position = move(compiled, position, i);
  }
}

/** Where a level stands in the game, as one line. */
export function placeOf(id) {
  const role = roleOf(id);
  const set = `set ${setOf(id)}, place ${placeInSet(id) + 1}`;
  if (!role) return set;
  const ideas = bundleOf(id).join(' + ') || 'sleepers only';
  return `${set} (rhythm ${RHYTHMS.A[placeInSet(id)] === role ? 'A or B' : 'B'}, ${role}: ${ideas})`;
}

/** The level card: what a child can notice, and how far ahead one has to look. */
function cardLines(level) {
  const { points, music, jack } = cardOf(level);
  const [random, one, two] = lookAhead(level).map(percent);
  return [
    `card: ${Object.entries(points).map(([name, value]) => `${name} ${value === '' ? 'none' : value}`).join(', ')}`,
    `looking 0, 1, 2 taps ahead wins ${random}, ${one}, ${two}: ${dotsOf(level)} dot(s)`,
    ...(music ? ['the music box can cause a dead end'] : []),
    ...(jack ? ['a jack-in-the-box can cause a dead end'] : []),
  ];
}

/** Everything `npm run levels show` says about one level. */
export function show(level) {
  const compiled = compile(level);
  const head = `Level ${level.id} (${placeOf(level.id)}, room ${level.room}), ${level.cols}x${level.rows}, ${level.toys.length} toys`;
  if (compiled.problems.length) return `${head}\n${compiled.problems.join('\n')}`;
  const stats = createSolver(compiled).analyse();
  const atStart = level.toys.map((_, i) => i).filter((i) => canDrive(compiled, 0, i));
  return [
    head,
    drawMat(level),
    stats.solvable ? describe(stats) : 'cannot be solved',
    `can go at the start: ${atStart.join(', ')}`,
    ...(stats.solvable ? [`a solution: ${solutionOf(level).join(', ')}`, ...cardLines(level)] : []),
    ...(level.wish ? [`wish: ${describeWish(level, level.wish)}`] : []),
    ...(level.teach ? [`teach: ${level.teach}${level.hand ? `, hand on ${level.hand.join(', ')}` : ''}`] : []),
  ].join('\n');
}

/** Everything `npm run levels wishes` says: what is possible, and how likely by chance and by the rule of thumb. */
export function showWishes(level) {
  const list = wishesOf(level);
  if (!list.length) return `Level ${level.id} has no wish of three taps or toys or more.`;
  return list.map(({ wish, guess, rule }) => {
    const data = Object.entries(wish).map(([key, value]) => `${key}: ${value}`).join(', ');
    return `wish: { ${data} },  // ${describeWish(level, wish)}; guessing ${percent(guess)}, rule of thumb ${percent(rule)}`;
  }).join('\n');
}

const points = (list) => list.map(([c, r]) => `[${c}, ${r}]`).join(', ');

/** The level as a JavaScript object, as it stands in `src/levels/`. */
export function asData(level) {
  const toy = ({ kind, at, dir, color, sleep, pair }) => {
    const fields = [`kind: '${kind}'`, `at: [${at.join(', ')}]`, `dir: '${dir}'`];
    if (color !== undefined) fields.push(`color: ${color}`);
    if (sleep) fields.push(`sleep: ${sleep}`);
    if (pair !== undefined) fields.push(`pair: ${pair}`);
    return `      { ${fields.join(', ')} },`;
  };
  const { plates, jacks, holes, teach, hand, dots, wish } = level;
  const lines = [
    '  {',
    `    id: ${level.id},`,
    `    room: ${level.room ?? roomOf(level.id)},`,
    `    cols: ${level.cols},`,
    `    rows: ${level.rows},`,
    '    toys: [',
    ...level.toys.map(toy),
    '    ],',
  ];
  if (plates) lines.push(`    plates: [${plates.map((p) => `{ at: [${p.at.join(', ')}], dir: '${p.dir}' }`).join(', ')}],`);
  if (jacks) lines.push(`    jacks: [${jacks.map((j) => `{ at: [${j.at.join(', ')}], up: ${j.up} }`).join(', ')}],`);
  if (holes) lines.push(`    holes: [${points(holes)}],`);
  if (teach) lines.push(`    teach: '${teach}',`);
  if (hand) lines.push(`    hand: [${hand.join(', ')}],`);
  if (dots) lines.push(`    dots: ${dots},`);
  if (wish) lines.push(`    wish: { ${Object.entries(wish).map(([key, value]) => `${key}: ${value}`).join(', ')} },`);
  return [...lines, '  },'].join('\n');
}
