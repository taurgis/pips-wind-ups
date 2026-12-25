/**
 * @file Where the card stands: low, ending above Pip and the chest, so that the
 * child sees him cheer. It goes up no further than the top bar, so that the way
 * home stays free. Where that would put it over him, it is drawn smaller first
 * (`play-card--tight`); when even that does not fit, it lies over his ears.
 */

/** Pip's ears at the top of his leap, above the point that stands for him, as a part of his distance
 *  to the chest. */
const HEAD = 0.64;
const EDGE = 8;

/**
 * @param {HTMLElement} card already on the page
 * @param {import('../../contracts.js').Point} pip
 * @param {import('../../contracts.js').Point} chest
 * @param {number} [ceiling] the lowest edge of what the card may not cover above it
 * @returns {number} where the top of the card goes, in pixels of the screen
 */
export function cardTop(card, pip, chest, ceiling = 0) {
  const head = Math.min(pip.y - Math.abs(chest.x - pip.x) * HEAD, chest.y);
  const wanted = () => Math.round(head - EDGE - card.offsetHeight);
  const highest = Math.max(EDGE, ceiling);
  card.classList.remove('play-card--tight');
  if (wanted() < highest) card.classList.add('play-card--tight');
  return Math.max(highest, wanted());
}

/** From Pip's middle, in tiles: what he takes beside the mat when he cheers. */
const PIP_ROOM = 0.95;
/** From the labels at the other side. */
const FROM_LABELS = 6;
const WIDEST = 480;

/**
 * On a phone on its side Pip cheers beside the mat: the card keeps between him
 * and the labels across from him.
 *
 * @param {{ x: number }} pip
 * @param {number} width of the screen
 * @param {number} tile one tile of the mat, in pixels
 * @param {{ left: number, right: number }[]} labels where the labels at the top stand
 * @returns {{ left: number, right: number, maxWidth: number }} how far it keeps from both sides
 */
export function cardBetween(pip, width, tile, labels) {
  const room = tile * PIP_ROOM;
  const atRight = pip.x > width / 2;
  const left = atRight ? Math.max(...labels.map((label) => label.right)) + FROM_LABELS : pip.x + room;
  const right = atRight ? width - pip.x + room : width - Math.min(...labels.map((label) => label.left)) + FROM_LABELS;
  return { left, right, maxWidth: Math.min(WIDEST, width - left - right) };
}
