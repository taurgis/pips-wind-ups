/**
 * @file The one half-played level that Play comes back to: in memory as it was
 * left, and in the save as the toys that were tapped, so that it is still there
 * after the app was closed or reloaded.
 */

import { createVisit } from '../core/feats.js';
import { createSession } from '../core/session.js';

/**
 * Back in the middle of a level: the lesson's hand moves on past the toys that
 * have gone already, as if they had just been tapped.
 */
export function catchUp({ level, position }, ui) {
  const gone = (i) => Boolean((position.gone >> i) & 1);
  const hand = level.hand ?? [];
  const others = level.toys.map((_, i) => i).filter((i) => !hand.includes(i));
  for (const toy of [...hand, ...others].filter(gone)) ui.tapped(toy, 'drive');
}

/** A position that comes back is never given back as a dead end. */
export function leaveDeadEnd(session) {
  if (session.stuck) session.undo();
}

/**
 * @param {{ get(): import('../contracts.js').Halfway | null,
 *   set(halfway: import('../contracts.js').Halfway | null): void }} store the save's `halfway`
 */
export function createKept(store) {
  /** `{ session, before, visit, wished }` of the last unsolved level that was left. */
  let left = null;

  /** The stored taps played again; null when they are of another level, or no longer fit this one. */
  function replay(level) {
    const halfway = store.get();
    if (halfway?.level !== level.id) return null;
    const session = createSession(level);
    const fits = halfway.taps.every((toy) => toy < level.toys.length && session.tap(toy).type === 'drive');
    if (!fits || session.solved) return null;
    const visit = { level, feats: createVisit(level, { seen: halfway.seen }), result: null };
    return { session, before: null, visit, wished: halfway.wished };
  }

  /** Nothing of this level is kept in the save any more. */
  function done(id) {
    if (store.get()?.level === id) store.set(null);
  }

  return {
    /** What to go on with in this level, or null. */
    take(level) {
      if (left?.session.level !== level) return replay(level);
      const found = left;
      left = null;
      return found;
    },
    /** An unsolved level is left. */
    leave(parts) {
      left = parts;
    },
    /**
     * After every change of an open level: store what a reload must not lose. The tap that solves it
     * is not stored: until the solving itself is (`done`), the level comes back one tap before it.
     */
    note(session, visit, wished) {
      const { id, own } = session.level;
      if (own || session.solved) return;
      if (!session.taps) return done(id);
      store.set({ level: id, taps: session.path, wished, seen: visit.feats.seen() });
    },
    done,
    /** The level held in memory is let go; the save is someone else's to clear. */
    clear() {
      left = null;
    },
  };
}
