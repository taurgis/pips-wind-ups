/** The game screen: taps while the board plays, a board or a sound that fails, and the card. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { dawn, isEvening } from '../../src/app/evening.js';
import { LEVELS } from '../../src/levels/index.js';
import { settle } from 'pips-engine/testing/fake-browser.js';
import {
  free, LEVEL, ONE_PAGE, setUp, solution, START, upTo, wrongTap,
} from './game-setup.js';

test('quick taps on three free toys all drive, one after the other', async () => {
  const { game, seen, drain } = setUp();
  const [first, second, third] = free(LEVEL);
  game.tap(first);
  game.tap(second);
  game.tap(third);
  assert.equal(seen.plays.length, 1);
  assert.equal(seen.busy, true);
  assert.deepEqual(seen.nods, [[second, 1], [third, 2]], 'a waiting toy answers at once');
  await drain();
  assert.deepEqual(seen.tapped, [first, second, third]);
  assert.equal(seen.plays.length, 3);
  assert.equal(seen.synced.at(-1).inChest, 3);
});

test('three taps wait at most, each toy once, and none for a toy that has gone', () => {
  const level = LEVELS[11];
  const { game, seen } = setUp();
  game.start(level.id);
  const first = free(level)[0];
  const others = level.toys.map((_, i) => i).filter((i) => i !== first);
  game.tap(first);
  for (const toy of [first, others[0], others[0], others[1], others[2], others[3]]) game.tap(toy);
  assert.deepEqual(seen.nods, [[others[0], 1], [others[1], 2], [others[2], 3]]);
});

test('a waiting toy that has left in the meantime is passed over', async () => {
  const { game, seen, drain } = setUp();
  const [first, second] = free(LEVEL);
  game.tap(first);
  game.tap(second);
  game.tap(first);
  await drain();
  assert.equal(seen.plays.length, 2);
});

test('Start over, then Step back: the toys are where they were', async () => {
  const { game, seen, ui, finish } = setUp();
  const [first, second] = solution(LEVEL);
  for (const toy of [first, second]) {
    game.tap(toy);
    await finish();
  }
  const position = seen.shown.at(-1);
  ui().onRestart();
  assert.deepEqual(seen.shown.at(-1), START);
  assert.equal(seen.synced.at(-1).canUndo, true, 'Step back stays on');
  ui().onRestart();
  assert.equal(seen.synced.at(-1).canUndo, true, 'a second Start over takes nothing more away');
  seen.tapped.length = 0;
  ui().onUndo();
  assert.deepEqual(seen.shown.at(-1), position);
  assert.deepEqual(seen.tapped.toSorted(), [first, second].toSorted(), 'the lesson moves on past what has gone');
  ui().onUndo();
  ui().onUndo();
  assert.deepEqual(seen.shown.at(-1), START, 'and it steps back as before');
  assert.equal(seen.synced.at(-1).canUndo, false);
});

test('a toy that drives after Start over makes it final', async () => {
  const { game, seen, ui, finish } = setUp();
  const [first, second] = free(LEVEL);
  game.tap(first);
  await finish();
  game.tap(second);
  await finish();
  ui().onRestart();
  game.tap(second);
  await finish();
  ui().onUndo();
  assert.deepEqual(seen.shown.at(-1), START);
  assert.equal(seen.synced.at(-1).canUndo, false);
});

for (const [name, between] of [['Home', []], ['another level and Home', [2]]]) {
  test(`${name}: the level goes on where it was`, async () => {
    const { game, seen, finish } = setUp();
    game.tap(free(LEVEL)[0]);
    await finish();
    const position = seen.shown.at(-1);
    game.close();
    for (const id of between) {
      game.start(id);
      game.close();
    }
    game.start(LEVEL.id);
    assert.deepEqual(seen.shown.at(-1), position);
    assert.equal(seen.synced.at(-1).inChest, 1);
    assert.equal(seen.synced.at(-1).canUndo, true);
    assert.equal(seen.resumed.at(-1), true, 'Pip does not introduce the level again');
  });
}

test('after Start over and Home, Step back still brings the toys back', async () => {
  const { game, seen, ui, finish } = setUp();
  game.tap(free(LEVEL)[0]);
  await finish();
  const position = seen.shown.at(-1);
  ui().onRestart();
  game.close();
  game.start(LEVEL.id);
  assert.deepEqual(seen.shown.at(-1), START);
  ui().onUndo();
  assert.deepEqual(seen.shown.at(-1), position);
});

for (const [name, back] of [
  ['Start over and Step back', ({ ui }) => { ui().onRestart(); ui().onUndo(); }],
  ['Home and back', ({ game }, level) => { game.close(); game.start(level.id); }],
]) {
  test(`from a dead end, ${name} gives a position that can still be solved`, async () => {
    const level = LEVELS[6];
    const at = setUp();
    at.game.start(level.id);
    at.game.tap(wrongTap(level));
    await at.drain();
    assert.equal(at.seen.synced.at(-1).stuck, true);
    const synced = at.seen.synced.length;
    back(at, level);
    const states = at.seen.synced.slice(synced);
    assert.equal(states.at(-1).stuck, false);
    assert.equal(states.filter((state) => state.stuck).length, 0, 'no new dead end for Pip');
  });
}

test('a solved level starts fresh, also when it was left during the last drive', async () => {
  const { game, seen, finish } = setUp();
  const taps = solution(LEVEL);
  for (const toy of taps.slice(0, -1)) {
    game.tap(toy);
    await finish();
  }
  game.tap(taps.at(-1));
  assert.deepEqual(seen.solved, []);
  game.close();
  assert.deepEqual(seen.solved, [LEVEL.id], 'the last tap counts');
  game.start(LEVEL.id);
  assert.deepEqual(seen.shown.at(-1), START);
});

test('step back during an animation snaps the board and forgets the waiting taps', async () => {
  const { game, seen, ui, finish } = setUp();
  const [first, second] = solution(LEVEL);
  game.tap(first);
  game.tap(second);
  ui().onUndo();
  assert.equal(game.busy, false);
  assert.deepEqual(seen.shown.at(-1), { gone: 0, stirred: 0, lulled: 0, beat: 0 });
  const synced = seen.synced.length;
  await finish();
  assert.equal(seen.synced.length, synced, 'the old animation says nothing any more');
  assert.equal(seen.plays.length, 1);
});

test('a failed animation leaves the toys right and the next tap working', async (context) => {
  const { browser, game, seen, finish } = setUp({ reports: context });
  const [first, second] = solution(LEVEL);
  game.tap(first);
  seen.plays[0].reject(new Error('boom'));
  await settle();
  assert.equal(game.busy, false);
  assert.equal(seen.synced.at(-1).inChest, 1, 'the count follows the rules, not the picture');
  assert.notEqual(seen.shown.at(-1).gone, 0);
  browser.advance(0);
  assert.deepEqual(browser.errors, ['boom'], 'thrown again for the crash reports');
  game.tap(second);
  assert.equal(seen.plays.length, 2);
  await finish();
  assert.equal(game.busy, false);
});

test('a tap that waits behind a failing animation still runs', async (context) => {
  const { game, seen } = setUp({ reports: context });
  const [first, second] = solution(LEVEL);
  game.tap(first);
  game.tap(second);
  seen.plays[0].reject(new Error('boom'));
  await settle();
  assert.equal(seen.plays.length, 2);
});

test('sounds that throw stop neither the toys nor the card', async (context) => {
  const { browser, game, seen, ui, finish } = setUp({ broken: true, reports: context });
  for (const toy of solution(LEVEL)) {
    game.tap(toy);
    assert.doesNotThrow(() => seen.plays.at(-1).onCue('drive', {}), 'the cue does not reach the board');
    assert.doesNotThrow(() => ui().onPipSay('hoi', 'talk'));
    await finish();
    assert.equal(game.busy, false);
  }
  browser.advance(900);
  assert.equal(seen.cards.length, 1);
  ui().onUndo();
  ui().onRestart();
  browser.advance(0);
  for (const name of ['drive', 'solved', 'undo', 'button']) assert.ok(browser.errors.includes(`no sound ${name}`), name);
});

test('the level stops running with the last toy, and the card waits for the cheer', async () => {
  const { browser, game, seen, finish } = setUp();
  const taps = solution(LEVEL);
  for (const toy of taps) {
    assert.equal(game.running, true);
    game.tap(toy);
    await finish();
  }
  assert.equal(game.running, false);
  assert.equal(seen.cards.length, 0);
  browser.advance(900);
  assert.equal(seen.cards.length, 1);
});

/** An achievement of this kind for every solved level. */
const won = (earned) => () => ({ isNew: true, earned });

