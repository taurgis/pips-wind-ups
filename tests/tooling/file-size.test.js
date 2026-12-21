import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

const LIMIT = 400;

test(`no file in src/, tests/ or tools/ is longer than ${LIMIT} lines`, () => {
  const tooLong = ['src', 'tests', 'tools']
    .flatMap((dir) => filesIn(dir, ['.js', '.mjs', '.css', '.html']))
    .map((file) => ({ file, lines: readFileSync(join(root, file), 'utf8').replace(/\n$/, '').split('\n').length }))
    .filter(({ lines }) => lines > LIMIT);
  assert.deepEqual(tooLong, []);
});
