/** The ink line is a hull pushed out along `inkNormal`: it must be there, and closed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { box, cyl, DETAIL, merge } from '../../../src/render/engine/geo.js';
import { actorInk, tinMaterial } from '../../../src/render/engine/materials.js';
import { createPip } from '../../../src/render/pip/Pip.js';
import { roomFor } from '../../../src/render/rooms/index.js';
import { KINDS } from '../../../src/render/toys/kinds.js';
import { createToyBatch } from '../../../src/render/toys/ToyBatch.js';

/** For each place of a shape: the ink directions and normals of the corners there. */
function corners(geometry) {
  const { position, normal, inkNormal } = geometry.attributes;
  const places = new Map();
  for (let i = 0; i < position.count; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 1000)).join();
    if (!places.has(key)) places.set(key, []);
    places.get(key).push({
      ink: new Vector3().fromBufferAttribute(inkNormal, i),
      normal: new Vector3().fromBufferAttribute(normal, i),
    });
  }
  return places;
}

test('a hard edge gets one direction, and the line stays as wide on every face', () => {
  for (const shape of [
    box({ c: [0, 0, 0], size: [1, 0.5, 1], radius: 0.1, detail: { box: 1 } }, '#ffffff'),
    cyl({ c: [0, 0, 0], r: 0.2, len: 0.6, sides: DETAIL.high.sides }, '#ffffff'),
  ]) {
    const geometry = merge([shape]);
    for (const here of corners(geometry).values()) {
      for (const { ink, normal } of here) {
        assert.ok(ink.distanceTo(here[0].ink) < 1e-5, 'the hull tears');
        assert.ok(ink.dot(normal) > 0.98, `the line is ${ink.dot(normal)} of its width`);
      }
    }
  }
});

test('a sharp point does not grow a long spike', () => {
  const needle = merge([cyl({ c: [0, 0, 0], r: 0.3, top: 0.001, len: 0.1, sides: 8 }, '#ffffff')]);
  const { inkNormal } = needle.attributes;
  const way = new Vector3();
  for (let i = 0; i < inkNormal.count; i++) assert.ok(way.fromBufferAttribute(inkNormal, i).length() < 1.76);
});

/** Every mesh below `root` that shares its shape with an ink line. */
function inked(root) {
  const found = [];
  root.traverse((child) => {
    if (child.isMesh && child.userData.ink) found.push(child);
  });
  return found;
}

test('every shape with an ink line knows which way it grows', () => {
  for (const preset of Object.keys(DETAIL)) {
    // Every kind as a deep sleeper on its cushion: all the parts a toy can have.
    const batch = createToyBatch({ preset });
    batch.setToys(Object.keys(KINDS).map((kind) => ({ kind, sleep: 2 }))).forEach((toy) => {
      toy.cushion = { x: 0, z: 0 };
    });
    batch.update(1);
    const toys = inked(batch.root);
    assert.ok(toys.some((mesh) => mesh.name.startsWith('cushions')));
    const meshes = [
      ...toys,
      ...inked(createPip({ preset }).group),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(
        (room) => [1, 2, 3].flatMap((visit) => inked(roomFor(room, visit).build(5, 7, preset))),
      ),
    ];
    for (const mesh of meshes) assert.ok(mesh.geometry.attributes.inkNormal, `${preset}: ${mesh.name}`);
  }
});

test('Pip wears the same line as the toys, and it is drawn after them', () => {
  const [line] = inked(createPip().group);
  assert.equal(line.material, actorInk);
  // Three.js draws materials in the order they were made: made before the toys' tin, the line
  // would win or lose other pixels where the two meet.
  assert.ok(actorInk.id > tinMaterial.id);
});
