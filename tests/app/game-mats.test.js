/** After a level with two mats open, the card offers both (docs/fun-plan.md, F4). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { ALL_LEVELS } from '../helpers/all-levels.js';
import { ONE_PAGE, setUp, solution, upTo } from './game-setup.js';

/** Solve `level` on a game in which `solved` is then everything solved, and wait for the card. */
async function card(level, solved, { isNew = true, earned = null, rest = null, levels = ONE_PAGE } = {}) {
  const at = setUp({ solved: () => ({ isNew, earned, solved }), rest, levels });
  at.game.start(level);
  for (const toy of solution(LEVELS[level - 1])) {
    at.game.tap(toy);
    await at.finish();
  }
  at.browser.advance(900);
  assert.equal(at.seen.cards.length, 1);
  return { ...at, shown: at.seen.cards[0] };
}

const ids = (choice) => choice && [choice.next.id, choice.other.id];
const opened = (at) => at.seen.started.at(-1).id;

test('two mats open: the card shows both, and each button opens its own', async () => {
  const first = await card(12, upTo(12));
  assert.deepEqual(ids(first.shown.choice), [13, 14]);
  assert.equal(first.shown.last, false);
  first.ui().onOther();
  assert.equal(opened(first), 14);
  const second = await card(12, upTo(12));
  second.ui().onNext();
  assert.equal(opened(second), 13);
});

test('the other mat solved: Next goes on ahead, and the one passed over stays to choose', async () => {
  const at = await card(14, [...upTo(12), 14]);
  assert.deepEqual(ids(at.shown.choice), [15, 13]);
});

test('the start of a set: one mat, so no choice', async () => {
  const at = await card(8, upTo(8));
  assert.equal(at.shown.choice, null);
  at.ui().onNext();
  assert.equal(opened(at), 9);
});

test('a level played again leads to the mat ahead, not to the next number', async () => {
  const at = await card(2, upTo(20), { isNew: false });
  at.ui().onNext();
  assert.equal(opened(at), 21);
});

test('the last mat of all that was passed over is solved: the shelf, not level 14', async () => {
  const at = await card(13, upTo(40));
  assert.equal(at.shown.last, true);
  assert.equal(at.shown.choice, null);
});

test('with everything solved, a level played again goes on to the one after it', async () => {
  const at = await card(5, upTo(40), { isNew: false });
  assert.equal(at.shown.last, false);
  at.ui().onNext();
  assert.equal(opened(at), 6);
  assert.equal((await card(40, upTo(40), { isNew: false })).shown.last, true);
});

test('the last level of the game with one passed over leads back to it', async () => {
  const solved = upTo(40).filter((id) => id !== 13);
  const at = await card(40, solved);
  assert.equal(at.shown.last, false);
  at.ui().onNext();
  assert.equal(opened(at), 13);
});

test('the last set tidied with one passed over: the next room is that mat’s room', async () => {
  const at = await card(40, upTo(40).filter((id) => id !== 13), { earned: { set: 5 } });
  assert.equal(at.shown.prize.nextRoom, LEVELS[12].room);
});

test('with a second page, the card of level 40 goes on to 41, and the room’s end to the pond', async () => {
  const at = await card(40, upTo(40), { levels: ALL_LEVELS });
  assert.equal(at.shown.last, false);
  at.ui().onNext();
  assert.equal(opened(at), 41);
  const room = await card(40, upTo(40), { levels: ALL_LEVELS, earned: { set: 5 } });
  assert.equal(room.shown.prize.nextRoom, 6);
  assert.equal(room.shown.last, false);
});
