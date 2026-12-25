/** A cheer that ends by itself leaves Pip on the floor, however often the child asks for it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { CHEER_S, createCompanion } from '../../../src/render/scene/companion.js';

const FRAME = 1 / 60;

/** Pip at the origin, and how high his lowest point is. */
function companion() {
  const parent = new Group();
  const pip = createCompanion(parent, 'balanced');
  const fox = parent.getObjectByName('pip');
  const { count } = fox.geometry.attributes.position;
  const point = new Vector3();
  const lowest = () => {
    parent.updateMatrixWorld(true);
    let low = Infinity;
    for (let i = 0; i < count; i++) {
      low = Math.min(low, fox.getVertexPosition(i, point).applyMatrix4(fox.matrixWorld).y);
    }
    return low;
  };
  pip.update(FRAME);
  return { pip, lowest, floor: lowest() };
}

test('a cheer ends after one pounce and its bow, also when it is asked for again halfway', () => {
  for (const again of [null, 0.3, 0.5, 0.9, 1.5]) {
    const { pip, lowest, floor } = companion();
    pip.mood('cheer');
    let ended = 0;
    let flew = 0;
    for (let t = FRAME; t < 4; t += FRAME) {
      if (again !== null && t >= again && t - FRAME < again) pip.mood('cheer');
      pip.update(FRAME);
      flew = Math.max(flew, lowest() - floor);
      if (!ended && pip.pose === 'idle') {
        ended = t;
        assert.ok(lowest() - floor < 0.03, `asked again at ${again}: still in the air`);
      }
    }
    assert.ok(flew > 0.3, 'he did leap');
    assert.ok(Math.abs(ended - CHEER_S) < 2 * FRAME, `asked again at ${again}: ended at ${ended}`);
    pip.dispose();
  }
});

test('a cheer without an end is not given one by a second cheer', () => {
  const { pip } = companion();
  pip.strike('jump');
  pip.update(0.5);
  pip.mood('cheer');
  for (let t = 0; t < 4; t += FRAME) pip.update(FRAME);
  assert.equal(pip.pose, 'jump');
  pip.dispose();
});
