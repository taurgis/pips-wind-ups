/**
 * @file Where the card stands: low, ending above Pip and the chest, so that the
 * child sees him cheer. When both do not fit, Pip wins: the card goes up as far
 * as the screen lets it.
 */

/** Pip's ears above the point that stands for him, as a part of his distance to the chest. */
const HEAD = 0.42;
const EDGE = 8;

/**
 * @param {HTMLElement} card already on the page
 * @param {import('../../contracts.js').Point} pip
 * @param {import('../../contracts.js').Point} chest
 * @returns {number} where the top of the card goes, in pixels of the screen
 */
export function cardTop(card, pip, chest) {
  const head = Math.min(pip.y - Math.abs(chest.x - pip.x) * HEAD, chest.y);
  return Math.max(EDGE, Math.round(head - EDGE - card.offsetHeight));
}
