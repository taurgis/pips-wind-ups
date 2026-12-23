/**
 * @file The small picture of each clever moment (docs/fun-plan.md, R1), for a
 * child who cannot read the line. The card after a level and the shelf show the
 * same one, on the yellow of a medal.
 */

import './signs.css';
import { el } from './dom.js';
import { icon } from './icons.js';

/** The drawing of each moment, by its name in core/feats.js. */
const DRAWINGS = {
  own: 'pencil', jack: 'jack', hush: 'music', parade: 'flag', wish: 'hat', plan: 'star', think: 'bulb', again: 'restart',
};

/** @param {string} feat */
export const sign = (feat) => el('span', { class: `sign sign--${feat}` }, [icon(DRAWINGS[feat], 'sign')]);
