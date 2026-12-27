/**
 * @file The drawings of the interface (pips-engine), with the ones only this game
 * has: its rooms, shelf and chest, the clever moments and the mats of one's own.
 */

import { addIcons } from 'pips-engine/ui/base/icons.js';

addIcons({
  rooms: 'M5 21V4h14v17M3 21h18M15 12v1',
  shelf: 'M3 11h18M3 20h18M5 11V6h4v5M14 11a2.5 3 0 0 1 5 0M6 20v-4a2 2 0 0 1 4 0v4M13 20v-5h6v5',
  chest: 'M3 11h18v9H3zM3 11c0-4 2.5-6 5-6h8c2.5 0 5 2 5 6M10 11v3h4v-3',
  // A wind-up key: the card's picture when the board has none.
  key: 'M12 13v8M9 18h6M12 13c-2-3-8-6-8-1s6 3 8 1zm0 0c2-3 8-6 8-1s-6 3-8 1z',
  // A key of a wish: two wide wings and a stem, filled, so that it reads when small.
  windkey: 'M11 9.5C11 5 8.6 3 6.2 3S2 5.2 2 8s1.8 5 4.2 5S11 12 11 9.5zM13 9.5C13 5 15.4 3 17.8 3S22 5.2 22 8s-1.8 5-4.2 5S13 12 13 9.5zM10.4 9h3.2v12h-3.2zM13.6 16.5h3.6V19h-3.6z',
  // What a clever moment was (signs.js).
  bulb: 'M9 17c0-3-3.5-4-3.5-8.5a6.5 6.5 0 0 1 13 0C18.5 13 15 14 15 17zM9.5 20.5h5M12 17v-5M10 10l2 2 2-2',
  star: 'M12 3l2.7 5.7 6.300.8-4.600 4.300 1.200 6.200-5.600-3-5.600 3 1.200-6.200L3 9.5l6.300-.8z',
  flag: 'M6 21V4M6 4h12l-3 4 3 4H6',
  hat: 'M12 4 6 19h12zM12 4V2M9 15h6',
  // A wished parade: three party hats in a row.
  parade: 'M4.5 9 2 18h5zM12 6 9 18h6zM19.5 9 17 18h5zM4.5 9V7M12 6V4M19.5 9V7M2 21h20',
  jack: 'M5 14h14v7H5zM9 14l6-2-6-2 6-2M10 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  mat: 'M4 4h16v16H4zM4 12h16M12 4v16',
  // Making a mat of your own (ui/make/): a mat with a plus, a nightcap, the bin,
  // a pencil, and a mat that grows or shrinks.
  mats: 'M3 3h15v8M3 3v15h8M3 10.5h15M10.5 3v15M18 15v7M14.5 18.5h7',
  nightcap: 'M4 17C6 9 10 5 14 5c4 0 6 3 6 7M16 17c-1-4 0-7 4-5M3 17h14v4H3zM20 12a2 2 0 1 0 .1 0',
  bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  pencil: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM14 6.5l3.5 3.5',
  grow: 'M14 4h6v6M20 4l-6 6M10 20H4v-6M4 20l6-6',
  shrink: 'M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6',
  // One per room: a block, a duck, a teapot, a flower, a roof with a window,
  // a fish, a tall clock, a teddy bear, a bed, a balloon.
  room1: 'M4 9h11v11H4zM4 9l5-5h11v11l-5 5M15 9l5-5',
  room2: 'M9 10a4 4 0 1 1 7.5-2H20l-3 2.5c3 1 4 3 4 4.5 0 3-3 5-8 5s-9-2-9-7c3 1.5 5 1 7-1zM13 7.5v.5',
  room3: 'M6 11a6 6 0 0 1 12 0v4a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM6 14 2.5 8M18 11a3.5 3.5 0 0 1 0 7M9 5h6M12 3v2',
  room4: 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 9.5C9 9 9 3 12 3s3 6 0 6.5zM14.5 12c.5-3 6.5-3 6.5 0s-6 3-6.5 0zM12 14.5c3 .5 3 6.5 0 6.5s-3-6 0-6.5zM9.5 12c-.5 3-6.5 3-6.5 0s6-3 6.5 0z',
  room5: 'M2 14 12 4l10 10M5 11v9h14v-9M12 11.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  room6: 'M3 12c3-5 9-6 13-1l5-4v10l-5-4c-4 5-10 4-13-1zM8 10.5v.5M11 9.5c1.2 1.5 1.2 3.5 0 5',
  room7: 'M7 21V7a5 4 0 0 1 10 0v14M5 21h14M12 5.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 7.5V9l1.5 1M12 15.5v2.5',
  room8: 'M12 6a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM6.5 9a3 3 0 1 1 3.5-3M17.5 9a3 3 0 1 0-3.5-3M9.5 11.5v.5M14.5 11.5v.5M9.5 15.5c1.5 1.5 3.5 1.5 5 0',
  room9: 'M3 20V5M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-7v6M7 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  room10: 'M12 3c3.5 0 6 2.7 6 6.5S14.5 17 12 17s-6-3.7-6-7.5S8.5 3 12 3zM11 17l-.5 1.5h3L13 17M12 18.5c-2 1 2 2 0 3.5M9 9a3 3 0 0 1 2.5-3',
});

export * from 'pips-engine/ui/base/icons.js';
