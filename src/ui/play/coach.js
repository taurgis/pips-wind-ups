/**
 * @file When Pip helps (docs/design.md section 5): which line he says, where the
 * hand points and what his question lights on the mat. No DOM, so the tests run
 * it as it is.
 *
 * He helps in three steps. First he asks who can wake a sleeper and lights it,
 * then who is in the way and lights its road, and only then points at a toy. The
 * next step comes with a tap on Pip, after quiet seconds or after another dead
 * end. A toy that drives off and leaves the mat solvable starts again at the first.
 *
 * While a wish is open (docs/fun-plan.md, F3) he says that instead, and offers
 * no help of his own: his hand knows the way off the mat, not the way to the
 * wish. A tap on him says the wish once more.
 */

import { wishLine } from './wish.js';

/** @internal Seconds without a sign of life before the next step. Each ignored hand adds this much again. */
export const QUIET = 25;
/** @internal Seconds a helping hand stays before it counts as ignored. */
export const SHOWN = 8;
/** @internal Seconds a passing line stays. */
export const PASSING = 5;
/** @internal Seconds without a tap on a toy before a tap on Pip may bring the hand. */
export const UNTAPPED = 10;
/** @internal Seconds the hand of a new idea waits, so that the child tries first. */
export const TRY_FIRST = 8;
/** The first level where it waits: levels 1 to 40 keep their opening. */
const TRY_FIRST_FROM = 41;
/** Dead ends in one level before the first help. */
const DEAD_ENDS = 2;
/** The question of step 1 and of step 2. */
const QUESTIONS = ['play.askWake', 'play.askWay'];

/**
 * @param {{ getHint(): number | null, getHelp?(): import('../../contracts.js').Help | null }} options
 */
