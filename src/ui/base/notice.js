/** @file A full-screen message with a Reload button (pips-engine), with this game's drawing above the words. */

import './register.js';
import { showNotice as notice } from 'pips-engine/ui/base/notice.js';
import { pipEmblem } from './brand.js';

/**
 * @param {string} key message key
 * @param {{ detail?: string, closable?: boolean }} [more] as pips-engine takes it
 * @returns {HTMLElement} the notice; remove it to take it away
 */
export const showNotice = (key, more) => notice(key, { ...more, emblem: pipEmblem });
