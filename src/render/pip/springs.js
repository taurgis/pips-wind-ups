/** @file The springs of Pip's body, one for each thing motion.js moves. Pure numbers. */

/** Height of a paw that stands. */
export const PAW_REST = 0.075;
/** Per channel: swings per second, damping (1 does not overshoot) and where it rests. */
export const SPRINGS = {
  hipsX: [2.2, 0.7], hipsY: [6, 0.6], hipsZ: [6, 0.7], hipsTip: [5, 0.6], hipsLean: [7, 0.6],
  squash: [4.6, 0.32], breath: [3, 1],
  chestX: [4.4, 0.55], chestY: [3.6, 0.65], chestLean: [3.6, 0.6], chestTwist: [14, 0.8],
  headX: [3.8, 0.55], headY: [3.8, 0.62], headZ: [3.3, 0.52], headTwist: [14, 0.8],
  earLx: [4.6, 0.26], earLy: [6, 0.5], earLz: [4.2, 0.3], earRx: [4.9, 0.26], earRy: [5.4, 0.5], earRz: [4.4, 0.3],
  gazeX: [15, 1], gazeY: [15, 1], lids: [15, 1], mouth: [8, 0.7],
  scarfX: [2.6, 0.22], scarfZ: [2.3, 0.22],
  pawLx: [5.4, 0.55, 0.072], pawLy: [5.4, 0.6, PAW_REST], pawLz: [5.4, 0.6, 0.108], pawLfree: [9, 1],
  pawRx: [5.4, 0.55, -0.072], pawRy: [5.4, 0.6, PAW_REST], pawRz: [5.4, 0.6, 0.108], pawRfree: [9, 1],
  feet: [7, 0.8], feetTip: [4, 0.4],
  // What his whole body does: up on his four paws, gathered, down on his elbows, down on his belly,
  // his chin on his paws, turned with his flank to the child, and his rump to one side.
  stand: [2.3, 0.8], crouch: [3.4, 0.6], bow: [2.6, 0.62], aside: [1.9, 0.85], lie: [0.75, 1], doze: [0.6, 1], rump: [5, 0.6],
  tailX: [2.4, 0.4], tailY: [2.2, 0.4], tailTwist: [14, 0.8],
  keySpeed: [0.7, 1],
};
