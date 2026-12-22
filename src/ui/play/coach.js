/**
 * @file When Pip helps (docs/design.md section 5): which line he says and where
 * the hand points. No DOM, so the tests run it as it is.
 */

/** Seconds without a tap before Pip helps. Each ignored hand adds this much again. */
export const QUIET = 25;
/** Seconds a helping hand stays before it counts as ignored. */
export const SHOWN = 8;
/** Seconds a passing line stays. */
export const PASSING = 5;
/** Dead ends in one level before the first help. */
const DEAD_ENDS = 2;

/**
 * @param {{ getHint(): number | null }} options
 */
export function createCoach({ getHint }) {
  /** Levels whose lesson the child has followed: no hand on a replay. */
  const learned = new Set();
  let level = null;
  let done = false;
  let stuck = false;
  let inChest = 0;
  let teach = null;
  let passing = null; // { key, mood, left }
  let after = null; // { key, mood }: said when nothing else has to be
  let help = null; // { toy | null for Step back, time, afterDeadEnd }
  let hands = [];
  let followed = 0;
  let quiet = 0;
  let ignored = 0;
  let deadEnds = 0;
  let helpAt = DEAD_ENDS;

  const say = (key, mood = 'talk', left = PASSING) => {
    passing = { key, mood, left };
  };

  function endHelp(followedIt) {
    if (followedIt) {
      ignored = 0;
      if (help.afterDeadEnd) helpAt = deadEnds + 1;
    } else {
      ignored += 1;
      if (help.afterDeadEnd) helpAt = deadEnds + 1 + ignored;
    }
    help = null;
    quiet = 0;
    if (passing?.key === 'play.try') passing = null;
  }

  /** Point at a tap that keeps the level solvable, or at Step back when there is none. */
  function offerHelp(afterDeadEnd) {
    quiet = 0;
    if (stuck) {
      help = { toy: null, time: 0, afterDeadEnd: false };
      return;
    }
    if (hands.length) return; // the lesson's hand is already there
    const toy = getHint();
    if (toy === null || toy === undefined) return;
    help = { toy, time: 0, afterDeadEnd };
    say('play.try', 'point', SHOWN);
  }

  function leftDeadEnd() {
    if (deadEnds >= helpAt) offerHelp(true);
  }

  return {
    get stuck() { return stuck; },

    /** @returns {{ key: string, mood: string } | null} */
    get line() {
      if (!level || done) return null;
      if (stuck) return { key: 'play.stuck', mood: 'oops' };
      if (passing) return { key: passing.key, mood: passing.mood };
      return teach ? { key: teach, mood: 'talk' } : null;
    },

    /** @returns {{ toy: number } | { undo: true } | null} what the hand points at */
    get target() {
      if (!level || done) return null;
      if (help) return help.toy === null ? { undo: true } : { toy: help.toy };
      if (stuck || !hands.length) return null;
      return { toy: hands[0] };
    },

    /**
     * A level opens. The same level again before it was solved means Start over,
     * which keeps the count of dead ends.
     * @param {import('../../contracts.js').Level} next
     */
    start(next) {
      const again = level?.id === next.id && !done;
      const fromDeadEnd = again && stuck;
      if (!again) {
        after = null;
        deadEnds = 0;
        helpAt = DEAD_ENDS;
        ignored = 0;
      }
      level = next;
      done = false;
      stuck = false;
      inChest = 0;
      quiet = 0;
      help = null;
      passing = null;
      followed = 0;
      hands = learned.has(level.id) ? [] : [...(level.hand ?? [])];
      teach = level.teach ?? null;
      if (fromDeadEnd) leftDeadEnd();
    },

    /** @param {{ inChest: number, stuck: boolean }} state */
    sync(state) {
      if (!level) return;
      // Step back in the middle of a lesson: its next toy may not fit any more.
      if (state.inChest < inChest && followed > 0) hands = [];
      inChest = state.inChest;
      if (state.stuck && !stuck) {
        stuck = true;
        deadEnds += 1;
        help = null;
        passing = null;
        quiet = 0;
      } else if (!state.stuck && stuck) {
        stuck = false;
        help = null;
        quiet = 0;
        leftDeadEnd();
      }
    },

    /** @param {number} toy @param {'ignored'|'asleep'|'blocked'|'drive'} type */
    tapped(toy, type) {
      if (!level || done) return;
      quiet = 0;
      if (type === 'ignored') return;
      const friend = level.toys[toy]?.pair;
      const meant = (other) => other === toy || other === friend;
      if (help) endHelp(help.toy !== null && meant(help.toy));
      if (hands.length && meant(hands[0])) {
        hands.shift();
        followed += 1;
        if (!hands.length) learned.add(level.id);
      }
      if (type === 'drive') {
        // The line did its work, and the bubble must not cover the chest.
        teach = null;
        passing = null;
      } else if (type === 'asleep' && !stuck) {
        say('play.sleeper');
      }
    },

    /** A line from outside the coach. */
    say(key, mood) {
      say(key, mood);
    },

    /**
     * A line that can wait: it comes after a dead end, the lesson's line and
     * any passing line, and is dropped when the level ends first.
     */
    sayAfter(key, mood) {
      after = { key, mood };
    },

    solved() {
      if (!level) return;
      done = true;
      help = null;
      learned.add(level.id);
    },

    /** @param {number} dt seconds @returns {boolean} whether the line or the hand changed */
    update(dt) {
      if (!level || done) return false;
      let changed = false;
      if (passing) {
        passing.left -= dt;
        if (passing.left <= 0) {
          passing = null;
          changed = true;
        }
      }
      // A lesson's line stays until a toy drives, and a dead end until it is undone.
      if (after && !stuck && !teach && !passing && !help) {
        say(after.key, after.mood);
        after = null;
        return true;
      }
      if (help) {
        help.time += dt;
        if (help.time >= SHOWN) {
          endHelp(false);
          changed = true;
        }
        return changed;
      }
      quiet += dt;
      if (quiet < QUIET * (1 + Math.min(ignored, 3))) return changed;
      offerHelp(false);
      return true;
    },

    stop() {
      level = null;
      after = null;
    },
  };
}
