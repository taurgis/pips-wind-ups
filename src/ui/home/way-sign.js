/** @file The way to the rooms: the winding path with a dot that every Pip game has on its start screen. */

const SVG = 'http://www.w3.org/2000/svg';
const INK = '#173f45';
const PATH = 'M14 44c0-10 22-8 22-18S14 20 14 11';

/** @param {string} tag @param {Record<string, string | number>} attributes */
function shape(tag, attributes) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}

export function waySign() {
  const line = { d: PATH, fill: 'none', 'stroke-linecap': 'round' };
  const svg = shape('svg', { viewBox: '0 0 48 48', class: 'home-icon home-icon--way', 'aria-hidden': 'true', focusable: 'false' });
  svg.append(
    shape('path', { ...line, style: `stroke: ${INK}; stroke-width: 9` }),
    shape('path', { ...line, style: 'stroke: #ffc53d; stroke-width: 4' }),
    shape('circle', { cx: 14, cy: 9, r: 6, style: `fill: #ff6f61; stroke: ${INK}; stroke-width: 2.5` }),
  );
  return svg;
}
