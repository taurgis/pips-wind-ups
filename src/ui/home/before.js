/**
 * @file The toys a child had before a toy came only for an achievement: the
 * shelf as it was, five boards of eight, where a place without a toy stays empty.
 */

import { t } from '../../i18n/index.js';
import { el } from '../base/dom.js';
import { ROOM_TONES, roomOfSet } from '../../shared/campaign.js';
import { beforeSets } from './progress.js';
import { createPlace } from './toys.js';

/**
 * @param {Object} deps
 * @param {import('../../contracts.js').ShelfPage['before']} deps.before
 * @param {ReturnType<typeof import('./toys.js').createSpots>} deps.spots
 * @param {(toy: import('../../contracts.js').ShelfToy) => void} deps.wind
 */
export function createBefore({ before, spots, wind }) {
  const boards = beforeSets(before).map((places, set) => el('div', { class: 'home-board' }, places.map((toy) => createPlace({
    spots,
    toy,
    tone: ROOM_TONES[roomOfSet(set + 1) - 1],
    label: toy && t('home.levelDone', { n: toy.level }),
    onClick: () => wind(toy),
  }))));
  return el('div', { class: 'home-shelf home-shelf--before' }, boards);
}
