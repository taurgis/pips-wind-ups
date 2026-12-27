/**
 * @file The cards over the start screen: today's play time is up, and the question
 * after a crash (pips-engine), with this game's words.
 */

import './prompts.css';
import '../base/dialog.js';
import '../base/gate.js';
import { registerMessages } from '../../i18n/index.js';
import { createPrompts as shared } from 'pips-engine/ui/prompts/index.js';
import messages from './messages.js';

registerMessages('prompts', messages);

/**
 * @param {Parameters<typeof shared>[0]} callbacks
 * @returns {ReturnType<typeof shared>}
 */
export const createPrompts = (callbacks) => shared(callbacks && { ...callbacks, privacyPage: () => './privacy.html' });
