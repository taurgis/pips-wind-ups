import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { MANIFEST, OFFLINE } from '../../tools/manifest.mjs';
import { root } from '../helpers/files.mjs';

test('vite.config.js hands VitePWA the card and the store of tools/manifest.mjs', () => {
  const config = readFileSync(join(root, 'vite.config.js'), 'utf8');
  assert.match(config, /manifest: MANIFEST,/);
  assert.match(config, /workbox: OFFLINE,/);
});

test('the manifest id keeps the folder, because Pocket Forts shares the origin', () => {
  assert.equal(MANIFEST.id, '/pips-wind-ups/');
});

test('every install icon exists', () => {
  const icons = MANIFEST.icons.map((icon) => icon.src);
  assert.equal(icons.length, 4);
  for (const icon of [...icons, 'icons/apple-touch-icon.png', 'favicon.svg']) {
    assert.ok(existsSync(join(root, 'public', icon)), icon);
  }
});

/** The width and height that a JPEG names in its frame header. */
function jpegSize(file) {
  const bytes = readFileSync(file);
  for (let at = 2; at < bytes.length; at += 2 + bytes.readUInt16BE(at + 2)) {
    // SOF0 and SOF2: a baseline or a progressive frame.
    if (bytes[at + 1] === 0xc0 || bytes[at + 1] === 0xc2) {
      return `${bytes.readUInt16BE(at + 7)}x${bytes.readUInt16BE(at + 5)}`;
    }
  }
  return null;
}

test('every screenshot exists in the size the manifest names, and stays out of the offline store', () => {
  assert.equal(MANIFEST.screenshots.length, 4);
  for (const { src, sizes } of MANIFEST.screenshots) assert.equal(jpegSize(join(root, 'public', src)), sizes, src);
  assert.ok(OFFLINE.globIgnores.includes('**/screenshots/**'));
});
