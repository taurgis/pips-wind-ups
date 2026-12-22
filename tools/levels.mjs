/**
 * Level tool.
 *
 *   npm run levels check                     every level of the game is valid, solvable and in its range
 *   npm run levels check -- --draft          the same, with the set files that are not in the game yet
 *   npm run levels show 7                    level 7 as text, with its card and its dots
 *   npm run levels table                     one line per level (`-- --draft` adds the set files)
 *   npm run levels find -- --level 63        layouts for one place
 *   npm run levels drafts -- 63              the drafts of the research that fit that place
 *   npm run levels wishes -- 63              which wishes level 63 can carry
 *
 * `find` also takes --room N (the first place of the room that can go wrong),
 * --count N (20), --seed N, --toys N, --sleepers N, --chain N,
 * --kinds robot,duck,train and --tries N. The same seed gives the same answer.
 * It leaves out layouts that are too like a level of the game or of a set file.
 * Note the `--` before the options.
 */
import { LEVELS } from '../src/levels/index.js';
import { SET_LEVELS, misplaced, researchDrafts } from './levels/drafts.mjs';
import { dotsOf } from './levels/ahead.mjs';
import { find, fitting, levelForRoom } from './levels/find.mjs';
import { asData, describe, drawMat, placeOf, show, showWishes } from './levels/print.mjs';
import { checkLevel, checkLevels, likeness } from './levels/quality.mjs';

const USAGE = 'Use: npm run levels check [-- --draft] | show <level> | table [-- --draft] | find -- --level N | drafts -- N | wishes -- N';

function fail(message) {
  console.error(message);
  process.exit(1);
}

/** `--name value` pairs; every value but --kinds is a whole number. */
function readOptions(args) {
  const known = ['room', 'level', 'count', 'seed', 'toys', 'sleepers', 'chain', 'tries', 'kinds'];
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    const name = args[i].replace(/^--/, '');
    const value = args[i + 1];
    if (!args[i].startsWith('--') || !known.includes(name) || value === undefined) fail(`Unknown option "${args[i]}". ${USAGE}`);
    options[name] = name === 'kinds' ? value.split(',') : Number(value);
    if (name !== 'kinds' && !Number.isInteger(options[name])) fail(`--${name} wants a whole number`);
  }
  return options;
}

const [command = 'check', ...args] = process.argv.slice(2);
/** Every level there is: the game's, then those of the set files. */
const all = [...LEVELS, ...SET_LEVELS];
const draft = args.includes('--draft');

function levelNamed(text) {
  const level = all.find((one) => one.id === Number(text));
  if (!level) fail(`There is no level "${text}". ${USAGE}`);
  return level;
}

/** One found layout: what it is, the mat as a comment, and the data. */
function printFound(level, stats, note) {
  const mat = drawMat(level).replace(/^/gm, '  // ');
  console.log(`  // ${note}: ${describe(stats)}\n${mat}\n${asData(level)}`);
}

if (command === 'check') {
  const drafts = draft ? SET_LEVELS : [];
  const problems = [...(draft ? misplaced() : []), ...checkLevels(LEVELS, drafts)];
  if (problems.length) fail(`${problems.join('\n')}\nLEVELS: ${problems.length} problem(s)`);
  const extra = draft ? `, and ${drafts.length} of pages that are not in the game yet` : '';
  console.log(`LEVELS OK: ${LEVELS.length} level(s) are valid, solvable and in range${extra}`);
} else if (command === 'show') {
  const level = levelNamed(args[0]);
  console.log(show(level));
  const earlier = all.filter((one) => one.id < level.id && checkLevel(one).stats?.solvable);
  const { problems, stats } = checkLevel(level);
  for (const problem of [...problems, ...(stats?.solvable ? likeness(level, earlier) : [])]) console.log(`problem: ${problem}`);
} else if (command === 'table') {
  console.log('level  set  room  mat  toys  random  taps  chain  dots');
  for (const level of draft ? all : LEVELS) {
    const { stats } = checkLevel(level);
    const row = [level.id, Math.ceil(level.id / 8), level.room, `${level.cols}x${level.rows}`, level.toys.length]
      .concat(stats?.solvable ? [`${Math.round(stats.randomWin * 100)}%`, stats.minTaps, stats.longestChain, dotsOf(level)] : ['-', '-', '-', '-']);
    console.log([5, 3, 4, 3, 4, 6, 4, 5, 4].map((width, i) => String(row[i]).padStart(width)).join('  '));
  }
} else if (command === 'find') {
  const { room, level, ...options } = readOptions(args);
  if (room === undefined && level === undefined) fail(USAGE);
  const id = level ?? levelForRoom(room);
  let count = 0;
  const results = find({ level: id, ...options, against: all, onFound: () => count++ });
  results.forEach(({ level: found, stats }, i) => printFound(found, stats, i + 1));
  console.error(`${results.length} layout(s) for level ${id}, ${placeOf(id)}, seed ${options.seed ?? 1}`);
  if (!count) process.exit(1);
} else if (command === 'drafts') {
  const id = Number(args[0]);
  if (!Number.isInteger(id)) fail(USAGE);
  const results = fitting({ level: id, drafts: researchDrafts(), against: all });
  results.forEach(({ from, level, stats }) => printFound(level, stats, `draft ${from}`));
  console.error(`${results.length} draft(s) fit level ${id}, ${placeOf(id)}`);
  if (!results.length) process.exit(1);
} else if (command === 'wishes') {
  console.log(showWishes(levelNamed(args[0])));
} else {
  fail(USAGE);
}
