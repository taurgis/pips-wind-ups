// Sound effects as *pure plans*: (name, theme, rng, detail) -> list of steps.
// A step is { type: 'note'|'noise'|'whoosh'|'pop'|'glide', at (s from now), ... }.
// Every note comes from the pentatonic scale of the theme that is playing, so
// effects are always in key with the music. Small seeded jitter keeps repeated
// sounds from feeling mechanical. Levels are low on purpose: nothing here may
// startle a child, and nothing sounds like a punishment.

import { scaleNote, midiToFrequency } from './music/theory.js';
import { harmonyTonic } from './music/composer.js';
import { playVoice, playWhoosh, playPop, playGlide, playNoise, soundingLength } from './music/voices.js';
import { VOICE_KINDS, voicePlan } from './toy-voices.js';
import { SURPRISE_RECIPES, SURPRISE_TRIM } from './surprise-sounds.js';

/** @type {ReadonlyArray<import('../contracts.js').SoundName>} */
export const SOUND_NAMES = Object.freeze([
  'wind', 'drive', 'chest', 'bump', 'wake', 'cap', 'doze', 'snore', 'stuck', 'undo', 'solved', 'button',
  .../** @type {import('../contracts.js').SurpriseSound[]} */ (Object.keys(SURPRISE_RECIPES)),
]);

/**
 * The chest's tune, as steps of the scale counted back from the last toy: that
 * one lands on the octave, whatever the size of the level. A bigger level starts
 * lower, and nothing goes above the octave, so it is never shrill.
 */
const TUNE = Object.freeze([5, 4, 3, 4, 3, 2, 3, 2, 1, 2, 1, 0, 1, 0]);

/** @internal The note of the next toy into the chest: `count` toys are in it already, of `total`. */
export const tuneNote = (count, total) => TUNE[Math.min(TUNE.length - 1, Math.max(0, total - 1 - count))];

/** @internal Note `index` of the major pentatonic scale in the theme's key; index 0 lies around C5. */
export function keyNote(theme, index, octaveShift = 0) {
  return scaleNote('pentatonic', harmonyTonic(theme) + 24 + octaveShift * 12, index);
}

const jitter = (rng) => ({ detune: (rng() - 0.5) * 12, bright: 0.85 + rng() * 0.3 });
const note = (voice, midi, at, dur, vel, rng) => ({ type: 'note', voice, midi, at, dur, vel, ...jitter(rng) });
const noise = (at, dur, freq, peak) => ({ type: 'noise', at, dur, freq, peak });

const RECIPES = {
  // A key being wound: four ratchet clicks that climb.
  wind: (k, rng) => [0, 1, 2, 3].flatMap((i) => [
    noise(i * 0.045, 0.03, 1500 + i * 260, 0.34),
    note('tick', 0, i * 0.045, 0.04, 0.45 + i * 0.08, rng),
  ]),
  // Clockwork rattling off the mat.
  drive: (k, rng) => [
    { type: 'glide', at: 0, dur: 0.42, from: 180, to: 300, peak: 0.09, wave: 'triangle' },
    ...Array.from({ length: 8 }, (_, i) => noise(i * 0.052, 0.028, i % 2 ? 2600 : 2100, 0.2 * (1 - i * 0.07))),
    note('marimba', k(0, -1), 0, 0.1, 0.22, rng),
  ],
  // The toy lands in the chest: a marimba, and a bell an octave above it, so that
  // the two never cancel each other.
  chest: (k, rng, { count = 0, total = count + 1 }) => {
    const i = tuneNote(count, total);
    return [
      note('marimba', k(i, -1), 0, 0.2, 0.5, rng),
      note('bell', k(i, 0), 0.004, 0.25, 0.34, rng),
    ];
  },
  // A soft wooden bonk and the little roll back. The knock and the click sit high
  // enough for a phone, which loses the thud.
  bump: (k, rng) => [
    { type: 'pop', at: 0, freq: 240, peak: 0.18 },
    note('marimba', k(0, -2), 0, 0.12, 0.4, rng),
    { type: 'pop', at: 0.006, freq: 760, peak: 0.27 },
    { type: 'pop', at: 0.012, freq: 1150, peak: 0.14 },
    noise(0.002, 0.03, 1200, 0.5),
    note('tick', 0, 0.13, 0.04, 0.6, rng),
    noise(0.13, 0.02, 1500, 0.16),
  ],
  // "Hm? Oh!"
  wake: (k, rng) => [
    note('kalimba', k(2, -1), 0, 0.12, 0.45, rng),
    note('bell', k(4, -1), 0.11, 0.2, 0.45, rng),
    { type: 'pop', at: 0.11, freq: 900, peak: 0.08 },
  ],
  // A nightcap flies off.
  cap: (k, rng) => [
    { type: 'pop', at: 0, freq: 560, peak: 0.18 },
    { type: 'whoosh', at: 0.02, dur: 0.3, from: 600, to: 2400, peak: 0.16 },
    note('pluck', k(3, -1), 0.04, 0.2, 0.35, rng),
  ],
  // Falling asleep again: a yawn, one falling glide and one low note.
  doze: (k, rng) => [
    { type: 'glide', at: 0, dur: 0.5, from: 620 * (1 + (rng() - 0.5) * 0.05), to: 370, peak: 0.12 },
    note('flute', k(0, -1), 0.42, 0.3, 0.3, rng),
  ],
  // A tap on a sleeper: a breath in, then a whistle that falls.
  snore: (k, rng) => [
    { type: 'whoosh', at: 0, dur: 0.46, from: 260, to: 620, peak: 0.6, q: 2.2 },
    { type: 'glide', at: 0, dur: 0.42, from: 150, to: 190, peak: 0.05, wave: 'triangle' },
    { type: 'glide', at: 0.5, dur: 0.46, from: 880 * (1 + (rng() - 0.5) * 0.05), to: 520, peak: 0.14 },
  ],
  // "Oh-oh": gentle, and it ends on the warm home note.
  stuck: (k, rng) => [
    note('flute', k(3, -1), 0, 0.2, 0.42, rng),
    note('flute', k(1, -1), 0.24, 0.25, 0.4, rng),
    note('kalimba', k(0, -1), 0.44, 0.1, 0.36, rng),
  ],
  // Rewinding: three quick notes down and a soft sweep.
  undo: (k, rng) => [
    ...[4, 2, 0].map((s, n) => note('kalimba', k(s, -1), n * 0.06, 0.1, 0.45, rng)),
    { type: 'whoosh', at: 0, dur: 0.22, from: 1900, to: 500, peak: 0.1 },
  ],
  // The mat is empty: a run up and a warm chord.
  solved: (k, rng) => [
    ...[0, 1, 2, 3, 4, 5].map((s, n) => note(n % 2 ? 'bell' : 'kalimba', k(s, -1), n * 0.09, 0.2, 0.42, rng)),
    note('bell', k(5, -1), 0.6, 0.9, 0.36, rng),
    note('bell', k(2, -1), 0.6, 0.9, 0.24, rng),
    note('marimba', k(0, -1), 0.6, 0.6, 0.36, rng),
  ],
  // Any other button: one soft wooden note, on either of two bars, as in Pocket Forts.
  button: (k, rng) => [
    note(rng() < 0.5 ? 'marimba' : 'kalimba', k([0, 1, 2][Math.floor(rng() * 3)]), 0, 0.1, 0.34, rng),
  ],
  ...SURPRISE_RECIPES,
};

