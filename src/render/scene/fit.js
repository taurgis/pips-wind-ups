/**
 * @file Places the camera so that the mat, the chest and Pip fit between the
 * buttons, as large as they can be.
 */

import { Vector3 } from 'three';

const ELEVATION = (57 * Math.PI) / 180;
/** A very long lens: tiles at the far end are as large as the near ones. */
const FOV = 6;

/** Places of a room that has no `anchors`. */
export function defaultAnchors(cols, rows) {
  const h = rows / 2;
  return {
    chest: { x: 0.9, y: -0.3, z: h + 1.3 },
    mouth: { x: 0.9, y: 0.25, z: h + 1.3 },
    pip: { x: -1.3, y: -0.3, z: h + 1.45, turn: 0.4 },
  };
}

/**
 * The points that must stay in view.
 * @returns {number[][]}
 */
export function framePoints({ cols, rows }, { chest, pip }) {
  const w = cols / 2;
  const h = rows / 2;
  const points = [];
  for (const side of [-1, 1]) {
    points.push(
      [side * (w + 0.38), 0, -h + 0.5], [side * (w + 0.38), 0, h - 0.5], // chevrons at the sides
      [side * (w - 0.3), 0.6, -h + 0.35], [side * w, 0, -h], // the far row
      // The front of the chest; its very bottom may slip behind the buttons' margin.
      [chest.x + side, chest.y + 0.2, chest.z + 0.52],
    );
  }
  points.push([pip.x, pip.y + 0.2, pip.z + 0.35], [pip.x, pip.y + 1.75, pip.z], [pip.x - 0.65, pip.y + 0.5, pip.z]);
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
