/** A room for a phone on its side: the chest beside the mat, and room for it and Pip. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { roomFor } from '../../../src/render/rooms/index.js';
import { anchors } from '../../../src/render/rooms/anchors.js';

const ROOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SIZES = [[4, 4], [4, 6], [5, 5], [5, 7]];

test('beside the mat, Pip and the chest stand on opposite sides of it', () => {
  for (const [cols, rows] of SIZES) {
    for (const side of /** @type {const} */ ([-1, 1])) {
      const { pip, chest, mouth } = anchors(cols, rows, side);
      assert.ok(pip.x * side > cols / 2 + 0.8, 'Pip is off the mat on his side');
      assert.ok(chest.x * side < -(cols / 2 + 1), 'the chest is off the mat on the other');
      assert.ok(chest.z + 0.6 <= rows / 2 + 0.3, 'the chest does not reach below the mat');
      assert.deepEqual([mouth.x, mouth.z], [chest.x, chest.z]);
    }
  }
});

test('every room makes way for them and keeps its three things to tap', () => {
  for (const id of ROOMS) {
    for (const [cols, rows] of SIZES) {
      for (const side of /** @type {const} */ ([-1, 1])) {
        const room = roomFor(id, 1);
        const props = room.build(cols, rows, 'high', undefined, side).getObjectByName('props');
        const { things } = props.userData;
        assert.equal(things.length, 3, `room ${id}`);
        const { pip, chest } = anchors(cols, rows, side);
        for (const { box } of things) {
          for (const [spot, half] of [[pip, 0.6], [chest, 0.95]]) {
            const clear = box.min.x > spot.x + half || box.max.x < spot.x - half || box.min.z > spot.z + 0.5 || box.max.z < spot.z - 0.5;
            assert.ok(clear, `room ${id} ${cols}x${rows} side ${side}: a thing stands at ${spot === pip ? 'Pip' : 'the chest'}`);
          }
        }
      }
    }
  }
});
