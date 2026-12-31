/**
 * @file From one level to the next in Wind-Ups: a play mat with a road on it rolls out over
 * the screen, and rolls up again from the top over the new level. The engine keeps the
 * timing (`pips-engine/feel/passage.js`); this is only the picture.
 */
import { glide } from 'pips-engine/feel/ease.js';

const COVER = 0.36;
const LEAVE = 0.44;

/** Canvas pixels per CSS pixel of the mat that is drawn once. */
const SHARP = 1.5;

/** The mat as it was drawn last, for the screen it was drawn for. @type {HTMLCanvasElement | undefined} */
let mat;

/** The mat for a screen of this size: squares, a road that winds, a yellow hem. */
function matFor(/** @type {Document} */ doc, /** @type {number} */ width, /** @type {number} */ height) {
  const w = Math.round(width * SHARP);
  const h = Math.round(height * SHARP);
  if (mat && mat.width === w && mat.height === h) return mat;
  mat ??= doc.createElement('canvas');
  mat.width = w;
  mat.height = h;
  const g = /** @type {CanvasRenderingContext2D} */ (mat.getContext('2d'));
  g.setTransform(SHARP, 0, 0, SHARP, 0, 0);
  g.fillStyle = '#2ec4b6';
  // A pixel wider and higher: a screen of an odd size would leave its last column half bare.
  g.fillRect(0, 0, width + 1, height + 1);
  const size = Math.min(1.6, Math.min(width, height) / 375);
  const tile = 48 * size;
  g.fillStyle = 'rgba(255,255,255,0.10)';
  for (let row = 0; row * tile < height; row++) {
    for (let x = (row % 2) * tile; x < width; x += tile * 2) g.fillRect(x, row * tile, tile, tile);
  }
  // The road is laid out on a phone of 375 by 667, and stretched to this screen.
  const x = (/** @type {number} */ v) => (v / 375) * width;
  const y = (/** @type {number} */ v) => (v / 667) * height;
  const road = new Path2D();
  road.moveTo(x(-40), y(170));
  road.lineTo(x(230), y(170));
  road.quadraticCurveTo(x(290), y(170), x(290), y(230));
  road.lineTo(x(290), y(330));
  road.quadraticCurveTo(x(290), y(390), x(230), y(390));
  road.lineTo(x(140), y(390));
  road.quadraticCurveTo(x(80), y(390), x(80), y(450));
  road.lineTo(x(80), y(520));
  road.quadraticCurveTo(x(80), y(580), x(140), y(580));
  road.lineTo(x(420), y(580));
  road.moveTo(x(290), y(-40));
  road.lineTo(x(290), y(90));
  road.quadraticCurveTo(x(290), y(170), x(370), y(170));
  road.lineTo(x(420), y(170));
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [colour, wide] of /** @type {const} */ ([['#173f45', 58], ['#fff6df', 48]])) {
    g.strokeStyle = colour;
    g.lineWidth = wide * size;
    g.stroke(road);
  }
  g.strokeStyle = '#ffc53d';
  g.lineWidth = 5 * size;
  g.setLineDash([16 * size, 16 * size]);
  g.stroke(road);
  g.setLineDash([]);
  g.lineWidth = 14;
  g.strokeRect(7, 7, width - 14, height - 14);
  return mat;
}

/** @type {import('pips-engine/feel/passage.js').Look} */
export const LOOK = {
  cover: COVER,
  leave: LEAVE,
  colour: '#2ec4b6',
  scene(ctx, width, height) {
    const art = matFor(/** @type {Document} */ (ctx.canvas.ownerDocument), width, height);
    const size = Math.min(1.6, Math.min(width, height) / 375);
    /** The part of the mat that lies flat, from `top` down to `bottom`. */
    const lie = (/** @type {number} */ top, /** @type {number} */ bottom) => {
      if (bottom > top) ctx.drawImage(art, 0, top * SHARP, art.width, (bottom - top) * SHARP, 0, top, width, bottom - top);
    };
    /** The rolled part, round, with a shadow under it and two yellow bands. */
    const roll = (/** @type {number} */ y, /** @type {number} */ radius) => {
      ctx.fillStyle = 'rgba(10,40,45,0.28)';
      ctx.fillRect(0, y + radius - 4, width, 16);
      const round = ctx.createLinearGradient(0, y - radius, 0, y + radius);
      round.addColorStop(0, '#1d8c82');
      round.addColorStop(0.35, '#5fe0d2');
      round.addColorStop(0.7, '#2ab3a6');
      round.addColorStop(1, '#14655e');
      ctx.fillStyle = round;
      ctx.fillRect(0, y - radius, width, radius * 2);
      ctx.fillStyle = '#ffc53d';
      for (const x of [34 * size, width - 46 * size]) ctx.fillRect(x, y - radius, 12 * size, radius * 2);
    };
    return (phase, seconds) => {
      if (phase === 'in') {
        const q = glide(seconds / (COVER - 0.02));
        const y = -60 * size + (height + 90 * size) * q;
        lie(0, Math.min(height, y));
        if (q < 1) roll(y, (46 - 32 * q) * size);
      } else {
        const q = glide(seconds / (LEAVE - 0.02));
        const y = -20 * size + (height + 100 * size) * q;
        lie(Math.max(0, y), height);
        if (q < 1) roll(y, (14 + 34 * q) * size);
      }
    };
  },
};
