/**
 * @file The yellow chevron in front of every toy that can drive. Dark rim, so it
 * also reads without colour. All of them are one instanced mesh.
 */

import {
  BufferAttribute, Color, DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Shape,
  ShapeGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK } from '../toys/palette.js';

const OUTLINE = [[-0.24, -0.07], [0, 0.17], [0.24, -0.07], [0.15, -0.17], [0, -0.02], [-0.15, -0.17]];
const UP = new Vector3(0, 1, 0);

/** One layer of the chevron, flat on the mat, its tip towards +z. */
function layer(scale, y, colour) {
  const geometry = new ShapeGeometry(new Shape(OUTLINE.map(([x, h]) => new Vector2(x * scale, h * scale))));
  geometry.deleteAttribute('uv');
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, y, 0);
  const rgb = new Color(colour);
  const colours = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colours.length; i += 3) rgb.toArray(colours, i);
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry;
}

export function createChevrons(capacity = 16) {
  const rim = layer(1.5, 0, INK);
  const fill = layer(1.08, 0.012, '#ffc53d');
  const geometry = mergeGeometries([rim, fill], false);
  rim.dispose();
  fill.dispose();
  // Drawn over the toys: at the far edge a toy would otherwise hide its own chevron.
  const material = new MeshBasicMaterial({
    vertexColors: true, side: DoubleSide, toneMapped: false, depthTest: false, depthWrite: false,
  });
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.name = 'chevrons';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const at = new Vector3();
  const size = new Vector3(1, 1, 1);
  let list = [];
  let time = 0;

  function place(calm) {
    const push = calm ? 0 : Math.max(0, Math.sin(time * 4)) * 0.07;
    list.forEach(({ x, z, turn: angle }, i) => {
      at.set(x + Math.sin(angle) * push, 0.045, z + Math.cos(angle) * push);
      mesh.setMatrixAt(i, matrix.compose(at, turn.setFromAxisAngle(UP, angle), size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    mesh,
    get list() { return list; },
    /** @param {{ x: number, z: number, turn: number }[]} next */
    set(next) {
      list = next.slice(0, capacity);
      mesh.count = list.length;
      mesh.visible = list.length > 0;
      place(true);
    },
    update(dt, calm) {
      time += dt;
      place(calm);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
