/** The stars of a won level: from real places on the mat, and none in calm motion. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { LEVELS } from '../../../src/levels/index.js';
import { makeBoard, object } from './fake-engine.js';

/** Where the stars are that can be seen, a moment after they burst. */
function stars(engine, board) {
  for (let i = 0; i < 40; i += 1) board.update(1 / 60);
  const mesh = object(engine, 'burst');
  if (!mesh.visible) return [];
  const matrix = new Matrix4();
  return Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  });
}

test('stars burst from the chest and from where toys stood', () => {
  const { engine, board } = makeBoard(LEVELS[22]);
  board.party();
  const places = stars(engine, board);
  assert.ok(places.length > 24, `${places.length} stars`);
  assert.ok(places.every(({ x, y, z }) => [x, y, z].every(Number.isFinite)), 'every star is somewhere');
  const spread = Math.max(...places.map((at) => at.z)) - Math.min(...places.map((at) => at.z));
  assert.ok(spread > 2, `over the mat, not only at the chest: ${spread.toFixed(1)}`);
  board.dispose();
});

test('calm motion has no stars', () => {
  const { engine, board } = makeBoard(LEVELS[22]);
  board.setCalm(true);
  board.party();
  assert.deepEqual(stars(engine, board), []);
  board.dispose();
});
