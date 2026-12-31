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

test('a page that is closed while the last toy still drives has lost nothing', async () => {
  const halfway = device();
  const t = setUp({ halfway });
  const taps = solution(LEVEL);
  for (const toy of taps.slice(0, -1)) {
    t.game.tap(toy);
    await t.finish();
  }
  t.game.tap(taps.at(-1));
  assert.deepEqual(t.seen.solved, [], 'the toy still drives: not stored as solved yet');
  assert.deepEqual(halfway.kept.taps, taps.slice(0, -1));

  const later = setUp({ halfway: device(structuredClone(halfway.kept)) });
  assert.equal(later.seen.resumed.at(-1), true, 'as a level that goes on');
  later.game.tap(taps.at(-1));
  await later.finish();
  assert.deepEqual(later.seen.solved, [LEVEL.id], 'one tap from the end');

  await t.finish();
  assert.deepEqual(t.seen.solved, [LEVEL.id]);
  assert.equal(halfway.kept, null, 'solved and stored: nothing is left to keep');
});

test('a level that is left while the last toy still drives is stored as solved, and nothing is kept', async () => {
  const halfway = device();
  const { game, seen, finish } = setUp({ halfway });
  const taps = solution(LEVEL);
  for (const toy of taps.slice(0, -1)) {
    game.tap(toy);
    await finish();
  }
  game.tap(taps.at(-1));
  game.close();
  assert.deepEqual(seen.solved, [LEVEL.id]);
  assert.equal(halfway.kept, null);
});

test('after progress is reset or restored, a level that was left does not go on', async () => {
  const halfway = device();
  const { game, seen, finish } = setUp({ halfway });
  game.tap(free(LEVEL)[0]);
  await finish();
  game.close();
  halfway.kept = null; // as the save of a child who starts again
  game.forget();
  game.start(LEVEL.id);
  assert.deepEqual(seen.shown.at(-1), START);
  assert.equal(seen.synced.at(-1).canUndo, false);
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
