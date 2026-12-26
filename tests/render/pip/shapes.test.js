/** Making Pip in parts, for a screen that may not stall, gives the same Pip. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { pipGeometry, pipShapes } from 'pips-engine/fox/shape.js';
import { KEY } from '../../../src/render/pip/extras.js';

test('run one by one, the parts give his geometry to the last number', () => {
  const whole = pipGeometry('balanced', KEY);
  const { steps, join } = pipShapes('balanced', KEY);
  for (const make of steps) make();
  const joined = join();
  assert.deepEqual(joined.attributes.position.array, whole.attributes.position.array);
  assert.deepEqual(joined.index.array, whole.index.array);
  assert.equal(joined.userData.line, whole.userData.line);
});
