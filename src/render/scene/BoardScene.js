/**
 * @file The board: it shows a level and plays any Outcome. This is the conductor;
 * the toys are in cast.js, their moves in acts.js, the camera in fit.js.
 */

import { Group, Raycaster, Vector2, Vector3 } from 'three';
import { cellsOf } from '../../core/rules.js';
import { lengthOf } from '../../core/toys.js';
import { TURN } from '../toys/palette.js';
import { createActs } from './acts.js';
import { createArrivals } from './arrive.js';
import { BED, createBedtime } from './bedtime.js';
import { createCast } from './cast.js';
import { chevronSpots, createChevrons } from './chevrons.js';
import { CHEER_S, createCompanion } from './companion.js';
import { createSurprises } from './extras/surprises.js';
import { createEffects } from './effects.js';
import { fitCamera, framePoints } from './fit.js';
import { homeOf, spotOf } from './grid.js';
import { createHighlights, ON_CUSHION } from './highlights.js';
import { fingerReach, neighbour, pickToy } from './picking.js';
import { createPlaces } from './places.js';
import { createPortraits } from './portrait.js';
import { firstPicture } from './prepare.js';
import { createProps } from './props.js';
import { createRoadLights } from './road-lights.js';
import { createRoomKeeper } from './scenery.js';
import { createTimeline } from './timeline.js';

/** How many seconds every frame is drawn after the picture changed. */
const SETTLE = 1;
/** How long Pip waves a tidied room goodnight. */
const WAVE_SECONDS = 7;

const samePosition = (a, b) => Boolean(a && b)
  && ['gone', 'stirred', 'lulled', 'beat'].every((key) => (a[key] ?? 0) === (b[key] ?? 0));

/**
 * @param {import('../../contracts.js').Engine & { nextLevel?(): void }} engine
 * @returns {import('../../contracts.js').Board}
 */
