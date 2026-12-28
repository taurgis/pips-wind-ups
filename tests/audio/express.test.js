/** How the notes are played and what they are made of: small, never the same twice, and sound on one speaker too. */
import { expressRules } from 'pips-engine/testing/sound-rules.js';
import { THEMES } from '../../src/audio/music/themes.js';

expressRules({ themes: THEMES, harmony: 'home' });
