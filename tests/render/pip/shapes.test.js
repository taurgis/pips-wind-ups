/** Making Pip in parts, for a screen that may not stall, gives the same Pip. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PIP_DETAIL } from '../../../src/render/engine/geo.js';
import { pipGeometry, pipShapes } from '../../../src/render/pip/pipModel.js';

test('run one by one, the parts give his geometry to the last number', () => {
  const detail = PIP_DETAIL.balanced;
  const whole = pipGeometry(detail);
  const { steps, join } = pipShapes(detail);
  for (const make of steps) make();
  const joined = join();
  assert.deepEqual(joined.attributes.position.array, whole.attributes.position.array);
  assert.deepEqual(joined.index.array, whole.index.array);
  assert.equal(joined.userData.line, whole.userData.line);
});
