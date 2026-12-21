/**
 * Level tool.
 *
 *   npm run levels check                     every level is valid, solvable and in its range
 *   npm run levels show 7                    level 7 as text
 *   npm run levels table                     one line per level
 *   npm run levels find -- --room 3 --count 20
 *
 * `find` also takes --level N (the range of that level instead of the room's),
 * --seed N, --toys N, --sleepers N, --chain N, --kinds robot,duck,train and
 * --tries N. The same seed gives the same answer. Note the `--` before the options.
 */
import { LEVELS, levelById } from '../src/levels/index.js';
import { checkLevel, checkLevels } from './levels/quality.mjs';
import { find, levelForRoom } from './levels/find.mjs';
import { asData, describe, drawMat, show } from './levels/print.mjs';

/** The stand-in level of package A0, which is too small for the rules of a real level. */
const STAND_IN = JSON.stringify({
  id: 1,
  room: 1,
  cols: 4,
  rows: 4,
  toys: [{ kind: 'mouse', at: [0, 1], dir: 'R' }, { kind: 'robot', at: [2, 1], dir: 'D' }],
  teach: 'play.teach.tap',
  hand: [1],
});

const USAGE = 'Use: npm run levels check | show <level> | table | find -- --room <1-5> [--count N] [--seed N]';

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

if (command === 'check') {
  const problems = checkLevels(LEVELS, STAND_IN);
  if (problems.length) fail(`${problems.join('\n')}\nLEVELS: ${problems.length} problem(s)`);
  console.log(`LEVELS OK: ${LEVELS.length} level(s) are valid, solvable and in range`);
} else if (command === 'show') {
  const level = levelById(Number(args[0]));
  if (!level) fail(`There is no level "${args[0]}". ${USAGE}`);
  console.log(show(level));
  for (const problem of checkLevel(level).problems) console.log(`problem: ${problem}`);
} else if (command === 'table') {
  console.log('level  room  mat  toys  random  taps  chain');
  for (const level of LEVELS) {
    const { stats } = checkLevel(level);
    const row = [level.id, level.room, `${level.cols}x${level.rows}`, level.toys.length]
      .concat(stats ? [`${Math.round(stats.randomWin * 100)}%`, stats.minTaps, stats.longestChain] : ['-', '-', '-']);
    console.log([5, 4, 3, 4, 6, 4, 5].map((width, i) => String(row[i]).padStart(width)).join('  '));
  }
} else if (command === 'find') {
  const { room, level, ...options } = readOptions(args);
  if (room === undefined && level === undefined) fail(USAGE);
  const id = level ?? levelForRoom(room);
  const results = find({ level: id, ...options });
  results.forEach(({ level: found, stats }, i) => {
    const mat = drawMat(found).replace(/^/gm, '  // ');
    console.log(`  // ${i + 1}: ${describe(stats)}\n${mat}\n${asData(found)}`);
  });
  console.error(`${results.length} layout(s) for level ${id}, seed ${options.seed ?? 1}`);
  if (!results.length) process.exit(1);
} else {
  fail(USAGE);
}
