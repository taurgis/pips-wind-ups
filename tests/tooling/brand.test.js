/** The drawings and launch images in the game are the ones tools/brand/art.mjs describes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOXES as SCREEN_BOXES } from '../../src/ui/base/brand.js';
import { BOXES, iconSvg, LAUNCH, withDrawings } from '../../tools/brand/art.mjs';
import { OFFLINE } from '../../tools/manifest.mjs';
import { root } from '../helpers/files.mjs';

const read = (file) => readFileSync(join(root, file), 'utf8');
const html = read('index.html');

test('index.html and the favicon hold the drawing as it is now (`npm run images`)', () => {
  assert.equal(html, withDrawings(html));
  assert.equal(read('public/favicon.svg'), iconSvg({ rounded: true }));
});

test('the screens and the page look at the same part of each drawing', () => {
  assert.deepEqual(SCREEN_BOXES, BOXES);
  for (const box of [BOXES.pip, BOXES.name]) assert.ok(html.includes(`viewBox="${box}"`), box);
});

test('every launch image is there, in the size its link promises', () => {
  for (const { file, view, ratio } of LAUNCH) {
    const png = readFileSync(join(root, 'public', file));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [view.width * ratio, view.height * ratio], file);
  }
});

test('launch images are not stored for playing offline', () => {
  assert.ok(OFFLINE.globIgnores.includes('**/splash/**'));
});
