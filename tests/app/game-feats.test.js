/** The game screen follows one visit to a level, and hands on what the child achieved in it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { LEVEL, setUp, wrongTap } from './game-setup.js';

/** Level 7: the first mat that can go wrong. */
const TRICKY = LEVELS[6];

/** Play what is left of the level on the screen, by the game's own hint. */
async function solve({ game, seen, ui, finish }, ask = (session) => session.hint()) {
  const session = createSession(TRICKY);
  // The position on the screen, reached again by the rules.
  for (const toy of seen.path) session.tap(toy);
  while (!session.solved) {
    const toy = ask(session, ui);
    session.tap(toy);
    game.tap(toy);
    await finish();
  }
}

/** The game on the tricky mat; `seen.path` are the taps that led to the position on the screen. */
function tricky(options) {
  const at = setUp(options);
  at.seen.path = [];
  at.game.start(TRICKY.id);
  at.wrong = async () => {
    at.game.tap(wrongTap(TRICKY));
    await at.drain();
  };
  return at;
}

test('a mat that can go wrong, emptied without a dead end, is a clever moment', async () => {
  const at = tricky();
  await solve(at);
  assert.deepEqual(at.seen.moments, [['think']]);
});

for (const [name, back] of [
  ['Step back', ({ ui }) => ui().onUndo()],
  ['Start over', ({ ui }) => ui().onRestart()],
  ['Home', ({ game }) => { game.close(); game.start(TRICKY.id); }],
  ['Step back and Home, with no move to keep,', ({ game, ui }) => { ui().onUndo(); game.close(); game.start(TRICKY.id); }],
  ['Start over and Home', ({ game, ui }) => { ui().onRestart(); game.close(); game.start(TRICKY.id); }],
]) {
  test(`${name} does not make a dead end forgotten`, async () => {
    const at = tricky();
    await at.wrong();
    back(at);
    await solve(at);
    assert.deepEqual(at.seen.moments, [['again']]);
  });
}

test('another level opens: a new visit', async () => {
  const at = tricky();
  await at.wrong();
  at.ui().onUndo();
  at.game.close();
  at.game.start(LEVEL.id);
  at.game.close();
  at.game.start(TRICKY.id);
  await solve(at);
  assert.deepEqual(at.seen.moments, [['think']]);
});

test('Step back without a dead end costs nothing', async () => {
  const at = tricky();
  at.game.tap(createSession(TRICKY).hint());
  await at.finish();
  at.ui().onUndo();
  await solve(at);
  assert.deepEqual(at.seen.moments, [['think']]);
});

test('a hand from Pip: the mat was not solved alone', async () => {
  const at = tricky();
  // Pip asks for a toy to point at.
  assert.notEqual(at.ui().getHint(), null);
  await solve(at);
  assert.deepEqual(at.seen.moments, [[]]);
});

test('solved again after Step back: the same card, and nothing earned twice', async () => {
  let given = 0;
  const at = tricky({ solved: (_id, moments) => ({ isNew: given++ === 0, earned: moments[0] ? { feat: moments[0] } : null }) });
  const session = createSession(TRICKY);
  const taps = [];
  while (!session.solved) {
    taps.push(session.hint());
    session.tap(taps.at(-1));
  }
  for (const toy of taps) {
    at.game.tap(toy);
    await at.finish();
  }
  at.ui().onUndo();
  at.game.tap(taps.at(-1));
  await at.finish();
  at.browser.advance(900);
  assert.deepEqual(at.seen.moments, [['think'], []]);
  assert.equal(at.seen.cards.length, 1);
  assert.deepEqual(at.seen.cards[0].earned, { feat: 'think' });
  assert.equal(at.seen.cards[0].isNew, true);

  at.ui().onAgain();
  for (const toy of taps) {
    at.game.tap(toy);
    await at.finish();
  }
  assert.deepEqual(at.seen.moments.at(-1), ['think'], 'Again is a new visit');
});