export function createCoach({ getHint, getHelp = () => null }) {
  /** Levels whose lesson the child has followed: no hand on a replay. */
  const learned = new Set();
  let level = null;
  /** The wish that is on, as the game sees it. */
  let wished = null;
  let done = false;
  let stuck = false;
  /** Whether a toy on the mat is asleep: what a dead end says hangs on it. */
  let asleep = true;
  let inChest = 0;
  let teach = null;
  let passing = null; // { key, mood, left }
  let after = null; // { key, mood }: said when nothing else has to be
  let help = null; // { toy | null for Step back, time, afterDeadEnd }
  let asked = null; // the look that goes with a question
  let step = 0; // the last step taken in this position: 0 none, 3 the hand
  let hands = [];
  let followed = 0;
  let quiet = 0;
  let untapped = 0;
  let resting = false; // a finger rests on a toy: the child is thinking
  let driving = false; // a toy is on its way, so what was asked is out of date
  let recalled = false; // the lesson's line has been asked for again
  let shy = 0; // seconds the lesson's hand still waits
  let unsaid = false; // the lesson's line waits for a first tap or for the hand
  let ignored = 0;
  let deadEnds = 0;
  let helpAt = DEAD_ENDS;

  const say = (key, mood = 'talk', left = PASSING, vars = null) => {
    passing = { key, mood, left, vars };
  };

  /** Pip says what the wish is, for as long as any passing line. */
  function sayWish() {
    const { key, vars } = wishLine(wished);
    say(key, 'talk', PASSING, vars);
  }

  /** Back to the start of the three steps. */
  function forget() {
    step = 0;
    asked = null;
    recalled = false;
  }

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

  /** What comes after the last step: a question with its look, or 3, the hand. */
  function upcoming() {
    const facts = step < 2 ? getHelp() : null;
    if (!facts) return { to: 3 };
    if (step === 0) return { to: 1, view: facts.wake };
    return facts.by >= 0 || facts.jack !== undefined ? { to: 2, view: facts.way } : { to: 3 };
  }

  /** @param {{ to: number, view?: import('../../contracts.js').Look }} next */
  function ask({ to, view }) {
    step = to;
    asked = view;
    passing = null;
    quiet = 0;
  }

  /** Step 3: the hand on a toy that keeps the level solvable. */
  function point(afterDeadEnd) {
    quiet = 0;
    const toy = getHint();
    if (toy === null || toy === undefined) return;
    step = 3;
    asked = null;
    help = { toy, time: 0, afterDeadEnd };
    say('play.try', 'point', SHOWN);
  }

  function leftDeadEnd() {
    // While a wish is open, he only says the wish.
    if (wished?.state === 'open') return;
    // The first dead end brings nothing, unless Pip had asked something already.
    if (hands.length || (!step && deadEnds < DEAD_ENDS)) return;
    const next = upcoming();
    if (next.to < 3) ask(next);
    else if (deadEnds >= helpAt) point(true);
  }

  return {
    get stuck() { return stuck; },

    /** The last drive missed the wish: Step back brings it back. */
    get missed() { return Boolean(level && !done && wished?.fresh); },

    /** @returns {{ key: string, mood: string, vars?: Object } | null} */
    get line() {
      if (!level || done) return null;
      if (stuck) return { key: asleep ? 'play.stuck' : 'play.stuckRoad', mood: 'oops' };
      if (wished?.fresh) return { key: wished.kind === 'first' ? 'play.wish.gone' : 'play.wish.few', mood: 'oops' };
      if (passing) return { key: passing.key, mood: passing.mood, ...(passing.vars && { vars: passing.vars }) };
      if (asked && !driving) return { key: QUESTIONS[step - 1], mood: 'talk' };
      return teach && !unsaid ? { key: teach, mood: 'talk' } : null;
    },

    /** @returns {{ toy: number, undo?: undefined } | { undo: true, toy?: undefined } | null} what the hand points at */
    get target() {
      if (!level || done) return null;
      if (help) return help.toy === null ? { undo: true } : { toy: help.toy };
      if (stuck || !hands.length || shy > 0) return null;
      return { toy: hands[0] };
    },

    /** @returns {import('../../contracts.js').Look | null} what the question lights */
    get light() {
      return !level || done || stuck || driving ? null : asked;
    },

    /**
     * A level opens. The same level again before it was solved means Start over,
     * which keeps the count of dead ends.
     * @param {import('../../contracts.js').Level} next
     * @param {boolean} [resumed] it goes on where it was, so Pip does not introduce it again
     */
    start(next, resumed = false) {
      const again = level?.id === next.id && !done;
      const fromDeadEnd = again && stuck;
      if (!again) {
        after = null;
        deadEnds = 0;
        helpAt = DEAD_ENDS;
        ignored = 0;
      }
      // Start over out of a dead end goes on to the next step, about the fresh mat.
      if (!fromDeadEnd) forget();
      else asked = null;
      level = next;
      wished = null;
      done = false;
      stuck = false;
      inChest = 0;
      quiet = 0;
      untapped = 0;
      resting = false;
      driving = false;
      help = null;
      passing = null;
      followed = 0;
      hands = learned.has(level.id) ? [] : [...(level.hand ?? [])];
      teach = resumed ? null : level.teach ?? null;
      const tryFirst = level.id >= TRY_FIRST_FROM && Boolean(teach) && hands.length > 0;
      shy = tryFirst ? TRY_FIRST : 0;
      unsaid = tryFirst;
      if (fromDeadEnd) leftDeadEnd();
    },

    /**
     * The wish that is on, or null. It follows `sync`, after every change of the mat.
     * @param {import('../../contracts.js').WishView | null} next
     */
    wish(next) {
      if (!level) return;
      const before = wished;
      wished = next;
      if (!next) return;
      // The first time: Pip says the wish where a lesson would be, without a lesson's hand.
      if (!before) {
        if (next.state === 'open') sayWish();
        teach = null;
        unsaid = false;
        shy = 0;
        hands = [];
      }
      if (next.state === 'open') {
        forget();
        if (help?.toy !== null) help = null;
      }
      if (next.fresh && !before?.fresh) {
        passing = null;
        quiet = 0;
      } else if (!next.fresh && help?.toy === null && !stuck) help = null;
      if (before?.state === 'open' && next.state === 'granted') say('play.wish.done', 'cheer');
    },

    /** @param {{ inChest: number, stuck: boolean, asleep?: boolean }} state */
    sync(state) {
      if (!level) return;
      driving = false;
      asleep = state.asleep ?? true;
      // Step back in the middle of a lesson: its next toy may not fit any more.
      if (state.inChest < inChest && followed > 0) hands = [];
      const moved = state.inChest !== inChest;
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
      } else if (!state.stuck && moved) {
        forget();
      }
    },

    /** @param {number} toy @param {'ignored'|'asleep'|'blocked'|'drive'} type */
    tapped(toy, type) {
      if (!level || done) return;
      quiet = 0;
      untapped = 0;
      if (type === 'ignored') return;
      const first = unsaid;
      unsaid = false;
      const friend = level.toys[toy]?.pair;
      const meant = (other) => other === toy || other === friend;
      if (help) endHelp(help.toy !== null && meant(help.toy));
      if (hands.length && meant(hands[0])) {
        hands.shift();
        followed += 1;
        if (!hands.length) learned.add(level.id);
      }
      if (type === 'drive') {
        driving = true;
        // The line did its work, and the bubble must not cover the chest. A line
        // that only now appears stays for one more drive.
        if (!first) teach = null;
        passing = null;
      } else if (type === 'asleep' && !stuck) {
        say('play.sleeper');
      }
    },

    /** A tap on Pip: the lesson once more, or the next step. */
    askPip() {
      if (!level || done || driving) return;
      quiet = 0;
      unsaid = false;
      // At a dead end or after a missed wish he says "Step back?" again.
      if (stuck || wished?.fresh) return;
      if (wished?.state === 'open') {
        sayWish();
        return;
      }
      if (help) {
        help.time = 0;
        say('play.try', 'point', SHOWN);
        return;
      }
      passing = null;
      // The lesson's hand is there already.
      if (hands.length) {
        teach = level.teach ?? teach;
        return;
      }
      if (level.teach && !recalled && !step) {
        teach = level.teach;
        recalled = true;
        return;
      }
      const next = upcoming();
      if (next.to < 3) ask(next);
      // No hand right after a tap, or he would solve the level tap by tap.
      else if (deadEnds > 0 || untapped >= UNTAPPED) point(false);
    },

    /** A finger lands on a toy (`on`), or leaves it: looking is a sign of life. */
    looking(on) {
      resting = on;
      quiet = 0;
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
      untapped += dt;
      if (shy > 0) {
        shy -= dt;
        if (shy <= 0) {
          unsaid = false;
          changed = true;
        }
      }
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
      if (resting) return changed;
      quiet += dt;
      if (quiet < QUIET * (1 + Math.min(ignored, 3))) return changed;
      quiet = 0;
      if (stuck || wished?.fresh) {
        help = { toy: null, time: 0, afterDeadEnd: false };
      } else if (wished?.state === 'open') {
        return changed;
      } else if (!hands.length) {
        const next = upcoming();
        if (next.to < 3) ask(next);
        else point(false);
      }
      return true;
    },

    stop() {
      level = null;
      after = null;
    },
  };
}
