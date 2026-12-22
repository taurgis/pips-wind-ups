/** New pages go live: a child who finished the pages before goes on by itself and keeps everything. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { shelfPage } from '../../src/app/shelf.js';
import { LEVELS } from '../../src/levels/index.js';
import { loadStore } from '../../src/platform/store.js';
import { chooseMats, setSlots } from '../../src/ui/home/progress.js';

const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

/** The save as a game of 40 levels wrote it: before achievements (no `kept`) and after. */
function load(data) {
  const storage = { getItem: (key) => (key === 'pip-wind-ups.v1' ? JSON.stringify(data) : null), setItem() {} };
  globalThis.window = { localStorage: storage };
  return loadStore();
}

test('the game has three pages of levels, numbered without a gap', () => {
  assert.deepEqual(LEVELS.map((level) => level.id), upTo(120));
});

test('a save with 1 to 40 solved goes on at level 41 and keeps its toys', () => {
  const old = load({ solved: upTo(40) });
  assert.deepEqual(old.solved, upTo(40));
  assert.deepEqual(chooseMats(LEVELS, old.solved), { next: 41, other: null });
  const shelf = shelfPage(old);
  assert.deepEqual(shelf.before.map((toy) => toy.level), upTo(40), 'the toy of every level of before');
  assert.deepEqual(shelf.rooms.map((toy) => toy.key), ['set:1', 'set:2', 'set:3', 'set:4', 'set:5']);

  const later = load({ solved: upTo(40), kept: [3, 9], feats: ['again'], newest: { feat: 'again' } });
  assert.deepEqual(chooseMats(LEVELS, later.solved), { next: 41, other: null });
  assert.deepEqual(shelfPage(later).before.map((toy) => toy.level), [3, 9]);
  assert.deepEqual(shelfPage(later).moments.map((toy) => toy.key), ['again']);
});

test('a save with 1 to 12 solved goes on where it was, with page 2 still shut', () => {
  const old = load({ solved: upTo(12) });
  assert.deepEqual(chooseMats(LEVELS, old.solved), { next: 13, other: 14 });
  assert.equal(shelfPage(old).rooms.length, 1);
  const states = setSlots(LEVELS, old.solved).flat().map((slot) => slot.state);
  assert.equal(states.length, 120);
  assert.ok(states.slice(40).every((state) => state === 'locked'));
});
