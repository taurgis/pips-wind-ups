/** The import rules of docs/architecture.md section 3. */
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
const PACKAGES = { i18n: ['pips-engine/i18n/'], shared: ['pips-engine/look/pace.js', 'pips-engine/platform/', 'pips-engine/ui/settings/choices.js'], audio: ['pips-engine/audio/'], render: ['three', 'pips-engine/'], platform: ['pips-engine/platform/', '@sentry/', 'virtual:pwa-register'], input: ['pips-engine/platform/zoom.js'], app: ['three', 'pips-engine/'], ui: ['pips-engine/ui/'] };

importRules({
  repo,
  table: { rules: RULES, packages: PACKAGES },
  // The store has to be the one that touches the storage, and both it and app/state.js use the save.
  storeMustTouch: true,
  bothSave: true,
  // Making a mat is a screen of its own here.
  features: { home: 'home', make: 'make', play: 'play', prompts: 'prompt', settings: 'settings' },
});
