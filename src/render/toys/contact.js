/**
 * @file The soft shade under a toy on the board, so that it stands on the mat,
 * also on Battery saver where nothing casts a shadow. One flat disc per toy,
 * all drawn at once; its picture is computed here, so nothing is loaded.
 */

import { DataTexture, LinearFilter, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';

const SIZE = 64;
/** The ink of the game, as red, green and blue. */
const SHADE = [23, 63, 69];

/** How dark the shade is at `d`, 0 in the middle and 1 at the rim. */
const strength = (d) => {
  if (d >= 1) return 0;
  if (d <= 0.12) return 0.62;
  return d < 0.55 ? 0.62 - 0.22 * ((d - 0.12) / 0.43) : 0.4 * (1 - (d - 0.55) / 0.45);
};

function picture() {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const d = Math.hypot((x + 0.5) / SIZE - 0.5, (y + 0.5) / SIZE - 0.5) * 2;
      data.set([...SHADE, Math.round(strength(d) * 255)], (y * SIZE + x) * 4);
    }
  }
  const texture = new DataTexture(data, SIZE, SIZE);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const contactMaterial = new MeshBasicMaterial({
  map: picture(), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.75,
});

/** One unit square, flat on the mat. */
export const contactDisc = () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
