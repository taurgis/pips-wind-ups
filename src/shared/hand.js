/** How much larger the pointing hand is drawn beside a tile this many CSS pixels wide. */
export const handGrow = (tile) => Math.min(2, Math.max(1, tile / 75)) || 1;
