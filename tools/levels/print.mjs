/** A level as text: the mat, and the data as it goes into a room file. */
import { canDrive, cellsOf, compile, move } from '../../src/core/rules.js';
import { createSolver } from '../../src/core/solver.js';

const ARROW = { R: '>', L: '<', D: 'v', U: '^' };
const percent = (value) => `${Math.round(value * 100)}%`;

export const describe = (stats) => `random tapping wins ${percent(stats.randomWin)}, ${stats.minTaps} taps, longest chain ${stats.longestChain}`;

/**
 * The mat, one cell per box of five characters: the number of the toy, the letter
 * of its kind and its arrow. `z` is a sleeper, `Z` a deep sleeper, `&` a friend.
 * The rear of a long toy is `=`; a plate is `[>]`.
 */
export function drawMat(level) {
  const grid = Array.from({ length: level.rows }, () => Array(level.cols).fill('  .  '));
  for (const { at: [c, r], dir } of level.plates ?? []) grid[r][c] = ` [${ARROW[dir]}] `;
  level.toys.forEach((toy, i) => {
    const flag = toy.sleep === 2 ? 'Z' : toy.sleep ? 'z' : toy.pair === undefined ? ' ' : '&';
    const cells = cellsOf(toy);
    const [fc, fr] = cells[cells.length - 1];
    grid[fr][fc] = `${String(i).padStart(2)}${toy.kind[0].toUpperCase()}${ARROW[toy.dir]}${flag}`.slice(-5).padEnd(5);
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
  let position = { gone: 0, stirred: 0 };
  for (;;) {
    const i = solver.hint(position);
    if (i === null) return taps;
    taps.push(i);
    position = move(compiled, position.gone, position.stirred, i);
  }
}

/** Everything `npm run levels show` says about one level. */
export function show(level) {
  const compiled = compile(level);
  const head = `Level ${level.id} (room ${level.room}), ${level.cols}x${level.rows}, ${level.toys.length} toys`;
  if (compiled.problems.length) return `${head}\n${compiled.problems.join('\n')}`;
  const stats = createSolver(compiled).analyse();
  const atStart = level.toys.map((_, i) => i).filter((i) => canDrive(compiled, 0, i));
  return [
    head,
    drawMat(level),
    stats.solvable ? describe(stats) : 'cannot be solved',
    `can go at the start: ${atStart.join(', ')}`,
    `a solution: ${solutionOf(level).join(', ')}`,
    ...(level.teach ? [`teach: ${level.teach}${level.hand ? `, hand on ${level.hand.join(', ')}` : ''}`] : []),
  ].join('\n');
}

/** The level as a JavaScript object, as it stands in `src/levels/`. */
export function asData(level) {
  const toy = ({ kind, at, dir, color, sleep, pair }) => {
    const fields = [`kind: '${kind}'`, `at: [${at.join(', ')}]`, `dir: '${dir}'`];
    if (color !== undefined) fields.push(`color: ${color}`);
    if (sleep) fields.push(`sleep: ${sleep}`);
    if (pair !== undefined) fields.push(`pair: ${pair}`);
    return `      { ${fields.join(', ')} },`;
  };
  const lines = [
    '  {',
    `    id: ${level.id},`,
    `    room: ${level.room},`,
    `    cols: ${level.cols},`,
    `    rows: ${level.rows},`,
    '    toys: [',
    ...level.toys.map(toy),
    '    ],',
  ];
  if (level.plates) lines.push(`    plates: [${level.plates.map((p) => `{ at: [${p.at.join(', ')}], dir: '${p.dir}' }`).join(', ')}],`);
  if (level.teach) lines.push(`    teach: '${level.teach}',`);
  if (level.hand) lines.push(`    hand: [${level.hand.join(', ')}],`);
  return [...lines, '  },'].join('\n');
}