async function solveAll(at, level = LEVEL) {
  for (const toy of solution(level)) {
    at.game.tap(toy);
    await at.finish();
  }
}

test('an ordinary level throws no large confetti, draws no toy and winds none up', async () => {
  let drawn = 0;
  const at = setUp({ portrait: () => { drawn += 1; return {}; } });
  await solveAll(at);
  at.browser.advance(900);
  at.browser.advance(250);
  assert.equal(at.seen.cards.length, 1);
  assert.equal(at.seen.cards[0].prize, null);
  assert.equal(at.seen.cards[0].earned, null);
  assert.equal(drawn, 0);
  assert.equal(at.seen.parties, 0);
  assert.equal(at.seen.sounds.includes('wind'), false);
});

test('the picture of the toy is drawn with the last toy, not when the card comes', async () => {
  let drawn = 0;
  const picture = {};
  const at = setUp({ portrait: () => { drawn += 1; return picture; }, solved: won({ feat: 'think' }) });
  for (const toy of solution(LEVEL)) {
    assert.equal(drawn, 0);
    at.game.tap(toy);
    await at.finish();
  }
  assert.equal(drawn, 1);
  assert.equal(at.seen.parties, 1, 'the large confetti');
  assert.equal(at.seen.cards.length, 0);
  at.browser.advance(900);
  assert.equal(at.seen.cards[0].prize.picture, picture);
  assert.equal(at.seen.cards[0].prize.line, 'play.earned.line.think');
  assert.equal(at.seen.cards[0].prize.nextRoom, null, 'a clever moment keeps the arrow');
  assert.equal(drawn, 1);
  assert.equal(at.seen.sounds.includes('wind'), false);
  at.browser.advance(250);
  assert.ok(at.seen.sounds.includes('wind'), 'the toy hops in with its sound');
});

