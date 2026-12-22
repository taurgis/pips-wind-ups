/** Every sound name: how long it lasts, how loud it gets, and that it stays in key. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_CHEST_STEP, SOUND_NAMES, effectPlan, keyNote, planLength, playEffect } from '../../src/audio/effects.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { SCALES, mulberry32 } from '../../src/audio/music/theory.js';
import { harmonyTonic } from '../../src/audio/music/composer.js';
import { SFX_BUS_GAIN, MASTER_GAIN, busGains, volumeGain } from '../../src/audio/mixer.js';
import { DEFAULT_VOLUMES } from '../../src/shared/settings.js';
import { VoiceBudget } from '../../src/audio/music/sequencer.js';
import { FakeContext } from './fake-audio.js';

/**
 * Longest audible time in seconds, and the range of the dry peak on the effects bus. How loud each
 * one sounds in the mix is measured by `tools/sound-levels.mjs`.
 */
const LIMITS = {
  wind: [0.25, 0.28, 0.44],
  drive: [0.5, 0.1, 0.22],
  chest: [0.7, 0.2, 0.5],
  bump: [0.35, 0.27, 0.6],
  wake: [0.8, 0.18, 0.35],
  cap: [0.45, 0.15, 0.26],
  doze: [0.85, 0.12, 0.23],
  stuck: [1.3, 0.12, 0.22],
  undo: [0.65, 0.2, 0.36],
  solved: [1.8, 0.24, 0.46],
  button: [0.4, 0.14, 0.23],
};

const themes = Object.values(THEMES);
const stepsFor = (name) => (name === 'chest' ? [0, 4, 9, MAX_CHEST_STEP] : [0]);

function measure(name, theme, step = 0) {
  const ctx = new FakeContext();
  playEffect(ctx, ctx.destination, effectPlan(name, theme, mulberry32(7), { step }), 0);
  return ctx.measure();
}

test('the sound names are those of the contract, and each has limits here', () => {
  assert.deepEqual([...SOUND_NAMES], ['wind', 'drive', 'chest', 'bump', 'wake', 'cap', 'doze', 'stuck', 'undo', 'solved', 'button']);
  assert.deepEqual(Object.keys(LIMITS).sort(), [...SOUND_NAMES].sort());
});

for (const [name, [seconds, low, high]] of Object.entries(LIMITS)) {
  test(`${name}: at most ${seconds} s, peak between ${low} and ${high}, in every room`, () => {
    for (const theme of themes) {
      for (const step of stepsFor(name)) {
        const heard = measure(name, theme, step);
        assert.ok(heard.seconds > 0.03 && heard.seconds <= seconds, `${theme.id} ${step}: ${heard.seconds.toFixed(2)} s`);
        assert.ok(heard.peak >= low && heard.peak <= high, `${theme.id} ${step}: peak ${heard.peak.toFixed(3)}`);
        assert.ok(planLength(effectPlan(name, theme, mulberry32(7), { step })) <= 2);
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
    assert.ok(out > 0.05 && out < 0.35, `${name}: ${out.toFixed(3)}`);
  }
});

test('every note of every effect is in the key of the music', () => {
  for (const theme of themes) {
    const allowed = new Set(SCALES.pentatonic.map((s) => (harmonyTonic(theme) + s) % 12));
    for (const name of SOUND_NAMES) {
      const plan = effectPlan(name, theme, mulberry32(3), { step: 6 });
      for (const step of plan.filter((s) => s.type === 'note' && s.midi)) {
        assert.ok(allowed.has(step.midi % 12), `${theme.id} ${name}: ${step.midi}`);
      }
    }
  }
});

test('the chest climbs one step of the scale for every toy', () => {
  for (const theme of themes) {
    const tune = Array.from({ length: MAX_CHEST_STEP + 1 }, (_, step) => effectPlan('chest', theme, mulberry32(1), { step })[0].midi);
    tune.slice(1).forEach((midi, i) => assert.ok(midi > tune[i], `${theme.id}: ${tune}`));
    assert.equal(tune[0], keyNote(theme, 0, -1));
    assert.ok(tune.at(-1) <= 108, 'never shrill');
    assert.equal(effectPlan('chest', theme, mulberry32(1), { step: 99 })[0].midi, tune.at(-1));
    assert.equal(effectPlan('chest', theme, mulberry32(1))[0].midi, tune[0]);
  }
});

test('an unknown name makes no sound, and a flurry of effects stays bounded', () => {
  assert.deepEqual(effectPlan('nope', THEMES.menu, mulberry32(1)), []);
  const ctx = new FakeContext();
  const budget = new VoiceBudget(4, 0);
  for (let i = 0; i < 20; i++) playEffect(ctx, ctx.destination, effectPlan('solved', THEMES.menu, mulberry32(i)), 0, budget);
  assert.ok(budget.denied > 0);
});
