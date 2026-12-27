/** The built instruments: the same everywhere, small enough, and never in the way of a move. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INSTRUMENTS, noteJob, renderNote } from 'pips-engine/audio/music/instruments.js';
import { createBank, notesFor, INSTRUMENT_OF, isHard } from 'pips-engine/audio/music/bank.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { composeBar } from 'pips-engine/audio/music/composer.js';
import { MusicEngine } from 'pips-engine/audio/music/engine.js';
import { stepSecondsFor } from 'pips-engine/audio/music/sequencer.js';
import { createAudio } from '../../src/audio/index.js';
import { FakeContext, fakeWindow } from './fake-audio.js';

const MB = 1e6;
const rms = (data, from, length) => Math.sqrt(data.subarray(from, from + length).reduce((sum, v) => sum + v * v, 0) / length);

test('each instrument gives the same short note every time, at full level and without a click at the end', () => {
  for (const [name, spec] of Object.entries(INSTRUMENTS)) {
    const note = renderNote(name, 72);
    assert.deepEqual(note.data, renderNote(name, 72).data, name);
    assert.ok(note.data.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.0001), name);
    assert.ok(note.data.some((v) => Math.abs(v) > 0.99), name);
    assert.ok(note.data.length <= Math.ceil(spec.seconds * spec.rate) + 1, name);
    if (!note.loop) assert.ok(Math.abs(note.data.at(-1)) < 0.001, `${name} ends quietly`);
  }
});

test('a harder hit is brighter, and a note is built in small steps', () => {
  const brightness = (data) => data.reduce((sum, v, i) => sum + (i ? (v - data[i - 1]) ** 2 : 0), 0) / data.reduce((sum, v) => sum + v * v, 0);
  for (const name of ['kalimba', 'marimba', 'clarinet']) {
    assert.ok(brightness(renderNote(name, 72, true).data) > brightness(renderNote(name, 72, false).data), name);
  }
  const job = noteJob('kalimba', 72, true);
  let steps = 1;
  while (!job.step()) steps++;
  assert.ok(steps > 5, `${steps}`);
});

test('a repeating buffer has no seam, and a blown tone held for 3 s does not die away', () => {
  for (const name of ['flute', 'clarinet', 'organ', 'pad']) {
    for (const midi of [57, 72]) {
      const { data, loop, sampleRate } = renderNote(name, midi);
      const [from, to] = loop.map((seconds) => Math.round(seconds * sampleRate));
      let usual = 0;
      for (let i = from + 1; i < to; i++) usual = Math.max(usual, Math.abs(data[i] - data[i - 1]));
      assert.ok(Math.abs(data[from] - data[to - 1]) <= usual * 1.05, `${name} ${midi}: jump at the seam`);
      // Played for 3 s: the attack once, then the loop.
      const played = Float32Array.from({ length: 3 * sampleRate }, (_, i) => data[i < to ? i : from + ((i - from) % (to - from))]);
      if (name === 'pad') continue; // its voices beat on purpose
      const window = sampleRate / 2;
      const levels = [1, 2, 3, 4, 5].map((n) => rms(played, n * window, window));
      assert.ok(Math.min(...levels) > Math.max(...levels) / 2, `${name} ${midi}: ${levels.map((l) => l.toFixed(3))}`);
    }
  }
});

const stubContext = () => ({
  createBuffer(channels, length, sampleRate) {
    const data = new Float32Array(length);
    return { length, sampleRate, getChannelData: () => data };
  },
});

test('the notes of every theme take less than 6 MB, and changing theme drops what is not needed', () => {
  const bank = createBank(stubContext());
  for (const theme of Object.values(THEMES)) {
    bank.use(theme);
    assert.ok(bank.pending, theme.id);
    bank.buildAll();
    assert.ok(bank.bytes() > MB && bank.bytes() < 6 * MB, `${theme.id}: ${(bank.bytes() / MB).toFixed(2)} MB`);
    const alone = createBank(stubContext());
    alone.use(theme);
    alone.buildAll();
    assert.equal(bank.bytes(), alone.bytes(), `${theme.id} keeps only its own notes`);
  }
});

test('one call builds at most one note, and an instrument is used only when it is complete', () => {
  const ctx = new FakeContext();
  const bank = createBank(ctx, { now: () => 0 });
  bank.use(THEMES.playroom);
  const lead = INSTRUMENT_OF[THEMES.playroom.song.band.lead];
  const count = [...notesFor(THEMES.playroom).values()].filter((n) => n.group === `${lead}:hard`).length;
  for (let built = 1; built <= count; built++) {
    assert.equal(bank.get(lead, 72, true), null);
    bank.work();
    assert.equal(ctx.buffersMade, built);
  }
  assert.ok(bank.get(lead, 72, true));
});

test('every note the composer writes has a built note at most two semitones away', () => {
  for (const theme of Object.values(THEMES)) {
    const bank = createBank(stubContext());
    bank.use(theme);
    bank.buildAll();
    for (const seed of [1, 2, 3]) {
      for (let bar = 0; bar < 160; bar++) {
        for (const event of composeBar(theme, seed, bar).byStep.flat()) {
          // The run at the end of a phrase keeps the live marimba where the theme has no other.
          if (event.layer === 'fill') continue;
          const instrument = INSTRUMENT_OF[event.voice];
          for (const midi of event.tones ?? [event.midi || 60]) {
            const note = bank.get(instrument, midi, isHard(instrument, event.layer));
            assert.ok(note, `${theme.id} ${event.layer} ${midi}`);
            assert.ok(Math.abs(12 * Math.log2(note.rate)) <= 2.001, `${theme.id} ${event.layer} ${midi}: ${note.rate}`);
          }
        }
      }
    }
  }
});

test('the engine plays the live voice until a note is built, then the built one', () => {
  const ctx = new FakeContext({ sampleRate: 11025 });
  const engine = new MusicEngine(ctx, { music: ctx.createGain() }, { themes: THEMES, seed: 4 });
  engine.setTheme('menu');
  const step = stepSecondsFor(THEMES.menu.bpm);
  const made = (kind) => ctx.nodes.filter((node) => node.kind === kind).length;
  for (let i = 0; i < 32; i++) engine.onStep(i, 0.1 + i * step);
  assert.ok(made('osc') > 0);
  assert.equal(made('noise'), 0, 'no buffer is played yet');
  engine.prepare();
  const live = made('osc');
  for (let i = 32; i < 64; i++) engine.onStep(i, 0.1 + i * step);
  assert.equal(made('osc'), live, 'no oscillator is needed any more');
  assert.ok(made('noise') > 0 && made('panner') > 0);
  assert.ok(made('panner') <= 24, 'the seats are made once, not per note');
  const { peak } = ctx.measure();
  assert.ok(Number.isFinite(peak));
});

test('no note is built while something on screen moves', () => {
  const win = fakeWindow();
  const clock = { ms: 0 };
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1, now: () => clock.ms });
  audio.unlock();
  const ctx = win.contexts[0];
  const tick = () => { for (const timer of win.intervals) timer.fn(); };
  const after = (ms, count = 1) => {
    for (let i = 0; i < count; i++) {
      clock.ms += ms;
      ctx.currentTime += ms / 1000;
      tick();
    }
    return ctx.buffersMade;
  };
  const before = after(100, 3); // the first tap opens a level: still moving
  assert.ok(after(2000) > before, 'still again: the notes are built');
  audio.sfx('wind');
  audio.sfx('drive'); // its noise buffer is made here, by the effect itself
  const driving = ctx.buffersMade;
  assert.equal(after(100, 15), driving, 'a drive');
  audio.sfx('chest', { step: 0 });
  assert.equal(after(100, 19), driving, 'and the landing');
  assert.ok(after(100, 3) > driving, 'then it goes on');
});

test('no note is built while the music is off', () => {
  const win = fakeWindow();
  const clock = { ms: 0 };
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1, now: () => clock.ms });
  audio.setVolumes({ music: 0 });
  audio.unlock();
  const made = win.contexts[0].buffersMade;
  clock.ms = 5000;
  for (const timer of win.intervals) timer.fn();
  assert.equal(win.contexts[0].buffersMade, made);
});

test('the room is made after the first tap, a bit at a time, while nothing moves', () => {
  const win = fakeWindow();
  const clock = { ms: 0 };
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1, now: () => clock.ms });
  audio.unlock();
  const room = win.contexts[0].nodes.find((node) => node.kind === 'convolver');
  const beat = (ms) => {
    clock.ms += ms;
    win.contexts[0].currentTime += ms / 1000;
    for (const timer of win.intervals) timer.fn();
  };
  beat(100);
  assert.ok(!room.buffer, 'the tap makes no room');
  let beats = 0;
  for (; !room.buffer && beats < 100; beats++) beat(2100);
  assert.ok(beats > 2, 'in several bits');
  assert.equal(room.buffer.getChannelData(1).length, Math.floor(win.contexts[0].sampleRate * 1.5));
});
