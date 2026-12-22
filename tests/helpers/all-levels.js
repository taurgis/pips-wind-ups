/** All 200 levels as the game will have them: the live ones and the pages that are drafts still. */
import { LEVELS } from '../../src/levels/index.js';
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

const drafts = [set06, set07, set08, set09, set10, set11, set12, set13, set14, set15, set16, set17, set18, set19, set20, set21, set22, set23, set24, set25];

/** The live levels, then each draft set whose numbers are not live yet. */
export const ALL_LEVELS = Object.freeze([...LEVELS, ...drafts.flat().filter((level) => level.id > LEVELS.length)]);
