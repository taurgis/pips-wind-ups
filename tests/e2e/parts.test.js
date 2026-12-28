import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS } from '../../src/levels/index.js';
import { chosen, cut, inOneGo, readPart } from './parts.mjs';

const workflow = readFileSync(new URL('../../.github/workflows/deploy.yml', import.meta.url), 'utf8');

test('the parts together play every level once, in order', () => {
  for (const total of [1, 2, 3, 4, 7, 16, LEVELS.length + 3]) {
    const runs = cut(LEVELS, total);
    assert.equal(runs.length, total);
    assert.deepEqual(runs.flat().map((level) => level.id), LEVELS.map((level) => level.id));
  }
});

test('four parts take about as long as each other', () => {
  const toys = cut(LEVELS, 4).map((run) => run.reduce((sum, level) => sum + level.toys.length, 0));
  assert.ok(Math.max(...toys) - Math.min(...toys) <= 16, `toys per part: ${toys.join(', ')}`);
});

test('a push plays the first room and the Show, Peak and Treat of every later set', () => {
  const played = chosen(LEVELS);
  const sets = Math.ceil(LEVELS.length / 8);
  assert.equal(played.length, 8 + 3 * (sets - 1));
  for (let set = 1; set < sets; set++) {
    const own = played.filter((level) => Math.ceil(level.id / 8) === set + 1);
    assert.equal(own.length, 3, `set ${set + 1}`);
    assert.deepEqual([own[0].id, own[2].id], [set * 8 + 1, set * 8 + 8]);
  }
  const runs = inOneGo(played);
  assert.deepEqual(runs.flat(), played);
  for (const run of runs) run.forEach((level, at) => assert.equal(level.id, run[0].id + at));
  assert.deepEqual(runs[0].map((level) => level.id), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('a part that does not exist fails instead of testing nothing', () => {
  assert.deepEqual(readPart({}), { index: 1, total: 1 });
  assert.deepEqual(readPart({ PIP_PART: '4', PIP_PARTS: '4' }), { index: 4, total: 4 });
  for (const env of [{ PIP_PART: '5', PIP_PARTS: '4' }, { PIP_PART: '0', PIP_PARTS: '4' }, { PIP_PART: '2' }]) {
    assert.throws(() => readPart(env));
  }
});

// The jobs are the shared workflow's (pips-engine, .github/workflows/game.yml). That every part runs,
// is told how many there are, and that nothing is published unless all pass, is tested there
// (tests/tooling/workflow.test.js). Here: that this game uses it and asks for every part.
test('the workflow runs every part and publishes only after all of them', () => {
  assert.match(workflow, /uses: taurgis\/pips-engine\/\.github\/workflows\/game\.yml@[0-9a-f]{40}\n/);
  // Every list of parts the matrix can take: 1, 2, 3 and so on, with none left out.
  const lists = [...workflow.match(/^ +e2e-parts: .*$/m)[0].matchAll(/\[[\d, ]+\]/g)].map(([list]) => JSON.parse(list));
  assert.ok(lists.length > 0);
  for (const parts of lists) assert.deepEqual(parts, parts.map((_, i) => i + 1));
  assert.match(workflow, /^ +e2e: PIP_PART=\$PART PIP_PARTS=\$PARTS .*npm run e2e$/m);
});
