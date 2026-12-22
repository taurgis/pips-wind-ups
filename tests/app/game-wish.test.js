/**
 * A wish from Pip in the game screen (docs/fun-plan.md, F3): Again offers it,
 * a hat flies when it comes true, Step back brings it back after a miss, and
 * the moment it brings stays with the visit.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { setUp } from './game-setup.js';

/** Level 7: the yellow mouse (toy 4) waits behind the train (toy 5). Three keys. */
const LEVEL = LEVELS[6];
const MOUSE = 4;
const GRANT = [1, 5, 4];
const MISS = [1, 3, 5];
/** Level 9: one tap sends three toys. */
const PARADE = LEVELS[8];

async function play(at, taps) {
  for (const toy of taps) {
    at.game.tap(toy);
    await at.finish();
  }
}

/** The taps that empty the mat from where `done` leaves it. */
function rest(level, done = []) {
  const session = createSession(level);
  for (const toy of done) session.tap(toy);
  const taps = [];
  while (!session.solved) {
    taps.push(session.hint());
    session.tap(taps.at(-1));
  }
  return taps;
}

/** The game on a level with its wish on, as a tap on Again leaves it. */
async function wishing(level, options) {
  const at = setUp(options);
  at.game.start(level.id);
  await play(at, rest(level));
  at.browser.advance(900);
  at.ui().onAgain();
  return at;
}

const last = (list) => list.at(-1);

test('the card offers the wish on Again, and the first play has none', async () => {
  const at = setUp({ portrait: (...args) => args });
  at.game.start(LEVEL.id);
  assert.equal(last(at.seen.wishes), null);
  await play(at, rest(LEVEL));
  at.browser.advance(900);
  const [card] = at.seen.cards;
  assert.equal(card.wish.kind, 'first');
  assert.equal(card.wish.count, 3);
  assert.deepEqual(card.wish.picture, ['mouse', 4, undefined, true]);

  at.ui().onAgain();
  assert.equal(last(at.seen.hats), MOUSE, 'the mouse wears the hat');
  assert.deepEqual([last(at.seen.wishes).state, last(at.seen.wishes).left], ['open', 3]);
});

test('a level without a wish: no offer, and Again brings none', async () => {
  const at = setUp();
  await play(at, rest(LEVELS[0]));
  at.browser.advance(900);
  assert.equal(at.seen.cards[0].wish, null);
  at.ui().onAgain();
  assert.equal(last(at.seen.wishes), null);
  assert.deepEqual(at.seen.hats, []);
});

test('each drive uses a key; home in time the hat flies, Pip cheers and the moment counts', async () => {
  const at = await wishing(LEVEL);
  await play(at, GRANT.slice(0, 1));
  assert.equal(last(at.seen.wishes).left, 2);
  await play(at, GRANT.slice(1));
  assert.deepEqual([last(at.seen.wishes).state, last(at.seen.wishes).left], ['granted', 0]);
  assert.deepEqual(at.seen.tosses, [MOUSE]);
  assert.equal(last(at.seen.moods), 'cheer');
  assert.equal(last(at.seen.hats), -1, 'the hat has flown');
  await play(at, rest(LEVEL, GRANT));
  at.browser.advance(900);
  assert.equal(last(at.seen.moments)[0], 'wish');
  assert.deepEqual(at.seen.tosses, [MOUSE], 'one hat');
});

test('a parade: nothing wears a hat, one flies from the last toy that left', async () => {
  const at = await wishing(PARADE);
  assert.deepEqual([last(at.seen.wishes).kind, last(at.seen.wishes).count, last(at.seen.wishes).left], ['parade', 3, null]);
  assert.equal(last(at.seen.hats), -1);
  const taps = rest(PARADE);
  await play(at, taps);
  assert.equal(at.seen.tosses.length, 1);
  at.browser.advance(900);
  assert.ok(last(at.seen.moments).includes('parade'));
});

test('out of keys: Step back goes to where the mouse can still be first', async () => {
  const at = await wishing(LEVEL);
  await play(at, MISS);
  assert.deepEqual([last(at.seen.wishes).state, last(at.seen.wishes).fresh], ['missed', true]);
  at.ui().onUndo();
  assert.equal(last(at.seen.wishes).state, 'open');
  assert.equal(last(at.seen.hats), MOUSE);
  // From there the wish can still be granted.
  const open = last(at.seen.synced).inChest;
  assert.ok(open < 3, `${open} toys in the chest`);
});

test('playing on after a miss is fine: then Step back is one step again', async () => {
  const at = await wishing(LEVEL);
  await play(at, MISS);
  const next = rest(LEVEL, MISS)[0];
  await play(at, [next]);
  assert.deepEqual([last(at.seen.wishes).state, last(at.seen.wishes).fresh], ['missed', false]);
  const before = last(at.seen.synced).inChest;
  at.ui().onUndo();
  assert.ok(before - last(at.seen.synced).inChest <= 2, 'one tap back');
});

test('the taps that wait are dropped when the keys run out', async () => {
  const at = await wishing(LEVEL);
  at.game.tap(MISS[0]);
  at.game.tap(MISS[1]);
  at.game.tap(MISS[2]);
  at.game.tap(rest(LEVEL, MISS)[0]);
  while (at.game.busy) await at.finish();
  assert.equal(last(at.seen.wishes).fresh, true);
  assert.equal(at.seen.plays.length, rest(LEVEL).length + MISS.length, 'the fourth tap was not played');
});

test('a granted wish stays for the visit, also after Step back and Start over', async () => {
  const at = await wishing(LEVEL);
  await play(at, GRANT);
  at.ui().onUndo();
  assert.equal(last(at.seen.wishes).state, 'open');
  at.ui().onRestart();
  await play(at, rest(LEVEL));
  at.browser.advance(900);
  assert.ok(last(at.seen.moments).includes('wish'));
});

test('left in the middle, the level goes on with its wish', async () => {
  const at = await wishing(LEVEL);
  await play(at, GRANT.slice(0, 1));
  at.game.close();
  at.game.start(LEVEL.id);
  assert.deepEqual([last(at.seen.wishes).state, last(at.seen.wishes).left], ['open', 2]);
});

test('a used-up day offers no wish: the card has no Again', async () => {
  const at = setUp({ rest: 'limit' });
  at.game.start(LEVEL.id);
  await play(at, rest(LEVEL));
  at.browser.advance(900);
  assert.equal(at.seen.cards[0].wish, null);
});
