/**
 * @file The play screen's drawings, built as SVG nodes. The buttons must be
 * readable for a child who cannot read yet.
 */

const PATHS = {
  home: 'M4 11 12 4l8 7M6 10v10h12V10M10 20v-5h4v5',
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
  restart: 'M19 12a7 7 0 1 1-2.5-5.4M17 2.5V7h-4.5',
  speaker: 'M4 9.5h4l5-4.5v14l-5-4.5H4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  chest: 'M3 11h18v9H3zM3 11c0-4 2.5-6 5-6h8c2.5 0 5 2 5 6M10 11v3h4v-3',
  next: 'M5 12h14M13 5l7 7-7 7',
  // The same drawing as on the start screen's Shelf button.
  shelf: 'M3 11h18M3 20h18M5 11V6h4v5M14 11a2.500 3 0 0 1 5 0M6 20v-4a2 2 0 0 1 4 0v4M13 20v-5h6v5',
  moon: 'M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5zM15 4h5l-5 5h5',
  // A wind-up key: the card's picture when the board has none.
  key: 'M12 13v8M9 18h6M12 13c-2-3-8-6-8-1s6 3 8 1zm0 0c2-3 8-6 8-1s-6 3-8 1z',
  // Its fingertip is at (11, 2) of a 32 by 40 box; play.css counts on that.
  hand: 'M8 21V5a3 3 0 0 1 6 0v12a3 3 0 0 1 5.5 0 3 3 0 0 1 5.5 1 3 3 0 0 1 5 2v7c0 7-4 11-10 11h-2c-4 0-6-2-8-5l-7-10c-1.500-2.500 2-5 4.500-2.500z',
};

/** @param {keyof typeof PATHS} name @param {string} [extra] class names */
export function icon(name, extra = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', name === 'hand' ? '0 0 32 40' : '0 0 24 24');
  svg.setAttribute('class', `play-icon play-icon--${name} ${extra}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
