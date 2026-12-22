/**
 * @file Everything you hear (package A4): music, effects and Pip's voice, all
 * made by code. It owns the AudioContext.
 *
 * - Nothing is created before the first tap (`unlock`), and nothing while muted.
 * - Muted, hidden or suspended: the context sleeps and no sound is scheduled.
 * - While the context is not running, effects are dropped: planned on a clock
 *   that stands still, they would all sound together when it wakes. One line of
 *   Pip is kept for a moment instead, and one effect that answers a tap
 *   (`keep`), since that tap is often what wakes it.
 * - `main.js` calls `unlock` on `pointerdown`, which iOS does not accept for a
 *   finger. So while the context is not running, a finished tap or a key press
 *   wakes it here.
 * - iOS can come back from another app saying "running" while the clock stands
 *   still (WebKit 263627). Suspending and resuming wakes it.
 */

import { THEMES, themeForScene } from './music/themes.js';
import { MusicEngine } from './music/engine.js';
import { createSequencer, advanceSequencer, VoiceBudget, SCHEDULER_INTERVAL_MS, LOOKAHEAD_S } from './music/sequencer.js';
import { hashSeed, mulberry32 } from './music/theory.js';
import { SOUND_NAMES, effectPlan, planLength, playEffect } from './effects.js';
import { PipVoiceGate, playPipPlan } from './pip-voice.js';
import { DEFAULT_VOLUMES } from '../shared/settings.js';
import { buildGraph, busGains, mergeVolumes, DUCK_UNDER_SPEECH, MUSIC_CUTOFF_HZ, SPEECH_CUTOFF_HZ } from './mixer.js';
import { speechBus } from './speech-bus.js';

const SFX_VOICE_CAP = 12;
/** Notes of the music are built only this long after the last sign of movement. */
const STILL_AFTER_MS = 2000;
const SAME_SOUND_GAP_S = 0.05; // two friends drive at once: one rattle, not two
const SLEEP_AFTER_MUTE_MS = 100;
/** How long a line of Pip, or the answer to a tap, is worth keeping while the context wakes. */
const WAIT_MS = 1000;
/** A kept effect starts this much later, so that the mix has faded in again. */
const WAKE_LEAD_S = 0.12;
/** After a silence this long the music starts its tune again instead of going on. */
const PAUSE_MS = 2000;
/** A running clock that has not moved for this long is stuck; after a try, wait before the next. */
const STALL_MS = 1000;
const STALL_RETRY_MS = 5000;
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];
/** How far the music steps back under an effect, and for how long. */
const DIPS = Object.freeze({ stuck: [0.55, 0.9], solved: [0.4, 1.4], chest: [0.75, 0.3] });

/**
 * @param {{ window?: any, document?: any, seed?: number, now?: () => number }} [env] injectable for
 *   tests; `now` is a clock in milliseconds that runs while the audio clock does not
 * @returns {import('../contracts.js').Audio}
 */
