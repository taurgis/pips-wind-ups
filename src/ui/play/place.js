/**
 * @file Where the bubble goes: beside Pip, above the buttons. No DOM.
 */

/** From Pip's centre to the bubble: about half of Pip on screen. */
const PIP_HALF = 38;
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
 * @param {number} [half] from Pip's centre to the bubble, larger where Pip is larger
 * @returns {{ left: number|null, right: number|null, maxWidth: number } | null}
 *   null when Pip leaves no room: the bubble then sits in the middle, above the buttons
 */
export function bubbleSide(pip, width, prefer = null, half = PIP_HALF) {
  const toRight = prefer === 'left' && pip.x - half - EDGE >= NARROWEST ? false : pip.x < width / 2;
  const room = (toRight ? width - pip.x : pip.x) - half - EDGE;
  if (room < NARROWEST) return null;
  const near = (toRight ? pip.x : width - pip.x) + half;
  return { left: toRight ? near : null, right: toRight ? null : near, maxWidth: Math.min(room, half > PIP_HALF ? WIDEST * 1.4 : WIDEST) };
}

/**
 * @param {{ y: number }} pip
 * @param {number} height of the bubble
 * @param {number} barTop top of the buttons
 */
export function bubbleTop(pip, height, barTop) {
  return Math.max(EDGE, Math.min(pip.y - ABOVE, barTop - height - EDGE));
}
