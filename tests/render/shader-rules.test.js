/** What no shader may do, because a graphics chip in a child's tablet refuses it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

/** `vec4[4](…)`: the compiler of Mali chips refuses it ("no default precision"), and then nothing of it is drawn. */
const ARRAY_CONSTRUCTOR = /\b(?:float|int|uint|bool|[iub]?vec[234]|mat[234](?:x[234])?)\s*\[(?:\d*|\$\{[^}]*\})\]\s*\(/;

test('no shader builds an array with a constructor', () => {
  const found = filesIn('src', ['.js']).filter((file) => ARRAY_CONSTRUCTOR.test(readFileSync(join(root, file), 'utf8')));
  assert.deepEqual(found, [], 'declare the array and set each element instead');
});
