/**
 * @file The drawings of the game on a screen: Pip's head, the wind-up key and
 * the name. index.html holds them once (`npm run images` writes them there, from
 * tools/brand/art.mjs); this only points at them.
 */

import './brand.css';

const SVG = 'http://www.w3.org/2000/svg';

/** @internal The part of each drawing that is filled, as in tools/brand/art.mjs. */
export const BOXES = { pip: '20 -20 80 134', key: '30 -19 60 49', name: '-4 0 1106 262' };

/** @param {string} box @param {string[]} ids @param {string} className */
function drawing(box, ids, className) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', box);
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.append(...ids.map((id) => {
    const use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', `#${id}`);
    return use;
  }));
  return svg;
}

/** Pip with his key, as on the app icon. */
export const pipEmblem = () => drawing(BOXES.pip, ['wind-key', 'pip-head'], 'brand-emblem');

/** The wind-up key alone. */
export const keyEmblem = () => drawing(BOXES.key, ['wind-key'], 'brand-key');

/** The key and the name side by side, for a heading. The words stay in its text. */
export function wordmark() {
  return [drawing(BOXES.key, ['wind-key'], 'wordmark-key'), drawing(BOXES.name, ['pip-name'], 'wordmark-name')];
}
