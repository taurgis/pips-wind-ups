/** What the start screen, the rooms and the shelf show. */
import test from 'node:test';
import assert from 'node:assert/strict';
import messages from '../../../src/ui/home/messages.js';
import { nextLevel, roomOfLevel, roomSlots, shelfPlaces } from '../../../src/ui/home/progress.js';

const levels = (count) => Array.from({ length: count }, (_, i) => ({ id: i + 1, room: Math.floor(i / 8) + 1 }));
const states = (slots) => slots.flat().map((slot) => slot.state);

test('Play goes on at the first level that is not solved, and starts over after the last', () => {
  assert.equal(nextLevel(levels(10), []), 1);
  assert.equal(nextLevel(levels(10), [1, 2, 3]), 4);
  assert.equal(nextLevel(levels(10), [2]), 1);
  assert.equal(nextLevel(levels(3), [1, 2, 3]), 1);
});

test('a new player has one open level in five rooms of eight', () => {
  const rooms = roomSlots(levels(40), []);
  assert.equal(rooms.length, 5);
  assert.deepEqual(rooms.map((room) => room.length), [8, 8, 8, 8, 8]);
  assert.deepEqual(rooms[4].map((slot) => slot.id), [33, 34, 35, 36, 37, 38, 39, 40]);
  assert.deepEqual(states(rooms), ['open', ...Array(39).fill('locked')]);
});

test('solved levels stay open and the next one opens, also across rooms', () => {
  const rooms = roomSlots(levels(40), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(states(rooms).slice(0, 10), [...Array(8).fill('done'), 'open', 'locked']);
});

test('a level that does not exist yet stays locked', () => {
  const rooms = roomSlots(levels(10), Array.from({ length: 10 }, (_, i) => i + 1));
  assert.deepEqual(states(rooms).slice(9, 12), ['done', 'locked', 'locked']);
});

test('the room of a level', () => {
  assert.deepEqual([1, 8, 9, 33, 40].map(roomOfLevel), [1, 1, 2, 5, 5]);
});

test('the shelf always has forty places', () => {
  const places = shelfPlaces([{ level: 2, kind: 'mouse', color: 1, unlocked: true }]);
  assert.equal(places.length, 40);
  assert.deepEqual(places.filter((place) => place.unlocked).map((place) => place.level), [2]);
});

test('both languages have the same keys, with a name for every room', () => {
  assert.deepEqual(Object.keys(messages.en), Object.keys(messages.nl));
  for (const text of Object.values(messages)) assert.deepEqual(Object.keys(text.room), ['1', '2', '3', '4', '5']);
});