export function createAudio(env = {}) {
  const win = env.window ?? (typeof window !== 'undefined' ? window : null);
  const doc = env.document ?? (typeof document !== 'undefined' ? document : null);
  const seed = env.seed ?? (Date.now() >>> 0);
  const now = env.now ?? (() => win?.performance?.now() ?? Date.now());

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
  let waitingLine = null;
  let waitingSound = null;
  /** When the music last got a step, by the clock that also runs while audio does not. */
  let playedAt = null;
  /** Until when something on screen may still be moving. */
  let movingUntil = 0;
  /** The audio clock as last seen, when it last moved, and when it was last shaken. */
  let clockTime = 0;
  let clockMovedAt = 0;
  let shakenAt = -Infinity;

  const sequencer = createSequencer(0);
  const budget = new VoiceBudget(SFX_VOICE_CAP, 2);
  const pip = new PipVoiceGate();
  const rng = mulberry32(hashSeed(seed, 'sfx'));
  const lastPlayed = new Map();

  const audible = () => !muted && !suspended && !doc?.hidden;
  const theme = () => THEMES[engine?.themeId ?? themeForScene(scene)];
  const moving = () => { movingUntil = now() + STILL_AFTER_MS; };

  /** Wake the context. On iOS only a call from a gesture is sure to work. */
  function wake() {
    ctx.resume?.()?.then(() => {
      if (!ctx || !audible()) return;
      sequencer.nextTime = 0;
      playWaiting();
    })?.catch?.(() => {});
  }

  function watchClock() {
    const time = now();
    if (ctx.state !== 'running' || !audible() || ctx.currentTime !== clockTime) {
      clockTime = ctx.currentTime;
      clockMovedAt = time;
      return;
    }
    if (time - clockMovedAt < STALL_MS || time - shakenAt < STALL_RETRY_MS) return;
    shakenAt = time;
    ctx.suspend?.()?.then(() => {
      if (ctx && audible()) wake();
    })?.catch?.(() => {});
  }

  /** Pip's line, `after` seconds from now. */
  function say(text, mood, after = 0) {
    const at = ctx.currentTime + after;
    const plan = pip.request(text, mood, at);
    if (!plan) return;
    playPipPlan(ctx, graph.sfx, plan, at + 0.02);
    dip([0.75, after + plan.duration]);
  }

  /** One effect, and after it Pip's line if it has one (`detail.then`). */
  function play(name, detail, lead = 0.005) {
    const at = ctx.currentTime;
    const key = name === 'chest' ? `chest-${detail.step ?? 0}` : name;
    if (at - (lastPlayed.get(key) ?? -1) < SAME_SOUND_GAP_S) return;
    lastPlayed.set(key, at);
    const plan = effectPlan(name, theme(), rng, detail);
    playEffect(ctx, graph.sfx, plan, at + lead, budget);
    if (DIPS[name]) dip(DIPS[name]);
    if (detail.then && !speaking) say(detail.then.text, detail.then.mood ?? 'talk', lead + planLength(plan));
  }

  /** What came while the context slept, once, and only if it is still fresh. */
  function playWaiting() {
    if (ctx.state !== 'running') return;
    const sound = waitingSound;
    const line = waitingLine;
    waitingSound = null;
    waitingLine = null;
    const fresh = (kept) => kept && now() <= kept.until && audible();
    if (fresh(sound)) play(sound.name, sound.detail, WAKE_LEAD_S);
    if (fresh(line) && !speaking) say(line.text, line.mood);
  }

  const forget = () => {
    waitingSound = null;
    waitingLine = null;
  };

  function tick() {
    if (!ctx) return;
    watchClock();
    playWaiting();
    if (playedAt !== null && now() - playedAt > PAUSE_MS) engine.restart();
    advanceSequencer(sequencer, ctx.currentTime, {
      onStep: (step, time) => {
        playedAt = now();
        engine.onStep(step, time);
      },
      stepSeconds: () => engine.stepSeconds(),
      lookahead: LOOKAHEAD_S,
      running: ctx.state === 'running',
      hidden: !audible(),
      // Music nobody can hear is not composed either.
      muted: !(volumes.master > 0 && volumes.music > 0),
    });
  }

  /** The timer's own turn: the music, then, while nothing moves, a bit of a note. */
  function beat() {
    tick();
    if (ctx && ctx.state === 'running' && now() >= movingUntil && volumes.master > 0 && volumes.music > 0) engine.build();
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
    graph.musicFilter.frequency.setTargetAtTime(speaking ? SPEECH_CUTOFF_HZ : MUSIC_CUTOFF_HZ, ctx.currentTime, 0.12);
  }

  /** Bring the context up to date with what the player should hear now. */
  function update() {
    if (!unlocked || !audible()) return;
    clearSleep();
    if (!ctx && !create()) return;
    if (ctx.state !== 'running') wake();
    if (timer === null) {
      clockMovedAt = now();
      timer = win.setInterval(beat, SCHEDULER_INTERVAL_MS);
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
    engine = new MusicEngine(ctx, graph, { seed, now });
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
    if (speaking) waitingLine = null;
    applyGains();
  });

  return {
    unlock() {
      if (!unlocked) moving(); // the first tap opens a level
      unlocked = true;
      update();
    },
    setMuted(next) {
      muted = Boolean(next);
      applyGains();
      if (!muted) return update();
      // Off means off: also for a line the device voice is reading.
      speechBus.stop();
      forget();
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
      moving(); // a screen or a level comes in
      engine?.setTheme(themeForScene(name));
      applyGains();
    },
    sfx(name, detail = {}) {
      moving(); // every drive, bump and wake says so
      if (!ctx || !audible() || !SOUND_NAMES.includes(name)) return;
      if (ctx.state !== 'running') {
        if (detail.keep) waitingSound = { name, detail, until: now() + WAIT_MS };
        return;
      }
      play(name, detail);
    },
    /** Pip's chirps for a line. Silent while the device voice reads. */
    pipSay(text, mood = 'talk') {
      if (!ctx || !audible() || speaking) return;
      if (ctx.state !== 'running') {
        waitingLine = { text, mood, until: now() + WAIT_MS };
        return;
      }
      waitingLine = null;
      say(text, mood);
    },
    suspend() {
      suspended = true;
      forget();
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
