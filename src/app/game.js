/**
 * @file The game screen: it connects the session (what happens), the board (the
 * picture), the play buttons and the sound.
 *
 * While a finger rests on a toy, or the keyboard's marker stands on one, the
 * board shows what a tap would do, and otherwise what Pip asks about. Not while
 * it plays (`mat-lights.js`).
 *
 * While the board plays, up to three next taps wait their turn. Undo, Start over
 * and Home act at once: the board snaps to the new position, and the old
 * animation and the waiting taps are forgotten.
 *
 * Start over and Home are easy to hit by accident, so neither loses the level:
 * Step back brings back what Start over took away, and after Home it goes on.
 *
 * What the child achieved is followed for one visit (`core/feats.js`): Start
 * over and Home make no dead end forgotten.
 *
 * A tidied room ends calmly (docs/fun-plan.md, F5): no party, but evening, the
 * room's toy going to sleep on the mat, and a card at the edge that the board
 * makes room for. Nothing starts by itself from there.
 *
 * After any other level the card leads on, and with two mats open it offers
 * both (`onward.js`). Again offers Pip's wish where the level has one
 * (`wish-play.js`): a second goal that costs nothing to miss.
 *
 * A mat of one's own (`make.js`) has no number or wish and is in no `solved`.
 */

import { createVisit } from '../core/feats.js';
import { createSession } from '../core/session.js';
import { buzz } from '../platform/buzz.js';
import { isCalm } from '../ui/base/calm.js';
import { readInsets } from '../ui/base/layout.js';
import { createPlayUi } from '../ui/play/index.js';
import { createArrival } from './arrival.js';
import { catchUp, createKept, leaveDeadEnd } from './kept-level.js';
import { dusk } from './evening.js';
import { cuesFor } from './cues.js';
import { createFinale } from './finale.js';
import { guard, report } from 'pips-engine/app/guard.js';
import { createMatLights } from './mat-lights.js';
import { onwardFrom } from './onward.js';
import { prizeOf } from './shelf.js';
import { createWishPlay } from './wish-play.js';

const countBits = (mask) => mask.toString(2).replaceAll('0', '').length;

/** How long the full chest and the stars are seen before the card covers them. */
const CHEER_MS = 900;
/** How long after the card appears its toy has hopped in and winds up. */
const HOP_MS = 250;
/** How many taps wait while the board plays: as many as a child's quick run over the arrows. */
const WAITING = 3;

/** Moods of Pip that the board cannot see for itself. */
const BOARD_MOODS = ['point', 'tired'];

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {import('../contracts.js').Board} deps.board
 * @param {import('../contracts.js').Audio} deps.audio
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {import('../contracts.js').Level[]} deps.levels
 * @param {(room: number, levelId: number) => import('../contracts.js').Room} deps.roomFor
 * @param {(levelId: number, moments: string[]) =>
 *   { isNew: boolean, earned: import('../contracts.js').Earned | null, solved: number[] }} deps.onSolved
 *   stores it and the one thing it earned, and returns every solved level (`app/state.js`)
 * @param {() => import('../contracts.js').Rest} deps.restNow asked after a solved level: what rest follows?
 * @param {(granted: () => void) => void} deps.onMoreTime the sum for a grown-up; `granted` runs with the time added
 * @param {() => boolean} deps.leftHanded the buttons stand at the other side
 * @param {() => void} deps.onSoundOn the child asked for sound in Pip's bubble
 * @param {() => void} deps.onHome
 * @param {() => void} deps.onShelf the shelf, after the last level
 * @param {() => void} [deps.releaseFingers] the fingers that are down no longer count
 * @param {() => void} [deps.restTaps] a level has just opened: its mat takes no tap yet
 * @param {(swap: () => void) => unknown} [deps.pass] goes over to the next level with no hard cut
 * @param {(toy: number) => void} [deps.dropped] a tap on a toy that cannot be kept for its turn
 * @param {typeof createPlayUi} [deps.createUi] a test passes its own, so that it needs no page
 * @param {Parameters<typeof createKept>[0]} [deps.halfway] the half-played level in the save
 */
