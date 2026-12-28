/** The six pieces: calm, in key, different from each other, and the scheduler's timing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { THEMES, themeForScene } from '../../src/audio/music/themes.js';
import { composeBar, harmonyTonic, stepsPerBar, LAYERS } from 'pips-engine/audio/music/composer.js';
import { planPhrase, MADE_STEPS_PER_BAR as STEPS_PER_BAR } from 'pips-engine/audio/music/generate.js';
import { SCALES, mulberry32, makeMotif } from 'pips-engine/audio/music/theory.js';
import { MusicEngine } from 'pips-engine/audio/music/engine.js';
import { generateImpulse } from 'pips-engine/audio/music/reverb.js';
import { createSequencer, advanceSequencer, stepSecondsFor, VoiceBudget } from 'pips-engine/audio/music/sequencer.js';
import { buildGraph, busGains, mergeVolumes } from 'pips-engine/audio/mixer.js';
import { DEFAULT_VOLUMES } from '../../src/shared/settings.js';
import { root } from '../helpers/files.mjs';
import { FakeContext } from 'pips-engine/testing/fake-audio.js';

const ids = Object.keys(THEMES);
const pc = (n) => ((n % 12) + 12) % 12;
const notesOf = (theme, seed, bars) => Array.from({ length: bars }, (_, i) => composeBar(theme, seed, i));

test('a start theme and ten room themes, the new rooms siblings of old ones', () => {
  assert.deepEqual(ids, [
    'menu', 'playroom', 'bathroom', 'kitchen', 'garden', 'attic', 'fairground',
    'pond', 'clockmaker', 'toyshop', 'bedroom',
  ]);
  assert.deepEqual(['menu', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(themeForScene), [
    'menu', 'playroom', 'bathroom', 'kitchen', 'garden', 'attic', 'pond', 'clockmaker', 'toyshop', 'bedroom', 'fairground',
  ]);
  assert.equal(themeForScene(11), 'menu');
  // A sibling keeps the tune of its old room and lets the other instrument start.
  for (const [id, old] of [['pond', 'bathroom'], ['clockmaker', 'playroom'], ['toyshop', 'kitchen'], ['bedroom', 'attic']]) {
    const { band } = THEMES[id].song;
    assert.equal(THEMES[id].song.tune, THEMES[old].song.tune, id);
    assert.equal(band.lead, THEMES[old].song.band.lead2, id);
    assert.equal(band.lead2, THEMES[old].song.band.lead, id);
  }
  assert.equal(new Set(ids.map((id) => `${THEMES[id].tonic}-${THEMES[id].bpm}`)).size, 7);
  assert.deepEqual(ids.filter((id) => !THEMES[id].song), ['garden']);
});

test('every theme is calm and holds the pentatonic notes of the effects', () => {
  for (const theme of Object.values(THEMES)) {
    assert.ok(theme.bpm >= 76 && theme.bpm <= 104, `${theme.id}: ${theme.bpm}`);
    assert.ok(Object.isFrozen(theme));
    const scale = SCALES[theme.harmony];
    assert.ok(SCALES.pentatonic.every((s) => scale.includes(s)), theme.id);
    assert.deepEqual(Object.keys(theme.layers).sort(), [...LAYERS].sort());
  }
});

test('notes stay in key, in range and on the bar, and the same seed gives the same music', () => {
  for (const theme of Object.values(THEMES)) {
    const base = harmonyTonic(theme);
    const inKey = new Set(SCALES[theme.harmony].map((s) => pc(base + s)));
    const bars = notesOf(theme, 11, 24);
    for (const event of bars.flatMap((bar) => bar.byStep.flat())) {
      assert.ok(LAYERS.includes(event.layer));
      assert.ok(event.step >= 0 && event.step < stepsPerBar(theme));
      assert.ok(event.vel > 0 && event.vel <= 1);
      for (const midi of event.tones ?? (event.midi ? [event.midi] : [])) {
        // A written song has a deeper bass (with overtones a phone can play) and higher bells.
        const [low, high] = theme.song ? [33, 96] : [36, 92];
        assert.ok(inKey.has(pc(midi)) && midi >= low && midi <= high, `${theme.id} ${event.layer}: ${midi}`);
      }
    }
    assert.equal(JSON.stringify(notesOf(theme, 11, 8)), JSON.stringify(notesOf(theme, 11, 8)));
    assert.notEqual(JSON.stringify(notesOf(theme, 11, 8)), JSON.stringify(notesOf(theme, 12, 8)));
    if (theme.song) continue; // tests/audio/song.test.js
    const plans = new Set(Array.from({ length: 8 }, (_, i) => JSON.stringify(planPhrase(theme, 5, i))));
    assert.ok(plans.size >= 7, `${theme.id} does not loop`);
  }
});

test('the engine plays every theme quietly: two bars stay far below full scale', () => {
  for (const id of ids) {
    const ctx = new FakeContext({ sampleRate: 11025 });
    const music = ctx.createGain();
    const engine = new MusicEngine(ctx, { music }, { themes: THEMES, seed: 4 });
    engine.setTheme(id);
    const step = stepSecondsFor(THEMES[id].bpm);
    for (let i = 0; i < 2 * STEPS_PER_BAR; i++) engine.onStep(i, 0.1 + i * step);
    const { peak } = ctx.measure(music);
    assert.ok(peak > 0.05 && peak < 0.9, `${id}: ${peak.toFixed(2)}`);
    assert.ok(peak * busGains(DEFAULT_VOLUMES).music * busGains(DEFAULT_VOLUMES).master < 0.3, id);
  }
});

test('a new theme starts at the next bar line', () => {
  const ctx = new FakeContext();
  const engine = new MusicEngine(ctx, { music: ctx.createGain() }, { themes: THEMES, seed: 1 });
  engine.setTheme('menu');
  engine.onStep(0, 0);
  engine.setTheme('attic');
  engine.onStep(1, 0.1);
  assert.equal(engine.themeId, 'menu');
  for (let i = 2; i <= STEPS_PER_BAR; i++) engine.onStep(i, i * 0.1);
  assert.equal(engine.themeId, 'attic');
});

test('the scheduler looks ahead, never bursts after a pause and does nothing when hidden', () => {
  const seq = createSequencer(0.1);
  const times = [];
  const options = { onStep: (_, time) => times.push(time), stepSeconds: () => 0.15 };
  assert.equal(advanceSequencer(seq, 0.1, options), 'scheduled');
  assert.ok(times.every((t) => t >= 0.1 && t < 0.35));
  times.length = 0;
  assert.equal(advanceSequencer(seq, 60, options), 'resynced');
  assert.ok(times.length <= 2 && times[0] > 60);
  assert.equal(advanceSequencer(seq, 61, { ...options, hidden: true }), 'skipped');
  assert.equal(advanceSequencer(seq, 61, { ...options, running: false }), 'skipped');
});

test('voices are capped, the reverb is deterministic and the graph ends in the speakers', () => {
  const budget = new VoiceBudget(2, 1);
  assert.ok(budget.acquire(0, 1) && budget.acquire(0, 1));
  assert.ok(!budget.acquire(0.5, 1));
  assert.ok(budget.acquire(0.5, 1, true));
  assert.ok(budget.acquire(2, 3), 'finished voices are released');
  assert.deepEqual(generateImpulse(4000, 0.2, 3), generateImpulse(4000, 0.2, 3));
  const ctx = new FakeContext({ sampleRate: 8000 });
  buildGraph(ctx);
  assert.equal(ctx.destination.inputs.length, 1);
});

test('volumes are fractions; a bad value keeps the old one; muting silences the master', () => {
  assert.deepEqual(mergeVolumes(DEFAULT_VOLUMES, { master: 2, music: -1, sfx: 'x' }), { master: 1, music: 0, sfx: 0.8 });
  assert.deepEqual(mergeVolumes(DEFAULT_VOLUMES), DEFAULT_VOLUMES);
  assert.equal(busGains(DEFAULT_VOLUMES, true).master, 0);
  assert.equal(busGains({ master: 0, music: 1, sfx: 1 }).master, 0);
  // A cube, as in Pip's Pocket Forts: half a slider is an eighth of the gain.
  assert.equal(busGains({ master: 0.5, music: 1, sfx: 1 }).master, busGains({ master: 1, music: 1, sfx: 1 }).master / 8);
});

test('the sound uses no Math.random() and no recordings', () => {
  for (const dir of ['src/audio', 'src/audio/music']) {
    for (const name of readdirSync(join(root, dir)).filter((file) => file.endsWith('.js'))) {
      const source = readFileSync(join(root, dir, name), 'utf8');
      assert.ok(!/Math\.random|\bfetch\s*\(|decodeAudioData|new Audio\b|\.(mp3|ogg|wav|m4a)\b/.test(source), name);
    }
  }
});

test('motifs are singable: at most one leap', () => {
  for (let seed = 1; seed < 40; seed++) {
    const { offsets } = makeMotif(mulberry32(seed));
    assert.ok(offsets.slice(1).filter((o, i) => Math.abs(o - offsets[i]) >= 3).length <= 1);
  }
});
