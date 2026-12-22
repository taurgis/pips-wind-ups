import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSaves } from '../../src/app/merge-saves.js';

const today = (day, patch = {}) => ({ day, seconds: 0, bonus: 0, levels: 0, sinceBreak: 0, ...patch });
const save = (patch = {}) => ({ solved: [], feats: [], kept: [], mats: [], muted: true, playToday: today('2026-12-22'), ...patch });

test('nothing changed here: the other tab’s save comes over whole', () => {
  const base = save({ solved: [1, 2] });
  const theirs = save({ solved: [], muted: false });
  assert.deepEqual(mergeSaves(base, base, theirs), theirs);
});

test('a later day wins over an earlier one', () => {
  const base = save({ playToday: today('2026-12-21', { seconds: 500 }) });
  const later = today('2026-12-22', { seconds: 9 });
  const older = today('2026-12-21', { seconds: 700 });
  assert.deepEqual(mergeSaves(base, save({ playToday: later }), save({ playToday: older })).playToday, later);
  assert.deepEqual(mergeSaves(base, save({ playToday: older }), save({ playToday: later })).playToday, later);
});

test('a break reminder given here starts the count again', () => {
  const at = (sinceBreak, levels) => save({ playToday: today('2026-12-22', { sinceBreak, levels }) });
  assert.equal(mergeSaves(at(4, 4), at(0, 5), at(4, 6)).playToday.sinceBreak, 0);
  assert.equal(mergeSaves(at(4, 4), at(0, 5), at(4, 6)).playToday.levels, 7);
});

test('clever moments of both tabs stay, what this one added on top', () => {
  const base = save({ feats: ['think'] });
  const ours = save({ feats: ['think', 'plan', 'again'] });
  const theirs = save({ feats: ['think', 'again', 'jack'] });
  assert.deepEqual(mergeSaves(base, ours, theirs).feats, ['think', 'again', 'jack', 'plan']);
  assert.deepEqual(mergeSaves(base, base, save({ feats: [] })).feats, [], 'starting again there is not undone');
});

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
