/**
 * @file What a child really achieved in one visit to a level (docs/fun-plan.md,
 * R1). A visit lasts from opening a level until it is solved or another one
 * opens. No DOM and no chance.
 */

import { lulls } from './toys.js';

/**
 * Every clever moment, the rarest first: of the moments of one visit, the first
 * that is new to the child is the one that counts. Only these names are saved.
 * `parade` and `wish` come with the wishes of F3.
 */
export const FEATS = Object.freeze(['own', 'jack', 'hush', 'parade', 'wish', 'plan', 'think', 'again']);

/** @param {import('../contracts.js').Outcome} outcome a music box put a toy to sleep */
const lulled = (outcome) => outcome.type === 'drive'
  && outcome.steps.some((step) => step.kind === 'drive'
    && step.drivers.some((driver) => driver.wakes.some((wake) => wake.effect === 'lull')));

/**
 * @param {import('../contracts.js').Level} level
 * @param {{ own?: boolean }} [options] `own`: the child made this mat
 */
export function createVisit(level, { own = false } = {}) {
  let stuck = false;
  let slept = false;
  // A lesson that shows the way with a hand is not solved without help.
  let pointed = Boolean(level.hand?.length);

  return {
    /** Every tap of the visit, also one that is taken back right after. */
    tapped(outcome) {
      if (outcome.type !== 'drive') return;
      if (outcome.stuck) stuck = true;
      if (lulled(outcome)) slept = true;
    },

    /** Pip's hand pointed at a toy. */
    pointed() {
      pointed = true;
    },

    /** The mat is empty. @returns {string[]} the moments of this visit, in the order of `FEATS` */
    moments() {
      const alone = !stuck && !pointed;
      const thought = level.dots >= 2;
      const met = {
        own: own && level.toys.some((toy) => toy.sleep),
        jack: alone && thought && Boolean(level.jacks?.length),
        hush: thought && !slept && level.toys.some((toy) => lulls(toy.kind)),
        plan: alone && level.dots === 3,
        think: alone && level.dots === 2,
        again: stuck,
      };
      return FEATS.filter((name) => met[name]);
    },
  };
}

/**
 * The one thing a solved level brings. A tidied set goes first, and the moments
 * of that visit wait for their next chance; a moment counts the first time only.
 *
 * @param {Object} visit
 * @param {number|null} visit.set the set that this level completed
 * @param {string[]} visit.moments from `moments()`
 * @param {string[]} visit.feats what the save holds already
 * @returns {import('../contracts.js').Earned | null}
 */
export function earn({ set, moments, feats }) {
  if (set) return { set };
  const feat = moments.find((name) => !feats.includes(name));
  return feat ? { feat } : null;
}
