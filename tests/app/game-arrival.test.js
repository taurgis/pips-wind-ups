/** A level that arrives, and a landing that can be felt: what app/game.js asks of the board and the screen. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../../src/levels/index.js';
import { settle } from 'pips-engine/testing/fake-browser.js';
import { LEVEL, setUp, solution } from './game-setup.js';

test('the hand and Pip’s line wait until the toys stand', async () => {
  const { seen } = setUp();
  assert.equal(seen.held, true);
  assert.deepEqual(seen.arrivals, [false], 'the first level of a visit has no room to compare with');
  seen.arrived();
  await settle();
  assert.equal(seen.held, false);
});

test('Start over and Step back bring no new wave', async () => {
  const { game, seen, ui, finish } = setUp();
  seen.arrived();
  await settle();
  game.tap(solution(LEVEL)[0]);
  await finish();
  ui().onUndo();
  ui().onRestart();
  assert.equal(seen.arrivals.length, 1);
});

test('a level opened before the last one stood keeps the line for its own toys', async () => {
  const { game, seen } = setUp();
  const first = seen.arrived;
  game.start(LEVELS[1].id);
  first();
  await settle();
  assert.equal(seen.held, true);
  seen.arrived();
  await settle();
  assert.equal(seen.held, false);
});

test('Pip is told when the child comes into another room', () => {
  const { game, seen } = setUp();
  const elsewhere = LEVELS.find((level) => level.room !== LEVEL.room);
  game.start(LEVELS[1].id);
  game.start(elsewhere.id);
  game.start(elsewhere.id);
  assert.deepEqual(seen.arrivals, [false, false, true, false]);
});

/** Solve the first level and give the cues the board would give, with a phone that can buzz. */
async function landings(world) {
  const felt = [];
  window.navigator.vibrate = (ms) => felt.push(ms);
  const before = globalThis.navigator;
  Object.defineProperty(globalThis, 'navigator', { value: window.navigator, configurable: true });
  let step = 0;
  for (const toy of solution(LEVEL)) {
    if (world.seen.plays.some(({ outcome }) => outcome.after.gone & (1 << toy))) continue;
    world.game.tap(toy);
    const { outcome, onCue } = world.seen.plays.at(-1);
    step = 0;
    for (const drive of outcome.steps) {
      for (const driver of drive.drivers ?? []) onCue('chest', { step: step++, toy: driver.toy });
    }
    await world.finish();
  }
  Object.defineProperty(globalThis, 'navigator', { value: before, configurable: true });
  return felt;
}

test('a toy that lands is a short buzz, the one that fills the chest a longer one', async () => {
  const felt = await landings(setUp());
  assert.equal(felt.length, LEVEL.toys.length);
  assert.deepEqual(felt, [...Array(LEVEL.toys.length - 1).fill(15), 30]);
});

test('no buzz with calm motion', async () => {
  const world = setUp();
  document.documentElement.classList.add('calm');
  assert.deepEqual(await landings(world), []);
});
