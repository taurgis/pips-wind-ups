/**
 * @file Everything you hear (package A4): music, effects and Pip's voice, all
 * made by code. It owns the AudioContext.
 *
 * - Nothing is created before the first tap (`unlock`), and nothing while muted.
 * - Muted, hidden or suspended: the context sleeps and no sound is scheduled.
 * - `main.js` calls `unlock` on `pointerdown`, which iOS does not accept for a
 *   finger. So while the context is not running, a finished tap or a key press
 *   wakes it here.
 */

import { THEMES, themeForScene } from './music/themes.js';
import { MusicEngine } from './music/engine.js';
import { createSequencer, advanceSequencer, VoiceBudget, SCHEDULER_INTERVAL_MS, LOOKAHEAD_S } from './music/sequencer.js';
import { hashSeed, mulberry32 } from './music/theory.js';
import { SOUND_NAMES, effectPlan, playEffect } from './effects.js';
import { PipVoiceGate, playPipPlan } from './pip-voice.js';
import { DEFAULT_VOLUMES } from '../shared/settings.js';
import { buildGraph, busGains, mergeVolumes, DUCK_UNDER_SPEECH } from './mixer.js';
import { speechBus } from './speech-bus.js';

const SFX_VOICE_CAP = 12;
const SAME_SOUND_GAP_S = 0.05; // two friends drive at once: one rattle, not two
const SLEEP_AFTER_MUTE_MS = 100;
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];
/** How far the music steps back under an effect, and for how long. */
const DIPS = Object.freeze({ stuck: [0.55, 0.9], solved: [0.4, 1.4], chest: [0.75, 0.3] });

/**
 * @param {{ window?: any, document?: any, seed?: number }} [env] injectable for tests
 * @returns {import('../contracts.js').Audio}
 */
export function createAudio(env = {}) {
  const win = env.window ?? (typeof window !== 'undefined' ? window : null);
  const doc = env.document ?? (typeof document !== 'undefined' ? document : null);
  const seed = env.seed ?? (Date.now() >>> 0);

  let ctx = null;
  let graph = null;
  let engine = null;
  let timer = null;
  let sleepTimer = null;
  let unlocked = false;
  let muted = false;
  let suspended = false;
  let speaking = false;
  let volumes = { ...DEFAULT_VOLUMES };
  let scene = 'menu';

  const sequencer = createSequencer(0);
  const budget = new VoiceBudget(SFX_VOICE_CAP, 2);
  const pip = new PipVoiceGate();
  const rng = mulberry32(hashSeed(seed, 'sfx'));
  const lastPlayed = new Map();

  const audible = () => !muted && !suspended && !doc?.hidden;
  const theme = () => THEMES[engine?.themeId ?? themeForScene(scene)];

  function tick() {
    if (!ctx) return;
    advanceSequencer(sequencer, ctx.currentTime, {
      onStep: (step, time) => engine.onStep(step, time),
      stepSeconds: () => engine.stepSeconds(),
      lookahead: LOOKAHEAD_S,
      running: ctx.state === 'running',
      hidden: !audible(),
    });
  }

  function stopMusic() {
    if (timer !== null) win.clearInterval(timer);
    timer = null;
    sequencer.nextTime = 0; // start fresh later, without catching up
  }

  function clearSleep() {
    if (sleepTimer !== null) win.clearTimeout(sleepTimer);
    sleepTimer = null;
  }

  function sleep() {
    clearSleep();
    if (ctx && ctx.state !== 'closed') ctx.suspend?.()?.catch?.(() => {});
  }

  function applyGains(immediate = false) {
    if (!ctx) return;
    const gains = busGains(volumes, muted);
    const targets = [
      [graph.master.gain, gains.master],
      [graph.music.gain, gains.music * (speaking ? DUCK_UNDER_SPEECH : 1)],
      [graph.sfx.gain, gains.sfx],
    ];
    for (const [param, value] of targets) {
      if (immediate) param.value = value;
      else param.setTargetAtTime(value, ctx.currentTime, 0.05);
    }
    graph.musicFilter.frequency.setTargetAtTime(speaking ? 800 : theme().brightness, ctx.currentTime, 0.12);
  }

  /** Bring the context up to date with what the player should hear now. */
  function update() {
    if (!unlocked || !audible()) return;
    clearSleep();
    if (!ctx && !create()) return;
    if (ctx.state !== 'running') {
      ctx.resume?.()?.then(() => {
        if (ctx && audible()) sequencer.nextTime = 0;
      })?.catch?.(() => {});
    }
    if (timer === null) {
      timer = win.setInterval(tick, SCHEDULER_INTERVAL_MS);
      tick();
    }
  }

  function create() {
    const Context = win?.AudioContext || win?.webkitAudioContext;
    if (!Context) return false;
    try {
      ctx = new Context();
    } catch {
      return false;
    }
    graph = buildGraph(ctx);
    engine = new MusicEngine(ctx, graph, { seed });
    engine.setTheme(themeForScene(scene));
    applyGains(true);
    for (const type of GESTURES) win.addEventListener?.(type, onGesture, true);
    return true;
  }

  function onGesture() {
    if (ctx && ctx.state !== 'running') update();
  }

  function dip([depth, hold]) {
    const gain = graph.duck.gain;
    const now = ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(depth, now, 0.02);
    gain.setTargetAtTime(1, now + hold, 0.22);
  }

  speechBus.onChange((next) => {
    speaking = next;
    applyGains();
  });

  return {
    unlock() {
      unlocked = true;
      update();
    },
    setMuted(next) {
      muted = Boolean(next);
      applyGains();
      if (!muted) return update();
      stopMusic();
      clearSleep();
      // A moment for the fade, so muting does not click.
      if (ctx) sleepTimer = win.setTimeout(sleep, SLEEP_AFTER_MUTE_MS);
    },
    setVolumes(next) {
      volumes = mergeVolumes(volumes, next);
      applyGains();
    },
    /** The music changes at the next bar line, with a crossfade. */
    scene(name) {
      scene = name;
      engine?.setTheme(themeForScene(name));
      applyGains();
    },
    sfx(name, detail = {}) {
      if (!ctx || !audible() || !SOUND_NAMES.includes(name)) return;
      const now = ctx.currentTime;
      const key = name === 'chest' ? `chest-${detail.step ?? 0}` : name;
      if (now - (lastPlayed.get(key) ?? -1) < SAME_SOUND_GAP_S) return;
      lastPlayed.set(key, now);
      playEffect(ctx, graph.sfx, effectPlan(name, theme(), rng, detail), now + 0.005, budget);
      if (DIPS[name]) dip(DIPS[name]);
    },
    /** Pip's chirps for a line. Silent while the device voice reads. */
    pipSay(text, mood = 'talk') {
      if (!ctx || !audible() || speaking || ctx.state !== 'running') return;
      const plan = pip.request(text, mood, ctx.currentTime);
      if (!plan) return;
      playPipPlan(ctx, graph.sfx, plan, ctx.currentTime + 0.02);
      dip([0.75, plan.duration]);
    },
    suspend() {
      suspended = true;
      stopMusic();
      speechBus.stop();
      sleep();
    },
    resume() {
      suspended = false;
      update();
    },
  };
}
