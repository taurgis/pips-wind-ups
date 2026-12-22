/** A context that sleeps, wakes late or comes back stuck: nothing piles up, and the sound returns. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../../src/audio/index.js';
import { speechBus } from '../../src/audio/speech-bus.js';
import { fakeWindow } from './fake-audio.js';

const settle = () => new Promise((done) => setImmediate(done));

/** Music at 0, so that every new source is an effect or Pip. */
function setup({ state = 'running', music = 0 } = {}) {
  const win = fakeWindow({ state });
  const clock = { ms: 0 };
  const audio = createAudio({ window: win, document: { hidden: false }, seed: 1, now: () => clock.ms });
  audio.setVolumes({ music });
  audio.unlock();
  const ctx = win.contexts[0];
  const calls = [];
  for (const name of ['suspend', 'resume']) {
    const original = ctx[name].bind(ctx);
    ctx[name] = () => {
      calls.push(name);
      return original();
    };
  }
  return {
    win,
    audio,
    ctx,
    calls,
    clock,
    sources: () => ctx.nodes.filter((node) => node.kind === 'osc' || node.kind === 'noise').length,
    tick: () => { for (const timer of win.intervals) timer.fn(); },
    /** The tap that iOS accepts. */
    async tap() {
      ctx.allowResume = true;
      win.fire('pointerup');
      await settle();
    },
  };
}

test('no effect is planned while the context sleeps, so none sounds late', async () => {
  const { audio, sources, tick, tap } = setup({ state: 'suspended' });
  for (const name of ['wind', 'drive', 'chest', 'bump', 'doze', 'stuck', 'solved']) audio.sfx(name);
  tick();
  assert.equal(sources(), 0);
  await tap();
  tick();
  assert.equal(sources(), 0, 'nothing was waiting');
  audio.sfx('solved');
  assert.ok(sources() > 0);
});

test('a line Pip says while the context wakes plays once, and only the last one', async () => {
  const one = setup();
  one.audio.pipSay('Kijk goed wie eerst gaat.');
  const line = one.sources();

  const { audio, sources, tick, tap, clock } = setup({ state: 'suspended' });
  audio.pipSay('Hallo!');
  audio.pipSay('Kijk goed wie eerst gaat.');
  assert.equal(sources(), 0);
  clock.ms = 900;
  await tap();
  assert.equal(sources(), line);
  tick();
  tick();
  assert.equal(sources(), line, 'not again');
});

test('a line that waited more than a second is dropped', async () => {
  const { audio, sources, tick, tap, clock } = setup({ state: 'suspended' });
  audio.pipSay('Hallo daar!');
  clock.ms = 1001;
  await tap();
  tick();
  assert.equal(sources(), 0);
});

test('muting, hiding and reading aloud each drop the waiting line', async () => {
  const drops = {
    mute: (audio) => { audio.setMuted(true); audio.setMuted(false); },
    hide: (audio) => { audio.suspend(); audio.resume(); },
    read: () => { speechBus.set(true); speechBus.set(false); },
  };
  for (const [name, drop] of Object.entries(drops)) {
    const { audio, sources, tick, tap } = setup({ state: 'suspended' });
    audio.pipSay('Hallo daar!');
    drop(audio);
    await tap();
    tick();
    assert.equal(sources(), 0, name);
  }
});

test('a running clock that stands still gets one suspend and resume, then at most one every 5 s', async () => {
  const { ctx, calls, clock, tick } = setup();
  const at = async (ms) => {
    clock.ms = ms;
    tick();
    await settle();
  };
  await at(999);
  assert.deepEqual(calls, []);
  await at(1000);
  assert.deepEqual(calls, ['suspend', 'resume']);
  assert.equal(ctx.state, 'running');
  for (let ms = 1050; ms < 6000; ms += 50) await at(ms);
  assert.equal(calls.length, 2);
  await at(6000);
  assert.deepEqual(calls, ['suspend', 'resume', 'suspend', 'resume']);
});

test('a clock that moves, or a game that is hidden or muted, is left alone', async () => {
  const { audio, ctx, calls, clock, tick } = setup();
  for (let ms = 50; ms <= 3000; ms += 50) {
    clock.ms = ms;
    ctx.currentTime = ms / 1000;
    tick();
  }
  assert.deepEqual(calls, []);
  audio.suspend();
  calls.length = 0;
  clock.ms = 60000;
  tick();
  await settle();
  assert.deepEqual(calls, []);
  audio.resume();
  tick();
  await settle();
  assert.deepEqual(calls, ['resume'], 'time away is not a stuck clock');
});

test('music at volume 0 is not composed, and comes back when turned up', () => {
  const { audio, sources, tick } = setup();
  tick();
  assert.equal(sources(), 0);
  audio.setVolumes({ music: 1 });
  tick();
  assert.ok(sources() > 0);
});
