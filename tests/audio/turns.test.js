/** Taking turns: Pip waits for the effect that tells something, and no two toys call at once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../../src/audio/index.js';
import { createReader } from 'pips-engine/audio/read-aloud.js';
import { effectPlan } from '../../src/audio/effects.js';
import { planLength } from 'pips-engine/audio/effects.js';
import { THEMES } from '../../src/audio/music/themes.js';
import { mulberry32 } from 'pips-engine/audio/music/theory.js';
import { fakeWindow } from './fake-audio.js';

const LINE = 'Oeps, die blijft slapen. Stapje terug?';

/** Music at 0, so that every new source is an effect or Pip. */
function setup() {
  const win = fakeWindow();
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1 });
  audio.setVolumes({ music: 0 });
  audio.unlock();
  const ctx = win.contexts[0];
  const sources = () => ctx.nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise');
  /** The sources that `action` adds. */
  const added = (action) => {
    const before = sources().length;
    action();
    return sources().slice(before);
  };
  /** Move the audio clock on and let the timers that wait run. */
  const at = (time) => added(() => {
    ctx.currentTime = time;
    win.runTimeouts();
  });
  return { win, audio, ctx, added, at };
}

const lengthOf = (name) => planLength(effectPlan(name, THEMES.menu, mulberry32(1)));

for (const effect of ['snore', 'stuck', 'doze']) {
  test(`Pip starts after ${effect}, whichever comes first in the code`, () => {
    for (const lineFirst of [true, false]) {
      const { audio, added, at } = setup();
      const say = () => audio.pipSay(LINE, 'oops');
      const tell = () => audio.sfx(effect);
      assert.equal(added(() => (lineFirst ? say() : tell())).length === 0, lineFirst, 'the line is held');
      (lineFirst ? tell : say)();
      assert.equal(at(0.06).length, 0, 'the effect is still going');
      assert.equal(at(0.5).length, 0, 'and still going');
      const chirps = at(1.07);
      assert.ok(chirps.length > 0, 'Pip is heard');
      assert.ok(chirps.every((node) => node.startTime >= 1.07));
    }
    assert.ok(lengthOf(effect) <= 1.06, `${effect} ends within a second: ${lengthOf(effect)}`);
  });
}

test('after a long effect Pip waits one second at most', () => {
  const { audio, at } = setup();
  assert.ok(lengthOf('solved') > 1.5);
  audio.pipSay('Hoera!', 'cheer');
  audio.sfx('solved');
  assert.equal(at(0.06).length, 0);
  assert.ok(at(1.07).length > 0);
});

test('without an effect Pip is heard after a moment', () => {
  const { audio, at } = setup();
  audio.pipSay(LINE);
  assert.ok(at(0.06).length > 0);
});

test('the last of two lines wins', () => {
  const one = setup();
  one.audio.pipSay(LINE);
  const line = one.at(0.06).length;
  const { audio, at } = setup();
  audio.pipSay('Hallo daar, kijk eens goed wie er eerst mag!');
  audio.pipSay(LINE);
  assert.equal(at(0.06).length, line);
  assert.equal(at(3).length, 0);
});

test('Step back, a button, a new screen, muting, hiding and reading aloud each drop the waiting line', () => {
  const reader = createReader({ getLocale: () => 'nl', isEnabled: () => true }, {
    synth: { getVoices: () => [{ name: 'Xander', lang: 'nl-NL', localService: true }], speak() {}, cancel() {} },
    Utterance: class {},
    setTimer: () => 1,
    clearTimer() {},
  });
  const drops = {
    undo: (audio) => audio.sfx('undo'),
    button: (audio) => audio.sfx('button', { keep: true }),
    home: (audio) => audio.scene('menu'),
    mute: (audio) => audio.setMuted(true),
    hidden: (audio) => audio.suspend(),
    reading: () => reader.speak('Tik op een speeltje.'),
  };
  for (const [name, drop] of Object.entries(drops)) {
    const { audio, at } = setup();
    audio.sfx('snore');
    audio.pipSay(LINE);
    drop(audio);
    reader.stop();
    audio.setMuted(false);
    audio.resume();
    // Let every timer run, long after the line's turn: nothing may sound any more.
    const later = [...at(2), ...at(5)];
    assert.equal(later.length, 0, name);
  }
});

test('a toy calls when it drives; one that follows within a quarter of a second only rattles', () => {
  const { audio, ctx, added } = setup();
  const drive = (time, kind) => added(() => {
    ctx.currentTime = time;
    audio.sfx('drive', { kind });
  }).length;
  const rattle = drive(1, undefined);
  const robot = drive(2, 'robot');
  assert.ok(robot > rattle);
  assert.equal(drive(2.2, 'mouse'), rattle, 'too soon after the robot');
  assert.ok(drive(2.3, 'mouse') > rattle);
});

test('two toys that land together play their notes one after the other', () => {
  const { audio, added } = setup();
  const first = added(() => audio.sfx('chest', { count: 0, total: 4 }));
  const second = added(() => audio.sfx('chest', { count: 1, total: 4 }));
  const start = (nodes) => Math.min(...nodes.map((node) => node.startTime));
  assert.ok(Math.abs(start(second) - start(first) - 0.07) < 1e-9);
});

test('the win starts a little after the last toy has landed', () => {
  const { audio, added } = setup();
  const chest = added(() => audio.sfx('chest', { count: 3, total: 4 }));
  const solved = added(() => audio.sfx('solved'));
  assert.ok(Math.min(...solved.map((n) => n.startTime)) >= Math.min(...chest.map((n) => n.startTime)) + 0.2 - 1e-9);
});
