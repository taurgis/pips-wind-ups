/**
 * @file Where Pip, his rug and the toys stand on the start screen, in CSS pixels
 * of the canvas. Two arrangements: the toys beside him, or in a row before him
 * when the canvas is narrow and high. The one that draws him larger is taken.
 * No Three.js, so that the numbers can be checked by themselves.
 */

/** Pip with ears and tail, in his own units, and room above him to jump. */
export const PIP_SIZE = Object.freeze({ width: 1.7, height: 2.58 });
/** Under his feet there is room for the front of the rug. */
const UNDER_PIP = 0.28;
/** Beside him the lower toy stands a little before his feet, so the room under him is this much. */
const UNDER_TOYS = 0.34;
/** The box of a toy, in Pip's units. */
const TOY = Object.freeze({ width: 0.66, height: 0.62 });

/*
 * `x` is from the middle and `y` down from Pip's feet, to the bottom of a toy's
 * box or the middle of the rug. `face` 1 turns a toy's side to the right, -1 to the left.
 */
const ARRANGEMENTS = [
  {
    tall: true,
    width: PIP_SIZE.width + 2 * TOY.width,
    under: UNDER_TOYS,
    // All three stand on the floor well below the foot of the wall behind them.
    toys: [{ x: 1.18, y: 0.08, face: -1 }, { x: -1.18, y: 0.34, face: 1 }, { x: -1.14, y: -0.24, face: 1 }],
    rug: { y: -0.2, rx: 1.5, ry: 0.475 },
  },
  {
    tall: false,
    width: 2.2,
    under: 0.78,
    toys: [{ x: 0, y: 0.77, face: 1 }, { x: -0.73, y: 0.68, face: 1 }, { x: 0.73, y: 0.68, face: -1 }],
    rug: { y: 0.26, rx: 1.1, ry: 0.515 },
  },
];
/** Where the wall meets the floor, above his feet: behind the back of the rug. */
const FLOOR_UP = 0.74;

/** @param {number} width @param {number} height */
export function startLayout(width, height) {
  const tallOf = (arrangement) => PIP_SIZE.height - UNDER_PIP + arrangement.under;
  const unitOf = (arrangement) => Math.min(width / arrangement.width, height / tallOf(arrangement));
  const best = ARRANGEMENTS.reduce((a, b) => (unitOf(b) > unitOf(a) ? b : a));
  const unit = unitOf(best);
  const middle = width / 2;
  const feet = (height - unit * tallOf(best)) / 2 + unit * (PIP_SIZE.height - UNDER_PIP);
  return {
    /** The toys stand beside Pip: the name is above him, the buttons below. */
    tall: best.tall,
    unit,
    middle,
    feet,
    floor: feet - unit * FLOOR_UP,
    rug: { x: middle, y: feet + unit * best.rug.y, rx: unit * best.rug.rx, ry: unit * best.rug.ry },
    toys: best.toys.map(({ x, y, face }) => ({
      face,
      box: {
        x: middle + unit * (x - TOY.width / 2),
        y: feet + unit * (y - TOY.height),
        width: unit * TOY.width,
        height: unit * TOY.height,
      },
    })),
  };
}
