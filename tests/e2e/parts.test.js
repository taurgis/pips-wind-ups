import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVELS } from '../../src/levels/index.js';
import { cut, readPart } from './parts.mjs';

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

test('a part that does not exist fails instead of testing nothing', () => {
  assert.deepEqual(readPart({}), { index: 1, total: 1 });
  assert.deepEqual(readPart({ PIP_PART: '4', PIP_PARTS: '4' }), { index: 4, total: 4 });
  for (const env of [{ PIP_PART: '5', PIP_PARTS: '4' }, { PIP_PART: '0', PIP_PARTS: '4' }, { PIP_PART: '2' }]) {
    assert.throws(() => readPart(env));
  }
});

test('the workflow runs every part and publishes only after all of them', () => {
  // Every list of parts the matrix can take: 1, 2, 3 and so on, with none left out.
  const lists = [...workflow.match(/^ +part: .*$/m)[0].matchAll(/\[[\d, ]+\]/g)].map(([list]) => JSON.parse(list));
  assert.ok(lists.length > 0);
  for (const parts of lists) assert.deepEqual(parts, parts.map((_, i) => i + 1));
  assert.match(workflow, /PIP_PARTS: \$\{\{ strategy\.job-total \}\}/);
  assert.match(workflow, /needs: \[checks, e2e\]/);
});
