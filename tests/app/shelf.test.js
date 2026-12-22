/** Which toy each level puts on the shelf: every shape is won, and a board has no twins of the new one. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { shelfEntries, shelfToy } from '../../src/app/shelf.js';
import { LEVELS } from '../../src/levels/index.js';
import { createShelfScene } from '../../src/render/shelf/shelfScene.js';

const OWN = { 2: 'duck', 3: 'teapot', 4: 'ladybird', 5: 'horse' };
const board = (room) => LEVELS.filter((level) => level.room === room).map((level) => shelfToy(level.id));

test('the board of rooms 2 to 5 holds five of the room’s own toy, each in its own colour', () => {
  for (const [room, kind] of Object.entries(OWN)) {
    const own = board(Number(room)).filter((toy) => toy.kind === kind);
    assert.equal(own.length, 5, `room ${room}`);
    assert.equal(new Set(own.map((toy) => toy.color)).size, 5, `room ${room}`);
    // The first and the last level of a room give its own toy.
    assert.equal(board(Number(room))[0].kind, kind);
    assert.equal(board(Number(room))[7].kind, kind);
  }
});

test('the playroom keeps its three toys', () => {
  assert.deepEqual([...new Set(board(1).map((toy) => toy.kind))], ['robot', 'mouse', 'train']);
});

test('a full shelf with all seven shapes stays in the Balanced budget', () => {
  const view = createShelfScene();
  view.resize(355, 560);
  view.show(shelfEntries(LEVELS, LEVELS.map((level) => level.id)));
  let calls = 0;
  let triangles = 0;
  view.scene.traverseVisible((object) => {
    const count = object.isInstancedMesh ? object.count : 1;
    if (!object.isMesh || !count) return;
    calls += 1;
    triangles += (object.geometry.index.count / 3) * count;
  });
  assert.ok(calls <= 60, `${calls} calls`);
  assert.ok(triangles <= 100_000, `${triangles} triangles`);
  view.dispose();
});
