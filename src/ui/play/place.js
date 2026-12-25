/**
 * @file Where the bubble goes: beside Pip, above the buttons. No DOM.
 */

/** From Pip's centre to the bubble: clear of his nose when he reaches forward in a bow. */
const PIP_HALF = 60;
/** Where that leaves no room on a phone on its side, it comes this close. */
const PIP_CLOSE = 38;
const EDGE = 8;
/** Above Pip's centre, little enough to stay below the mat. */
const ABOVE = 22;
const NARROWEST = 150;
/** From the chest's centre to its far side, on a phone on its side. */
const CHEST_HALF = 56;
const WIDEST = 300;

/**
 * The side of Pip with the most room.
 *
 * @param {{ x: number }} pip
 * @param {number} width of the screen
 * @param {'left'|null} [prefer] take this side when it has enough room
 * @param {number} [half] from Pip's centre to the bubble, larger where Pip is larger
 * @param {{ from: number, to: number } | null} [free] what the button column leaves, on a phone on its side
 * @returns {{ left: number|null, right: number|null, maxWidth: number } | null}
 *   null when Pip leaves no room: the bubble then sits in the middle, above the buttons
 */
export function bubbleSide(pip, width, prefer = null, half = PIP_HALF, free = null) {
  const { from, to } = free ?? { from: 0, to: width };
  const least = free ? PIP_CLOSE : half;
  const roomAt = (toRight, gap) => (toRight ? to - pip.x : pip.x - from) - gap - EDGE;
  const fits = (toRight) => roomAt(toRight, least) >= NARROWEST;
  const toRight = prefer === 'left' && fits(false) ? false : pip.x < width / 2;
  if (!fits(toRight)) return null;
  const gap = roomAt(toRight, half) >= NARROWEST ? half : least;
  const near = (toRight ? pip.x : width - pip.x) + gap;
  const widest = half > PIP_HALF ? WIDEST * 1.4 : WIDEST;
  return { left: toRight ? near : null, right: toRight ? null : near, maxWidth: Math.min(roomAt(toRight, gap), widest) };
}

/**
 * Beyond the chest, at its right: for buttons at the left of a phone on its side,
 * where Pip has no room at his left and his right is where the chest is.
 *
 * @param {{ x: number }} chest
 * @param {number} width of the screen
 * @returns {{ left: number, right: null, maxWidth: number } | null} null when there is no room
 */
export function pastChest(chest, width) {
  const left = chest.x + CHEST_HALF;
  const room = width - left - EDGE;
  return room < NARROWEST ? null : { left, right: null, maxWidth: Math.min(room, WIDEST) };
}

/**
 * @param {{ y: number }} pip
 * @param {number} height of the bubble
 * @param {number} barTop top of the buttons
 */
export function bubbleTop(pip, height, barTop) {
  return Math.max(EDGE, Math.min(pip.y - ABOVE, barTop - height - EDGE));
}
