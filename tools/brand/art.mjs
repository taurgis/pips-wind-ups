/**
 * @file The drawing of the game: Pip's head, the wind-up key and the colours.
 * The series rule is Pip's face from the front plus the one thing of this game,
 * on one flat colour. Change it here and run `npm run images`: that redraws the
 * icons, the launch images and the drawings in index.html (loading screen, name
 * on the start screen, error screens).
 *
 * Head and scarf are Pip's Pocket Forts' own (`pip-fox` in its index.html, MIT,
 * same author), so that he is the same fox in both games.
 */

import { MAIN, NAME_WIDTH, TOP } from './name.mjs';

export const INK = '#173f45';
export const CREAM = '#f6e2bd';
/** The one flat colour behind the icon. */
export const GROUND = '#8fd0c2';
const SUN = '#ffc53d';

/** Pip from the front, in a field of 120 by 120 with his ears at the top. */
const HEAD = [
  `<path d="M28 42 25 12l24 17m43 13L95 12 71 29" fill="#e87b3c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  `<path d="m30 25 3 14 10-8zm60 0-3 14-10-8z" fill="${INK}"/>`,
  `<path d="M27 47c0-19 15-29 33-29s33 10 33 29v15c0 20-15 31-33 31S27 82 27 62z" fill="#f29a4a" stroke="${INK}" stroke-width="4"/>`,
  '<path d="M30 60c8-2 15-8 19-17 4 8 9 12 14 12s10-4 14-12c4 9 11 15 17 17 0 18-11 29-29 29S30 78 30 60z" fill="#fff3d6"/>',
  `<circle cx="45" cy="52" r="4.5" fill="${INK}"/><circle cx="75" cy="52" r="4.5" fill="${INK}"/>`,
  '<circle cx="46.5" cy="50.5" r="1.4" fill="#fff"/><circle cx="76.5" cy="50.5" r="1.4" fill="#fff"/>',
  `<path d="m54 68 6-4 6 4-6 5z" fill="${INK}"/>`,
  `<path d="M60 73v4m0 0c-4 5-9 4-11 1m11-1c4 5 9 4 11 1" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  `<path d="M72 95 97 97 90 103 96 110 77 109z" fill="#19b8d0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  `<path d="M39 91c12 7 30 7 42 0l4 10c-15 9-35 9-50 0z" fill="#19b8d0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
];

/** The wind-up key above his head, in the same field. Draw it before the head. */
const KEY = [
  `<g fill="${SUN}" stroke="${INK}" stroke-width="4" stroke-linejoin="round">`,
  '<path d="M55.5 6h9v22h-9z"/>',
  // The bow, with its two holes right through it.
  '<path fill-rule="evenodd" d="M60 0c-3.7-14-27-20-27-4 0 14 16.5 14 27 9.5C70.5 10 87 10 87-4c0-16-23.3-10-27 4z'
    + 'M39.5-3a4 4 0 1 0 8 0 4 4 0 1 0-8 0zM72.5-3a4 4 0 1 0 8 0 4 4 0 1 0-8 0z"/>',
  '<circle cx="60" cy="5" r="5.5"/>',
  '</g>',
];

/** The name with the yellow line of the series under it. */
const NAME = [
  `<path fill="${INK}" d="${TOP}"/>`,
  `<rect x="0" y="238" width="${Math.round(NAME_WIDTH)}" height="22" rx="11" fill="${SUN}"/>`,
  `<path fill="${INK}" d="${MAIN}"/>`,
];

/** What each drawing fills; the screens use the same numbers. */
export const BOXES = {
  pip: '20 -20 80 134',
  key: '30 -19 60 49',
  name: `-4 0 ${NAME_WIDTH + 8} 262`,
};

/**
 * The square icon, 512 wide.
 * @param {{ rounded?: boolean, scale?: number }} [look] `scale` is the size of one
 *   unit of the drawing; a maskable icon needs a smaller one to stay inside the
 *   circle that every launcher keeps.
 */
export function iconSvg({ rounded = false, scale = 3.5 } = {}) {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">',
    `  <rect width="512" height="512"${rounded ? ' rx="112"' : ''} fill="${GROUND}"/>`,
    `  <g transform="translate(256 256) scale(${scale}) translate(-60 -47)">`,
    ...[...KEY, ...HEAD].map((line) => `    ${line}`),
    '  </g>',
    '</svg>',
    '',
  ].join('\n');
}

/** The drawings as index.html holds them, once, for every screen to use. */
export function drawings() {
  const group = (id, lines) => [`      <g id="${id}">`, ...lines.map((line) => `        ${line}`), '      </g>'];
  return [
    '  <svg width="0" height="0" style="position:absolute" aria-hidden="true">',
    '    <defs>',
    ...group('pip-head', HEAD),
    ...group('wind-key', KEY),
    ...group('pip-name', NAME),
    '    </defs>',
    '  </svg>',
  ].join('\n');
}

/** Screens of iPhones and iPads: width and height in points, upright, and pixels per point. */
export const DEVICES = [
  [320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3],
  [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [420, 912, 3], [440, 956, 3],
  // iPhone Duo, closed and open.
  [466, 678, 3], [669, 951, 3],
  [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [834, 1112, 2], [820, 1180, 2], [834, 1194, 2],
  [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2],
];

/** Each device upright and on its side, because a child often holds an iPad sideways. */
export const LAUNCH = DEVICES.flatMap(([width, height, ratio]) => ['portrait', 'landscape'].map((orientation) => {
  const [w, h] = orientation === 'portrait' ? [width, height] : [height, width];
  return { width, height, ratio, orientation, view: { width: w, height: h }, file: `splash/splash-${w * ratio}x${h * ratio}.png` };
}));

/** iOS shows a launch image only if one of these fits the device exactly. */
export const launchLinks = () => LAUNCH.map(({ width, height, ratio, orientation, file }) =>
  `  <link rel="apple-touch-startup-image" href="./${file}" media="(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: ${orientation})">`,
).join('\n');

/** Put `text` between the lines `<!-- name -->` and `<!-- /name -->`. */
export function between(html, name, text) {
  const pattern = new RegExp(`(<!-- ${name} -->\\n)[\\s\\S]*?(\\n[ \\t]*<!-- /${name} -->)`);
  if (!pattern.test(html)) throw new Error(`index.html: the ${name} marks are missing`);
  return html.replace(pattern, (_, open, close) => `${open}${text}${close}`);
}

export const withDrawings = (html) => between(between(html, 'launch-images', launchLinks()), 'drawings', drawings());
