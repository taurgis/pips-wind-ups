/** @file The name of a set of levels: the room it is played in. */

import { t } from '../../i18n/index.js';
import { SETS, roomOfSet } from '../../shared/campaign.js';

/** A room that comes back has the same name with a number: "Kitchen 2". @param {number} set from 1 */
export function setName(set) {
  const { light } = SETS[set - 1];
  const name = t(`home.room.${roomOfSet(set)}`);
  return light > 1 ? `${name} ${light}` : name;
}
