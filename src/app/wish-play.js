/**
 * @file A wish from Pip while a level is played (docs/fun-plan.md, F3): which toy
 * wears the party hat, how the wish stands and what happens when it comes true.
 * `core/wish.js` judges it; nothing of it is saved.
 */

import { compile } from '../core/rules.js';
import { createWish } from '../core/wish.js';

/** @typedef {import('../contracts.js').Level} Level */
/** @typedef {import('../contracts.js').Position} Position */

/**
 * @param {Object} deps
 * @param {import('../contracts.js').Board} deps.board
 * @param {(action: () => void) => void} deps.guard a broken picture must not end the level
 */
export function createWishPlay({ board, guard }) {
  /** The level whose wish is on, its judge, and what the card and the strip show of it. */
  let level = null;
  let judge = null;
  let asked = null;

  /** @param {Level} of @returns {import('../contracts.js').WishOffer | null} */
  function offer(of) {
    const { wish } = of;
    if (!wish) return null;
    if (wish.parade !== undefined) return { kind: 'parade', count: wish.parade, picture: null };
    const toy = of.toys[wish.toy];
    let picture = null;
    guard(() => {
      picture = board.portrait(toy.kind, toy.color, undefined, true);
    });
    return { kind: 'first', count: wish.keys, picture };
  }

  /** @param {Position[]} trail @returns {import('../contracts.js').WishView | null} */
  function view(trail) {
    if (!judge) return null;
    const { keys, state } = judge.judge(trail);
    const fresh = state === 'missed' && trail.length > 1 && judge.judge(trail.slice(0, -1)).state === 'open';
    return { ...asked, left: keys, state, fresh };
  }

  return {
    offer,
    view,
    /** A level is on the board; with `wanted`, its wish too. */
    open(next, wanted) {
      level = wanted && next.wish ? next : null;
      judge = level && createWish(compile(level), level.wish);
      asked = level && offer(level);
    },
    get on() { return Boolean(judge); },
    /** Whether it can still come true from the end of the trail: where Step back goes after a miss. */
    canGrant: (trail) => !judge || judge.canGrant(trail),
    /** The hat on the toy that should go first, until it has; returns how the wish stands. */
    show(trail) {
      const now = view(trail);
      if (now) board.hat(now.kind === 'first' && now.state !== 'granted' ? level.wish.toy : -1);
      return now;
    },
    /** It came true with `outcome`: a hat flies, from the toy that was wished home or the last of the parade. */
    cheer(outcome) {
      const drives = outcome.steps.filter((step) => step.kind === 'drive');
      board.tossHat(asked.kind === 'first' ? level.wish.toy : drives.at(-1).drivers.at(-1).toy);
      board.pipMood('cheer');
    },
    /** The clever moment a granted wish is (core/feats.js). */
    get moment() { return asked?.kind === 'parade' ? 'parade' : 'wish'; },
  };
}
