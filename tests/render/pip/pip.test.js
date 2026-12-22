import test from 'node:test';
import assert from 'node:assert/strict';
import { createPip } from '../../../src/render/pip/Pip.js';
import { BONES } from '../../../src/render/pip/pipModel.js';
import { POSES } from '../../../src/render/pip/poses.js';

const bones = (pip) => pip.group.children[0].skeleton.bones;
const snapshot = (pip) => bones(pip).map((bone) => [
  ...bone.quaternion.toArray(), ...bone.position.toArray(), ...bone.scale.toArray(),
].map((value) => value.toFixed(4)).join());

test('every pose of the plan exists and only moves bones that Pip has', () => {
  assert.deepEqual(Object.keys(POSES).sort(), ['idle', 'jump', 'oops', 'point', 'tired', 'wave']);
  const names = new Set(BONES.map((bone) => bone.name));
  for (const [pose, joints] of Object.entries(POSES)) {
    for (let t = 0; t < 6; t += 0.13) {
      for (const [name, joint] of Object.entries(joints(t))) {
        assert.ok(names.has(name), `${pose} moves ${name}`);
        const numbers = [...(joint.rot ?? []), ...(joint.scale ?? []), joint.lift ?? 0];
        assert.ok(numbers.every(Number.isFinite), `${pose} ${name}`);
      }
    }
  }
});

test('every vertex hangs on one bone', () => {
  const { geometry } = createPip().group.children[0];
  const index = geometry.attributes.skinIndex;
  const weight = geometry.attributes.skinWeight;
  for (let i = 0; i < index.count; i++) {
    assert.ok(index.getX(i) < BONES.length);
    assert.equal(weight.getX(i), 1);
  }
});

test('calm motion holds a pose still', () => {
  const pip = createPip();
  pip.setCalm(true);
  pip.setPose('jump');
  for (let i = 0; i < 60; i++) pip.update(1 / 60);
  const before = snapshot(pip);
  pip.perk();
  pip.update(0.37);
  pip.update(0.11);
  assert.deepEqual(snapshot(pip), before);
});

test('without calm a jump moves, and idle comes back', () => {
  const pip = createPip();
  const rest = bones(pip)[0].position.y;
  pip.setPose('jump');
  pip.update(0.26);
  assert.ok(bones(pip)[0].position.y > rest + 0.2);
  pip.setPose('idle');
  for (let i = 0; i < 30; i++) pip.update(1 / 30);
  assert.ok(Math.abs(bones(pip)[0].position.y - rest) < 1e-6);
  pip.setPose('nonsense');
  assert.equal(pip.pose, 'idle');
});
