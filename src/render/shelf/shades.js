/**
 * @file The soft shade under Pip and under each toy of the start screen. Dark in
 * the middle and gone at its rim, so that it shows on a pale floor and on the
 * dark red, green and blue rugs alike. One shape and one material for all, kept
 * as long as the canvas: a new material would mean a new program.
 */

import { BufferAttribute, CircleGeometry, Mesh, MeshBasicMaterial } from 'three';

const SEGMENTS = 24;
/** How much of the floor's light the middle of a shade takes away. */
const DARK = 0.46;

function softDisc() {
  const geometry = new CircleGeometry(1, SEGMENTS).rotateX(-Math.PI / 2);
  const count = geometry.attributes.position.count;
  const colour = new Float32Array(count * 4);
  // The first corner is the middle; the others lie on the rim.
  for (let i = 0; i < count; i++) colour.set([0.01, 0.02, 0.03, i === 0 ? DARK : 0], i * 4);
  geometry.setAttribute('color', new BufferAttribute(colour, 4));
  return geometry;
}

export function createShades() {
  const geometry = softDisc();
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
  const disc = () => new Mesh(geometry, material);
  const pip = disc();
  pip.name = 'shade';
  pip.visible = false;

  return {
    disc,
    /** Pip's own shade, on the floor that he stands on. */
    pip,
    /**
     * @param {number[]} at where his feet are
     * @param {number} unit pixels to one of his
     */
    under([x, y, z], unit) {
      pip.position.set(x, y - 0.5, z + unit * 0.04);
      pip.scale.set(unit * 0.9, 1, unit * 0.62);
    },
    show(visible) { pip.visible = visible; },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
