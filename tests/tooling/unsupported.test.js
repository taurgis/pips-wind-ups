/** The "your browser needs an update" text speaks every language of the game. */
import { unsupportedRules } from 'pips-engine/testing/page-rules.js';
import { unsupportedScript } from 'pips-engine/page/plugin.mjs';

unsupportedRules({ script: () => unsupportedScript('Wind-Ups', { words: { es: { reload: 'Recargar' } } }) });
