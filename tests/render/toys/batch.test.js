import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { TOY_COLOURS, TURN } from '../../../src/render/toys/palette.js';
import { createToyBatch } from '../../../src/render/toys/ToyBatch.js';

const mesh = (batch, name) => batch.root.children.find((child) => child.name === name);
const count = (batch, name) => mesh(batch, name)?.count ?? 0;

test('a toy awake, asleep and with two caps shows the right parts', () => {
  const batch = createToyBatch({ preset: 'high' });
  batch.setToys([{ kind: 'robot' }, { kind: 'mouse', sleep: 1 }, { kind: 'train', sleep: 2 }]);
  batch.update(1);
  assert.equal(count(batch, 'robot') + count(batch, 'mouse') + count(batch, 'train'), 3);
  assert.equal(count(batch, 'eyes-open'), 2);
  assert.equal(count(batch, 'eyes-shut'), 4);
  assert.equal(count(batch, 'caps'), 3);
  assert.equal(count(batch, 'zzz'), 6);
  assert.equal(count(batch, 'keys'), 3);
  assert.equal(count(batch, 'cushions'), 0, 'a cushion appears once the board places it');
});

test('a cap that flies off is drawn until it has landed', () => {
  const batch = createToyBatch();
  const [toy] = batch.setToys([{ kind: 'robot', sleep: 2 }]);
  toy.caps = 1;
  toy.loose = 0.5;
  batch.update();
  assert.equal(count(batch, 'caps'), 2);
  toy.loose = 1;
  batch.update();
  assert.equal(count(batch, 'caps'), 1);
});

test('a toy that is gone takes its parts and its cushion with it', () => {
  const batch = createToyBatch();
  const [first, second] = batch.setToys([{ kind: 'robot', sleep: 1 }, { kind: 'robot' }]);
  first.cushion = { x: 1, z: 1 };
  first.visible = false;
  batch.update(1);
  assert.equal(count(batch, 'robot'), 1);
  assert.equal(count(batch, 'cushions'), 0);
  second.visible = false;
  batch.update(1);
  assert.equal(mesh(batch, 'robot').visible, false);
  assert.equal(mesh(batch, 'robot ink').count, 0);
});

test('position and turn reach the instance, and the colour follows the palette', () => {
  const batch = createToyBatch();
  const [toy] = batch.setToys([{ kind: 'mouse', color: 2 }]);
  Object.assign(toy, { x: 1, z: -2, turn: TURN.R });
  batch.update();
  const matrix = new Matrix4();
  mesh(batch, 'mouse').getMatrixAt(0, matrix);
  const nose = new Vector3(0, 0, 1).applyMatrix4(matrix);
  assert.ok(nose.distanceTo(new Vector3(2, 0, -2)) < 1e-6, 'facing right');
  assert.equal(`#${toy.tintColour.getHexString()}`, TOY_COLOURS[2]);
  const tint = mesh(batch, 'mouse').geometry.attributes.instanceTint;
  assert.ok(Math.abs(tint.array[1] - toy.tintColour.g) < 1e-6);
});

test('setPreset rebuilds the models and keeps the toys', () => {
  const batch = createToyBatch({ preset: 'high' });
  batch.setToys([{ kind: 'train' }]);
  batch.update();
  const fine = mesh(batch, 'train').geometry.index.count;
  batch.setPreset('saver');
  batch.update();
  assert.ok(mesh(batch, 'train').geometry.index.count < fine / 2);
  assert.equal(count(batch, 'train'), 1);
  batch.dispose();
  assert.equal(batch.root.children.length, 0);
});
