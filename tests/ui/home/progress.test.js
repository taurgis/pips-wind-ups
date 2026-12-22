/** What the start screen, the rooms and the shelf show. */
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '../../../src/ui/home/messages.js';
import {
  beforeSets, chooseMats, frontToys, nextLevel, openLevels, setOfLevel, setSlots,
} from '../../../src/ui/home/progress.js';

const levels = (count) => Array.from({ length: count }, (_, i) => ({ id: i + 1, room: Math.floor(i / 8) + 1 }));
const states = (slots) => slots.flat().map((slot) => slot.state);

test('Play goes on at the first level that is not solved, and starts over after the last', () => {
  assert.equal(nextLevel(levels(10), []), 1);
  assert.equal(nextLevel(levels(10), [1, 2, 3]), 4);
  assert.equal(nextLevel(levels(10), [2]), 1);
  assert.equal(nextLevel(levels(3), [1, 2, 3]), 1);
});

test('a new player has one open level in five rooms of eight', () => {
  const rooms = setSlots(levels(40), []);
  assert.equal(rooms.length, 5);
  assert.deepEqual(rooms.map((room) => room.length), [8, 8, 8, 8, 8]);
  assert.deepEqual(rooms[4].map((slot) => slot.id), [33, 34, 35, 36, 37, 38, 39, 40]);
  assert.deepEqual(states(rooms), ['open', ...Array(39).fill('locked')]);
});

