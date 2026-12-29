/** The game has its own sixteen languages: no page lets a browser translate it, and the device's order counts. */
import { translationRules } from 'pips-engine/testing/page-rules.js';
import { installBrowser } from 'pips-engine/testing/fake-browser.js';
import { detectLocale } from '../../src/i18n/index.js';
import { applyPreferences } from 'pips-engine/app/preferences.js';
import { privacyPage } from '../../tools/privacy/plugin.mjs';
import { repo } from '../helpers/files.mjs';

translationRules({ repo, detectLocale, applyPreferences, installBrowser, audio: { setVolumes() {}, setMuted() {} }, privacy: privacyPage() });
