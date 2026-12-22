/**
 * @file Where the forty places of the shelf are, in CSS pixels of the canvas:
 * five boards, one per room, with eight places each. A wide canvas puts a board
 * on one plank, a narrow one on two planks of four. No Three.js.
 */

const BOARDS = 5;
const PER_BOARD = 8;
const GAP = 4;

/** @typedef {{ x: number, y: number, width: number, height: number }} Box */

function fit(cols, width, height) {
  const planks = PER_BOARD / cols;
  const cellWidth = width / cols;
  const cellHeight = (height - GAP * (BOARDS - 1)) / (BOARDS * planks);
  return { cols, planks, cellWidth, cellHeight: Math.min(cellHeight, cellWidth * 1.1) };
}

/**
 * @param {number} width
 * @param {number} height
 * @returns {{ boards: Box[], cells: Box[] }} `y` runs down from the top
 */
export function shelfLayout(width, height) {
  // The arrangement with the larger toys wins: a toy is a bit wider than high.
  const size = (grid) => Math.min(grid.cellWidth, grid.cellHeight * 1.25);
  const wide = fit(8, width, height);
  const narrow = fit(4, width, height);
  const { cols, planks, cellWidth, cellHeight } = size(narrow) > size(wide) ? narrow : wide;

  const boardHeight = cellHeight * planks;
  const top = Math.max(0, (height - boardHeight * BOARDS - GAP * (BOARDS - 1)) / 2);
  const boards = Array.from({ length: BOARDS }, (_, i) => ({
    x: 0, y: top + i * (boardHeight + GAP), width, height: boardHeight,
  }));
  const cells = Array.from({ length: BOARDS * PER_BOARD }, (_, i) => {
    const board = boards[Math.floor(i / PER_BOARD)];
    const n = i % PER_BOARD;
    return {
      x: (n % cols) * cellWidth, y: board.y + Math.floor(n / cols) * cellHeight,
      width: cellWidth, height: cellHeight,
    };
  });
  return { boards, cells };
}

/** The place under a point, or -1. */
export function cellAt(cells, x, y) {
  return cells.findIndex((cell) => x >= cell.x && x < cell.x + cell.width && y >= cell.y && y < cell.y + cell.height);
}