export function createBoard(engine) {
  const root = new Group();
  root.name = 'board';
  const cast = createCast(engine.preset);
  root.userData.toys = () => cast.toys; // for tests and the console
  const chevrons = createChevrons();
  const lights = createHighlights();
  const roads = createRoadLights();
  const effects = createEffects(engine.camera);
  const timeline = createTimeline();
  const bedtime = createBedtime(engine.preset, timeline);
  const pip = createCompanion(root, engine.preset);
  root.add(cast.root, chevrons.mesh, lights.root, roads.root, effects.root, bedtime.root);
  engine.scene.add(root);
  const rooms = createRoomKeeper(root);
  const surprises = createSurprises({ engine, root, rooms, bedtime, calm: () => calm, stir });
  const places = createPlaces({ engine, rooms, cast, pip, surprises, root }), { life } = places;
  const portraits = createPortraits(engine);
  const props = createProps(root);

  let level = null;
  let canGo = [];
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let fitted = '';
  let calm = false;
  let token = 0; // the play that is running
  let playing = false;
  let expected = null; // the position the last drive ends in
  let marked = -1;
  let lingering = 0; // seconds that every frame is still drawn

  /**
   * Something moves or has changed: draw every frame for this long. Tweens, sparks,
   * tile lights and Pip's timed poses are seen by `lively` itself; any other movement
   * has to call this, or it is drawn 30 times a second at most, in calm motion not at all.
   */
  function stir(seconds = SETTLE) {
    lingering = Math.max(lingering, seconds);
  }

  function refit() {
    if (!level) return;
    const key = `${engine.width}x${engine.height}:${Object.values(insets)}:${surprises.dark}`;
    if (key === fitted) return;
    fitted = key;
    fitCamera(engine, framePoints(level, places.anchors, engine.width).concat(surprises.frame()), insets);
    stir();
  }

  function showChevrons() {
    const standing = cast.standing();
    chevrons.set(chevronSpots(level, canGo.filter((i) => standing.includes(i))));
  }

  function showMarker() {
    if (marked < 0 || !level || !cast.standing().includes(marked)) {
      lights.mark(null);
      return;
    }
    const home = homeOf(level, marked);
    lights.mark({
      x: home.x, z: home.z, turn: TURN[level.toys[marked].dir], length: lengthOf(level.toys[marked].kind),
      lift: cast.toys[marked].cushion ? ON_CUSHION : 0,
    });
  }

  /** See `Board` in contracts.js. */
  function look(view) {
    const cushioned = ([c, r]) => cast.toys.some((toy) => {
      if (!toy.cushion) return false;
      const spot = spotOf(level, [c, r]);
      // Under a train the cushion is two tiles long.
      return Math.abs(toy.cushion.x - spot.x) < 0.75 && Math.abs(toy.cushion.z - spot.z) < 0.75;
    });
    roads.show(level, view, cushioned);
    cast.hold(Boolean(view));
    stir();
  }

  const arrivals = createArrivals(timeline, () => {
    showChevrons();
    props.tie(cast.toys);
  });

  /** Call off whatever is moving; the promises of `play` and `arrive` resolve. */
  function halt() {
    token += 1;
    playing = false;
    arrivals.finish();
    timeline.cancel();
  }

  /** See `Board` in contracts.js. */
  function arrive(newRoom = false) {
    arrivals.finish();
    if (!level || calm) return Promise.resolve();
    if (newRoom) pip.strike('jump', CHEER_S);
    const over = arrivals.start(cast.standing().map((i) => cast.toys[i]));
    // No arrow, and no ribbon, for a toy that is not there yet.
    chevrons.set([]);
    props.tie(cast.toys);
    stir();
    return over;
  }

  function show(position, can) {
    if (!level) return;
    stir();
    const interrupted = playing;
    halt();
    roads.show(level, null);
    surprises.end();
    if (interrupted) effects.clear();
    // Lights belong to the position that was reached: Step back takes them away.
    if (interrupted || !samePosition(position, expected)) {
      lights.clear();
      props.boxes.still();
    }
    props.boxes.show(position.beat);
    canGo = can;
    cast.show(position, can);
    showChevrons();
    props.tie(cast.toys);
    if (marked >= 0 && !cast.standing().includes(marked)) {
      // From where its toy stood, not from where it lies now.
      const spots = cast.toys.map((toy, i) => (i === marked ? homeOf(level, i) : toy));
      marked = neighbour(spots, cast.standing(), marked, [0, 0]);
    }
    showMarker();
    const solved = level.toys.length > 0 && position.gone === 2 ** level.toys.length - 1;
    if (solved) pip.strike('jump');
    else if (!samePosition(position, expected) || pip.pose === 'jump') pip.rest();
    expected = null;
  }

  const wonAt = () => [places.anchors.mouth, ...level.toys.map((_, i) => homeOf(level, i))]; // the chest, then where the toys stood
  async function play(outcome, onCue) {
    if (!level || outcome.type === 'ignored') return;
    halt();
    roads.show(level, null);
    const mine = token;
    playing = true;
    const acts = createActs({
      level, cast, timeline, effects, lights, pip, calm,
      mouth: places.anchors.mouth,
      boxes: props.boxes,
      cue: (name, detail) => {
        // A toy reaches the chest when it gets there, also after the next tap.
        if (mine === token || name === 'chest') onCue?.(name, detail);
      },
    });
    try {
      if (outcome.type === 'asleep') {
        await acts.snore(outcome.toy, outcome.tiles);
      } else if (outcome.type === 'blocked') {
        pip.rest(); // so that he sees it go; he starts at the bump
        await acts.bump(outcome.toy, outcome.by, outcome.path, outcome.jack, () => pip.strike('oops', 1.2));
      } else {
        expected = outcome.after;
        chevrons.set([]);
        pip.rest();
        props.boxes.show(outcome.before.beat);
        const done = await acts.chain(outcome.steps, outcome.solved || outcome.stuck, outcome.beat ? outcome.after.beat : undefined);
        if (done && mine === token) {
          if (outcome.solved) {
            effects.win(wonAt());
            pip.strike('jump');
          } else if (outcome.stuck) {
            pip.strike('oops', 4);
            const { lulled = 0, beat } = outcome.after;
            const asleep = cast.standing().filter((i) => level.toys[i].sleep || (lulled >> i) & 1);
            await acts.deadEnd(asleep, props.boxes.inTheWay(cast.standing(), beat));
          }
        }
      }
    } finally {
      if (mine === token) playing = false;
    }
  }

  function screenPoint(x, y, z) {
    const spot = new Vector3(x, y, z).project(engine.camera);
    const box = engine.canvas.getBoundingClientRect();
    return { x: box.left + ((spot.x + 1) / 2) * box.width, y: box.top + ((1 - spot.y) / 2) * box.height };
  }

  const ray = new Raycaster();
  const pointer = new Vector2();

  function load(next, position, room) {
    halt();
    surprises.end();
    effects.clear();
    lights.clear();
    roads.show(null, null);
    level = next;
    marked = -1;
    expected = null;
    fitted = '';
    engine.setBackground(room.background);
    engine.nextLevel?.(); // before anything is built at its quality
    cast.setPreset(engine.preset);
    pip.setPreset(engine.preset);
    bedtime.setPreset(engine.preset);
    places.load(level, room, insets.beside);
    cast.load(level, places.anchors.mouth);
    props.load(level, engine.preset);
    pip.place(places.anchors.pip);
    show(position, []);
    cast.update(0, calm);
    refit();
    // Also for what shows only later, or a program is made in mid-play and the picture stands still.
    engine.compile?.();
    if (level.toys[0]) portraits.compile(level.toys[0]); // an empty mat of the child's own has none
    stir();
  }

  /**
   * See `Board` in contracts.js.
   * @yields {() => unknown} a step
   */
  function* prepare(next, position, can, room, card) {
    // The room is the largest single piece, so it has a step of its own.
    yield () => places.load(next, room, insets.beside);
    yield () => {
      load(next, position, room);
      show(position, can);
    };
    yield* firstPicture(engine);
    yield* portraits.warm(card.kind, card.color, card.finish);
  }

  return {
    load,
    arrive,
    play,
    show,
    prepare,
    pick(x, y, landing = false) {
      if (!level) return -1;
      refit();
      const box = engine.canvas.getBoundingClientRect();
      pointer.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
      ray.setFromCamera(pointer, engine.camera);
      return pickToy(ray.ray, level, cast.toys, cast.standing(), landing ? fingerReach(engine.camera, engine.width) : undefined);
    },
    screenOf(what) {
      if (!level) return { x: engine.width / 2, y: engine.height / 2 };
      if (what === 'bed') surprises.fall();
      refit();
      const { pip: stands, mouth } = places.anchors;
      if (what === 'pip') return screenPoint(stands.x, stands.y + 0.55, stands.z);
      if (what === 'chest') return screenPoint(mouth.x, mouth.y, mouth.z);
      if (what === 'bed') return screenPoint(BED.x, 0.4, BED.z);
      if (typeof what === 'string') return screenPoint(...surprises.middle(Number(what.at(-1))).toArray());
      const home = Array.isArray(what) ? spotOf(level, what) : homeOf(level, what); // [col, row]: a tile of a mat being made
      return screenPoint(home.x, Array.isArray(what) ? 0 : 0.4, home.z);
    },
    setCalm(next) {
      calm = Boolean(next);
      effects.setCalm(calm);
      pip.setCalm(calm); life.setCalm(calm);
      stir();
    },
    setExtraClear(on) { engine.setExtraClear?.(on); effects.setExtraClear(on); life.setExtraClear(on); stir(); },
    setQuality(preset) {
      engine.setQuality(preset);
      cast.setPreset(engine.preset);
      pip.setPreset(engine.preset);
      bedtime.setPreset(engine.preset);
      stir();
    },
    setInsets(next) {
      insets = next;
      if (places.turn(insets.beside)) fitted = '';
      refit();
      // Asked after every resize, which clears the canvas, even one that keeps the size.
      stir();
    },
    portrait: portraits.take,
    /** The party hat of a wish (`Board` in contracts.js). With calm it stays on, in the chest. */
    hat: (i) => { cast.crown(i); stir(); },
    tossHat: (i) => { cast[calm ? 'crown' : 'toss'](i); stir(); },
    /** More stars, on top of those of a solved level. */
    party() {
      if (level) effects.winMore(wonAt());
    },
    answers: (x, y) => surprises.at(x, y) >= 0 || (life.poke(x, y, engine.camera, engine.canvas) && (stir(3), true)),
    /** The room is tidied: see `Board` in contracts.js. */
    async goodNight(toy, onCue) {
      if (!level) return;
      pip.strike('wave', WAVE_SECONDS);
      surprises.wake(onCue);
      props.boxes.hide();
      stir();
      await bedtime.play(toy, places.anchors.mouth, calm, onCue);
    },
    /** A tap that waits its turn: the toy's tiles light up, longer further down the line. */
    look,
    nod(i, place = 1) {
      if (!level) return;
      lights.light(cellsOf(level.toys[i]).map((cell) => spotOf(level, cell)), 1.4 * place);
    },
    /** The hint, a tap on Pip and the tired card; the board sees the other moods for itself. */
    pipMood(mood, toy) {
      if (pip.mood(mood, cast.toys[toy])) stir();
    },
    /**
     * Keyboard: move the marker one toy that `way` ([x, z]), or hide it (null).
     * The first press only shows it.
     */
    mark(way) {
      if (way === null || !level) marked = -1;
      else marked = typeof way === 'number' ? way : neighbour(cast.toys, cast.standing(), marked, way);
      showMarker();
      stir();
      return marked;
    },
    get marked() {
      return marked >= 0 && cast.standing().includes(marked) ? marked : -1;
    },
    get lively() {
      return lingering > 0 || playing || timeline.busy || effects.busy || cast.moving || props.boxes.moving
        || lights.lit > 0 || pip.busy || surprises.busy;
    },
    get calm() { return calm; },
    stir,
    update(dt) {
      refit();
      lingering = Math.max(0, lingering - dt);
      if (!level) return;
      timeline.update(dt);
      cast.update(dt, calm, (at, heading) => effects.dust(at, heading, 1, 0.6));
      bedtime.update(dt, calm);
      surprises.update(dt); life.update(dt);
      chevrons.update(dt, calm);
      lights.update(dt);
      effects.update(dt);
      pip.update(dt, playing || cast.moving);
      props.boxes.update(dt);
      props.tie(cast.toys);
    },
    dispose() {
      halt();
      props.clear();
      surprises.dispose(); life.dispose();
      rooms.dispose();
      portraits.dispose();
      cast.dispose();
      bedtime.dispose();
      chevrons.dispose();
      lights.dispose();
      roads.dispose();
      effects.dispose();
      pip.dispose();
      engine.scene.remove(root);
    },
  };
}
