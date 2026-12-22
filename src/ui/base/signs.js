/**
 * @file The small picture of each clever moment (docs/fun-plan.md, R1), for a
 * child who cannot read the line: what was done, and a tick. The card after a
 * level and the shelf show the same one.
 */

import './signs.css';
import { el } from './dom.js';
import { icon } from './icons.js';

/** The drawing of each moment, by its name in core/feats.js. */
const DRAWINGS = {
  own: 'mat', jack: 'jack', hush: 'music', parade: 'flag', wish: 'hat', plan: 'dots3', think: 'dots2', again: 'undo',
};

/** @param {string} feat */
export const sign = (feat) => el('span', { class: `sign sign--${feat}` }, [icon(DRAWINGS[feat], 'sign'), icon('check', 'sign')]);
