/** @file What the grown-ups corner says about the playing: the engine's summary of a journey, with this game's rooms and words. */

import { journeyProgress } from 'pips-engine/ui/settings/progress-journey.js';
import { registerMessages, t } from '../i18n/index.js';
import { LEVELS_PER_SET, roomOf, roomOfSet, setCount } from '../shared/campaign.js';
import playWords from '../ui/play/messages.js';
import messages from './progress-messages.js';

registerMessages('play', playWords);
registerMessages('progress', messages);

/**
 * @param {import('../platform/store.js').Save} save
 * @param {number} levelCount how many levels the game has
 * @param {number|null} next the level the child is at, or null when all are solved
 * @returns {import('pips-engine/ui/settings/corner-progress.js').Progress}
 */
export function progressOf({ solved, feats }, levelCount, next) {
  const sets = Array.from({ length: setCount(levelCount) }, (_, i) => i + 1);
  const places = [...new Set(sets.map(roomOfSet))].map((room) => ({
    name: t(`home.room.${room}`),
    done: solved.filter((id) => roomOf(id) === room).length,
    of: sets.filter((set) => roomOfSet(set) === room).length * LEVELS_PER_SET,
    here: next !== null && roomOf(next) === room,
  }));
  return journeyProgress({ places, clever: feats.map((feat) => t(`play.earned.line.${feat}`)), about: t('progress.about'), ask: t('progress.ask') });
}
