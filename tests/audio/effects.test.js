/** Every sound name: how long it lasts, how loud it gets, and that it stays in key. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOUND_NAMES, effectPlan, hasVoice, tuneNote } from '../../src/audio/effects.js';
import { planLength, playEffect } from 'pips-engine/audio/effects.js';
import { keyNote } from 'pips-engine/audio/steps.js';
import { VOICE_KINDS, voicePlan } from '../../src/audio/toy-voices.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { SCALES, mulberry32 } from 'pips-engine/audio/music/theory.js';
import { harmonyTonic } from 'pips-engine/audio/music/composer.js';
import { SFX_BUS_GAIN, MASTER_GAIN, busGains, volumeGain } from 'pips-engine/audio/mixer.js';
import { DEFAULT_VOLUMES } from '../../src/shared/settings.js';
import { VoiceBudget } from 'pips-engine/audio/music/sequencer.js';
import { FakeContext } from 'pips-engine/testing/fake-audio.js';

/**
 * Longest audible time in seconds, and the range of the dry peak on the effects bus. How loud each
 * one sounds in the mix is measured by `tools/sound-levels.mjs`.
 */
const LIMITS = {
  wind: [0.25, 0.28, 0.44],
  drive: [0.5, 0.1, 0.22],
  chest: [1.0, 0.2, 0.5],
  bump: [0.35, 0.27, 0.7],
  wake: [0.8, 0.18, 0.35],
  cap: [0.45, 0.15, 0.26],
  doze: [1.0, 0.08, 0.23],
  snore: [1.0, 0.08, 0.23],
  stuck: [1.1, 0.12, 0.26],
  undo: [0.65, 0.2, 0.36],
  solved: [1.8, 0.24, 0.46],
  tick: [0.25, 0.01, 0.2],
  button: [0.4, 0.14, 0.23],
  // The things of a tidied room: under half a second, all of them.
  quack: [0.5, 0.2, 0.31],
  squeak: [0.5, 0.12, 0.2],
  boing: [0.5, 0.11, 0.2],
  flutter: [0.5, 0.16, 0.27],
  tune: [0.5, 0.09, 0.15],
  ding: [0.5, 0.08, 0.14],
  click: [0.5, 0.2, 0.32],
  knock: [0.5, 0.21, 0.34],
  blub: [0.5, 0.13, 0.23],
  rustle: [0.5, 0.14, 0.24],
};

const themes = Object.values(THEMES);
/** The chest of a level of eight, from the first toy to the last. */
const stepsFor = (name) => (name === 'chest' ? [0, 3, 5, 7] : [0]);
const detailFor = (name, count) => (name === 'chest' ? { count, total: 8 } : {});

function measure(name, theme, detail = {}) {
  const ctx = new FakeContext();
  playEffect(ctx, ctx.destination, effectPlan(name, theme, mulberry32(7), detail), 0);
  return ctx.measure();
}

test('the sound names are those of the contract, and each has limits here', () => {
  assert.deepEqual([...SOUND_NAMES], [
    'wind', 'drive', 'chest', 'bump', 'wake', 'cap', 'doze', 'snore', 'stuck', 'undo', 'solved', 'tick', 'button',
    'quack', 'squeak', 'boing', 'flutter', 'tune', 'ding', 'click', 'knock', 'blub', 'rustle',
  ]);
  assert.deepEqual(Object.keys(LIMITS).sort(), [...SOUND_NAMES].sort());
});

for (const [name, [seconds, low, high]] of Object.entries(LIMITS)) {
  test(`${name}: at most ${seconds} s, peak between ${low} and ${high}, in every room`, () => {
    for (const theme of themes) {
      for (const step of stepsFor(name)) {
        const detail = detailFor(name, step);
        const heard = measure(name, theme, detail);
        assert.ok(heard.seconds > 0.03 && heard.seconds <= seconds, `${theme.id} ${step}: ${heard.seconds.toFixed(2)} s`);
        assert.ok(heard.peak >= low && heard.peak <= high, `${theme.id} ${step}: peak ${heard.peak.toFixed(3)}`);
        assert.ok(planLength(effectPlan(name, theme, mulberry32(7), detail)) <= 2);
      }
    }
  });
}

test('at the default volumes no effect comes near clipping, and none is lost', () => {
  const gain = busGains(DEFAULT_VOLUMES);
  assert.equal(gain.sfx, SFX_BUS_GAIN * volumeGain(0.8));
  assert.equal(gain.master, MASTER_GAIN);
  for (const name of SOUND_NAMES) {
    const out = measure(name, THEMES.playroom).peak * gain.sfx * gain.master;
    // The tick under a finger is meant to be barely there: it says "felt", and nothing else.
    assert.ok(out > (name === 'tick' ? 0.02 : 0.05) && out < 0.35, `${name}: ${out.toFixed(3)}`);
  }
});

