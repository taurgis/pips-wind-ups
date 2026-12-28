/** What the game tells the sound: the chest's tune through a level, and which toy calls. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { effectPlan } from '../../src/audio/effects.js';
import { keyNote } from 'pips-engine/audio/steps.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { mulberry32 } from 'pips-engine/audio/music/theory.js';
import { LEVELS } from '../../src/levels/index.js';
import { settle } from 'pips-engine/testing/fake-browser.js';
import { LEVEL, setUp, solution } from './game-setup.js';

/** Play one tap to its end, with the cues the board would give. */
async function tapAndHear(world, toy) {
  world.game.tap(toy);
  const { outcome, onCue } = world.seen.plays.at(-1);
  let step = 0;
  for (const drive of outcome.steps ?? []) {
    for (const { toy: gone } of drive.drivers ?? []) {
      onCue('wind', { toy: gone });
      onCue('drive', { toy: gone });
      onCue('chest', { step: step++, toy: gone });
    }
  }
  await world.finish();
  await settle();
}

const heard = (world, name) => world.seen.details.filter(([sound]) => sound === name).map(([, detail]) => detail);

test('in every level the tune runs through all taps, and the last toy lands on the octave', async () => {
  const theme = THEMES.playroom;
  const world = setUp();
  for (const level of LEVELS) {
    world.game.start(level.id);
    world.seen.details.length = 0;
    for (const toy of solution(level)) await tapAndHear(world, toy);
    const chest = heard(world, 'chest');
    assert.deepEqual(chest.map((detail) => detail.count), level.toys.map((_, i) => i), `level ${level.id}`);
    assert.ok(chest.every((detail) => detail.total === level.toys.length), `level ${level.id}`);
    const last = effectPlan('chest', theme, mulberry32(1), chest.at(-1))[0].midi;
    assert.equal(last, keyNote(theme, 5, -1), `level ${level.id}`);
  }
});

test('Step back takes the tune back: the next toy plays the same note again', async () => {
  const world = setUp();
  const [first, second] = solution(LEVEL);
  await tapAndHear(world, first);
  await tapAndHear(world, second);
  const before = heard(world, 'chest').map((detail) => detail.count);
  world.ui().onUndo();
  await tapAndHear(world, second);
  const after = heard(world, 'chest').map((detail) => detail.count);
  assert.equal(after.at(-1), before.at(-1));
});

test('only the tapped toy and its friend have a voice; the ones it wakes rattle alone', async () => {
  let chains = 0;
  const world = setUp();
  for (const level of LEVELS) {
    world.game.start(level.id);
    for (const toy of solution(level)) {
      world.seen.details.length = 0;
      await tapAndHear(world, toy);
      const { outcome } = world.seen.plays.at(-1);
      const drivers = outcome.steps.flatMap((step) => step.drivers ?? []).map((driver) => driver.toy);
      const tapped = outcome.steps[0].drivers.map((driver) => driver.toy);
      const voices = heard(world, 'drive').map((detail) => detail.kind);
      assert.deepEqual(voices, drivers.map((i) => (tapped.includes(i) ? level.toys[i].kind : undefined)), `level ${level.id}`);
      if (drivers.length > tapped.length) chains += 1;
    }
  }
  assert.ok(chains > 0, 'some taps make a chain');
});

test('the toy of a tidied room calls as it hops out of the chest, and yawns as it falls asleep', async () => {
  const world = setUp({ solved: () => ({ isNew: true, earned: { set: 1 } }) });
  world.game.start(LEVEL.id);
  for (const toy of solution(LEVEL)) await tapAndHear(world, toy);
  world.browser.advance(900);
  world.seen.details.length = 0;
  world.seen.nightCue('wind');
  world.seen.nightCue('doze');
  assert.deepEqual(world.seen.details, [['wind', { kind: 'robot' }], ['doze', undefined]]);
});
