/**
 * @file Renderer, scene, camera and lights at one of three qualities, from pips-engine
 * (`pips-engine/look/Engine.js`). Here is what is this game's: its colours, where its
 * sun stands, its ink lines. With `fresh` the shade keeps the colour of a figure and
 * its line has its hue.
 */

import { createEngine as engine } from 'pips-engine/look/Engine.js';
import { BOARD } from './lights.js';
import { actorInk, sceneInk } from './materials.js';
import { GRADE } from './tone.js';

export { describeDevice, rest } from 'pips-engine/look/Engine.js';

/**
 * With `pace` a device that cannot keep the pace of its screen draws a steady 30
 * at full sharpness, and only then gets softer (pips-engine `look/steady.js`).
 *
 * @param {HTMLCanvasElement} canvas
 * @param {{ quality?: import('../../contracts.js').QualityPreset }} [options]
 * @returns {import('../../contracts.js').Engine & { nextLevel(): void }}
 */
export function createEngine(canvas, { quality } = {}) {
  return engine(canvas, { quality, pace: 'auto', fresh: true, tone: GRADE, board: BOARD, ink: { actor: actorInk, scene: sceneInk } });
}
