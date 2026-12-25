/**
 * The fox that all Pip games share (fox/, motion.js, gestures.js): his shape, his
 * legs, and what holds in every pose.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { FIDGETS, HOPS, POSES, STILL } from '../../../src/render/pip/gestures.js';
import { createMotion } from '../../../src/render/pip/motion.js';
import { createPip, pipSteps } from '../../../src/render/pip/Pip.js';
import { STAMP } from '../../../src/render/pip/fox/data.js';
import { NAMES, pipGeometry } from '../../../src/render/pip/fox/shape.js';
import { stamp } from '../../../tools/pip-fox/build.mjs';

const run = (pip, seconds, each = () => {}, step = 1 / 60) => {
  for (let t = 0; t < seconds; t += step) {
    pip.update(step);
    each(t);
  }
};
const where = (pip, name) => {
  pip.group.updateMatrixWorld(true);
  return pip.bones[name].getWorldPosition(new Vector3());
};
const snapshot = (pip) => Object.values(pip.bones).map((bone) => [
  ...bone.quaternion.toArray(), ...bone.position.toArray(), ...bone.scale.toArray(),
].map((value) => value.toFixed(4)).join());

/** Every part of a leg, with the bone at its far end. */
const LEGS = ['L', 'R'].flatMap((side) => [['upper', 'fore'], ['fore', 'hand'], ['hand', 'paw'], ['thigh', 'shank'], ['shank', 'foot'], ['foot', 'toes']]
  .map(([a, b]) => [`${a}${side}`, `${b}${side}`]));
const lengths = (pip) => LEGS.map(([a, b]) => pip.bones[a].position.distanceTo(pip.bones[b].position));

/** Everything that can be asked of him, one after another; `each` is called every picture. */
function everything(pip, each) {
  const step = (seconds) => run(pip, seconds, each);
  step(3);
  for (const mood of ['talk', 'wave', 'oops', 'tired', 'shake', 'cheer']) {
    pip.setPose(mood);
    step(4);
    pip.setPose(null);
    step(1);
  }
  for (const at of [[-4, 0, 1], [3, 1, -3], [0, 0, -3], [1, 3, 2]]) {
    pip.look(at);
    pip.setPose('point');
    step(4.5);
  }
  pip.look(null);
  pip.holds(true);
  step(1);
  pip.setPose('heave');
  step(2);
  pip.holds(false);
  step(0.6);
  for (const how of /** @type {const} */ (['gather', 'leap'])) {
    for (let k = 0; k <= 1; k += 0.05) {
      pip.act(how, k);
      step(1 / 30);
    }
  }
  pip.act('stand');
  step(0.2);
  pip.act(null);
  step(1);
}

test('every pose has a moment for calm motion, and asks only for things that Pip has', () => {
  assert.deepEqual(Object.keys(POSES).sort(), Object.keys(STILL).sort());
  const channels = new Set([...Object.keys(createMotion().at), 'wag', 'wagSpeed']);
  const moves = [...Object.values(POSES), ...Object.values(FIDGETS).map(({ move }) => move)];
  for (const move of moves) {
    for (let t = 0; t < 9; t += 0.13) {
      for (const now of [{ air: 0, wet: 0, side: 1, aim: null }, { air: 1, wet: 1, side: -1, aim: [-0.6, 0.8, 0] }]) {
        const want = Object.fromEntries([...channels].map((name) => [name, 0]));
        move(want, t, now);
        for (const [name, value] of Object.entries(want)) {
          assert.ok(channels.has(name), name);
          assert.ok(Number.isFinite(value), name);
        }
      }
    }
  }
});

test('his skin is made from the shapes as they are now', () => {
  assert.equal(STAMP, stamp(), 'run `npm run pip`');
});

test('every vertex hangs wholly on bones that exist, and Battery saver has a coarser shape', () => {
  const triangles = {};
  for (const preset of /** @type {const} */ (['high', 'balanced', 'saver'])) {
    const geometry = pipGeometry(preset);
    const { skinIndex, skinWeight } = geometry.attributes;
    for (let i = 0; i < skinIndex.count; i++) {
      const sum = [0, 1, 2, 3].reduce((all, k) => all + skinWeight.getComponent(i, k), 0);
      assert.ok(Math.abs(sum - 1) < 0.01, `weights ${sum}`);
      for (let k = 0; k < 4; k++) assert.ok(skinIndex.getComponent(i, k) < NAMES.length);
    }
    // what is drawn: all of him, and the ink line once more
    triangles[preset] = (geometry.index.count + geometry.userData.line) / 3;
  }
  assert.ok(triangles.saver < 2900, `saver ${triangles.saver}`);
  assert.ok(triangles.balanced < 7500, `balanced ${triangles.balanced}`);
  assert.ok(triangles.high < 12500, `high ${triangles.high}`);
});

