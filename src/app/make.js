/**
 * @file Own mats (docs/fun-plan.md, F6b): the list of the six places, the mat
 * that is being made on the real board, and playing it on the ordinary play
 * screen. Every change is stored at once. Three screens, each on the device's
 * back button: the list, above it the mat, above that the level.
 *
 * What Pip says of a mat is worked out a moment after the last tap, so that a
 * tap is answered first, also on an old tablet (`core/repair.js`).
 */

import { MAT_KINDS } from '../core/mats.js';
import { advise } from '../core/repair.js';
import { createSession } from '../core/session.js';
import { readInsets } from '../ui/base/layout.js';
import { createMakeUi } from '../ui/make/index.js';
import { guard } from 'pips-engine/app/guard.js';
import { emptyMat, resized, tapMat, toyAt } from './make-mat.js';
import { cellFor, watchTaps } from './make-touch.js';

/** The playroom: a mat of the child's own lies there. */
const ROOM = 1;
/** How long after a tap Pip has looked at the mat. */
const LOOK_MS = 250;
const START = Object.freeze({ gone: 0, stirred: 0, lulled: 0, beat: 0 });
/** The colour of each toy's picture in the tray. */
const TRAY_COLOURS = [0, 1, 2];

const SOUNDS = { place: 'wind', turn: 'wind', sleep: 'doze', wake: 'wake', remove: 'undo' };
const REFUSALS = { full: 'make.tooFull', caps: 'make.capsFull', room: 'make.noRoom' };

/**
 * @param {Object} deps
 * @param {HTMLElement} deps.root
 * @param {HTMLCanvasElement} deps.canvas
 * @param {import('../contracts.js').Board} deps.board
 * @param {import('../contracts.js').Audio} deps.audio
 * @param {import('../contracts.js').Reader} deps.reader
 * @param {(room: number, levelId: number) => import('../contracts.js').Room} deps.roomFor
 * @param {{ playOwn(mat: import('../contracts-mats.js').OwnPlay): void, close(): void }} deps.game
 * @param {{ push(kind: string, onBack: () => void): () => void }} deps.back
 * @param {{ cover(name: string, covered: boolean): void }} deps.loop
 * @param {() => ReturnType<typeof import('./state.js').createState>} deps.state
 * @param {(enabled: boolean) => void} deps.taps switches the game's own taps on for a level
 * @param {(go: () => void) => void} deps.allow runs `go`, unless today's time is used up: then it says so
 * @param {() => void} deps.onLeave back to the rooms
 * @param {typeof createMakeUi} [deps.createUi] a test passes its own, so that it needs no page
 */
