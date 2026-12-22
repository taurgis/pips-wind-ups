/** What the rules know about a kind, held against the shapes on the screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cellsOf } from '../../src/core/rules.js';
import { lengthOf } from '../../src/core/toys.js';
import { KINDS } from '../../src/render/toys/kinds.js';

test('every shape in render/toys/ covers as many cells as the rules say', () => {
  for (const [kind, shape] of Object.entries(KINDS)) assert.equal(lengthOf(kind), shape.length ?? 1, kind);
});

test('a toy covers its cells from `at` the way it faces', () => {
  assert.deepEqual(cellsOf({ kind: 'robot', at: [2, 3], dir: 'U' }), [[2, 3]]);
  assert.deepEqual(cellsOf({ kind: 'train', at: [2, 3], dir: 'U' }), [[2, 3], [2, 2]]);
  assert.deepEqual(cellsOf({ kind: 'train', at: [2, 3], dir: 'L' }), [[2, 3], [1, 3]]);
});
