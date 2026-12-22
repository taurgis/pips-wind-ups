/** @file The drawings of the start screen and the rooms. A child who cannot read finds a button by these. */

const PATHS = {
  play: 'M8 4.5 20 12 8 19.5Z',
  back: 'M19 12H5M11 5l-7 7 7 7',
  rooms: 'M5 21V4h14v17M3 21h18M15 12v1',
  shelf: 'M3 11h18M3 20h18M5 11V6h4v5M14 11a2.500 3 0 0 1 5 0M6 20v-4a2 2 0 0 1 4 0v4M13 20v-5h6v5',
  soundOn: 'M4 9.500h4l5-4.500v14l-5-4.500H4zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
  soundOff: 'M4 9.500h4l5-4.500v14l-5-4.500H4zM16 9.500l5 5M21 9.500l-5 5',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM9 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
  update: 'M19 12a7 7 0 1 1-2.500-5.400M17 2.500V7h-4.500',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  check: 'M4 12.500 9.500 18 20 6.500',
  // One per room: a block, a duck, a teapot, a flower, a roof with a window.
  room1: 'M4 9h11v11H4zM4 9l5-5h11v11l-5 5M15 9l5-5',
  room2: 'M9 10a4 4 0 1 1 7.500-2H20l-3 2.500c3 1 4 3 4 4.500 0 3-3 5-8 5s-9-2-9-7c3 1.500 5 1 7-1zM13 7.500v.500',
  room3: 'M6 11a6 6 0 0 1 12 0v4a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM6 14 2.500 8M18 11a3.500 3.500 0 0 1 0 7M9 5h6M12 3v2',
  room4: 'M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM12 9.500C9 9 9 3 12 3s3 6 0 6.500zM14.500 12c.500-3 6.500-3 6.500 0s-6 3-6.500 0zM12 14.500c3 .500 3 6.500 0 6.500s-3-6 0-6.500zM9.500 12c-.500 3-6.500 3-6.500 0s6-3 6.500 0z',
  room5: 'M2 14 12 4l10 10M5 11v9h14v-9M12 11.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
};

/** @param {keyof typeof PATHS} name */
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `home-icon home-icon--${name}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}
