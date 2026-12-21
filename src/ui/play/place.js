/**
 * @file Where the bubble goes: beside Pip, above the buttons. No DOM.
 */

/** From Pip's centre to the bubble: about half of Pip on screen. */
const PIP_HALF = 34;
const EDGE = 8;
/** Above Pip's centre, little enough to stay below the mat. */
const ABOVE = 22;
const NARROWEST = 150;
const WIDEST = 300;

/**
 * The side of Pip with the most room.
 *
 * @param {{ x: number }} pip
 * @param {number} width of the screen
 * @param {'left'|null} [prefer] take this side when it has enough room
 * @returns {{ left: number|null, right: number|null, maxWidth: number } | null}
 *   null when Pip leaves no room: the bubble then sits in the middle, above the buttons
 */
export function bubbleSide(pip, width, prefer = null) {
  const toRight = prefer === 'left' && pip.x - PIP_HALF - EDGE >= NARROWEST ? false : pip.x < width / 2;
  const room = (toRight ? width - pip.x : pip.x) - PIP_HALF - EDGE;
  if (room < NARROWEST) return null;
  const near = (toRight ? pip.x : width - pip.x) + PIP_HALF;
  return { left: toRight ? near : null, right: toRight ? null : near, maxWidth: Math.min(room, WIDEST) };
}

/**
 * @param {{ y: number }} pip
 * @param {number} height of the bubble
 * @param {number} barTop top of the buttons
 */
export function bubbleTop(pip, height, barTop) {
  return Math.max(EDGE, Math.min(pip.y - ABOVE, barTop - height - EDGE));
}
