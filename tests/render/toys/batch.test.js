import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { brassMaterial, finishedMaterial, plainMaterial, tinMaterial, tintedMaterial } from '../../../src/render/engine/materials.js';
import { TURN } from '../../../src/render/toys/palette.js';
import { TOY_COLOURS } from '../../../src/shared/toy-colours.js';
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

test('a sleeper is dimmer until its eyes open', () => {
  const batch = createToyBatch();
  const [toy] = batch.setToys([{ kind: 'mouse', color: 2, sleep: 1 }]);
  const green = () => mesh(batch, 'mouse').geometry.attributes.instanceTint.array[1];
  batch.update(1);
  assert.ok(green() < toy.tintColour.g * 0.8);
  toy.eyesOpen = true;
  batch.update(1);
  assert.ok(Math.abs(green() - toy.tintColour.g) < 1e-6);
});

test('two caps show in the cushion too: a second border, until the first cap flies off', () => {
  const batch = createToyBatch();
  const [one, two] = batch.setToys([{ kind: 'robot', sleep: 1 }, { kind: 'robot', sleep: 2 }]);
  one.cushion = { x: 0, z: 0 };
  two.cushion = { x: 1, z: 0 };
  batch.update(1);
  assert.equal(count(batch, 'cushions'), 2);
  assert.equal(count(batch, 'frames'), 1);
  two.caps = 1;
  batch.update(1);
  assert.equal(count(batch, 'frames'), 0);
});

test('a toy on the board has a shade under it, which goes when it leaves the mat', () => {
  const plain = createToyBatch();
  plain.setToys([{ kind: 'robot' }]);
  plain.update();
  assert.equal(count(plain, 'contacts'), 0, 'not on the card and the shelf');

  const batch = createToyBatch({ contact: true });
  const [toy] = batch.setToys([{ kind: 'train' }]);
  const size = () => {
    const matrix = new Matrix4();
    mesh(batch, 'contacts').getMatrixAt(0, matrix);
    return new Vector3().setFromMatrixScale(matrix);
  };
  batch.update();
  assert.ok(size().z > size().x * 1.5, 'long under a long toy');
  const wide = size().x;
  toy.y = 0.3;
  batch.update();
  assert.ok(size().x < wide, 'smaller under a toy that hops');
  Object.assign(toy, { y: 0.1, scale: 0.42 });
  batch.update();
  assert.equal(count(batch, 'contacts'), 0, 'none in the chest');
});

test('only the toy and its key shine: eyes, caps, cushions and letters stay matt', () => {
  const batch = createToyBatch({ preset: 'high' });
  const [toy] = batch.setToys([{ kind: 'mouse', sleep: 2 }]);
  toy.cushion = { x: 0, z: 0 };
  batch.update(1);
  assert.equal(mesh(batch, 'mouse').material, tinMaterial);
  assert.equal(mesh(batch, 'keys').material, brassMaterial);
  assert.equal(mesh(batch, 'caps').material, tintedMaterial);
  for (const name of ['eyes-shut', 'cushions', 'frames', 'zzz']) assert.equal(mesh(batch, name).material, plainMaterial, name);
  assert.ok('PIP_TIN' in tinMaterial.defines && 'PIP_BRASS' in brassMaterial.defines);
  assert.ok(!('PIP_TIN' in tintedMaterial.defines) && !('PIP_TIN' in plainMaterial.defines));
  assert.equal(count(batch, 'mouse'), 1);
  assert.ok(mesh(batch, 'mouse').geometry.attributes.instanceTint, 'the shiny body keeps its colour per toy');
});

test('a toy with a finish is drawn with a material of its own, and the mat pays nothing for it', () => {
  const batch = createToyBatch({ preset: 'high' });
  batch.setToys([{ kind: 'duck' }, { kind: 'duck', finish: 'spots' }, { kind: 'frog', finish: 'stripes' }]);
  batch.update();
  assert.equal(mesh(batch, 'duck').material, finishedMaterial);
  const marks = (name) => [...mesh(batch, name).geometry.attributes.instanceFinish.array.slice(0, count(batch, name))];
  assert.deepEqual(marks('duck'), [0, 1]);
  assert.deepEqual(marks('frog'), [2]);
  assert.ok(mesh(batch, 'duck').geometry.attributes.instanceTint, 'it keeps its colour per toy');
  assert.ok('PIP_FINISH' in finishedMaterial.defines && !('PIP_FINISH' in tinMaterial.defines));

  batch.setToys([{ kind: 'duck' }]);
  batch.update();
  assert.equal(mesh(batch, 'duck').material, tinMaterial);
  assert.equal(mesh(batch, 'duck').geometry.attributes.instanceFinish, undefined);
});
