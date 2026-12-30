/**
 * The quick check (`npm run quick`, run by the pre-commit hook): lint, types, dead code and the tests that
 * belong to what changed since origin/main. Of a test file below that takes long it runs a part, unless the
 * file changed. GitHub runs everything.
 */
import { quickCli } from 'pips-engine/check/quick.mjs';

quickCli({
  root: new URL('../', import.meta.url),
  long: [
    'tests/render/pip/key.test.js',
    'tests/render/scene/new-toys.test.js',
  ],
});
