/**
 * @file The drawings of the house on the rooms screen, as SVG nodes: the wooden
 * toy track that climbs from room to room, and the roof over the last one.
 */

const SVG = 'http://www.w3.org/2000/svg';

/** @param {string} tag @param {Record<string, string | number>} attributes @param {Element[]} [children] */
function shape(tag, attributes, children = []) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  node.append(...children);
  return node;
}

/** It stretches with what it lies in, as wide and as high as that is; its lines keep their width. */
const sheet = (name, viewBox, children) => shape('svg', {
  class: name, viewBox, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false',
}, children);

/** Bed, two grooves and joints, the lowest first (house.css). */
const LAYERS = ['edge', 'bed', 'groove', 'middle', 'joint'];
/** @param {string} d @param {boolean} lit past a tidied room */
const rail = (d, lit) => shape('g', { class: `home-rail${lit ? ' is-lit' : ''}` },
  LAYERS.map((name) => shape('path', { class: `home-rail-${name}`, d, fill: 'none', 'vector-effect': 'non-scaling-stroke' })));

/** How far across a storey the track comes up through the floor, and where the stop stands, 0 to 100. */
const UP = 13;
const STOP = 38;
/** How far down a storey the stop stands, in the same measure. */
export const STOP_DOWN = 69;

/**
 * Up through the floor on one side, past the stop, and up along the wall on the
 * other side: each storey the mirror of the one below it, so that they meet.
 * @param {number} storey from 0, the lowest
 * @param {number} x across the lowest storey
 */
const across = (storey, x) => (storey % 2 ? 100 - x : x);
/** @param {number} storey from 0 */
export const stopAcross = (storey) => across(storey, STOP);
/** Where the track goes through the ceiling. @param {number} storey from 0 */
export const holeAcross = (storey) => across(storey, 100 - UP);

/**
 * The track in one storey.
 * @param {number} storey from 0, the lowest
 * @param {{ before: boolean, after: boolean, last: boolean }} how whether the piece before and after
 *   the stop is lit; past the last room there is nothing, so it ends at its stop
 */
export function track(storey, { before, after, last }) {
  const x = (value) => across(storey, value);
  const pieces = [rail(`M${x(UP)} 101C${x(UP)} 84 ${x(20)} ${STOP_DOWN + 6} ${x(STOP)} ${STOP_DOWN + 6}`, before)];
  if (!last) {
    const [up, down] = [x(100 - UP), STOP_DOWN + 6];
    pieces.unshift(rail(`M${x(STOP)} ${down}C${x(62)} ${down} ${up} ${down + 4} ${up} 46L${up} -1`, after));
  }
  return sheet('home-track', '0 0 100 100', pieces);
}

/** From the garden path to the front of the house. @param {boolean} lit */
export const trackIn = (lit) => sheet('home-track', '0 0 100 100', [rail(`M46 101C46 40 ${UP} 70 ${UP} -1`, lit)]);

/** Rows of round tiles, as many whole ones as fit between the two slopes. */
function tiles() {
  return Array.from({ length: 5 }, (_, row) => {
    const y = 24 + row * 16;
    const count = Math.floor(((y - 6) * 3.2) / 16);
    const d = `M${160 - count * 8} ${y}${'q8 10 16 0'.repeat(count)}`;
    return shape('path', { class: 'home-roof-line', d, fill: 'none' });
  });
}

/** The roof, with a chimney. */
export const roof = () => shape('svg', {
  class: 'home-roof', viewBox: '0 0 320 112', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false',
}, [
  shape('path', { class: 'home-roof-chimney', d: 'M226 62V14h30v66z' }),
  shape('path', { class: 'home-roof-cap', d: 'M221 8h40v10h-40z' }),
  shape('path', { class: 'home-roof-tiles', d: 'M160 4 317 100v10H3v-10z' }),
  ...tiles(),
]);
