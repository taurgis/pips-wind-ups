/** Which toy each achievement puts on the shelf, and what the shelf shows of a save. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { levelToy, prizeOf, setToy, shelfPage, tidiedSets } from '../../src/app/shelf.js';
import { FEATS } from '../../src/core/feats.js';
import { LEVELS } from '../../src/levels/index.js';
import playMessages from '../../src/ui/play/messages.js';
import { LEVELS_PER_SET, ROOM_TONES, SETS } from '../../src/shared/campaign.js';

const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);
const look = ({ kind, color, finish }) => (finish ? `${kind} ${color} ${finish}` : `${kind} ${color}`);
const page = (patch = {}) => shelfPage({ solved: [], feats: [], kept: [], newest: null, ...patch });

test('each of the 25 sets and 8 clever moments has a toy of its own, no two alike', () => {
  const toys = [
    ...SETS.map((_, i) => prizeOf({ set: i + 1 })),
    ...FEATS.map((feat) => prizeOf({ feat })),
  ];
  assert.equal(toys.length, 33);
  assert.equal(new Set(toys.map(look)).size, 33);
  assert.equal(new Set(SETS.map((_, i) => look(setToy(i + 1)))).size, SETS.length);
  assert.equal(new Set(toys.map((toy) => toy.key)).size, 33);
  for (const toy of toys) assert.ok(ROOM_TONES.includes(toy.tone), toy.key);
});

test('a set gives its room’s own toy, in another colour when the room comes back', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((set) => setToy(set).kind), ['robot', 'duck', 'teapot', 'ladybird', 'horse']);
  // What the sets of the first page gave before there were pages: nobody loses their toy.
  assert.deepEqual([1, 2, 3, 4, 5].map(setToy), [
    { kind: 'robot', color: 0 }, { kind: 'duck', color: 3 }, { kind: 'teapot', color: 4 },
    { kind: 'ladybird', color: 1 }, { kind: 'horse', color: 5 },
  ]);
  // The five new rooms: their idea, and a mouse and a robot where a room has no shape of its own.
  assert.deepEqual([6, 8, 10, 12, 15].map((set) => setToy(set).kind), ['frog', 'clock', 'mouse', 'music', 'robot']);
  // Sets 7 and 18 are the playroom again.
  const playroom = [1, 7, 18].map(setToy);
  assert.deepEqual(playroom.map((toy) => toy.kind), ['robot', 'robot', 'robot']);
  assert.equal(new Set(playroom.map((toy) => toy.color)).size, 3);
  assert.deepEqual(playroom.map((toy) => toy.finish), [undefined, 'spots', 'stripes']);
});

test('the finish of a set’s toy goes with it to the shelf', () => {
  assert.equal(prizeOf({ set: 7 }).finish, 'spots');
  const shelf = page({ solved: upTo(18 * LEVELS_PER_SET) });
  assert.deepEqual(shelf.rooms.filter((toy) => toy.finish === 'stripes').map((toy) => toy.key), ['set:18']);
});

test('a clever moment gives a robot, a mouse or a train', () => {
  for (const feat of FEATS) assert.ok(['robot', 'mouse', 'train'].includes(prizeOf({ feat }).kind), feat);
});

test('every achievement has a line in the play screen’s texts', () => {
  const text = (key) => key.split('.').slice(1).reduce((tree, part) => tree?.[part], playMessages.en);
  for (const feat of FEATS) assert.equal(typeof text(prizeOf({ feat }).line), 'string', feat);
  for (const set of upTo(SETS.length)) assert.equal(typeof text(prizeOf({ set }).line), 'string', `set ${set}`);
});

test('a set is tidied when all eight are solved, whatever else is', () => {
  assert.deepEqual(tidiedSets(upTo(LEVELS_PER_SET - 1)), []);
  assert.deepEqual(tidiedSets(upTo(LEVELS_PER_SET)), [1]);
  assert.deepEqual(tidiedSets([...upTo(7), ...upTo(16).slice(8), 40]), [2]);
  assert.deepEqual(tidiedSets(upTo(40)), [1, 2, 3, 4, 5]);
});

test('the shelf follows from the save: rooms in their order, moments as they came', () => {
  const shelf = page({ solved: upTo(17), feats: ['again', 'plan'], newest: { feat: 'plan' } });
  assert.deepEqual(shelf.rooms.map((toy) => toy.key), ['set:1', 'set:2']);
  assert.deepEqual(shelf.moments.map((toy) => toy.key), ['again', 'plan']);
  assert.deepEqual(shelf.before, []);
  assert.equal(shelf.newest, 'plan');
  assert.equal(page({ newest: { set: 3 } }).newest, 'set:3');
  assert.equal(page().newest, null);
});

test('the room that is next is the first that is not tidied, and there is none after the last', () => {
  assert.equal(page().next, 1);
  assert.equal(page({ solved: upTo(17) }).next, 3);
  assert.equal(page({ solved: upTo(16).slice(8) }).next, 1);
  assert.equal(page({ solved: upTo(SETS.length * LEVELS_PER_SET) }).next, null);
});

test('a child of before still has the toy of every level it had', () => {
  for (const count of [0, 12, 40]) {
    const shelf = page({ solved: upTo(count), kept: upTo(count) });
    assert.deepEqual(shelf.before.map((toy) => toy.level), upTo(count), `${count} solved`);
    // Rooms that were finished give their toy at once.
    assert.equal(shelf.rooms.length, Math.floor(count / LEVELS_PER_SET));
  }
});

test('the toys from before are the ones the game gave for those levels', () => {
  const OWN = { 2: 'duck', 3: 'teapot', 4: 'ladybird', 5: 'horse' };
  for (const [room, kind] of Object.entries(OWN)) {
    // Toys from before are from the first page: later pages come back to these rooms.
    const toys = LEVELS.filter((level) => level.id <= 40 && level.room === Number(room)).map((level) => levelToy(level.id));
    assert.equal(toys.filter((toy) => toy.kind === kind).length, 5, `room ${room}`);
    assert.equal(toys[0].kind, kind);
    assert.equal(toys[7].kind, kind);
  }
  assert.deepEqual([1, 2, 3, 4].map((id) => look(levelToy(id))), ['robot 0', 'mouse 1', 'train 2', 'robot 3']);
});
