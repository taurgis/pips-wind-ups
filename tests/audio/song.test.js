/** The themes with a tune: it sings, the band keeps moving, nothing rubs, and it takes long to come back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { composeBar } from 'pips-engine/audio/music/composer.js';
import { songRules } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';
import { THEMES } from '../../src/audio/music/themes.js';

songRules({ themes: THEMES, createAudio, broken: 1, changes: ['fairground', 'attic'], starts: [16, 28], restart: [['menu', true], ['garden', false]] });

test('the garden still plays note for note what it did', () => {
  const hash = createHash('sha1');
  for (const seed of [1, 7, 42]) {
    for (let bar = 0; bar < 64; bar++) hash.update(JSON.stringify(composeBar(THEMES.garden, seed, bar).byStep));
  }
  assert.equal(hash.digest('hex'), 'a7026b0d3d8eeb07ff3c5e0ea552f271991a8b47');
});