export function createMake({ root, canvas, board, audio, reader, roomFor, game, back, loop, state, taps, allow, onLeave, createUi = createMakeUi }) {
  /** null: closed. */
  let view = null;
  let ui = null;
  let place = 0;
  let mat = emptyMat();
  let tool = MAT_KINDS[0];
  /** place -> the mat that was emptied since the list came on screen. */
  const taken = new Map();
  const leave = { list: null, edit: null, play: null };
  let spots = [];
  let size = { w: 1, h: 1 };
  let timer = 0;
  /** Whether the mat could be solved the last time Pip looked; null: not looked yet. */
  let worked = null;
  let stop = null;
  let pictured = false;
  let plays = 0;

  const sfx = (name, detail) => guard(() => audio.sfx(name, detail));

  /**
   * The mat as the board and the game take it.
   * @returns {import('../contracts-mats.js').OwnLevel}
   */
  const level = (id = 0) => ({ ...mat, id, room: ROOM, own: true });

  function drop(name) {
    leave[name]?.();
    leave[name] = null;
  }

  /** A layer of the back button that is gone when its `onBack` runs. */
  function layer(name, kind, onBack) {
    leave[name] = back.push(kind, () => {
      leave[name] = null;
      onBack();
    });
  }

  function hush() {
    window.clearTimeout(timer);
    timer = 0;
  }

  function showList(focus) {
    view = 'list';
    loop.cover('make', true);
    ui.list({ mats: state().save.mats, taken: [...taken.keys()], focus });
  }

  /** Where each tile is on screen, after the board has placed its camera. */
  function measure() {
    spots = [];
    for (let row = 0; row < mat.rows; row += 1) {
      for (let col = 0; col < mat.cols; col += 1) {
        const i = toyAt(mat, [col, row]);
        spots.push({ cell: [col, row], toy: i < 0 ? null : mat.toys[i], ...board.screenOf([col, row]) });
      }
    }
    size = {
      w: Math.abs(spots[1].x - spots[0].x) || 1,
      h: Math.abs(spots[mat.cols].y - spots[0].y) || 1,
    };
    ui.tiles(spots, size);
  }

  /** The board shows the mat as it is now. */
  function draw() {
    const shown = level();
    ui.mat({ toys: mat.toys.length, resizable: Boolean(resized(mat)), larger: mat.cols === 4 });
    board.setInsets({ ...ui.insets(readInsets()), beside: 0 }); // the tray takes the sides
    board.load(shown, START, roomFor(ROOM, shown.id));
    board.show(START, mat.toys.length ? createSession(shown).canGo() : []);
    measure();
  }

  /** The toys of the tray, drawn once from the models of the board. */
  function pictures() {
    if (pictured) return;
    pictured = true;
    MAT_KINDS.forEach((kind, i) => guard(() => ui.picture(kind, board.portrait(kind, TRAY_COLOURS[i]))));
  }

  /** What Pip says of the mat: it works, turn this one, take one away, or wake one. */
  function judge() {
    timer = 0;
    if (view !== 'edit') return;
    const advice = advise(mat);
    const before = worked;
    worked = advice ? Boolean(advice.ok) : null;
    ui.glow(null);
    ui.point(null);
    if (!advice) {
      ui.say({ key: 'make.start', mood: 'talk' });
      return;
    }
    if (advice.ok) {
      ui.say({ key: 'make.works', mood: 'cheer', works: true });
      if (before !== true) board.pipMood('cheer');
      return;
    }
    const asleep = mat.toys.every((toy) => toy.sleep);
    const toy = advice.turn ?? advice.remove;
    ui.say({ key: asleep ? 'make.allAsleep' : advice.turn === undefined ? 'make.tooFull' : 'make.turn', mood: 'point' });
    if (asleep) ui.glow('cap');
    ui.point(board.screenOf(toy));
    board.pipMood('point', toy);
  }

  function look() {
    hush();
    ui.point(null);
    timer = window.setTimeout(judge, LOOK_MS);
  }

  /** The mat has changed: keep it, show it and look at it again. */
  function changed(next) {
    mat = next;
    state().keepMat(place, mat);
    draw();
    look();
  }

  function act(cell) {
    if (view !== 'edit') return;
    const change = tapMat(mat, tool, cell);
    if (!change) return;
    if ('refused' in change) {
      hush();
      sfx('bump');
      ui.point(null);
      ui.say({ key: REFUSALS[change.refused], mood: 'oops' });
      return;
    }
    changed(change.mat);
    sfx(SOUNDS[change.did], change.toy < 0 ? undefined : { kind: mat.toys[change.toy].kind });
    if (change.toy >= 0) board.nod(change.toy);
  }

  /** The mat of `place` on the board, to work on. */
  function edit() {
    view = 'edit';
    worked = null;
    ui.editor({ n: place + 1, tool });
    loop.cover('make', false);
    guard(() => audio.scene(ROOM));
    draw();
    pictures();
    look();
    stop ??= watchTaps(canvas, (x, y) => {
      if (view !== 'edit') return;
      const cell = cellFor({ x, y, spots, size, mat, pick: () => board.pick(x, y) });
      if (cell) act(cell);
    });
  }

  function toList() {
    if (view !== 'edit') return;
    drop('edit');
    hush();
    showList(place);
  }

  function open(at) {
    // Leaving the list: what was emptied there stays emptied.
    taken.clear();
    place = at;
    mat = state().save.mats[at] ?? emptyMat();
    layer('edit', 'mat', toList);
    edit();
  }

  function toMat() {
    if (view !== 'play') return;
    drop('play');
    taps(false);
    game.close();
    edit();
  }

  function play() {
    if (view !== 'edit' || !mat.toys.length) return;
    hush();
    view = 'play';
    ui.hide();
    layer('play', 'level', toMat);
    taps(true);
    plays += 1;
    // A number no level has, a new one for each go: Pip starts over with his help.
    game.playOwn({ level: level(-plays), emptied: (moments) => state().emptiedOwn(moments), leave: toMat });
  }

  function close() {
    if (!view) return;
    view = null;
    hush();
    taken.clear();
    drop('play');
    drop('edit');
    drop('list');
    stop?.();
    stop = null;
    ui.close();
    loop.cover('make', false);
  }

  function goBack() {
    close();
    onLeave();
  }

  const callbacks = {
    onBack: () => (view === 'edit' ? toList() : goBack()),
    // Today's time is up: the mat on the board is finished, and no other one opens.
    onOpen: (at) => allow(() => open(at)),
    onEmpty(at) {
      taken.set(at, state().save.mats[at]);
      state().keepMat(at, null);
      sfx('undo');
      showList(at);
    },
    onTakeBack(at) {
      state().keepMat(at, taken.get(at));
      taken.delete(at);
      showList(at);
    },
    onTool(name) {
      tool = name;
      ui.tool(name);
    },
    onResize() {
      const next = resized(mat);
      if (next) changed(next);
    },
    onPlay: play,
    onTile: act,
    onReadAloud: (text) => reader.speak(text),
    canReadAloud: () => reader.canSpeak(),
    onPipSay: (text, mood) => guard(() => audio.pipSay(text, mood)),
  };

  return {
    open() {
      if (view) return;
      ui ??= createUi(root, callbacks);
      layer('list', 'mats', goBack);
      showList(0);
    },
    close,
    /** Today's time is up while a mat is being made. It goes on; Pip says it once. */
    timeUp() {
      if (view === 'edit') ui.say({ key: 'make.lastOne', mood: 'tired' });
    },
    /** After a resize or a rotation. */
    relayout() {
      if (view !== 'edit') return;
      draw();
      look();
    },
    /** A mat is being made: this is time that counts as play. */
    get running() { return view === 'edit'; },
  };
}
