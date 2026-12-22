/** What the start screen, the rooms and the shelf show. */
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '../../../src/ui/home/messages.js';
import { beforeSets, nextLevel, setOfLevel, setSlots } from '../../../src/ui/home/progress.js';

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

test('the set of a level', () => {
  assert.deepEqual([1, 8, 9, 33, 40, 41].map(setOfLevel), [1, 1, 2, 5, 5, 5]);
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
  for (const text of Object.values(messages)) assert.deepEqual(Object.keys(text.room), ['1', '2', '3', '4', '5']);
});
