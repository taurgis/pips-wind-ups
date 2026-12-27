// The things of a tidied room answer a tap (docs/fun-plan.md, F5b): quiet, under
// half a second, and nothing that starts hard. Most are a toy's voice at another
// pitch. Pure plans like those in `effects.js`.

import { midiToFrequency } from 'pips-engine/audio/music/theory.js';
import { voicePlan } from './toy-voices.js';

const glide = (at, dur, from, to, peak, wave = 'sine') => ({ type: 'glide', at, dur, from, to, peak, wave });
const hiss = (at, dur, freq, peak) => ({ type: 'noise', at, dur, freq, peak });
const pop = (at, freq, peak) => ({ type: 'pop', at, freq, peak });

/** A toy's voice, `by` times as high. */
const voice = (kind, k, rng, by) => voicePlan(kind, k, rng).map((step) => (step.type === 'glide'
  ? { ...step, from: step.from * by, to: step.to * by }
  : { ...step, ...(step.freq ? { freq: step.freq * by } : {}) }));

export const SURPRISE_RECIPES = Object.freeze({
  // A rubber duck: higher than the wind-up one.
  quack: (k, rng) => voice('duck', k, rng, 1.35),
  // Something soft that is squeezed.
  squeak: (k, rng) => voice('mouse', k, rng, 0.78),
  boing: (k, rng) => voice('jack', k, rng, 1.25),
  // Small wings: the ladybird's buzz, shorter and higher.
  flutter: (k, rng) => voice('ladybird', k, rng, 1.6).filter((step) => step.at < 0.2),
  tune: (k, rng) => voice('music', k, rng, 1),
  // A small bell, once.
  ding: (k) => {
    const pitch = midiToFrequency(k(2, 0));
    // The tap of the clapper, then the note.
    return [hiss(0, 0.02, pitch * 4, 0.16), glide(0, 0.4, pitch, pitch, 0.12), glide(0, 0.22, pitch * 2, pitch * 2, 0.03)];
  },
  // A switch: on and off again.
  click: () => [0, 0.08].flatMap((at, i) => [pop(at, i ? 1500 : 1900, 0.1), hiss(at, 0.02, i ? 2200 : 2900, 0.2)]),
  // Wood on wood.
  knock: () => [0, 0.13].flatMap((at, i) => [pop(at, i ? 640 : 760, 0.18), pop(at + 0.004, i ? 1150 : 1300, 0.08), hiss(at, 0.025, 1300, 0.2)]),
  // Two bubbles.
  blub: (k, rng) => {
    const by = 1 + (rng() - 0.5) * 0.08;
    return [glide(0, 0.12, 420 * by, 880 * by, 0.12), glide(0.14, 0.14, 560 * by, 1200 * by, 0.1)];
  },
  rustle: () => [
    { type: 'whoosh', at: 0, dur: 0.34, from: 1400, to: 3000, peak: 0.16 },
    hiss(0.06, 0.04, 3400, 0.08), hiss(0.17, 0.04, 2800, 0.07),
  ],
});

/** How loud each is, set with `tools/sound-levels.mjs`. */
export const SURPRISE_TRIM = Object.freeze({
  quack: 0.62, squeak: 0.72, boing: 0.71, flutter: 0.6, tune: 0.71, ding: 0.9, click: 1.53, knock: 1.36, blub: 1.48, rustle: 1.84,
});
