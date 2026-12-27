/**
 * @file How the surroundings of a room step back behind the mat (`engine.setPlace`):
 * towards a paler colour of its floor by day and in the morning, towards night in
 * the evening. The mat, the toys, the chest and Pip stay as they are.
 */

import { Color } from 'three';

/** What the floor colour goes towards and how far, how strong the mist is, how much colour goes. */
const HOURS = {
  day: { to: '#ffffff', by: 0.3, strength: 0.35, grey: 0.15 },
  morning: { to: '#fff2e6', by: 0.3, strength: 0.35, grey: 0.15 },
  evening: { to: '#1c2340', by: 0.35, strength: 0.35, grey: 0.2 },
};

/**
 * @param {number} floor the colour of the floor on this visit
 * @param {keyof typeof HOURS} light
 */
export function mistOf(floor, light) {
  const { to, by, strength, grey } = HOURS[light];
  return { color: `#${new Color(floor).lerp(new Color(to), by).getHexString()}`, strength, grey };
}

/**
 * The place of a level: the pale mat takes the darker, thicker line, and the mist
 * comes up outside the mat, the chest and Pip.
 *
 * @param {{ mist?: any }} room
 * @param {{ cols: number, rows: number }} level
 * @param {{ chest: { x: number, z: number }, pip: { x: number, z: number } }} spots
 */
export function placeOf(room, { cols, rows }, { chest, pip }) {
  const xs = [cols / 2, -cols / 2, chest.x - 1, chest.x + 1, pip.x - 0.7, pip.x + 0.7];
  const zs = [rows / 2, -rows / 2, chest.z - 0.6, chest.z + 0.6, pip.z - 0.6, pip.z + 0.6];
  const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const around = [[left, 0, back], [right, 0, back], [left, 0, front], [right, 0, front]];
  return { floor: /** @type {const} */ ('light'), mist: room.mist && { ...room.mist, around } };
}