test('a tidied room: its toy goes to sleep on the mat, the evening falls and Next leads to the next room', async () => {
  const asked = [];
  const at = setUp({ portrait: (...toy) => { asked.push(toy); return null; }, solved: won({ set: 1 }) });
  at.game.start(8);
  await solveAll(at, LEVELS[7]);
  assert.equal(at.seen.nights.length, 0, 'the full chest and the cheer come first');
  at.browser.advance(900);
  assert.equal(at.seen.cards[0].prize.line, 'play.earned.done.1');
  assert.equal(at.seen.cards[0].prize.nextRoom, 2);
  assert.deepEqual(at.seen.nights, [['robot', 0]], 'the room’s own toy, and no other');
  assert.deepEqual(asked, [], 'no picture on the card');
  assert.equal(at.seen.parties, 0, 'no large confetti');
  assert.equal(at.seen.insets.bottom, 224, 'the board keeps clear of the card');
  assert.equal(at.seen.evenings, 1);
  at.browser.advance(60_000);
  assert.equal(at.seen.started.length, 2, 'nothing starts by itself');
  at.ui().onNext();
  assert.equal(at.seen.started.at(-1).id, 9);
  assert.equal(at.seen.insets.bottom, 0);
});

test('the set that a passed-over level completes leads on to the next set, not to the next number', async () => {
  // Levels 1 to 12 and 14 to 16 were solved before: 13 is the last of its set.
  const at = setUp({ solved: () => ({ isNew: true, earned: { set: 2 }, solved: upTo(16) }) });
  at.game.start(13);
  await solveAll(at, LEVELS[12]);
  at.browser.advance(900);
  at.ui().onNext();
  assert.equal(at.seen.started.at(-1).id, 17);
});

