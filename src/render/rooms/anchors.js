/**
 * @file Where the floor is and where the chest and Pip stand. The same in every
 * room, so that the camera frames them all alike.
 *
 * On a phone on its side the screen is short and wide: they stand beside the mat
 * there, so that the mat gets the whole height.
 */

export const FLOOR = -0.3;

/** x, and z counted from the lower edge of the mat. */
const SPOTS = { chest: [0.9, 1.3], pip: [-1.3, 1.45] };

/**
 * Beside the mat, x from its side edges. Pip stands high on his side, so that
 * his bubble fits above him and the buttons below; the chest stands low on the
 * other, under the labels. z of Pip from the middle, of the chest from the lower edge.
 */
const BESIDE = { chest: [1.45, -0.75], pip: [1.25, -0.45] };

/**
 * Places for the board and the camera. `chest` and `pip` are on the floor,
 * `mouth` is where a toy drops into the chest.
 *
 * @param {number} cols
 * @param {number} rows
 * @param {-1|0|1} [beside] 0: below the mat. Else beside it, Pip at the right (1)
 *   or the left (-1) and the chest across from him.
 */
export function anchors(cols, rows, beside = 0) {
  const w = cols / 2;
  const h = rows / 2;
  const chest = beside ? [-beside * (w + BESIDE.chest[0]), h + BESIDE.chest[1]] : [SPOTS.chest[0], h + SPOTS.chest[1]];
  const pip = beside ? [beside * (w + BESIDE.pip[0]), BESIDE.pip[1]] : [SPOTS.pip[0], h + SPOTS.pip[1]];
  const places = {
    chest: { x: chest[0], y: FLOOR, z: chest[1] },
    mouth: { x: chest[0], y: FLOOR + 0.55, z: chest[1] },
    pip: { x: pip[0], y: FLOOR, z: pip[1], turn: 0.4 },
  };
  if (!beside) return places;
  return {
    beside,
    chest: places.chest,
    mouth: { ...places.mouth, beside },
    // Beside the mat he faces it, and turns away from it to cheer (`side`).
    pip: { ...places.pip, turn: -beside * 0.55, side: beside },
  };
}
