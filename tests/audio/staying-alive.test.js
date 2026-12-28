/** A context that sleeps, wakes late or comes back stuck: nothing piles up, and the sound returns. */
import { stayingAliveRules } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';

stayingAliveRules({ createAudio, sounds: ['wind', 'drive', 'chest', 'bump', 'doze', 'stuck', 'solved'], line: 'Kijk goed wie eerst gaat.' });