test('the last set has no next room', async () => {
  const at = setUp({ solved: won({ set: 5 }), levels: ONE_PAGE });
  at.game.start(40);
  await solveAll(at, LEVELS[39]);
  at.browser.advance(900);
  assert.equal(at.seen.cards[0].prize.nextRoom, null);
  assert.equal(at.seen.cards[0].last, true);
});

test('leaving a room’s end leaves the evening behind, leaving anything else does not', async () => {
  dawn();
  const plain = setUp();
  await solveAll(plain);
  plain.browser.advance(900);
  plain.game.close();
  assert.equal(isEvening(), false);
  const at = setUp({ solved: won({ set: 1 }) });
  at.game.start(8);
  await solveAll(at, LEVELS[7]);
  at.browser.advance(900);
  at.game.close();
  assert.equal(isEvening(), true);
  dawn();
});

test('a picture that cannot be drawn still leaves a card', async (context) => {
  const at = setUp({ portrait: () => { throw new Error('no picture'); }, solved: won({ feat: 'plan' }), reports: context });
  await solveAll(at);
  at.browser.advance(900);
  assert.equal(at.seen.cards.length, 1);
  assert.equal(at.seen.cards[0].prize.picture, null);
  assert.deepEqual(at.browser.errors, ['no picture']);
});

test('the card does not come after Home', async () => {
  const { browser, game, seen, finish } = setUp();
  for (const toy of solution(LEVEL)) {
    game.tap(toy);
    await finish();
  }
  game.close();
  browser.advance(900);
  assert.equal(seen.cards.length, 0);
  assert.equal(game.running, false);
});

test('time that runs out during a level is said by Pip, not after it', async () => {
  const { game, seen, drain } = setUp({ rest: 'limit' });
  game.timeUp();
  assert.deepEqual(seen.after, [['play.lastOne', 'tired']]);
  for (const toy of solution(LEVEL)) {
    game.tap(toy);
    await drain();
  }
  game.timeUp();
  assert.equal(seen.after.length, 1, 'the card says it now');
});

test('what follows a level goes to the card, and the card may ask for more time', async () => {
  const { game, seen, browser, drain, ui } = setUp({ rest: 'break' });
  for (const toy of solution(LEVEL)) {
    game.tap(toy);
    await drain();
  }
  browser.advance(2000);
  assert.equal(seen.cards[0].rest, 'break');
  const granted = () => {};
  ui().onMoreTime(granted);
  assert.deepEqual(seen.moreTime, [granted]);
});

test('a finger shows what a tap would do, and nothing while the board plays', async () => {
  const { game, seen, finish } = setUp();
  const [first, second] = free(LEVEL);
  game.look(first);
  assert.equal(seen.looks.at(-1).roads[0].toy, first);
  game.look(-1);
  assert.equal(seen.looks.at(-1), null);

  game.tap(first);
  game.look(second);
  assert.equal(seen.looks.at(-1), null, 'the board is playing');
  await finish();
  assert.equal(seen.looks.at(-1).roads[0].toy, second, 'the finger that still rests sees it now');
});

test('Undo, Start over and Home take the look and the fingers that are down', async () => {
  const { game, seen, ui, finish } = setUp();
  const [first, second] = free(LEVEL);
  for (const away of [() => ui().onUndo(), () => ui().onRestart(), () => game.close()]) {
    game.start(LEVEL.id);
    game.tap(first);
    await finish();
    game.look(second);
    assert.ok(seen.looks.at(-1));
    const released = seen.releases;
    away();
    assert.equal(seen.looks.at(-1), null);
    assert.equal(seen.releases, released + 1);
  }
});
