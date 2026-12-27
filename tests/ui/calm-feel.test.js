import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the calm rule that stops every animation leaves the ring and the wave their fade', () => {
  const css = readFileSync(new URL('../../src/ui/base/base.css', import.meta.url), 'utf8');
  const rule = css.split('\n').find((line) => line.startsWith('.calm *'));
  assert.match(rule, /^\.calm \*:where\(:not\(\.pip-ring, \.pip-wave\)\),/);
});
