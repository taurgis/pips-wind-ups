import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createPip } from '../../../src/render/pip/Pip.js';
import { BONES } from '../../../src/render/pip/pipModel.js';
import { FIDGETS, HOPS, POSES, STILL } from '../../../src/render/pip/gestures.js';
import { createMotion } from '../../../src/render/pip/motion.js';

const snapshot = (pip) => Object.values(pip.bones).map((bone) => [
  ...bone.quaternion.toArray(), ...bone.position.toArray(), ...bone.scale.toArray(),
].map((value) => value.toFixed(4)).join());
const run = (pip, seconds, step = 1 / 60) => {
  for (let t = 0; t < seconds; t += step) pip.update(step);
};
const at = (pip, name) => {
  pip.group.updateMatrixWorld(true);
  return pip.bones[name].getWorldPosition(new Vector3());
};

test('every pose has a moment for calm motion, and asks only for things that Pip has', () => {
  assert.deepEqual(Object.keys(POSES).sort(), Object.keys(STILL).sort());
  const channels = new Set([...Object.keys(createMotion().at), 'wag', 'wagSpeed']);
  const moves = [...Object.values(POSES), ...Object.values(FIDGETS).map(({ move }) => move)];
  for (const move of moves) {
    for (let t = 0; t < 9; t += 0.13) {
      for (const now of [{ air: 0, wet: 0, aim: null }, { air: 1, wet: 1, aim: [-0.6, 0.8, 0] }]) {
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

test('every vertex hangs wholly on bones that exist', () => {
  const { geometry } = createPip().group.children[0];
  const { skinIndex, skinWeight } = geometry.attributes;
  for (let i = 0; i < skinIndex.count; i++) {
    assert.ok(skinIndex.getX(i) < BONES.length && skinIndex.getY(i) < BONES.length);
    assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-6);
  }
});

test('at rest he stands as he was built', () => {
  const pip = createPip({ chin: 0 });
  pip.setCalm(true);
  pip.group.updateMatrixWorld(true);
  const rest = new Vector3();
  for (const { name, at: joint } of BONES) {
    rest.set(...joint).multiplyScalar(2);
    assert.ok(at(pip, name).distanceTo(rest) < 0.03, `${name} moved`);
  }
});

test('calm motion fades into a pose and then holds it still', () => {
  const pip = createPip();
  pip.setCalm(true);
  pip.setPose('jump');
  assert.ok(pip.busy);
  run(pip, 1);
  assert.ok(!pip.busy);
  const before = snapshot(pip);
  pip.perk();
  pip.hop();
  pip.say(2);
  run(pip, 1);
  assert.deepEqual(snapshot(pip), before);
});

test('a cheer leaves the floor, and idle brings him back to it', () => {
  const pip = createPip();
  pip.setPose('jump');
  let top = 0;
  for (let i = 0; i < 60; i++) {
    pip.update(1 / 60);
    top = Math.max(top, at(pip, 'footL').y);
  }
  assert.ok(top > 0.3, `feet at ${top}`);
  assert.equal(pip.landed, 1);
  pip.setPose('idle');
  run(pip, 3);
  assert.ok(Math.abs(at(pip, 'footL').y - 0.06) < 1e-6);
  pip.setPose('nonsense');
  assert.equal(pip.pose, 'idle');
});

test('slow frames skip no hop, and end where quick frames end', () => {
  const hops = (step) => {
    const pip = createPip();
    pip.setPose('jump');
    run(pip, HOPS.jump.every - 0.1, step);
    return pip.landed;
  };
  assert.equal(hops(0.1), HOPS.jump.at.length);
  assert.equal(hops(1 / 60), HOPS.jump.at.length);
});

test('paws stay on the floor while he breathes and looks round', () => {
  const pip = createPip({ seed: 3 });
  for (let i = 0; i < 300; i++) {
    pip.update(1 / 60);
    for (const paw of ['pawL', 'pawR']) {
      const spot = at(pip, paw);
      assert.ok(Math.abs(spot.y - 0.15) < 0.012, `${paw} at ${spot.y}`);
      assert.ok(Math.abs(Math.abs(spot.x) - 0.144) < 0.012, `${paw} at ${spot.x}`);
    }
  }
});

test('he turns to what he looks at, and points with the paw on that side', () => {
  for (const [side, x] of [['pawL', 3], ['pawR', -3]]) {
    const pip = createPip();
    pip.look(new Vector3(x, 2, 1));
    pip.setPose('point');
    run(pip, 1);
    assert.ok(Math.sign(pip.bones.head.rotation.y) === Math.sign(x));
    assert.ok(at(pip, side).y > 0.7, `${side} is up`);
    assert.ok(Math.sign(at(pip, side).x) === Math.sign(x));
  }
});

test('whatever happens to him, he stays in one piece', () => {
  const names = Object.keys(POSES);
  let dice = 99;
  const random = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  const pip = createPip({ preset: 'saver', seed: 5 });
  for (let i = 0; i < 6000; i++) {
    if (random() < 0.02) pip.setPose(names[Math.floor(random() * names.length)]);
    if (random() < 0.02) pip.hop();
    if (random() < 0.02) pip.perk();
    if (random() < 0.02) pip.look(random() < 0.3 ? null : new Vector3(random() * 10 - 5, random() * 6 - 3, random() * 10 - 5));
    if (random() < 0.01) pip.setWet(random());
    pip.update(random() < 0.05 ? 0.1 : 1 / 60);
    const { head, hips, pawL } = pip.bones;
    assert.ok([head.rotation.x, head.rotation.y, head.rotation.z].every((turn) => Math.abs(turn) < 1));
    assert.ok(hips.scale.y > 0.7 && hips.scale.y < 1.3);
    assert.ok(pawL.position.length() < 0.4 && Number.isFinite(pawL.quaternion.w));
  }
});

test('nothing of him goes through the floor, also when he lands', () => {
  for (const wet of [0, 1]) {
    for (const pose of ['idle', 'jump', 'wave', 'oops', 'shake']) {
      const pip = createPip({ preset: 'saver' });
      pip.setWet(wet);
      pip.setPose(pose);
      const [fox] = pip.group.children;
      const { count } = fox.geometry.attributes.position;
      const point = new Vector3();
      for (let n = 0; n < 200; n++) {
        pip.update(1 / 30);
        if (n % 2) continue;
        pip.group.updateMatrixWorld(true);
        for (let i = 0; i < count; i += 3) {
          const { y } = fox.getVertexPosition(i, point);
          assert.ok(y > -0.07, `${pose}, wet ${wet}, picture ${n}: ${y.toFixed(3)}`);
        }
      }
    }
  }
});
