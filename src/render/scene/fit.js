/**
 * @file Places the camera so that the mat, the chest and Pip fit between the
 * buttons, as large as they can be.
 */

import { Vector3 } from 'three';
import { lengthOf } from '../../core/toys.js';

const ELEVATION = (57 * Math.PI) / 180;
/** A very long lens: tiles at the far end are as large as the near ones. */
const FOV = 6;

/** Places of a room that has no `anchors`. */
export function defaultAnchors(cols, rows) {
  const h = rows / 2;
  return {
    chest: { x: 0.9, y: -0.3, z: h + 1.3 },
    mouth: { x: 0.9, y: 0.25, z: h + 1.3 },
    beside: 0,
    pip: { x: -1.3, y: -0.3, z: h + 1.45, turn: 0.4 },
  };
}

/** Room above the far row for the heads that stand there. */
const HEAD = 0.95;
/**
 * How far past the far edge the frame reaches for the chevron of a toy that
 * drives away there, by the width of the screen. A narrow phone has no room to
 * spare: the tiles stay large enough to tap and the tip may touch a button.
 */
const beyond = (width) => {
  if (width < 360) return 0.3;
  return width < 700 ? 0.45 : 0.55;
};
/** How high up the front of the chest and Pip must be in view: the rest may slip behind the buttons' margin. */
const FOOT = 0.45;

/**
 * The points that must stay in view.
 * @param {{ cols: number, rows: number, toys?: import('../../contracts.js').ToyDef[], own?: boolean }} level
 * @param {{ chest: { x: number, y: number, z: number }, pip: { x: number, y: number, z: number }, beside?: -1|0|1 }} anchors
 * @param {number} [width] of the screen, in CSS pixels
 * @returns {number[][]}
 */
export function framePoints({ cols, rows, toys = [], own = false }, { chest, pip, beside = 0 }, width = 375) {
  const w = cols / 2;
  const h = rows / 2;
  const points = [];
  for (const side of [-1, 1]) {
    points.push(
      [side * (w + 0.38), 0, -h + 0.5], [side * (w + 0.38), 0, h - 0.5], // chevrons at the sides
      [side * (w - 0.3), HEAD, -h + 0.35], [side * w, 0, -h], // the far row and the heads on it
    );
    // Beside the mat the chest and Pip may stand where the buttons' columns are,
    // and the mat takes the height: its lower edge must stay whole.
    if (beside) points.push([side * (w + 0.25), -0.3, h + 0.35]);
    else points.push([chest.x + side, chest.y + FOOT, chest.z + 0.52]); // the front of the chest
  }
  // Only a toy that is awake can have a chevron. `at` is its rear cell. A mat that
  // is being made keeps room for one, so that the tiles stay where the finger knows them.
  if (own || toys.some(({ kind, at, dir, sleep }) => !sleep && dir === 'U' && at[1] === lengthOf(kind) - 1)) points.push([0, 0, -h - beyond(width)]);
  if (!beside) points.push([pip.x, pip.y + FOOT, pip.z + 0.35], [pip.x, pip.y + 1.75, pip.z], [pip.x - 0.65, pip.y + 0.5, pip.z]);
  return points;
}

/**
 * @param {import('../../contracts.js').Engine} engine
 * @param {number[][]} points
 * @param {import('../../contracts.js').Insets} insets
 */
export function fitCamera(engine, points, insets) {
  const { camera, width, height } = engine;
  const free = {
    width: Math.max(1, width - insets.left - insets.right),
    height: Math.max(1, height - insets.top - insets.bottom),
  };
  const point = new Vector3();
  camera.clearViewOffset();
  camera.fov = FOV;
  camera.aspect = width / height;

  /** Where the points land on the screen from this far, in pixels. */
  const project = (distance) => {
    camera.position.set(0, Math.sin(ELEVATION) * distance, Math.cos(ELEVATION) * distance);
    camera.lookAt(0, 0, 0);
    camera.near = Math.max(0.5, distance - 30);
    camera.far = distance + 60;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    for (const [x, y, z] of points) {
      point.set(x, y, z).project(camera);
      const sx = ((point.x + 1) / 2) * width;
      const sy = ((1 - point.y) / 2) * height;
      box.minX = Math.min(box.minX, sx);
      box.maxX = Math.max(box.maxX, sx);
      box.minY = Math.min(box.minY, sy);
      box.maxY = Math.max(box.maxY, sy);
    }
    return box;
  };

  let near = 10;
  let far = 600;
  for (let i = 0; i < 30; i++) {
    const middle = (near + far) / 2;
    const box = project(middle);
    if (box.maxX - box.minX <= free.width && box.maxY - box.minY <= free.height) far = middle;
    else near = middle;
  }
  const box = project(far);
  // Centre what was framed in the free area.
  camera.setViewOffset(
    width, height,
    (box.minX + box.maxX) / 2 - (insets.left + free.width / 2),
    (box.minY + box.maxY) / 2 - (insets.top + free.height / 2),
    width, height,
  );
  camera.updateMatrixWorld();
}
