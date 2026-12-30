/** What the grown-ups corner says about the playing. The page itself is tested in pips-engine. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { progressOf } from '../../src/app/progress.js';
import messages from '../../src/app/progress-messages.js';
import { LOCALES, setLocale } from '../../src/i18n/index.js';
import { LEVELS_PER_SET } from '../../src/shared/campaign.js';

setLocale('en');
const levels = (many) => Array.from({ length: many }, (_, i) => i + 1);
const COUNT = 200;
const road = (save, next) => progressOf(save, COUNT, next).tiles.find(({ id }) => id === 'road');

test('nothing played: every level still to go, no moments, and the question of this game', () => {
  const { tiles, ask } = progressOf({ solved: [], feats: [] }, COUNT, 1);
  assert.deepEqual(tiles.map(({ id, figure }) => [id, figure]), [['road', '0']]);
  assert.equal(ask.text, messages.en.ask);
});

test('the levels of each room, where the child is now, and the clever moments', () => {
  const save = { solved: levels(10), feats: ['own', 'hush'] };
  const { tiles } = progressOf(save, COUNT, 11);
  assert.deepEqual(tiles.map(({ id, figure }) => [id, figure]), [['road', '10'], ['clever', '2']]);
  const { chips } = tiles[1].details[0];
  assert.ok(chips.every((line) => line && !line.includes('earned.')), chips.join(' / '));
  const rows = road(save, 11).details[0].rows;
  assert.equal(rows.length, 2);
  assert.equal(rows[0].end.split(' / ')[0], String(LEVELS_PER_SET));
  assert.deepEqual(rows.map(({ mark }) => Boolean(mark)), [false, true]);
});

test('every level of the game belongs to a room on the page, and with all solved none is marked', () => {
  const rows = road({ solved: levels(COUNT), feats: [] }, null).details[0].rows;
  assert.equal(rows.reduce((sum, row) => sum + Number(row.end.split(' / ')[1]), 0), COUNT);
  assert.ok(rows.every((row) => row.tick && !row.mark));
});

test('every language has the words about this game', () => {
  for (const { id } of LOCALES) {
    for (const key of Object.keys(messages.en)) assert.ok(messages[id]?.[key], `${id}: ${key}`);
  }
});
