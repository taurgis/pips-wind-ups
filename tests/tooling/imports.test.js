/** The import rules of docs/architecture.md section 3. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { importRules } from 'pips-engine/testing/code-rules.js';
import { repo } from '../helpers/files.mjs';

/** What each part of src/ may import, besides itself. main.js and app/ may import everything. */
const SHARED = ['core/', 'levels/', 'i18n/', 'shared/', 'contracts.js'];
const RULES = {
  core: [],
  levels: [],
  i18n: [],
  shared: [],
  render: SHARED,
  audio: SHARED,
  platform: SHARED,
  input: [...SHARED, 'render/scene/'],
  ui: ['ui/base/', 'i18n/', 'shared/', 'contracts.js'],
};
const PACKAGES = { i18n: ['pips-engine/i18n/'], shared: ['pips-engine/look/pace.js', 'pips-engine/platform/', 'pips-engine/ui/settings/choices.js'], audio: ['pips-engine/audio/'], render: ['three', 'pips-engine/'], platform: ['pips-engine/platform/', '@sentry/', 'virtual:pwa-register'], input: ['pips-engine/input/', 'pips-engine/platform/zoom.js'], app: ['three', 'pips-engine/'], ui: ['pips-engine/ui/'] };

importRules({
  repo,
  table: { rules: RULES, packages: PACKAGES },
  // Both platform/store.js and app/state.js use the save.
  bothSave: true,
  // Making a mat is a screen of its own here.
  features: { home: 'home', make: 'make', play: 'play', prompts: 'prompt', settings: 'settings' },
});

// The browser's storage is pips-engine's to touch, through its store. Only the save builds on that.
test('only platform/store.js builds on pips-engine’s store', () => {
  const users = repo.filesIn('src', ['.js'])
    .filter((file) => readFileSync(join(repo.root, file), 'utf8').includes('pips-engine/platform/store.js'));
  assert.deepEqual(users, ['src/platform/store.js']);
});
