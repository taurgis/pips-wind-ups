/** The built instruments: the same everywhere, small enough, and never in the way of a move. */
import { instrumentRules } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';
import { THEMES } from '../../src/audio/music/themes.js';

instrumentRules({ themes: THEMES, createAudio, first: 'playroom', moving: [['wind'], ['drive'], ['chest', { step: 0 }]] });