test('every note of every effect is in the key of the music', () => {
  for (const theme of themes) {
    const allowed = new Set(SCALES.pentatonic.map((s) => (harmonyTonic(theme) + s) % 12));
    for (const name of SOUND_NAMES) {
      const plan = effectPlan(name, theme, mulberry32(3), { count: 1, total: 6 });
      for (const step of plan.filter((s) => s.type === 'note' && s.midi)) {
        assert.ok(allowed.has(step.midi % 12), `${theme.id} ${name}: ${step.midi}`);
      }
    }
  }
});

test('the chest counts down to the octave: the last toy of a level of any size lands there', () => {
  for (const theme of themes) {
    for (let total = 1; total <= 16; total++) {
      const tune = Array.from({ length: total }, (_, count) => effectPlan('chest', theme, mulberry32(1), { count, total }));
      for (const [marimba, bell] of tune) assert.equal(bell.midi, marimba.midi + 12, 'the bell is an octave up, so the two never cancel');
      const notes = tune.map(([marimba]) => marimba.midi);
      assert.equal(notes.at(-1), keyNote(theme, 5, -1), `${theme.id} ${total}: ${notes}`);
      assert.ok(Math.max(...notes) === notes.at(-1), `${theme.id} ${total}: nothing above the octave`);
      assert.ok(Math.min(...notes) >= keyNote(theme, 0, -1), `${theme.id} ${total}: nothing below the tune`);
    }
    const eight = Array.from({ length: 8 }, (_, count) => tuneNote(count, 8));
    assert.deepEqual(eight, [2, 3, 2, 3, 4, 3, 4, 5]);
  }
});

const TOYS = ['robot', 'mouse', 'train', 'duck', 'teapot', 'ladybird', 'horse', 'frog', 'clock', 'music'];
/** Longest voice in seconds; the train's second toot rings on a little. */
const VOICE_S = 0.75;

test('every kind of toy, and the box, has a short voice of its own, in every room', () => {
  assert.deepEqual([...VOICE_KINDS].sort(), [...TOYS, 'jack'].sort());
  for (const theme of themes) {
    const k = (index, octave) => keyNote(theme, index, octave);
    const shapes = new Set();
    const allowed = new Set(SCALES.pentatonic.map((s) => (harmonyTonic(theme) + s) % 12));
    for (const kind of VOICE_KINDS) {
      const plan = voicePlan(kind, k, mulberry32(5));
      shapes.add(JSON.stringify(plan.map((step) => [step.type, step.at, step.dur])));
      const ctx = new FakeContext();
      playEffect(ctx, ctx.destination, plan, 0);
      const heard = ctx.measure();
      assert.ok(heard.seconds >= 0.19 && heard.seconds <= VOICE_S, `${theme.id} ${kind}: ${heard.seconds.toFixed(2)} s`);
      assert.ok(heard.peak > 0.03 && heard.peak < 0.65, `${theme.id} ${kind}: peak ${heard.peak.toFixed(3)}`);
      for (const step of plan.filter((s) => s.midi)) assert.ok(allowed.has(step.midi % 12), `${theme.id} ${kind}`);
    }
    assert.equal(shapes.size, VOICE_KINDS.length, 'no two sound alike');
  }
});

test('a toy calls as it drives or winds up, and only the box calls on a bump', () => {
  const length = (name, kind) => effectPlan(name, THEMES.playroom, mulberry32(1), { kind }).length;
  for (const kind of TOYS) {
    assert.ok(length('drive', kind) > length('drive'), kind);
    assert.ok(length('wind', kind) > length('wind'), kind);
    assert.equal(length('bump', kind), length('bump'), kind);
    assert.equal(length('chest', kind), length('chest'), kind);
    assert.ok(hasVoice('drive', { kind }));
  }
  assert.ok(length('bump', 'jack') > length('bump'));
  assert.equal(length('drive', 'jack'), length('drive'));
  assert.equal(length('drive', 'nothing'), length('drive'));
  assert.ok(!hasVoice('drive') && !hasVoice('snore', { kind: 'robot' }));
});

test('a voice is pitched a little differently every time', () => {
  const rng = mulberry32(9);
  const k = (index, octave) => keyNote(THEMES.playroom, index, octave);
  assert.notEqual(voicePlan('mouse', k, rng)[0].from, voicePlan('mouse', k, rng)[0].from);
});

test('an unknown name makes no sound, and a flurry of effects stays bounded', () => {
  assert.deepEqual(effectPlan('nope', THEMES.menu, mulberry32(1)), []);
  const ctx = new FakeContext();
  const budget = new VoiceBudget(4, 0);
  for (let i = 0; i < 20; i++) playEffect(ctx, ctx.destination, effectPlan('solved', THEMES.menu, mulberry32(i)), 0, budget);
  assert.ok(budget.denied > 0);
});