/**
 * How loud each effect is against the others: a factor on the levels of its
 * recipe, set so that it lands on its target in `tools/sound-levels.mjs`. The
 * rewards come first, then what tells something, then the clockwork.
 */
const TRIM = Object.freeze({
  solved: 1.07, chest: 0.94, bump: 1.24, stuck: 0.81, doze: 1.25, snore: 1, undo: 0.68,
  wake: 1.03, button: 0.87, cap: 1.12, wind: 1.95, drive: 0.94,
  ...SURPRISE_TRIM,
});

/** When the toy's own voice comes in, for the effects that carry one. */
const VOICE_AT = Object.freeze({ drive: 0.06, wind: 0.2, bump: 0.1 });

/** A toy calls as it winds up or drives; a bump is only heard twice when it is against the box. */
const speaks = (name, kind) => name in VOICE_AT && (name === 'bump') === (kind === 'jack');

const atLevel = (step, factor) => (step.type === 'note'
  ? { ...step, vel: step.vel * factor }
  : { ...step, peak: step.peak * factor });

/** Whether this effect has a toy's voice in it. */
export const hasVoice = (name, detail = {}) => speaks(name, detail.kind) && VOICE_KINDS.includes(detail.kind);

/** The plan for one effect; empty for a name that does not exist. */
export function effectPlan(name, theme, rng, detail = {}) {
  const recipe = RECIPES[name];
  if (!recipe) return [];
  const k = (index, octave) => keyNote(theme, index, octave);
  const plan = recipe(k, rng, detail).map((step) => atLevel(step, TRIM[name]));
  return speaks(name, detail.kind) ? plan.concat(voicePlan(detail.kind, k, rng, VOICE_AT[name])) : plan;
}

/** Seconds from the start of a plan until its last step has faded. */
export function planLength(plan) {
  return plan.reduce((longest, step) => {
    const length = step.type === 'note' ? soundingLength(step.voice, step.dur) : step.type === 'pop' ? 0.12 : step.dur;
    return Math.max(longest, step.at + length);
  }, 0);
}

/**
 * Schedule a plan on `destination`, starting at `at` on the audio clock.
 * `budget` (a VoiceBudget) keeps a flurry of effects from piling up.
 */
export function playEffect(ctx, destination, plan, at, budget = null) {
  for (const step of plan) {
    const start = at + step.at;
    if (step.type === 'noise') playNoise(ctx, destination, start, step.dur, step);
    else if (step.type === 'whoosh') playWhoosh(ctx, destination, start, step.dur, step);
    else if (step.type === 'pop') playPop(ctx, destination, start, step);
    else if (step.type === 'glide') playGlide(ctx, destination, start, step.dur, { ...step, type: step.wave });
    else if (!budget || budget.acquire(start, start + soundingLength(step.voice, step.dur), true)) {
      playVoice(ctx, step.voice, destination, step.midi ? midiToFrequency(step.midi) : 0, start, step.dur, step.vel, step);
    }
  }
}
