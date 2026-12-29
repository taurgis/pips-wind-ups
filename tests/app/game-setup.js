/**
 * The game screen as the tests of app/game.js set it up: the real rules, and
 * stand-ins for the board, the sound and the play screen.
 */
import { createGame } from '../../src/app/game.js';
import { createSession } from '../../src/core/session.js';
import { LEVELS } from '../../src/levels/index.js';
import { installBrowser, settle } from 'pips-engine/testing/fake-browser.js';

export const LEVEL = LEVELS[0];

/** A game that ends at level 40, for what happens at the end: pages that go live must not move it. */
export const ONE_PAGE = LEVELS.slice(0, 40);

/** Every level number from 1 to `last`. */
export const upTo = (last) => Array.from({ length: last }, (_, i) => i + 1);

/** Taps that solve the level from its start, read from the rules. */
export function solution(level) {
  const session = createSession(level);
  const taps = [];
  while (!session.solved) {
    taps.push(session.hint());
    session.tap(taps.at(-1));
  }
  return taps;
}

/** The toys of `level` that drive from the start, in the order of the level. */
export const free = (level) => createSession(level).canGo();

/** A first tap that leaves `level` without a solution. */
export const wrongTap = (level) => free(level).find((toy) => {
  const trial = createSession(level);
  trial.tap(toy);
  return trial.stuck;
});

export const START = { gone: 0, stirred: 0, lulled: 0, beat: 0 };

/**
 * The game on a board whose animations end when the test says so.
 * @param {{ broken?: boolean, portrait?: (...args: any[]) => any, solved?: (id: number, moments: string[]) => any,
 *           rest?: 'limit'|'break'|null, levels?: import('../../src/contracts.js').Level[] }} [options]
 *   `broken`: every sound throws; `solved` stands in for `app/state.js` (and may give its own list of
 *   solved levels); `rest` is what follows a level; `halfway` stands in for the save's half-played level.
 *   `reports` is a test's context: what throws is thrown again by pips-engine's `app/guard.js` on the
 *   page's timers, so for that test those are the fake page's, and `browser.errors` hears it
 */
export function setUp({
  broken = false, portrait = () => null, solved = () => ({ isNew: true, earned: null }), rest = null, levels = LEVELS,
  halfway, reports,
} = {}) {
  const browser = installBrowser();
  reports?.mock.method(globalThis, 'setTimeout', (run, ms) => browser.window.setTimeout(run, ms));
  const seen = {
    plays: [], shown: [], synced: [], tapped: [], sounds: [], cards: [], nods: [], started: [], resumed: [], solved: [],
    moments: [], details: [], arrivals: [], held: false,
    busy: false, parties: 0, after: [], moreTime: [], looks: [], releases: 0, nights: [], evenings: 0, insets: null,
    moods: [], hats: [], tosses: [], wishes: [], dropped: [],
  };
  let callbacks = null;
  const sound = (name, detail) => {
    seen.sounds.push(name);
    seen.details.push([name, detail]);
    if (broken) throw new Error(`no sound ${name}`);
  };
  const game = createGame({
    root: browser.document.body,
    board: {
      load() {},
      setInsets: (insets) => { seen.insets = insets; },
      goodNight: (toy, onCue) => {
        seen.nights.push([toy.kind, toy.color]);
        seen.nightCue = onCue;
        return Promise.resolve();
      },
      pipMood: (mood) => seen.moods.push(mood),
      hat: (toy) => seen.hats.push(toy),
      tossHat: (toy) => seen.tosses.push(toy),
      party: () => { seen.parties += 1; },
      screenOf: () => ({ x: 0, y: 0 }),
      portrait,
      nod: (toy, place) => seen.nods.push([toy, place]),
      arrive(newRoom) {
        seen.arrivals.push(newRoom);
        return new Promise((resolve) => { seen.arrived = resolve; });
      },
      look: (view) => seen.looks.push(view),
      show: (position) => seen.shown.push({ ...position }),
      play(outcome, onCue) {
        return new Promise((resolve, reject) => seen.plays.push({ outcome, onCue, resolve, reject }));
      },
    },
    audio: { sfx: sound, scene: sound, pipSay: sound },
    reader: { speak() {}, stop() {}, canSpeak: () => false },
    dropped: (toy) => seen.dropped.push(toy),
    levels,
    roomFor: () => null,
    onSolved(levelId, moments) {
      seen.solved.push(levelId);
      seen.moments.push(moments);
      // As a child who plays in order: every level up to this one, unless `solved` says otherwise.
      return { solved: upTo(levelId), ...solved(levelId, moments) };
    },
    restNow: () => rest,
    onMoreTime: (granted) => seen.moreTime.push(granted),
    onHome() {},
    onShelf() {},
    halfway,
    releaseFingers: () => { seen.releases += 1; },
    createUi(_root, given) {
      callbacks = given;
      return {
        start: (level, resumed) => {
          seen.started.push(level);
          seen.resumed.push(Boolean(resumed));
        },
        sync: (state) => seen.synced.push(state),
        tapped: (toy) => seen.tapped.push(toy),
        busy: (next) => { seen.busy = next; },
        hold: (next) => { seen.held = next; },
        wish: (view) => seen.wishes.push(view),
        solved: (card) => seen.cards.push(card),
        pipAt() {},
        covers: () => ({ bottom: 200 }),
        evening: () => { seen.evenings += 1; },
        pipSaysAfter: (key, mood) => seen.after.push([key, mood]),
        update() {},
        close() {},
      };
    },
  });
  game.start(LEVEL.id);
  /** Let the board finish until no tap waits any more. */
  async function drain() {
    while (game.busy) {
      seen.plays.at(-1).resolve();
      await settle();
    }
  }
  return {
    browser, game, seen, drain,
    ui: () => callbacks,
    /** The board finishes the animation it was given last. */
    async finish() {
      seen.plays.at(-1).resolve();
      await settle();
    },
  };
}
