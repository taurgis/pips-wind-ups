/**
 * @file STUB for package B1: place the camera so that the mat fits between the buttons.
 */

import { Vector3 } from 'three';

const ELEVATION = (55 * Math.PI) / 180;

/**
 * @param {import('../../contracts.js').Engine} engine
 * @param {{ cols: number, rows: number }} level
 * @param {import('../../contracts.js').Insets} insets
 */
export function fitCamera(engine, level, insets) {
  const { camera, width, height } = engine;
  const free = {
    width: Math.max(1, width - insets.left - insets.right),
    height: Math.max(1, height - insets.top - insets.bottom),
  };
  const corner = new Vector3();
  const halfX = level.cols / 2 + 0.15;
  const halfZ = level.rows / 2 + 0.15;
  camera.clearViewOffset();

  const fits = (distance) => {
    camera.position.set(0, Math.sin(ELEVATION) * distance, Math.cos(ELEVATION) * distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    return [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([sx, sz]) => {
      corner.set(sx * halfX, 0, sz * halfZ).project(camera);
      return Math.abs(corner.x) * width <= free.width && Math.abs(corner.y) * height <= free.height;
    });
  };
  let near = 1;
  let far = 90;
  for (let i = 0; i < 24; i++) {
    const middle = (near + far) / 2;
    if (fits(middle)) far = middle;
    else near = middle;
  }
  fits(far);
  // Centre the mat in the free area instead of in the whole screen.
  camera.setViewOffset(width, height, (insets.right - insets.left) / 2, (insets.bottom - insets.top) / 2, width, height);
  camera.updateMatrixWorld();
}
