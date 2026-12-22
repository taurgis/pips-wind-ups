/**
 * @file The three picture qualities (docs/architecture.md section 4), the first
 * guess for a device, and the watch that steps down when frames are slow.
 * No DOM and no Three.js, so tests can call it.
 */

import { QUALITY_PRESETS } from '../../shared/settings.js';

/** @typedef {import('../../contracts.js').QualityPreset} QualityPreset */

/**
 * `actorInk` is the ink line around toys and Pip, `sceneInk` the one around the room.
 * @type {Readonly<Record<QualityPreset, {
 *   pixelRatio: number, maxPixels: number, shadows: boolean, shadowMapSize: number,
 *   actorInk: boolean, sceneInk: boolean }>>}
 */
export const QUALITY = Object.freeze({
  high: Object.freeze({ pixelRatio: 2, maxPixels: Infinity, shadows: true, shadowMapSize: 2048, actorInk: true, sceneInk: true }),
  balanced: Object.freeze({ pixelRatio: 1.5, maxPixels: 1_200_000, shadows: true, shadowMapSize: 1024, actorInk: true, sceneInk: false }),
  saver: Object.freeze({ pixelRatio: 1, maxPixels: 800_000, shadows: false, shadowMapSize: 512, actorInk: false, sceneInk: false }),
});

/** One step lower, or the same when there is none. @param {QualityPreset} preset */
export const lower = (preset) => QUALITY_PRESETS[Math.max(0, QUALITY_PRESETS.indexOf(preset) - 1)];

/** iOS or iPadOS major version, 0 otherwise. iPadOS 13+ calls itself a Mac. */
function iosMajor({ userAgent = '', platform = '', maxTouchPoints = 0 }) {
  const phone = /iPhone|iPad|iPod/i.test(userAgent);
  if (!phone && !(platform === 'MacIntel' && maxTouchPoints > 1)) return 0;
  const match = (phone && /OS (\d+)[_.]\d/.exec(userAgent)) || /Version\/(\d+)/.exec(userAgent);
  return match ? Number(match[1]) : 0;
}

/**
 * Where "auto" starts. Phones and tablets start at Balanced, iOS 15-17 above all:
 * those are the oldest devices still around, and Safari tells little else about them.
 * @param {{ userAgent?: string, platform?: string, maxTouchPoints?: number,
 *           cores?: number, memory?: number, maxTextureSize?: number }} device
 * @returns {QualityPreset}
 */
export function firstQuality(device) {
  const { cores = 8, memory = 8, maxTextureSize = 16384, maxTouchPoints = 0 } = device;
  const ios = iosMajor(device);
  if (ios && ios <= 17) return 'balanced';
  if (cores <= 2 || memory <= 2) return 'saver';
  if (ios || maxTouchPoints > 1 || cores <= 4 || memory <= 4 || maxTextureSize <= 4096) return 'balanced';
  return 'high';
}

/** Screen pixels drawn per CSS pixel. */
export function pixelRatioFor(preset, devicePixelRatio, width, height) {
  const { pixelRatio, maxPixels } = QUALITY[preset];
  const wanted = Math.min(devicePixelRatio || 1, pixelRatio);
  const allowed = Math.sqrt(maxPixels / Math.max(1, width * height));
  return Math.max(0.65, Math.min(wanted, allowed));
}

/**
 * Says when to step down: two windows of three seconds below `slowFps`.
 * The limit is under 30 on purpose, so an iPad in Low Power Mode keeps its look.
 */
export function createFrameWatch({ slowFps = 26, window = 3, patience = 2 } = {}) {
  let time = 0;
  let frames = 0;
  let slow = 0;
  let previous = null;

  /** @param {number} dt seconds since the previous frame @returns {boolean} step down now */
  function sample(dt) {
    if (!(dt > 0) || dt > 0.25) return false; // a pause or a hidden page says nothing
    time += dt;
    frames += 1;
    if (time < window) return false;
    slow = frames / time < slowFps ? slow + 1 : 0;
    time = 0;
    frames = 0;
    if (slow < patience) return false;
    slow = 0;
    return true;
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
      const before = previous;
      previous = lively ? now : null;
      return lively && before !== null && sample((now - before) / 1000);
    },
    reset() {
      time = 0;
      frames = 0;
      slow = 0;
      previous = null;
    },
  };
}
