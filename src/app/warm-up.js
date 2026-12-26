/**
 * @file Makes the first Play quick. Once the start screen is up, the level that
 * Play will open is prepared behind it, one small step at a time, so that the
 * buttons and Pip keep answering. A tap on Play stops it; what is left is then
 * done as the level opens.
 */

import { createSession } from '../core/session.js';
import { nextLevel } from '../ui/home/progress.js';
import { setOf } from '../shared/campaign.js';
import { setToy } from './shelf.js';

export { createWarmUp } from 'pips-engine/look/warm.js';

/**
 * The steps for the level that the start screen's Play opens.
 *
 * @param {import('../contracts.js').Board} board
 * @param {import('../contracts.js').Level[]} levels
 * @param {number[]} solved
 * @param {(room: number, levelId: number) => import('../contracts.js').Room} roomFor
 */
export function prepareNext(board, levels, solved, roomFor) {
  const id = nextLevel(levels, solved);
  const level = levels.find((candidate) => candidate.id === id);
  const session = createSession(level);
  // Any toy makes the card's picture ready; this one is likely the next to be on a card.
  return board.prepare(level, session.position, session.canGo(), roomFor(level.room, id), setToy(setOf(id)));
}
