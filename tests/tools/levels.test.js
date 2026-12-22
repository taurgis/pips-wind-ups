/** The rules of the level tool: what `npm run levels` refuses and finds. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { compile } from '../../src/core/rules.js';
import { checkLevel, checkLevels, qualityProblems, rangeFor, shapeOf } from '../../tools/levels/quality.mjs';
import { find } from '../../tools/levels/find.mjs';
import { asData, drawMat, solutionOf } from '../../tools/levels/print.mjs';
import { dotsOf } from '../../tools/levels/ahead.mjs';
import { REFERENCE, mat, reference } from '../core/reference.mjs';

const numbered = (level, id) => ({ ...level, id, room: Math.ceil(id / 8), dots: dotsOf({ ...level, id }) });
const quality = (level) => qualityProblems(level, compile(level)).join('; ');

test('the drafts for levels 1 to 10 pass as they are', () => {
  const drafts = REFERENCE.filter((level) => level.name.startsWith('draft-'))
    .map((level, i) => numbered(level, i + 1));
  assert.equal(drafts.length, 10);
  assert.deepEqual(checkLevels(drafts), []);
});

test('a level outside its range is refused', () => {
  const problems = checkLevel(numbered(reference('draft-7'), 2)).problems.join('; ');
  assert.match(problems, /6 rows, expected 4 to 5/);
  assert.match(problems, /random tapping wins 50%, expected 100%/);
  assert.match(problems, /sleeper before level 4/);
  assert.match(checkLevel({ ...numbered(reference('draft-1'), 1), room: 2 }).problems.join(), /belongs in room 1/);
  assert.match(checkLevel(numbered(reference('room-3-example'), 10)).problems.join(), /turning plate, which set 3 introduces/);
});

test('the quality rules name what is wrong', () => {
  const two = mat(4, 4, ['robot', 0, 0, 'R'], ['robot', 0, 1, 'R'], ['robot', 0, 2, 'D']);
  assert.match(quality(two), /fewer than three directions/);
  assert.match(quality(two), /sides of the mat have an empty outer row or column/);
  const free = mat(4, 4, ...[0, 1, 2, 3].map((c) => ['robot', c, 0, 'U']), ...[0, 1, 2].map((c) => ['robot', c, 3, 'D']));
  assert.match(quality(free), /7 toys can go at the start/);
  assert.match(quality(mat(4, 4, ['robot', 0, 0, 'R'], ['mouse', 3, 3, 'D', { sleep: 1 }])), /no toy can wake sleeper 1/);
  const idlePlate = { ...mat(4, 4, ['robot', 0, 0, 'R']), plates: [{ at: [2, 0], dir: 'R' }] };
  assert.match(quality(idlePlate), /the plate at 2,0 turns no toy/);
  assert.match(quality({ ...idlePlate, plates: [{ at: [2, 0], dir: 'D' }] }), /^(?!.*plate).*$/);
  const apart = mat(4, 4, ['robot', 0, 0, 'L', { pair: 1 }], ['robot', 3, 3, 'R', { pair: 0 }]);
  assert.match(quality(apart), /do not stand next to each other/);
  const crossing = mat(4, 4, ['robot', 0, 0, 'D', { pair: 1 }], ['robot', 1, 0, 'L', { pair: 0 }]);
  assert.match(quality(crossing), /roads of friends 0 and 1 touch/);
});

test('a mirrored or turned level counts as the same level', () => {
  const level = mat(4, 5, ['train', 0, 0, 'R'], ['robot', 3, 4, 'U', { sleep: 1 }]);
  const mirrored = mat(4, 5, ['train', 3, 0, 'L'], ['mouse', 0, 4, 'U', { sleep: 1 }]);
  const turned = mat(5, 4, ['train', 4, 0, 'D'], ['robot', 0, 3, 'R', { sleep: 1 }]);
  assert.equal(shapeOf(mirrored), shapeOf(level));
  assert.equal(shapeOf(turned), shapeOf(level));
  assert.notEqual(shapeOf(mat(4, 5, ['train', 0, 0, 'R'], ['robot', 3, 4, 'U'])), shapeOf(level));
  const twice = [numbered(reference('draft-1'), 1), numbered(reference('draft-1'), 2)];
  assert.match(checkLevels(twice).join(), /level 2: is level 1 again/);
});

test('numbers count up by one', () => {
  assert.match(checkLevels([numbered(reference('draft-1'), 2)]).join(), /numbers must count up by one/);
});

test('every level up to 40 has a range', () => {
  for (let id = 1; id <= 40; id++) assert.ok(rangeFor(id), `level ${id}`);
});

test('the same seed finds the same layouts, and they pass the check', () => {
  for (const level of [1, 5, 8, 9, 16, 17, 24, 25, 32, 33, 40]) {
    const results = find({ level, count: 2, seed: 5 });
    assert.equal(results.length, 2, `level ${level}`);
    assert.deepEqual(find({ level, count: 2, seed: 5 }), results);
    assert.notDeepEqual(find({ level, count: 2, seed: 6 }), results);
    for (const result of results) {
      assert.deepEqual(checkLevel(result.level).problems, [], `level ${level}`);
      assert.equal(result.level.dots, dotsOf(result.level));
    }
  }
});

test('a level is shown as a mat, as data and with a solution', () => {
  const [{ level }] = find({ level: 18, count: 1 });
  assert.equal(drawMat(level).split('\n').length, level.rows + 2);
  assert.ok(solutionOf(level).length > 0);
  // The printed data is the level itself.
  const copy = new Function(`return ${asData(level).replace(/,$/, '')}`)();
  assert.deepEqual(copy, level);
});

test('the command line shows a level and searches a room', () => {
  const run = (...args) => execFileSync(process.execPath, ['tools/levels.mjs', ...args], { encoding: 'utf8', stdio: 'pipe' });
  assert.match(run('show', '1'), /Level 1 \(set 1, place 1, room 1\)/);
  assert.match(run('find', '--room', '3', '--count', '2'), /id: 18/);
  assert.match(run('table'), /level +set +room/);
  assert.throws(() => run('find'), /Use: npm run levels/);
  assert.throws(() => run('show', '999'), /no level/);
});
