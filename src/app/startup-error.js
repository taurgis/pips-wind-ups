/** @file What a child and an adult see when the game cannot start (pips-engine), with this game's drawing. */

import { showStartupError as show } from 'pips-engine/app/startup-error.js';
import { showNotice } from '../ui/base/notice.js';

/** @param {unknown} error */
export const showStartupError = (error) => show(error, 'Pip’s Wind-Ups', showNotice);
