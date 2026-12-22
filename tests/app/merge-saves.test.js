import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSaves } from '../../src/app/merge-saves.js';

const today = (day, patch = {}) => ({ day, seconds: 0, bonus: 0, levels: 0, sinceBreak: 0, ...patch });
const save = (patch = {}) => ({ solved: [], muted: true, playToday: today('2026-12-22'), ...patch });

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
