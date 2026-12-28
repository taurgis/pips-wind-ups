/** The privacy page: one text per language, and only what the build really does. */
import { privacyRules } from 'pips-engine/testing/privacy-rules.js';
import { privacyPage } from '../../tools/privacy/plugin.mjs';
import { repo } from '../helpers/files.mjs';

privacyRules({ repo, privacyPage, folder: 'pips-wind-ups' });
