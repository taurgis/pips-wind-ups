/** A half-played level is still there after the app was closed or reloaded. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../../src/core/session.js';
import { loadStore, resetProgress, saveStore } from '../../src/platform/store.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { free, LEVEL, setUp, solution, START } from './game-setup.js';

/** The save's `halfway`, as `main.js` hands it to the game; it outlives the game, as storage does. */
function device(kept = null) {
  return { kept, get() { return this.kept; }, set(next) { this.kept = next && JSON.parse(JSON.stringify(next)); } };
}

test('the toys that were tapped are kept, and the next start of the app goes on from there', async () => {
  const halfway = device();
  const before = setUp({ halfway });
  const [first, second] = free(LEVEL);
  before.game.tap(first);
  await before.finish();
  before.game.tap(second);
  await before.finish();
  assert.deepEqual(halfway.kept.taps, [first, second]);
  const position = before.seen.shown.at(-1);

  // The app is closed without a word: a new game, the same storage.
  const after = setUp({ halfway });
  assert.deepEqual(after.seen.shown.at(-1), position);
  assert.equal(after.seen.synced.at(-1).inChest, 2);
  assert.equal(after.seen.resumed.at(-1), true, 'Pip does not introduce the level again');
  after.ui().onUndo();
  assert.deepEqual(halfway.kept.taps, [first]);
});

test('Start over and solving leave nothing to go on with', async () => {
  const halfway = device();
  const { game, ui, finish } = setUp({ halfway });
  game.tap(free(LEVEL)[0]);
  await finish();
  ui().onRestart();
  assert.equal(halfway.kept, null);
  for (const toy of solution(LEVEL)) {
    game.tap(toy);
    await finish();
  }
  assert.equal(halfway.kept, null);
});

test('another level that is only looked at leaves the kept one alone', async () => {
  const halfway = device();
  const first = setUp({ halfway });
  first.game.tap(free(LEVEL)[0]);
  await first.finish();
  const kept = halfway.kept;
  first.game.close();
  first.game.start(2);
  first.game.close();
  assert.deepEqual(halfway.kept, kept);
});

test('taps that no longer fit the level are let go', () => {
  const stale = { level: LEVEL.id, taps: [63], wished: false, seen: {} };
  const { seen } = setUp({ halfway: device(stale) });
  assert.deepEqual(seen.shown.at(-1), START);
});

test('the session tells which toys drove, and Step back takes them off', () => {
  const session = createSession(LEVEL);
  const toy = free(LEVEL)[0];
  session.tap(toy);
  assert.deepEqual(session.path, [toy]);
  session.undo();
  assert.deepEqual(session.path, []);
});

test('the save keeps it, a reset forgets it, and nonsense is dropped', () => {
  installBrowser();
  const halfway = { level: 3, taps: [1], wished: false, seen: { stuck: false, slept: false, pointed: false, wished: [] } };
  saveStore({ ...loadStore(), halfway });
  assert.deepEqual(loadStore().halfway, halfway);
  assert.equal(resetProgress(loadStore()).halfway, null);
  for (const bad of [{ level: 0, taps: [1] }, { level: 3, taps: [] }, { level: 3, taps: [-1] }, { level: 3, taps: 'x' }, 7]) {
    saveStore({ ...loadStore(), halfway: bad });
    assert.equal(loadStore().halfway, null, JSON.stringify(bad));
  }
});
