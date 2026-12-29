import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Vector3 } from 'three';
import { FLOOR } from '../../../src/render/rooms/anchors.js';
import { createLife } from '../../../src/render/scene/extras/life.js';

/** Every corner of everything that lives, as it stands in the room. */
function corners(board) {
  board.updateMatrixWorld(true);
  const all = [];
  board.traverse((object) => {
    const position = /** @type {any} */ (object).geometry?.getAttribute('position');
    if (!position) return;
    for (let i = 0; i < position.count; i += 1) all.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld));
  });
  return all;
}

const flatten = (board) => corners(board).flatMap((v) => v.toArray());

for (const room of ['garden', 'pond']) {
  test(`${room}: something lives there, moves, and rests in calm motion`, () => {
    for (const id of [1, 2, 3]) {
      const board = new Group();
      const life = createLife(board);
      life.show(room, { cols: 5, rows: 6, id });
      assert.ok(corners(board).length > 0);
      life.update(1);
      const before = flatten(board);
      life.update(2.3);
      assert.notDeepEqual(flatten(board), before);
      life.setCalm(true);
      const still = flatten(board);
      life.update(5);
      assert.deepEqual(flatten(board), still);
      life.setExtraClear(true);
      assert.equal(board.getObjectByName('life')?.visible, false);
      life.dispose();
    }
  });
}

test('a room with nothing alive gets nothing', () => {
  const board = new Group();
  createLife(board).show(null, { cols: 5, rows: 6, id: 1 });
  assert.equal(corners(board).length, 0);
});

/** Where the camera looks from (scene/fit.js): a corner is seen over this spot of the floor. */
const TOWARDS = new Vector3(0, Math.sin((57 * Math.PI) / 180), Math.cos((57 * Math.PI) / 180));

test('nothing that lives ever lies over the mat, on a flight from spot to spot either', () => {
  for (const room of ['garden', 'pond']) {
    for (const [cols, rows] of [[4, 4], [4, 5], [4, 6], [5, 5], [5, 6], [5, 7]]) {
      for (const id of [1, 2, 3, 4, 5, 6]) {
        const board = new Group();
        const life = createLife(board);
        life.show(room, { cols, rows, id });
        let deepest = 0;
        for (let t = 0; t < 40; t += 0.5) {
          life.update(0.5);
          for (const v of corners(board)) {
            v.addScaledVector(TOWARDS, -(v.y - FLOOR) / TOWARDS.y);
            deepest = Math.max(deepest, Math.min(cols / 2 - Math.abs(v.x), rows / 2 - Math.abs(v.z)));
          }
        }
        assert.ok(deepest < 0.02, `${room} ${cols}x${rows}, level ${id}: ${deepest.toFixed(2)} over the mat`);
        life.dispose();
      }
    }
  }
});
