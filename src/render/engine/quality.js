/**
 * @file The three picture qualities (docs/architecture.md section 4), the first
 * guess for a device, the watch over the frames, and what "auto" does with both:
 * step down when frames are slow, climb at a level load when they stay fast.
 * No DOM and no Three.js, so tests can call it.
 */

import { QUALITY_PRESETS } from '../../shared/settings.js';

/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */

/**
 * `actorInk` is the ink line around toys and Pip, `sceneInk` the one around the room,
 * `fill` the cool light from behind.
 * @type {Readonly<Record<QualityPreset, {
 *   pixelRatio: number, maxPixels: number, shadows: boolean, shadowMapSize: number,
 *   actorInk: boolean, sceneInk: boolean, fill: boolean }>>}
 */
export const QUALITY = Object.freeze({
  high: Object.freeze({ pixelRatio: 2, maxPixels: Infinity, shadows: true, shadowMapSize: 2048, actorInk: true, sceneInk: true, fill: true }),
  balanced: Object.freeze({ pixelRatio: 2, maxPixels: 1_200_000, shadows: true, shadowMapSize: 1024, actorInk: true, sceneInk: false, fill: true }),
  saver: Object.freeze({ pixelRatio: 1, maxPixels: 800_000, shadows: false, shadowMapSize: 512, actorInk: false, sceneInk: false, fill: false }),
});

/**
 * An old iPhone or iPad is not asked for more than this many pixels per CSS
 * pixel: nothing shows that it has the time for them.
 */
const OLD_PIXEL_RATIO = 1.5;

/** @internal One step lower, or the same when there is none. @param {QualityPreset} preset */
export const lower = (preset) => QUALITY_PRESETS[Math.max(0, QUALITY_PRESETS.indexOf(preset) - 1)];

/** One step higher, or the same when there is none. @param {QualityPreset} preset */
const higher = (preset) => QUALITY_PRESETS[Math.min(QUALITY_PRESETS.length - 1, QUALITY_PRESETS.indexOf(preset) + 1)];

/**
 * What the browser tells about the device. `modern` is false where Safari lacks
 * what version 16 added.
 * @typedef {{ userAgent?: string, platform?: string, maxTouchPoints?: number,
 *   cores?: number, memory?: number, maxTextureSize?: number,
 *   screenWidth?: number, screenHeight?: number, modern?: boolean }} Device
 */

/** An iPhone or iPad. iPadOS 13+ calls itself a Mac. */
function isApple({ userAgent = '', platform = '', maxTouchPoints = 0 }) {
  return /iPhone|iPad|iPod/i.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1);
}

/** iOS or iPadOS major version; 0 elsewhere, and where the browser names none. */
function iosMajor(device) {
  if (!isApple(device)) return 0;
  const { userAgent = '' } = device;
  const phone = /iPhone|iPad|iPod/i.test(userAgent);
  const match = (phone && /OS (\d+)[_.]\d/.exec(userAgent)) || /Version\/(\d+)/.exec(userAgent);
  return match ? Number(match[1]) : 0;
}

/**
 * An iPhone or iPad still on iOS 15 or older (no longer updated: iPhone 6s and 7,
 * iPad Air 2), or any screen 320 px wide. An installed web app on an iPad may name
 * no version; what the browser can do then tells.
 * @param {Device} device
 */
export function isOld(device) {
  const ios = iosMajor(device);
  const short = Math.min(device.screenWidth || 0, device.screenHeight || 0);
  if (short > 0 && short <= 320) return true;
  return ios ? ios <= 15 : isApple(device) && device.modern === false;
}

/**
 * Where "auto" starts. Phones and tablets start at Balanced, iOS 15-17 above all:
 * those are the oldest devices still around, and Safari tells little else about them.
 * @param {Device} device
 * @returns {QualityPreset}
 *
 * @internal
 */
export function firstQuality(device) {
  const { cores = 8, memory = 8, maxTextureSize = 16384, maxTouchPoints = 0 } = device;
  const ios = iosMajor(device);
  if (ios && ios <= 17) return 'balanced';
  if (cores <= 2 || memory <= 2) return 'saver';
  if (ios || maxTouchPoints > 1 || cores <= 4 || memory <= 4 || maxTextureSize <= 4096) return 'balanced';
  return 'high';
}

