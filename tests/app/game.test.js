/** The game screen: taps while the board plays, a board or a sound that fails, and the card. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../src/app/game.js';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { installBrowser, settle } from './fake-browser.js';

const LEVEL = LEVELS[0];

/** Taps that solve the level from its start, read from the rules. */
function solution(level) {
  const session = createSession(level);
  const taps = [];
  while (!session.solved) {
    taps.push(session.hint());
    session.tap(taps.at(-1));
  }
  return taps;
}

/** The toys of `level` that drive from the start, in the order of the level. */
const free = (level) => createSession(level).canGo();

/** A first tap that leaves `level` without a solution. */
const wrongTap = (level) => free(level).find((toy) => {
  const trial = createSession(level);
  trial.tap(toy);
  return trial.stuck;
});

const START = { gone: 0, stirred: 0, lulled: 0, beat: 0 };

/**
 * The game on a board whose animations end when the test says so.
 * @param {{ broken?: boolean, portrait?: () => any }} [options] `broken`: every sound throws
 */
function setUp({ broken = false, portrait = () => null } = {}) {
  const browser = installBrowser();
  const seen = {
    plays: [], shown: [], synced: [], tapped: [], sounds: [], cards: [], nods: [], started: [], solved: [], busy: false,
  };
  let callbacks = null;
  const sound = (name) => {
    seen.sounds.push(name);
    if (broken) throw new Error(`no sound ${name}`);
  };
  const game = createGame({
    root: browser.document.body,
    board: {
      load() {},
      setInsets() {},
      pipMood() {},
      screenOf: () => ({ x: 0, y: 0 }),
      portrait,
      nod: (toy, place) => seen.nods.push([toy, place]),
      show: (position) => seen.shown.push({ ...position }),
      play(outcome, onCue) {
        return new Promise((resolve, reject) => seen.plays.push({ outcome, onCue, resolve, reject }));
      },
    },
    audio: { sfx: sound, scene: sound, pipSay: sound },
    reader: { speak() {}, stop() {}, canSpeak: () => false },
    levels: LEVELS,
    roomFor: () => null,
    onSolved(levelId) {
      seen.solved.push(levelId);
      return true;
    },
    restNow: () => false,
    onHome() {},
    onShelf() {},
    createUi(_root, given) {
      callbacks = given;
      return {
        start: (level) => seen.started.push(level),
        sync: (state) => seen.synced.push(state),
        tapped: (toy) => seen.tapped.push(toy),
        busy: (next) => { seen.busy = next; },
        solved: (card) => seen.cards.push(card),
        pipAt() {},
        update() {},
        close() {},
      };
    },
  });
  game.start(LEVEL.id);
  /** Let the board finish until no tap waits any more. */
  async function drain() {
    while (game.busy) {
      seen.plays.at(-1).resolve();
      await settle();
    }
  }
  return {
    browser, game, seen, drain,
    ui: () => callbacks,
    /** The board finishes the animation it was given last. */
    async finish() {
      seen.plays.at(-1).resolve();
      await settle();
    },
  };
}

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
    assert.equal(seen.started.at(-1).teach, undefined, 'Pip does not introduce the level again');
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

test('a failed animation leaves the toys right and the next tap working', async () => {
  const { browser, game, seen, finish } = setUp();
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

test('a tap that waits behind a failing animation still runs', async () => {
  const { game, seen } = setUp();
  const [first, second] = solution(LEVEL);
  game.tap(first);
  game.tap(second);
  seen.plays[0].reject(new Error('boom'));
  await settle();
  assert.equal(seen.plays.length, 2);
});

test('sounds that throw stop neither the toys nor the card', async () => {
  const { browser, game, seen, ui, finish } = setUp({ broken: true });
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

test('the picture of the toy is drawn with the last toy, not when the card comes', async () => {
  let drawn = 0;
  const picture = {};
  const { browser, game, seen, finish } = setUp({ portrait: () => { drawn += 1; return picture; } });
  for (const toy of solution(LEVEL)) {
    assert.equal(drawn, 0);
    game.tap(toy);
    await finish();
  }
  assert.equal(drawn, 1);
  assert.equal(seen.cards.length, 0);
  browser.advance(900);
  assert.equal(seen.cards[0].picture, picture);
  assert.equal(drawn, 1);
});

test('a picture that cannot be drawn still leaves a card', async () => {
  const { browser, game, seen, finish } = setUp({ portrait: () => { throw new Error('no picture'); } });
  for (const toy of solution(LEVEL)) {
    game.tap(toy);
    await finish();
  }
  browser.advance(900);
  assert.equal(seen.cards.length, 1);
  assert.equal(seen.cards[0].picture, null);
  assert.deepEqual(browser.errors, ['no picture']);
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
