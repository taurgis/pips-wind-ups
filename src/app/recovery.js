/** @file Coming back after a lost picture (pips-engine), with this game's drawing above the notice. */

import { watchContext as watch } from 'pips-engine/app/recovery.js';
import { showNotice } from '../ui/base/notice.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ onLost(): void, onRestored(): void }} hooks
 */
export const watchContext = (canvas, hooks) => watch(canvas, { ...hooks, notice: showNotice });
