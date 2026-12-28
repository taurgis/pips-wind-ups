import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Vector3 } from 'three';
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