/** Screen pixels drawn per CSS pixel. `old` is `isOld` of the device. */
export function pixelRatioFor(preset, devicePixelRatio, width, height, old = false) {
  const { pixelRatio, maxPixels } = QUALITY[preset];
  const sharpest = old && preset === 'balanced' ? OLD_PIXEL_RATIO : pixelRatio;
  const wanted = Math.min(devicePixelRatio || 1, sharpest);
  const allowed = Math.sqrt(maxPixels / Math.max(1, width * height));
  return Math.max(0.65, Math.min(wanted, allowed));
}

/**
 * Judges windows of three seconds of frames. Two below `slowFps` say: step down.
 * The limit is under 30 on purpose, so an iPad in Low Power Mode keeps its look.
 * `goodRun` windows in a row at `goodFps` or more earn a climb. A quality that was
 * climbed to is on trial: it has to stay at `trialFps`.
 *
 * @internal
 */
export function createFrameWatch({
  slowFps = 26, window = 3, patience = 2, goodFps = 57, goodRun = 4, trialFps = 50,
} = {}) {
  let time = 0;
  let frames = 0;
  let slow = 0;
  let good = 0;
  let limit = slowFps;
  let previous = null;
  let settling = 0; // lively pictures that are not measured

  /** @param {number} dt seconds since the previous frame @returns {boolean} step down now */
  function sample(dt) {
    if (!(dt > 0) || dt > 0.25) return false; // a pause or a hidden page says nothing
    time += dt;
    frames += 1;
    if (time < window) return false;
    const fps = frames / time;
    slow = fps < limit ? slow + 1 : 0;
    good = fps >= goodFps ? good + 1 : 0;
    time = 0;
    frames = 0;
    if (slow < patience) return false;
    slow = 0;
    return true;
  }

  function clear() {
    time = 0;
    frames = 0;
    slow = 0;
    good = 0;
  }

  return {
    sample,
    /**
     * A picture was drawn. Pictures at the resting rate are held back on purpose
     * and say nothing about the device, so only the time between two lively ones
     * counts. Short bursts add up to the three seconds.
     * @param {number} now ms @param {boolean} lively
     * @returns {boolean} step down now
     */
    frame(now, lively) {
      if (lively && settling > 0) {
        settling -= 1;
        previous = null;
        return false;
      }
      const before = previous;
      previous = lively ? now : null;
      return lively && before !== null && sample((now - before) / 1000);
    },
    /** A level loads or programs are built: the next two pictures say nothing. */
    pause() {
      previous = null;
      settling = 2;
    },
    /** True after `goodRun` good windows in a row. */
    get earned() { return good >= goodRun; },
    /** The quality went up: count anew, and hold it to the stricter limit. */
    trial() {
      clear();
      limit = trialFps;
    },
    reset() {
      clear();
      limit = slowFps;
      previous = null;
    },
  };
}

/**
 * The quality of one visit. A chosen quality stays. "Auto" starts at a guess,
 * steps down while playing when frames are slow, and climbs one step at a level
 * load after enough fast frames: never on an old device, and never again once it
 * had to step down.
 * @param {Device} device
 * @param {string} [choice] a preset; anything else is "auto"
 */
export function createAutoQuality(device, choice) {
  const old = isOld(device);
  const ceiling = old ? 'balanced' : 'high';
  const rank = (preset) => QUALITY_PRESETS.indexOf(preset);
  const guess = () => {
    const first = firstQuality(device);
    return rank(first) > rank(ceiling) ? ceiling : first;
  };
  const watch = createFrameWatch();
  let automatic = !QUALITY[choice];
  /** @type {QualityPreset} */
  let preset = automatic ? guess() : /** @type {QualityPreset} */ (choice);
  let fell = false;

  return {
    get preset() { return preset; },
    /** A grown-up's choice, or "auto" again. */
    choose(next) {
      automatic = !QUALITY[next];
      preset = automatic ? guess() : next;
      watch.reset();
    },
    /** A picture was drawn. @returns {boolean} the quality just went down */
    frame(now, lively) {
      if (!watch.frame(now, lively) || !automatic || preset === 'saver') return false;
      preset = lower(preset);
      fell = true;
      watch.reset();
      return true;
    },
    /** A level is about to be shown. @returns {boolean} the quality just went up */
    nextLevel() {
      watch.pause();
      if (!automatic || fell || !watch.earned || rank(preset) >= rank(ceiling)) return false;
      preset = higher(preset);
      watch.trial();
      return true;
    },
    pixelRatio: (devicePixelRatio, width, height) => pixelRatioFor(preset, devicePixelRatio, width, height, old),
  };
}
