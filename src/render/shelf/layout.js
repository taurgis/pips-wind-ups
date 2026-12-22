/**
 * @file Where the places of a page of the shelf are, in CSS pixels of the canvas:
 * a board for each set of levels, with a place for each level. A wide canvas puts a board
 * on one plank, a narrow one on two planks of four. No Three.js.
 */

import { LEVELS_PER_SET as PER_BOARD, SETS_PER_PAGE as BOARDS } from '../../shared/campaign.js';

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
  const wide = fit(PER_BOARD, width, height);
  const narrow = fit(PER_BOARD / 2, width, height);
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