test('made in steps he is the same as made at once', () => {
  const at = createPip().group.getObjectByName('pip').geometry.attributes.position.array;
  for (const step of pipSteps('balanced')) step();
  assert.deepEqual(createPip().group.getObjectByName('pip').geometry.attributes.position.array, at);
});

test('no leg is ever drawn more than a quarter longer than it is', () => {
  const pip = createPip({ preset: 'saver', chin: 0.3 });
  const rest = lengths(createPip({ preset: 'saver' }));
  everything(pip, () => {
    lengths(pip).forEach((long, i) => assert.ok(long < rest[i] * 1.25, `${LEGS[i][0]} ${(long / rest[i]).toFixed(2)}`));
  });
});

test('nothing of him goes through the floor, whatever he does', () => {
  const pip = createPip({ preset: 'saver' });
  const skin = pip.group.getObjectByName('pip');
  const point = new Vector3();
  let picture = 0;
  everything(pip, () => {
    if (picture++ % 6) return;
    pip.group.updateMatrixWorld(true);
    for (let i = 0; i < skin.geometry.attributes.position.count; i += 3) {
      skin.getVertexPosition(i, point).applyMatrix4(skin.matrixWorld);
      assert.ok(point.y > -0.05, `${pip.pose}, picture ${picture}: ${point.y.toFixed(3)}`);
    }
  });
});

test('calm motion fades into a pose and then holds it still', () => {
  const pip = createPip();
  pip.setCalm(true);
  for (const pose of /** @type {const} */ (['cheer', 'point'])) {
    pip.setPose(pose);
    assert.ok(pip.busy);
    run(pip, 1);
    assert.ok(!pip.busy);
    const before = snapshot(pip);
    pip.perk();
    pip.hop();
    pip.say(2);
    run(pip, 1);
    assert.deepEqual(snapshot(pip), before);
  }
});

test('slow frames skip no hop, and end where quick frames end', () => {
  const hops = (step) => {
    const pip = createPip();
    pip.setPose('cheer');
    run(pip, HOPS.jump.every - 0.1, undefined, step);
    return pip.landed;
  };
  assert.equal(hops(0.1), HOPS.jump.at.length);
  assert.equal(hops(1 / 60), HOPS.jump.at.length);
});

test('a paw on the floor never slides: it steps', () => {
  const pip = createPip({ preset: 'saver', seed: 3 });
  const names = ['pawL', 'pawR', 'toesL', 'toesR'];
  // The end of a leg tips about its toes, and he sways: what counts is what is left of the way it goes.
  let before = names.map((name) => where(pip, name));
  const calmly = (seconds) => run(pip, seconds, () => {
    const now = names.map((name) => where(pip, name));
    now.forEach((at, i) => {
      if (at.y > 0.085 || before[i].y > 0.085 || Math.abs(at.y - before[i].y) > 0.0008) return;
      const slid = Math.hypot(at.x - before[i].x, at.z - before[i].z);
      assert.ok(slid < 0.012, `${names[i]} slid ${slid.toFixed(4)} in a sixtieth, ${pip.pose}`);
    });
    before = now;
  });
  calmly(20);
  for (const mood of ['oops', 'tired', 'wave', 'shake', 'point']) {
    pip.setPose(mood);
    calmly(4);
    pip.setPose(null);
    calmly(2);
  }
});

test('whatever happens to him, he stays in one piece', () => {
  const names = ['talk', 'cheer', 'point', 'oops', 'tired', 'wave', 'shake', 'heave', null];
  let dice = 99;
  const random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  const pip = createPip({ preset: 'saver', seed: 5 });
  for (let i = 0; i < 6000; i++) {
    if (random() < 0.02) pip.setPose(names[Math.floor(random() * names.length)]);
    if (random() < 0.02) pip.hop();
    if (random() < 0.01) pip.perk();
    if (random() < 0.01) pip.holds(random() < 0.5);
    if (random() < 0.01) pip.act(random() < 0.6 ? null : 'leap', random());
    if (random() < 0.02) pip.look(random() < 0.3 ? null : [random() * 10 - 5, random() * 6 - 3, random() * 10 - 5]);
    if (random() < 0.01) pip.setWet(random());
    pip.update(random() < 0.05 ? 0.1 : 1 / 60);
    const { head } = pip.bones;
    assert.ok(Math.abs(head.rotation.y) < 1.25 && Math.abs(head.rotation.x) < 0.8);
    for (const bone of Object.values(pip.bones)) {
      assert.ok(bone.position.length() < 2 && Number.isFinite(bone.quaternion.w), bone.name);
    }
  }
});
