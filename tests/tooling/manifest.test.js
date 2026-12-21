import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { root } from '../helpers/files.mjs';

const config = readFileSync(join(root, 'vite.config.js'), 'utf8');

test('the manifest id keeps the folder, because Pocket Forts shares the origin', () => {
  assert.match(config, /id: '\/pips-wind-ups\/'/);
});

test('every install icon exists', () => {
  const icons = [...config.matchAll(/src: '(icons\/[^']+)'/g)].map((match) => match[1]);
  assert.equal(icons.length, 4);
  for (const icon of [...icons, 'icons/apple-touch-icon.png', 'favicon.svg']) {
    assert.ok(existsSync(join(root, 'public', icon)), icon);
  }
});
