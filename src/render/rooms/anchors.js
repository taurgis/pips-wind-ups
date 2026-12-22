/**
 * @file Where the floor is and where the chest and Pip stand. The same in every
 * room, so that the camera frames them all alike.
 */

export const FLOOR = -0.3;

/** x, and z counted from the lower edge of the mat. */
const SPOTS = { chest: [0.9, 1.3], pip: [-1.3, 1.45] };

/**
 * Places for the board and the camera. `chest` and `pip` are on the floor,
 * `mouth` is where a toy drops into the chest, and `bounds` is what the camera
 * keeps in view.
 */
export function anchors(cols, rows) {
  const h = rows / 2;
  return {
    chest: { x: SPOTS.chest[0], y: FLOOR, z: h + SPOTS.chest[1] },
    mouth: { x: SPOTS.chest[0], y: FLOOR + 0.55, z: h + SPOTS.chest[1] },
    pip: { x: SPOTS.pip[0], y: FLOOR, z: h + SPOTS.pip[1], turn: 0.4 },
    bounds: { minX: -cols / 2 - 0.3, maxX: cols / 2 + 0.3, minZ: -h - 0.25, maxZ: h + 1.95, maxY: 0.9 },
  };
}
