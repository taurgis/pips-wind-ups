// The voice of each kind of toy: a short call of 0.2 to 0.7 s on top of the
// shared clockwork, as pure plans like those in `effects.js`. The frog, the
// alarm clock, the music box and the jack-in-the-box are quiet, and nothing
// here starts hard enough to startle. Each call is pitched a little differently.

import { midiToFrequency } from 'pips-engine/audio/music/theory.js';

const glide = (at, dur, from, to, peak, wave = 'sine') => ({ type: 'glide', at, dur, from, to, peak, wave });
const hiss = (at, dur, freq, peak) => ({ type: 'noise', at, dur, freq, peak });
const pop = (at, freq, peak) => ({ type: 'pop', at, freq, peak });

/**
 * `k(index, octave)` gives a note of the room's key, `vary` a pitch moved by a
 * little (at most 2.5% either way).
 */
const VOICES = {
  // Two beeps.
  robot: (k) => {
    const [low, high] = [3, 5].map((i) => midiToFrequency(k(i, -1)));
    return [glide(0, 0.1, low, low, 0.13, 'triangle'), glide(0.13, 0.13, high, high, 0.13, 'triangle')];
  },
  // Two squeaks.
  mouse: (k, vary) => [glide(0, 0.09, vary(1250), 1900, 0.11), glide(0.12, 0.1, vary(1400), 2100, 0.11)],
  // Two toots on a two-tone whistle.
  train: (k, vary, rng) => [[0, 0.02], [0.3, 0.12]].flatMap(([at, dur]) => [[1, 0.42], [3, 0.34]].map(([i, vel]) => ({
    type: 'note', voice: 'flute', midi: k(i, -1), at, dur, vel, detune: (rng() - 0.5) * 12, bright: 1,
  }))),
  // Two quacks.
  duck: (k, vary) => [
    glide(0, 0.11, vary(520), 330, 0.05, 'sawtooth'), hiss(0, 0.09, 1150, 0.12),
    glide(0.17, 0.13, vary(500), 300, 0.05, 'sawtooth'), hiss(0.17, 0.1, 1150, 0.12),
  ],
  // A whistle that rises.
  teapot: (k, vary) => [
    glide(0, 0.42, vary(980), 1500, 0.09), glide(0.02, 0.4, vary(1960), 3000, 0.018), hiss(0.05, 0.34, 3300, 0.05),
  ],
  // A buzz.
  ladybird: (k, vary) => {
    const pitch = vary(330);
    return Array.from({ length: 9 }, (_, i) => [
      // The buzz's rough edge and the hiss are what a phone still hears.
      glide(i * 0.036, 0.034, pitch * (1 + i * 0.02), 350, 0.05, 'sawtooth'), hiss(i * 0.036, 0.03, 1300, 0.1),
    ]).flat();
  },
  // Clip, clop.
  horse: () => [0, 0.11, 0.27, 0.38].flatMap((at, i) => [
    pop(at, i % 2 ? 760 : 980, 0.13), hiss(at, 0.025, i % 2 ? 1100 : 1500, 0.18),
  ]),
  // A hop: a low croak that springs up, twice.
  frog: (k, vary) => [
    glide(0, 0.1, vary(290), 600, 0.06, 'sawtooth'), glide(0.14, 0.18, vary(330), 820, 0.06, 'sawtooth'),
  ],
  // A small bell that rings for a moment: two notes in turn, not the harsh clatter of a real alarm.
  clock: (k) => {
    const notes = [5, 7].map((i) => midiToFrequency(k(i, 0)));
    return Array.from({ length: 7 }, (_, i) => glide(i * 0.055, 0.075, notes[i % 2], notes[i % 2], 0.1));
  },
  // The first notes of a lullaby.
  music: (k) => [[4, 0], [2, 0.11], [3, 0.22], [0, 0.33]].map(([i, at]) => {
    const pitch = midiToFrequency(k(i, 0));
    return glide(at, 0.14, pitch, pitch, 0.1);
  }),
  // The jack-in-the-box, when a toy runs into it: a spring that says boing.
  jack: (k, vary) => [
    glide(0, 0.12, vary(260), 620, 0.11, 'triangle'), glide(0.12, 0.24, vary(600), 330, 0.1, 'triangle'),
  ],
};

/** How loud each voice is against the others, set with `tools/sound-levels.mjs`. */
const TRIM = Object.freeze({
  robot: 2.24, mouse: 2.04, train: 0.68, duck: 6.2, teapot: 1.5, ladybird: 6.8, horse: 3.1,
  frog: 4.2, clock: 1.29, music: 1.68, jack: 2.07,
});

/** Every kind with a voice: the toys, and the box. */
export const VOICE_KINDS = Object.freeze(Object.keys(VOICES));

/** The call of `kind`, starting `lead` seconds into the effect; empty for a kind without one. */
export function voicePlan(kind, k, rng, lead = 0) {
  const voice = VOICES[kind];
  if (!voice) return [];
  const vary = (hz) => hz * (1 + (rng() - 0.5) * 0.05);
  return voice(k, vary, rng).map((step) => ({
    ...step,
    at: step.at + lead,
    ...(step.type === 'note' ? { vel: step.vel * TRIM[kind] } : { peak: step.peak * TRIM[kind] }),
  }));
}
