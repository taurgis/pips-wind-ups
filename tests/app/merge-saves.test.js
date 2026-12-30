/** Which fields of this game two tabs lay together. How they are laid together is tested in pips-engine. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSaves } from '../../src/app/merge-saves.js';

const today = (day, patch = {}) => ({ day, seconds: 0, bonus: 0, levels: 0, sinceBreak: 0, ...patch });
const save = (patch = {}) => ({ solved: [], feats: [], kept: [], mats: [], muted: true, playToday: today('2026-12-22'), ...patch });

test('the toys from before of both tabs stay, and a reset in the other tab is not undone', () => {
  const base = save({ kept: [1, 2] });
  assert.deepEqual(mergeSaves(base, save({ kept: [1, 2, 5] }), save({ kept: [1, 2, 3] })).kept, [1, 2, 3, 5]);
  assert.deepEqual(mergeSaves(base, base, save({ kept: [] })).kept, []);
  assert.deepEqual(mergeSaves(base, save({ kept: [1, 2], muted: false }), save({ kept: [] })).kept, []);
});

test('mats: each place for itself, and what changed here wins', () => {
  const mat = (col) => ({ cols: 4, rows: 5, toys: [{ kind: 'robot', at: [col, 0], dir: 'U' }] });
  const base = save({ mats: [mat(0), mat(1), null, mat(3)] });
  const ours = save({ mats: [mat(0), mat(2), null, null] });
  const theirs = save({ mats: [mat(3), mat(3), mat(2), mat(3)] });
  assert.deepEqual(mergeSaves(base, ours, theirs).mats, [mat(3), mat(2), mat(2), null]);
  assert.deepEqual(mergeSaves(base, base, save({ mats: [null, null, null, null] })).mats, [null, null, null, null]);
});

test('both tabs add to the days before today', () => {
  const base = save({ playLog: { '2026-12-20': [300, 1] } });
  const ours = save({ playLog: { '2026-12-20': [300, 1], '2026-12-21': [600, 2] } });
  const theirs = save({ playLog: { '2026-12-20': [300, 1], '2026-12-19': [120, 0] } });
  assert.deepEqual(mergeSaves(base, ours, theirs).playLog, { '2026-12-19': [120, 0], '2026-12-20': [300, 1], '2026-12-21': [600, 2] });
});
