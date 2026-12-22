/**
 * @file What the shelf and the toys from before are built of: a place with its
 * plank, a toy in it that winds up on a tap, and where the second canvas has to
 * draw each toy. The planks are part of the page; only the toys are 3D.
 */

import { el } from '../base/dom.js';

/**
 * @returns {{
 *   spot(entry: Omit<import('../../contracts.js').ShelfSpot, 'box'>, stand: HTMLElement): void,
 *   places(within: HTMLElement): () => import('../../contracts.js').ShelfSpot[],
 *   clear(): void
 * }}
 */
export function createSpots() {
  let spots = [];
  return {
    /** `stand` is where this toy, or Pip, stands. */
    spot(entry, stand) {
      spots.push({ entry, stand });
    },
    /** Asked again after every resize, so it measures then. `within` is what the canvas covers. */
    places: (within) => () => {
      const base = within.getBoundingClientRect();
      return spots.map(({ entry, stand }) => {
        const box = stand.getBoundingClientRect();
        return { ...entry, box: { x: box.left - base.left, y: box.top - base.top, width: box.width, height: box.height } };
      });
    },
    clear() {
      spots = [];
    },
  };
}

/** An empty stretch of plank, in the colour behind the toy that stands on it. */
export function createStand(tone) {
  const stand = el('span', { class: 'home-stand' });
  if (tone) stand.style.setProperty('--tone', tone);
  return stand;
}

/**
 * One place: the toy, its plank, and below that what `under` holds. With
 * `onClick` it is a button.
 *
 * @param {Object} deps
 * @param {ReturnType<typeof createSpots>} deps.spots
 * @param {import('../../contracts.js').ShelfToy | null} deps.toy
 * @param {string} [deps.tone] for a place without a toy
 * @param {string} [deps.label]
 * @param {(node: HTMLElement) => void} [deps.onClick]
 * @param {Node} [deps.under]
 */
export function createPlace({ spots, toy, tone, label, onClick, under }) {
  const stand = createStand(toy?.tone ?? tone);
  const children = [stand, el('span', { class: 'home-wood' })];
  if (under) children.push(el('span', { class: 'home-under' }, [under]));
  if (toy) spots.spot({ key: toy.key, kind: toy.kind, color: toy.color, finish: toy.finish }, stand);
  if (!toy || !onClick) return el('div', { class: 'home-place' }, children);
  const node = el('button', { class: 'home-place home-place--toy', 'data-key': `toy-${toy.key}`, 'aria-label': label }, children);
  node.addEventListener('click', () => onClick(node));
  return node;
}
