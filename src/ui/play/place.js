/**
 * @file Where the bubble goes: beside Pip, above the buttons. No DOM.
 */

/** From Pip's centre to the bubble: clear of his nose when he reaches forward in a bow. */
const PIP_HALF = 60;
const EDGE = 8;
/** Above Pip's centre, little enough to stay below the mat. */
const ABOVE = 22;
const NARROWEST = 150;
const WIDEST = 300;
/** On a phone on its side, in tiles: from Pip's middle to over his ears, */
const HEAD = 0.8;
/** and from the middle of the last tile to clear of the mat's edge. */
const MAT_EDGE = 0.8;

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
  const roomAt = (toRight) => (toRight ? width - pip.x : pip.x) - half - EDGE;
  const fits = (toRight) => roomAt(toRight) >= NARROWEST;
  const toRight = prefer === 'left' && fits(false) ? false : pip.x < width / 2;
  if (!fits(toRight)) return null;
  const near = (toRight ? pip.x : width - pip.x) + half;
  const widest = half > PIP_HALF ? WIDEST * 1.4 : WIDEST;
  return { left: toRight ? near : null, right: toRight ? null : near, maxWidth: Math.min(roomAt(toRight), widest) };
}

/**
 * On a phone on its side Pip stands beside the mat with nothing above him: what
 * he says goes there, between the mat and the edge of the screen.
 *
 * @param {{ x: number, y: number }} pip
 * @param {number} width of the screen
 * @param {{ x: number }[]} tiles the middles of the first two and the last tile of a row of the mat
 * @returns {{ left: number|null, right: number|null, maxWidth: number, bottom: number }}
 *   `bottom`: where the lowest of what he says ends
 */
export function bubbleOver(pip, width, [first, second, last]) {
  const tile = Math.abs(second.x - first.x);
  const toRight = pip.x > width / 2;
  // From the screen's edge on Pip's side to the mat.
  const edge = toRight ? width - (last.x + tile * MAT_EDGE) : first.x - tile * MAT_EDGE;
  return {
    left: toRight ? width - edge : null,
    right: toRight ? null : width - edge,
    maxWidth: Math.min(edge - EDGE, WIDEST),
    bottom: pip.y - tile * HEAD,
  };
}

/**
 * @param {{ y: number }} pip
 * @param {number} height of the bubble
 * @param {number} barTop top of the buttons
 */
export function bubbleTop(pip, height, barTop) {
  return Math.max(EDGE, Math.min(pip.y - ABOVE, barTop - height - EDGE));
}
