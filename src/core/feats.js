/**
 * @file What a child really achieved in one visit to a level (docs/fun-plan.md,
 * R1). A visit lasts from opening a level until it is solved or another one
 * opens. No DOM and no chance.
 */

import { lulls } from './toys.js';

/**
 * Every clever moment, the rarest first: of the moments of one visit, the first
 * that is new to the child is the one that counts. Only these names are saved.
 * `parade` and `wish` are a wish that was granted (docs/fun-plan.md, F3).
 */
export const FEATS = Object.freeze(['own', 'jack', 'hush', 'parade', 'wish', 'plan', 'think', 'again']);

/** @param {import('../contracts.js').Outcome} outcome a music box put a toy to sleep */
const lulled = (outcome) => outcome.type === 'drive'
  && outcome.steps.some((step) => step.kind === 'drive'
    && step.drivers.some((driver) => driver.wakes.some((wake) => wake.effect === 'lull')));

/**
 * @param {import('../contracts.js').Level} level
 * @param {{ own?: boolean, seen?: import('../contracts.js').Halfway['seen'] }} [options]
 *   `own`: the child made this mat. `seen`: what this visit had seen before the app was closed
 */
export function createVisit(level, { own = false, seen } = {}) {
  let stuck = Boolean(seen?.stuck);
  let slept = Boolean(seen?.slept);
  // A lesson that shows the way with a hand is not solved without help.
  let pointed = Boolean(level.hand?.length || seen?.pointed);
  /** The kinds of wish that came true: they stay, also after Start over or Step back. */
  const wished = new Set(seen?.wished);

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

    /** Pip's wish came true: `parade`, or `wish` for a toy that was home in time. */
    granted(name) {
      wished.add(name);
    },

    /** What the visit has seen, to be kept with a half-played level. */
    seen: () => ({ stuck, slept, pointed, wished: [...wished] }),

    /** The mat is empty. @returns {string[]} the moments of this visit, in the order of `FEATS` */
    moments() {
      // A mat of the child's own brings nothing but its own moment (docs/fun-plan.md, F6b).
      if (own) return level.toys.some((toy) => toy.sleep) ? ['own'] : [];
      const alone = !stuck && !pointed;
      const thought = level.dots >= 2;
      const met = {
        jack: alone && thought && Boolean(level.jacks?.length),
        hush: thought && !slept && level.toys.some((toy) => lulls(toy.kind)),
        parade: wished.has('parade'),
        wish: wished.has('wish'),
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
