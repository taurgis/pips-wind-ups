import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesIn, root } from '../helpers/files.mjs';

const read = (file) => readFileSync(join(root, file), 'utf8');

/**
 * `@internal` tells the dead-code check that an export is there for a test or a
 * tool. The check takes its word, so this holds the word to the facts.
 */
test('every export marked @internal is used by a test or a tool', () => {
  const users = ['tests', 'tools'].flatMap((dir) => filesIn(dir, ['.js', '.mjs', '.html'])).map(read).join('\n');
  const marked = filesIn('src', ['.js']).flatMap((file) => [
    ...read(file).matchAll(/@internal(?:(?!\*\/)[\s\S])*\*\/\s*export (?:async )?(?:const|let|class|function\*?) (\w+)/g),
  ].map(([, name]) => ({ file, name })));
  assert.ok(marked.length > 0, `only ${marked.length} found: the search has stopped working`);
  assert.deepEqual(marked.filter(({ name }) => !new RegExp(`\\b${name}\\b`).test(users)), []);
});