export function createGame({
  root, board, audio, reader, levels, roomFor, onSolved, restNow, onMoreTime, leftHanded, onSoundOn, onHome, onShelf,
  releaseFingers = () => {}, restTaps, createUi = createPlayUi, halfway = { get: () => null, set() {} }, pass = (swap) => swap(), dropped = () => {},
}) {
  let level = null;
  /** Set while a mat of the child's own is played. @type {import('../contracts-mats.js').OwnPlay | null} */
  let own = null;
  let session = null;
  /** The session that Start over replaced, until a toy drives: Step back brings it back. */
  let before = null;
  /** `{ level, feats, result }`: the visit to a level; `result` is what solving it brought. */
  let visit = null;
  const kept = createKept(halfway);
  let busy = false;
  /** The toy of the last hint: Pip looks at it before he points. */
  let hinted;
  /** Toys tapped while the board plays, the first one next. */
  let waiting = [];
  let recorded = false;
  let run = 0;
  let told = null; // what the last tap did, for the buttons over the board
  /** The levels that Next and the other mat open from the card. */
  let onward = null;
  let aside = null;

  const note = () => kept.note(session, visit, wishes.on);
  const newVisit = () => ({ level, feats: createVisit(level, { own: Boolean(own) }), result: null });
  const sfx = (name, detail) => guard(() => audio.sfx(name, detail));
  const feel = (ms) => {
    if (!isCalm()) buzz(ms);
  };
  const lights = createMatLights({ board, guard, still: () => (session && !busy && !session.solved ? session : null) });

  const ui = createUi(root, {
    onUndo: undo,
    onRestart: restart,
    onNext: () => pass(() => start(onward.id)),
    onOther: () => pass(() => start(aside.id)),
    onAgain: () => (own ? start(null, false, own) : start(level.id, true)),
    onHome: () => onHome(),
    onChange: () => own?.leave(),
    onShelf: () => onShelf(),
    onMoreTime,
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    readingSilenced: () => reader.silenced(),
    onSoundOn,
    leftHanded,
    // Pip asks for a toy only to point his hand at it.
    getHint() {
      const toy = session.hint();
      hinted = toy ?? undefined;
      if (toy !== null) {
        visit.feats.pointed();
        note();
      }
      return toy;
    },
    getHelp: () => session.help(),
    onLight: lights.ask,
    onPip() {
      lights.unmark();
      board.pipMood('cheer');
    },
    locate: (toy) => board.screenOf(toy),
    onPipSay(text, mood) {
      guard(() => audio.pipSay(text, mood));
      if (BOARD_MOODS.includes(mood)) board.pipMood(mood, mood === 'point' ? hinted : undefined);
    },
  });

  const arrival = createArrival(board, ui, report, restTaps);
  const finale = createFinale({ board, ui, sfx, guard });
  const wishes = createWishPlay({ board, guard });

  function setBusy(next) {
    busy = next;
    ui.busy(next);
  }

  function look(toy) {
    // Not inside the call: a play screen without `looking` must still light the road.
    const finger = lights.look(toy);
    ui.looking?.(finger);
  }

  /** Forget the animation that is running, the taps that wait for it and the fingers that are down. */
  function cancel() {
    run += 1;
    finale.end();
    setBusy(false);
    waiting = [];
    releaseFingers();
    ui.looking?.(false);
    lights.clear();
    reader.stop();
  }

  /** A toy still on the mat sleeps, so a dead end is about a sleeper and not a shut box. */
  function sleepsOnMat() {
    const { gone, lulled = 0 } = session.position;
    return level.toys.some((toy, i) => (toy.sleep || (lulled >> i) & 1) && !((gone >> i) & 1));
  }

  /** A wish that has come true stays so for this visit, whatever is taken back. */
  function noteWish(wished = wishes.view(session.trail)) {
    if (wished?.state === 'granted') visit.feats.granted(wishes.moment);
  }

  /** @returns {import('../contracts.js').WishView | null} how the wish stands now */
  function refresh() {
    board.show(session.position, session.canGo());
    const wished = wishes.show(session.trail);
    noteWish(wished);
    ui.sync({
      inChest: countBits(session.position.gone),
      total: level.toys.length,
      canUndo: session.taps > 0 || before !== null,
      // A mat of the child's own may not work: nothing to step back to before a toy has left.
      stuck: session.stuck && (!own || session.taps > 0),
      asleep: sleepsOnMat(),
    });
    ui.wish?.(wished);
    lights.show();
    return wished;
  }

  /** @param {number|null} levelId @param {boolean} [wished] with Pip's wish, from Again
   *  @param {import('../contracts-mats.js').OwnPlay|null} [mat] a mat of the child's own instead */
  function start(levelId, wished = false, mat = null) {
    cancel();
    own = mat;
    level = own?.level ?? levels.find((candidate) => candidate.id === levelId) ?? levels[0];
    const resumed = kept.take(level);
    ({ session, before } = resumed ?? { session: createSession(level), before: null });
    // The same visit while its position comes back, or no other level has opened.
    const same = visit?.level === level && !visit.result;
    visit = resumed?.visit ?? (same ? visit : newVisit());
    leaveDeadEnd(session);
    recorded = false;
    onward = null;
    aside = null;
    board.setInsets(readInsets());
    board.load(level, session.position, roomFor(level.room, level.id));
    wishes.open(level, wished || Boolean(resumed?.wished));
    guard(() => audio.scene(level.room));
    // Before the play screen is built, so that Pip says nothing yet.
    ui.hold(true);
    // In the middle of a level Pip does not introduce it again.
    ui.start(level, session.taps > 0);
    ui.pipAt(board.screenOf('pip'));
    catchUp(session, ui);
    refresh();
    arrival.begin(level.room);
  }

  /** A visit earns once: solved again after Step back, it shows the same. */
  function record() {
    recorded = true;
    noteWish();
    const first = !visit.result;
    const moments = first ? visit.feats.moments() : [];
    const result = own ? own.emptied(moments) : onSolved(level.id, moments);
    if (first) visit.result = result;
  }

  function finish() {
    record();
    const { isNew, earned } = visit.result;
    const rest = restNow();
    sfx('solved');
    ({ next: onward, other: aside } = own ? { next: null, other: null } : onwardFrom(levels, level, visit.result));
    const choice = aside && { next: onward, other: aside };
    const prize = finale.prize(earned, onward?.room ?? null);
    // Not on the calm card of a tidied room, nor when the day is used up: no Again there.
    const wish = rest === 'limit' || (earned && 'set' in earned) ? null : wishes.offer(level);
    const mine = run;
    // Step back, Start over or Home in the meantime: the card is no longer wanted.
    const later = (ms, action) => window.setTimeout(() => {
      if (mine === run) action();
    }, ms);
    const calm = isCalm();
    later(calm ? 0 : CHEER_MS, () => {
      ui.solved({ isNew, earned, prize, last: !own && !onward, rest, choice, wish, own: Boolean(own) });
      if (earned && 'set' in earned) finale.bedtime(earned);
      else if (prize) later(calm ? 0 : HOP_MS, () => sfx('wind', { kind: prizeOf(earned).kind }));
    });
  }

  async function tap(i) {
    if (!session || session.solved) return;
    if (busy) {
      wait(i);
      return;
    }
    const inChest = countBits(session.position.gone);
    const asked = wishes.view(session.trail)?.state;
    const outcome = session.tap(i);
    told = outcome;
    visit.feats.tapped(outcome);
    ui.tapped(i, outcome.type);
    // A waiting toy may have left in the meantime, woken by the one before it.
    if (outcome.type === 'ignored') {
      takeNext();
      return;
    }
    // A toy drives: what Start over took away is not coming back.
    if (outcome.type === 'drive') {
      before = null;
      note();
    }
    const mine = run;
    setBusy(true);
    let failed = false;
    try {
      await board.play(outcome, cuesFor(level, outcome, inChest, sfx, feel));
    } catch (error) {
      failed = true;
      report(error);
    }
    if (mine !== run) return;
    setBusy(false);
    // The session has the tap already: after a failed animation, refresh() snaps the toys right.
    const wished = failed || outcome.type === 'drive' ? refresh() : (lights.show(), null);
    if (outcome.type === 'drive') {
      if (asked === 'open' && wished?.state === 'granted') guard(() => wishes.cheer(outcome));
      // Pip asks to step back: the taps that wait would answer for the child.
      if (wished?.fresh) waiting = [];
      if (outcome.stuck) sfx('stuck');
      if (outcome.solved) finish();
    }
    takeNext();
  }

  /** Keep a tap for after the animation, and show at once that it was heard. */
  function wait(i) {
    const gone = (session.position.gone >> i) & 1;
    if (gone || waiting.includes(i) || waiting.length >= WAITING) return dropped(i);
    waiting.push(i);
    guard(() => board.nod(i, waiting.length));
  }

  function takeNext() {
    if (waiting.length) tap(waiting.shift());
  }

  function undo() {
    cancel();
    // Right after a miss, back to where the wish can still come true.
    const missed = wishes.view(session.trail)?.fresh;
    if (before) {
      session = before;
      before = null;
      leaveDeadEnd(session);
      catchUp(session, ui);
    } else if (!session.undo()) return;
    else if (missed) while (!wishes.canGrant(session.trail) && session.undo());
    sfx('undo');
    note();
    refresh();
  }

  function restart() {
    cancel();
    // Nothing to lose without a move, and a second Start over keeps what the first one took.
    if (session.taps) {
      before = session.solved ? null : session;
      session = createSession(level);
    }
    // Start over right after the last toy is a new go.
    if (visit.result) {
      visit = newVisit();
      recorded = false;
    }
    sfx('button');
    ui.start(level);
    note();
    refresh();
  }

  return {
    start,
    /** Play a mat of the child's own. @param {import('../contracts-mats.js').OwnPlay} mat */
    playOwn: (mat) => start(null, false, mat),
    tap,
    /** Today's time is up while a level is open. The level goes on; Pip says it once. */
    timeUp() {
      if (session && !session.solved) ui.pipSaysAfter('play.lastOne', 'tired');
    },
    look,
    close() {
      // The room's end is left: the evening stays until Play.
      if (finale.night) dusk();
      cancel();
      // Left while the last toy was still on its way: the level is solved all the same.
      if (session?.solved && !recorded) record();
      // A solved level starts fresh; one that was only looked at leaves the kept one alone.
      else if (!own && session && !session.solved && (session.taps || before)) kept.leave({ session, before, visit, wished: wishes.on });
      session = null;
      before = null;
      level = null;
      ui.close();
    },
    update: (dt) => ui.update(dt),
    /** A level is open and not yet solved: this is the time that counts as play. */
    get running() { return Boolean(session) && !session.solved; },
    /** The board is still moving. */
    get busy() { return busy; },
    get told() { return told; },
    get open() { return session && !session.solved ? { session, level } : null; },
    /** After a resize or a rotation. */
    relayout() {
      if (!level) return;
      finale.frame();
      ui.pipAt(board.screenOf('pip'));
    },
  };
}
