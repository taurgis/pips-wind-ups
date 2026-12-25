/** What Pip does when he is asked: the moods of the contract, holding, pointing and leaping. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createPip } from '../../../src/render/pip/Pip.js';

/** @type {(import('../../../src/contracts.js').PipMood|null)[]} */
const MOODS = [null, 'talk', 'cheer', 'point', 'oops', 'tired', 'wave', 'shake', 'heave'];

const run = (pip, seconds, each = () => {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    pip.update(1 / 60);
    each(t);
  }
};
const where = (pip, name) => {
  pip.group.updateMatrixWorld(true);
  return pip.bones[name].getWorldPosition(new Vector3());
};
const PAWS = ['pawL', 'pawR', 'toesL', 'toesR'];

test('every mood can be asked of him, also while he holds or leaps', () => {
  const pip = createPip();
  for (const mood of MOODS) {
    pip.setPose(mood);
    run(pip, 0.5);
    pip.holds(true);
    pip.setPose(mood);
    run(pip, 0.5);
    pip.holds(false);
    pip.act('leap', 0.5);
    run(pip, 0.1);
    pip.act(null);
  }
  run(pip, 8);
  assert.equal(pip.pose, 'idle');
});

test('talking moves his mouth for a line and then stops', () => {
  const pip = createPip();
  pip.setPose('talk');
  assert.equal(pip.pose, 'idle');
  let widest = 0;
  run(pip, 2, () => { widest = Math.max(widest, pip.bones.mouth.scale.y); });
  assert.ok(widest > 0.4, `mouth opened ${widest}`);
  run(pip, 2);
  assert.ok(pip.bones.mouth.scale.y < 0.1);
});

test('a cheer leaps twice, also when it is ended after the first leap, and brings his paws up', () => {
  const pip = createPip();
  const low = where(pip, 'pawL').y;
  pip.setPose('cheer');
  let top = 0;
  run(pip, 1.3, () => { top = Math.max(top, where(pip, 'pawL').y); });
  assert.ok(top > low + 0.6, `a paw came to ${top}`);
  pip.setPose(null);
  run(pip, 5);
  assert.equal(pip.landed, 2);
  assert.equal(pip.pose, 'idle');
});

test('pointing, he turns his whole body to it, one front paw up, and sits again', () => {
  for (const x of [3, -3]) {
    const pip = createPip();
    pip.look([x, 1, -0.5]);
    pip.setPose('point');
    run(pip, 1);
    const nose = where(pip, 'head').sub(where(pip, 'pelvis'));
    assert.equal(Math.sign(nose.x), Math.sign(x), 'his head is that way');
    assert.ok(Math.abs(nose.x) > Math.abs(nose.z), 'seen from the side');
    const [left, right] = [where(pip, 'pawL').y, where(pip, 'pawR').y];
    assert.ok(Math.abs(left - right) > 0.25, `one paw up: ${left}, ${right}`);
    run(pip, 4);
    assert.equal(pip.pose, 'idle');
    assert.ok(Math.abs(pip.group.children[0].rotation.y) < 0.01);
  }
});

test('oops brings a paw up and passes by itself', () => {
  const pip = createPip();
  const low = where(pip, 'pawR').y;
  pip.setPose('oops');
  run(pip, 1);
  assert.ok(where(pip, 'pawR').y > low + 0.4);
  run(pip, 2.2);
  assert.equal(pip.pose, 'idle');
});

test('holding, his front paws are far ahead on the floor, and he says what he would have pointed at', () => {
  const pip = createPip();
  const sitting = where(pip, 'pawL').z;
  pip.holds(true);
  run(pip, 1);
  assert.ok(where(pip, 'pawL').z > sitting + 0.5, `paws at ${where(pip, 'pawL').z}`);
  assert.ok(where(pip, 'pawL').y < 0.15, 'on the floor');
  const chest = where(pip, 'chest').y;
  pip.setPose('point');
  assert.equal(pip.pose, 'lean');
  pip.setPose('heave');
  run(pip, 0.3);
  assert.ok(where(pip, 'chest').y < chest - 0.03, 'his weight comes down on it');
  run(pip, 2);
  assert.equal(pip.pose, 'lean');
  pip.holds(false);
  run(pip, 1);
  assert.equal(pip.pose, 'idle');
  assert.ok(Math.abs(where(pip, 'pawL').z - sitting) < 0.05);
});

test('in a leap he is stretched out off the floor, and lands to sit as before', () => {
  const pip = createPip();
  const before = PAWS.map((name) => where(pip, name));
  const long = () => where(pip, 'head').z - where(pip, 'pelvis').z;
  const sat = long();
  pip.act('gather', 1);
  run(pip, 0.6);
  assert.ok(pip.busy);
  pip.act('leap', 0.5);
  run(pip, 0.6);
  assert.ok(long() > sat * 1.3, `${long()} long`);
  for (const name of PAWS) assert.ok(where(pip, name).y > 0.15, `${name} is down`);
  pip.act(null);
  run(pip, 1);
  PAWS.forEach((name, i) => assert.ok(where(pip, name).distanceTo(before[i]) < 0.08, name));
});
