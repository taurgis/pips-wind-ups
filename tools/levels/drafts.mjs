/**
 * The levels that are not in the game yet: the set files of pages 2 to 5, and the
 * 160 drafts of the research. The game itself reads `src/levels/index.js`.
 */
import { readFileSync } from 'node:fs';
import { LEVELS } from '../../src/levels/index.js';
import { setOf } from '../../src/shared/campaign.js';
import set06 from '../../src/levels/set-06.js';
import set07 from '../../src/levels/set-07.js';
import set08 from '../../src/levels/set-08.js';
import set09 from '../../src/levels/set-09.js';
import set10 from '../../src/levels/set-10.js';
import set11 from '../../src/levels/set-11.js';
import set12 from '../../src/levels/set-12.js';
import set13 from '../../src/levels/set-13.js';
import set14 from '../../src/levels/set-14.js';
import set15 from '../../src/levels/set-15.js';
import set16 from '../../src/levels/set-16.js';
import set17 from '../../src/levels/set-17.js';
import set18 from '../../src/levels/set-18.js';
import set19 from '../../src/levels/set-19.js';
import set20 from '../../src/levels/set-20.js';
import set21 from '../../src/levels/set-21.js';
import set22 from '../../src/levels/set-22.js';
import set23 from '../../src/levels/set-23.js';
import set24 from '../../src/levels/set-24.js';
import set25 from '../../src/levels/set-25.js';

const SETS = [
  set06, set07, set08, set09, set10,
  set11, set12, set13, set14, set15,
  set16, set17, set18, set19, set20,
  set21, set22, set23, set24, set25,
];

/** Each set file holds levels of its own set only, in order. */
export const misplaced = () => SETS.flat().flatMap((levels, i) => levels
  .filter((level, at) => setOf(level.id) !== i + FIRST_SET || (at > 0 && level.id <= levels[at - 1].id))
  .map((level) => `level ${level.id}: does not belong here in set-${String(i + FIRST_SET).padStart(2, '0')}.js`));
const FIRST_SET = 6;

const inGame = new Set(LEVELS.map((level) => level.id));

/** Every level of a set file that the game does not have yet. */
export const SET_LEVELS = SETS.flat().filter((level) => !inGame.has(level.id));

const read = (path) => JSON.parse(readFileSync(new URL(`../../docs/reference/${path}`, import.meta.url), 'utf8'));

/**
 * The drafts of the research: 160 layouts for levels 41 to 200
 * (level-variety) and, for the places that need two taps ahead, one more each
 * (kids-fun). Nobody looked at them.
 */
export function researchDrafts() {
  const drafts = read('level-variety/drafts.json').map(({ id, level }) => ({ id, level }));
  const look = read('kids-fun/look-drafts.json').map(({ id, level }) => ({ id, level }));
  return [...drafts, ...look];
}
