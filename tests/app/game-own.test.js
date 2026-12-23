/** A mat of one's own on the play screen (docs/fun-plan.md, F6b). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL, setUp, solution } from './game-setup.js';

/** A sleeper that the other toy wakes, so emptying it counts. */
const OWN = {
  id: -1, room: 1, own: true, cols: 4, rows: 5,
  toys: [{ kind: 'robot', at: [0, 1], dir: 'R', color: 0 }, { kind: 'robot', at: [1, 2], dir: 'R', color: 1, sleep: 1 }],
};

function playOwn({ rest = null, emptied = () => ({ earned: { feat: 'own' } }) } = {}) {
  const at = setUp({ rest });
  const seen = { emptied: [], left: 0 };
  at.game.playOwn({
    level: OWN,
    emptied: (moments) => { seen.emptied.push(moments); return emptied(moments); },
    leave: () => { seen.left += 1; },
  });
  return { ...at, own: seen };
}

async function solve(at) {
  for (const toy of solution(OWN)) {
    at.game.tap(toy);
    await at.finish();
  }
  at.browser.advance(900);
}

test('emptying it counts no level: its own toy, and Again or Change on the card', async () => {
  const at = playOwn();
  await solve(at);
  assert.deepEqual(at.seen.solved, [], 'no level is solved');
  assert.deepEqual(at.own.emptied, [['own']]);
  const [card] = at.seen.cards;
  assert.equal(card.own, true);
  assert.equal(card.last, false);
  assert.deepEqual(card.earned, { feat: 'own' });
  assert.ok(!card.choice);
  at.ui().onAgain();
  assert.deepEqual(at.seen.started.at(-1), OWN);
  at.ui().onChange();
  assert.equal(at.own.left, 1);
});

test('the top left button of an own mat goes back to changing it', () => {
  const at = playOwn();
  at.ui().onChange();
  assert.equal(at.own.left, 1);
});

test('closing an own mat leaves the level that was kept as it was', async () => {
  const at = setUp();
  const [first] = solution(LEVEL);
  at.game.tap(first);
  await at.finish();
  at.game.close();
  at.game.playOwn({ level: OWN, emptied: () => ({ earned: null }), leave() {} });
  at.game.tap(solution(OWN)[0]);
  await at.finish();
  at.game.close();
  at.game.start(LEVEL.id);
  assert.equal(at.seen.resumed.at(-1), true);
  assert.equal(at.seen.shown.at(-1).gone, 1 << first);
});

test('a mat with nothing that can go says nothing before the first tap', () => {
  const at = setUp();
  at.game.playOwn({
    level: { id: -2, room: 1, own: true, cols: 4, rows: 5, toys: [{ kind: 'robot', at: [0, 0], dir: 'R', sleep: 1 }] },
    emptied: () => ({ earned: null }),
    leave() {},
  });
  at.browser.advance(2000);
  assert.deepEqual(at.seen.after, []);
});
