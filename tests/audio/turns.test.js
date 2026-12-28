/** Taking turns: Pip waits for the effect that tells something, and no two toys call at once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { planLength } from 'pips-engine/audio/effects.js';
import { mulberry32 } from 'pips-engine/audio/music/theory.js';
import { turnRules, turnsSetup } from 'pips-engine/testing/sound-rules.js';
import { createAudio } from '../../src/audio/index.js';
import { effectPlan } from '../../src/audio/effects.js';
import { THEMES } from '../../src/audio/music/themes.js';

const LINE = 'Oeps, die blijft slapen. Stapje terug?';

// Who Pip waits for, and how long, is this game's own rule: below.
turnRules({
  createAudio, after: 'snore', quiet: ['tick'],
  lines: { short: LINE, long: 'Hallo daar, kijk eens goed wie er eerst mag!', read: 'Tik op een speeltje.' },
});

const setup = () => turnsSetup(createAudio);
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