test('solved levels stay open and the next one opens, also across rooms', () => {
  const rooms = setSlots(levels(40), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(states(rooms).slice(0, 10), [...Array(8).fill('done'), 'open', 'locked']);
});

test('a level that does not exist yet stays locked', () => {
  const rooms = setSlots(levels(10), Array.from({ length: 10 }, (_, i) => i + 1));
  assert.deepEqual(states(rooms).slice(9, 12), ['done', 'locked', 'locked']);
});

test('the set of a level, within the pages of the game', () => {
  const sets = (count, ids) => ids.map((id) => setOfLevel(levels(count), id));
  assert.deepEqual(sets(40, [1, 8, 9, 33, 40, 41]), [1, 1, 2, 5, 5, 5]);
  assert.deepEqual(sets(200, [1, 40, 41, 200, 201]), [1, 5, 6, 25, 25]);
});

test('a page that has no level yet is not there, and a page that has one is whole', () => {
  assert.equal(setSlots(levels(40), []).length, 5);
  assert.equal(setSlots(levels(48), []).length, 10);
  assert.equal(setSlots(levels(200), []).length, 25);
  const second = setSlots(levels(48), [])[6];
  assert.deepEqual(second.map((slot) => slot.id), [49, 50, 51, 52, 53, 54, 55, 56]);
  assert.ok(second.every((slot) => slot.state === 'locked'));
});

test('the toys from before stand in forty places, in the set of their level', () => {
  const sets = beforeSets([{ level: 2, key: 'level:2' }, { level: 40, key: 'level:40' }]);
  assert.deepEqual(sets.map((places) => places.length), [8, 8, 8, 8, 8]);
  assert.deepEqual(sets.flat().filter(Boolean).map((toy) => toy.level), [2, 40]);
  assert.equal(sets[0][1].level, 2);
  assert.equal(sets[4][7].level, 40);
});

test('both languages have the same keys, with a name for every room', () => {
  assert.deepEqual(Object.keys(messages.en), Object.keys(messages.nl));
  for (const text of Object.values(messages)) {
    assert.deepEqual(Object.keys(text.room), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
  }
});

const upTo = (last) => Array.from({ length: last }, (_, i) => i + 1);

test('saves with 0, 12, 40 and 12 plus 14 solved give the right Next and other mat', () => {
  assert.deepEqual(chooseMats(levels(40), []), { next: 1, other: null });
  assert.deepEqual(chooseMats(levels(40), upTo(12)), { next: 13, other: 14 });
  assert.deepEqual(chooseMats(levels(40), upTo(40)), { next: null, other: null });
  assert.deepEqual(chooseMats(levels(40), [...upTo(12), 14]), { next: 15, other: 13 });
});

test('a mat that was passed over does not come back by itself, until it is the only one left ahead', () => {
  assert.deepEqual(chooseMats(levels(40), [...upTo(12), 14, 15, 16]), { next: 17, other: 13 });
  assert.deepEqual(chooseMats(levels(40), upTo(40).filter((id) => id !== 13)), { next: 13, other: null });
  // The mat beyond the highest solved one is not open (a copied save can hold this): Play goes back.
  assert.deepEqual(chooseMats(levels(40), [...upTo(5), 8]), { next: 6, other: 7 });
});

test('the first level of a set cannot be passed over', () => {
  assert.deepEqual(openLevels(levels(40), upTo(8)), [9]);
  assert.deepEqual(openLevels(levels(40), upTo(9)), [10, 11]);
  // The last of a set can: the first of the next one is open beside it.
  assert.deepEqual(openLevels(levels(40), upTo(7)), [8, 9]);
  // But with a set's first level unsolved, nothing after it is open.
  assert.deepEqual(openLevels(levels(40), upTo(7).concat(10, 11)), [8, 9]);
  assert.deepEqual(openLevels(levels(40), upTo(8).concat(17)), [9]);
});

test('with any level unsolved at least one is open, and never more than two', () => {
  let random = 7;
  const next = () => (random = (random * 48271) % 2147483647);
  for (let round = 0; round < 2000; round += 1) {
    const solved = upTo(40).filter(() => next() % 3 > 0);
    const open = openLevels(levels(40), solved);
    assert.ok(open.length <= 2);
    assert.equal(open.length > 0, solved.length < 40, `solved ${solved}`);
    const { next: mat, other } = chooseMats(levels(40), solved);
    assert.deepEqual([mat, other].filter(Boolean).sort((a, b) => a - b), open);
    assert.equal(nextLevel(levels(40), solved), mat ?? 1);
  }
});

test('the whole game can be played without ever solving level 13', () => {
  const solved = [];
  for (;;) {
    const { next, other } = chooseMats(levels(40), solved);
    const mat = [next, other].find((id) => id !== null && id !== 13);
    if (mat === undefined) break;
    solved.push(mat);
  }
  assert.deepEqual([...solved].sort((a, b) => a - b), upTo(40).filter((id) => id !== 13));
});

test('the rooms show both open mats', () => {
  const rooms = setSlots(levels(40), [...upTo(12), 14]);
  assert.deepEqual(rooms.flat().filter((slot) => slot.state === 'open').map((slot) => slot.id), [13, 15]);
});

const toy = (key, kind = 'duck', color = 0) => ({ key, kind, color });
const front = (patch) => frontToys({ rooms: [], moments: [], before: [], newest: null, ...patch });
const keys = (toys) => toys.map((entry) => entry.key);

test('a new player has a robot, a mouse and a train beside Pip', () => {
  assert.deepEqual(front({}).map((entry) => entry.kind), ['robot', 'mouse', 'train']);
});

test('beside Pip stand the toy earned last, then the latest moments and rooms', () => {
  const shelf = {
    rooms: [toy('set:1'), toy('set:2')], moments: [toy('think'), toy('again')], before: [toy('level:9')], newest: 'set:1',
  };
  assert.deepEqual(keys(front(shelf)), ['set:1', 'again', 'think']);
  assert.deepEqual(keys(front({ ...shelf, newest: null })), ['again', 'think', 'set:2']);
});

test('toys from before fill up, and then a starter of which there is none yet', () => {
  assert.deepEqual(keys(front({ rooms: [toy('set:1')], before: [toy('level:11'), toy('level:12')] })), ['set:1', 'level:12', 'level:11']);
  const one = front({ rooms: [toy('set:1', 'robot')], newest: 'set:1' });
  assert.deepEqual(one.map((entry) => entry.kind), ['robot', 'mouse', 'train']);
  assert.deepEqual(keys(one).slice(0, 1), ['set:1']);
  const two = front({ moments: [toy('hush', 'mouse', 2)], rooms: [toy('set:3', 'teapot', 4)] });
  assert.deepEqual(two.map((entry) => entry.kind), ['mouse', 'teapot', 'robot']);
});
