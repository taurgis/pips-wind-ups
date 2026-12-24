/**
 * @file What Pip wants to do in each pose. Pure numbers, no Three.js.
 *
 * A gesture says where he wants to be at a moment; motion.js gets him there with
 * springs, so nothing here has to be smooth. Four rules keep him from looking
 * like a machine: the eyes go first, then the head, then the body; before a big
 * move he goes the other way for a moment; a paw stands still on the floor until
 * he picks it up; and nothing repeats at an even beat.
 *
 * `T` holds a number for every channel of motion.js. Turns are in radians: x tips
 * forward, y turns to his left, z leans to his right. Places are in model units,
 * and those of a paw are measured from the floor between his feet.
 */

/** @typedef {Record<string, number>} Targets */
/** @typedef {{ air: number, wet: number, aim: number[] | null }} Now airborne 0..1, under water 0..1, and what he points at. */

const { sin, min, max } = Math;
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** 0 before `a`, 1 after `b`. */
const from = (t, a, b) => ease((t - a) / (b - a));
/** Up at `a`, held from `b` to `c`, down at `d`. */
const during = (t, a, b, c, d) => from(t, a, b) * (1 - from(t, c, d));

/** Bring a paw to a place in front of him; `free` 0 stands, 1 is in the air. */
function paw(T, side, x, y, z, free = 1) {
  T[`paw${side}x`] = x;
  T[`paw${side}y`] = y;
  T[`paw${side}z`] = z;
  T[`paw${side}free`] = free;
}
const both = (T, name, value) => {
  T[`earL${name}`] += value;
  T[`earR${name}`] += name === 'z' ? -value : value;
};
/** Turn eyes, head and chest to a side, each in its own time. */
function turn(T, t, yaw, pitch, start = 0) {
  T.gazeX = max(-1, min(1, yaw * 2.2)) * from(t, start, start + 0.05);
  T.gazeY = max(-1, min(1, -pitch * 2.2)) * from(t, start, start + 0.05);
  T.headY += yaw * 0.75 * from(t, start + 0.07, start + 0.12);
  T.headX += pitch * 0.75 * from(t, start + 0.07, start + 0.12);
  T.chestY += yaw * 0.25 * from(t, start + 0.16, start + 0.22);
}

/** When he pushes off in a pose, and how high in model units. `every` starts the list again. */
export const HOPS = Object.freeze({
  jump: { at: [[0.36, 0.3], [1.2, 0.16], [1.92, 0.26]], every: 5 },
  jumpWet: { at: [[0.4, 0.42], [2.5, 0.26]], every: 6 },
});

/** The moment that shows a pose best, for calm motion. */
export const STILL = Object.freeze({
  idle: 0, jump: 3.3, wave: 0.72, point: 0.8, oops: 0.9, tired: 3.2, think: 1, shake: 0, lean: 1, heave: 0.3,
});

/** Low on his chest with both paws planted far ahead, on an edge; he looks over his shoulder. */
function onEdge(T, t, aim) {
  if (aim) turn(T, t, max(-1.3, min(1.3, Math.atan2(aim[0], aim[2]))), 0);
  T.hipsY += -0.05;
  T.chestX += 0.6;
  T.headX += -0.45;
  T.wag = 0.06;
  T.wagSpeed = 2;
  T.keySpeed = 0.5;
  // a little loose, or an elbow has nowhere to go when he sits up from here
  paw(T, 'L', 0.11, 0.075, 0.4, 0.25);
  paw(T, 'R', -0.11, 0.075, 0.4, 0.25);
}

export const POSES = Object.freeze({
  idle() {},

  /** He holds something down by its edge, at rest. */
  lean(T, t, { aim }) {
    onEdge(T, t, aim);
  },

  /** It comes up under his paws: all his weight on it, teeth together. */
  heave(T, t, { aim }) {
    onEdge(T, t, aim);
    const push = during(t, 0, 0.1, 0.6, 0.95);
    T.hipsY += -0.035 * push;
    T.hipsZ += 0.02 * push;
    T.chestX += 0.2 * push;
    T.headX += -0.12 * push;
    T.lids = 0.85 * push;
    T.mouth = 0.3 * push;
    both(T, 'x', -0.4 * push);
    T.wag = 0.06 + 0.3 * push;
    T.wagSpeed = 2 + 8 * push;
  },

  /** Cheering: a fox's leap. Crouch, wiggle, up; then sit up and clap. */
  jump(T, t, now) {
    const { at, every } = now.wet > 0.5 ? HOPS.jumpWet : HOPS.jump;
    const round = t % every;
    const air = now.air;
    // Low on his front paws just before each push.
    let crouch = 0;
    for (const [when] of at) crouch = max(crouch, during(round, when - 0.34, when - 0.2, when - 0.02, when + 0.02));
    const done = at[at.length - 1][0] + (now.wet > 0.5 ? 1.3 : 0.62);
    const clap = during(round, done, done + 0.16, every - 0.55, every - 0.35) * (1 - air);
    const beat = sin((round - done) * 15);

    T.hipsY += -0.015 * crouch;
    T.hipsZ += -0.02 * crouch;
    T.hipsLean += sin(round * 46) * 0.07 * crouch;
    T.chestX += 0.62 * crouch - 0.16 * air - 0.12 * clap;
    T.headX += -0.42 * crouch - 0.16 * air - 0.05 * clap + 0.05 * beat * clap;
    T.headZ += 0.12 * sin(round * 5) * max(air, clap);
    both(T, 'x', -0.35 * crouch);
    T.mouth = max(0.25, air, clap * (0.65 + 0.2 * beat));
    T.wag = max(0.35, clap) * 0.5;
    T.wagSpeed = 13;
    T.keySpeed = 9;
    if (clap > 0.05 && air < 0.05) {
      const gap = 0.045 + 0.05 * max(0, beat);
      paw(T, 'L', gap, 0.36 + 0.015 * beat, 0.21, clap);
      paw(T, 'R', -gap, 0.36 + 0.015 * beat, 0.21, clap);
    } else {
      paw(T, 'L', 0.072 + 0.15 * air, 0.075 + 0.46 * air, 0.108 + 0.05 * air, air);
      paw(T, 'R', -0.072 - 0.15 * air, 0.075 + 0.46 * air, 0.108 + 0.05 * air, air);
    }
  },

  /** Hello and goodnight: one paw up, in bursts, with a tilted head. */
  wave(T, t) {
    const back = during(t, 0, 0.1, 0.14, 0.3);
    const up = from(t, 0.14, 0.4);
    const round = max(0, t - 0.4) % 2.9;
    const burst = during(round, -0.01, 0.12, 1.55, 1.95);
    const swing = sin(round * 9.4) * burst;
    T.chestLean += 0.07 * back - 0.09 * up;
    T.hipsX += -0.012 * up;
    T.headZ += 0.06 * back - 0.17 * up - 0.035 * swing;
    T.headY += 0.12 * up;
    T.headX += -0.05 * up;
    T.mouth = 0.5 * up * (0.45 + 0.55 * burst);
    T.wag = 0.3 * up;
    T.wagSpeed = 7;
    T.keySpeed = 2;
    T.earRz += 0.12 * up;
    paw(T, 'L', 0.29 - 0.07 * back + 0.07 * swing, 0.075 + (0.47 - 0.07 * (1 - burst)) * up - 0.02 * swing, 0.16, max(up, back * 0.6));
  },

  /** He looks there first, then points, then looks at the child: do you see it? */
  point(T, t, { aim }) {
    // Unless told otherwise: up towards the board, which lies behind him.
    const [x, y, z] = aim ?? [0.72, 0.62, 0.3];
    const side = x > 0 ? 'L' : 'R';
    const s = x > 0 ? 1 : -1;
    const round = t < 3.4 ? t : 1.1 + ((t - 1.1) % 2.6);
    const asks = during(round, 1.5, 1.52, 2.3, 2.32);
    const yaw = max(-0.62, min(0.62, Math.atan2(x, max(0.15, z)) * 0.8));
    turn(T, t, aim ? yaw : 0.55, max(-0.5, -y * 0.5));
    T.gazeX *= 1 - asks;
    T.gazeY *= 1 - asks;
    T.headY *= 1 - 0.75 * asks;
    T.headX *= 1 - 0.7 * asks;
    T.headZ += 0.14 * s * asks;
    const load = during(t, 0.16, 0.26, 0.3, 0.42);
    const out = from(t, 0.3, 0.42);
    const push = during(round, 0.86, 0.94, 0.98, 1.1) + during(round, 2.55, 2.63, 2.67, 2.8);
    const reach = 0.12 * load + out * (0.32 + 0.03 * push);
    T.chestLean += -s * 0.08 * out;
    T.chestX += -0.05 * out;
    T.hipsX += s * 0.012 * out;
    T.mouth = 0.4 * during(t, 0.42, 0.5, 1.2, 1.4) + 0.35 * asks;
    T.wag = 0.14;
    T.wagSpeed = 6;
    T.keySpeed = 2;
    both(T, 'x', 0.12 * out);
    paw(T, side, s * 0.078 + x * reach, 0.36 + y * reach - 0.05 * load, 0.07 + max(z, 0.18) * reach + 0.05 * load, from(t, 0.14, 0.22));
  },

  /** Something went wrong, and it is nobody's fault: a start, a paw to his head, and up again. */
  oops(T, t) {
    const start = during(t, 0, 0.03, 0.12, 0.24);
    const sad = from(t, 0.18, 0.34);
    const again = from(t, 1.75, 1.95);
    const no = during(t, 0.55, 0.65, 1.3, 1.6) * sin((t - 0.55) * 8.5);
    T.hipsY += 0.012 * start;
    T.chestX += -0.1 * start + 0.12 * sad - 0.07 * again;
    T.chestLean += 0.05 * sad;
    T.headX += -0.14 * start + 0.2 * sad - 0.2 * again;
    T.headY += 0.16 * no;
    T.headZ += 0.2 * sad - 0.32 * again;
    both(T, 'x', 0.15 * start - 0.3 * sad);
    both(T, 'z', 0.1 * start - 0.72 * sad + 0.45 * again);
    T.gazeY = -0.7 * sad * (1 - again);
    T.gazeX = -0.3 * sad * (1 - again);
      T.mouth = 0.55 * start;
    T.tailX += 0.1 * sad;
    T.wag = 0.1 * again;
    T.wagSpeed = 4;
    T.keySpeed = 0;
    paw(T, 'R', -0.165, 0.63 - 0.02 * again, 0.13, during(t, 0.2, 0.3, 2.4, 2.7));
  },

  /** Nodding off: a yawn, a head that sinks and jerks up, each time a little later. */
  tired(T, t) {
    const yawn = during(t, 0.15, 0.7, 1.15, 1.6);
    const sleep = max(0, t - 1.6);
    const round = sleep % 5.4;
    const deep = from(round, 0.1, 3.6) * (1 - from(round, 4.25, 4.33));
    const jerk = during(round, 4.25, 4.3, 4.5, 4.9);
    const low = from(t, 0, 1.6);
    T.chestX += -0.1 * yawn + 0.1 * low + 0.05 * deep;
    T.headX += -0.3 * yawn + 0.05 * low + 0.36 * deep - 0.06 * jerk;
    T.headZ += 0.05 * low + 0.16 * deep;
    T.breath = 0.6 * low;
    T.mouth = 1.3 * yawn + 0.12 * deep;
    T.lids = max(0.98 * yawn, 0.55 * low + 0.45 * from(round, 0.8, 2.4) * (1 - jerk) - 0.3 * jerk);
    both(T, 'x', -0.12 * low);
    both(T, 'z', -0.5 * low - 0.18 * deep + 0.35 * jerk);
    T.tailY += -0.2 * low;
    T.wag = 0.02;
    T.wagSpeed = 1;
    T.keySpeed = 0.15;
  },

  /** Thinking along: a paw under his chin and his eyes up. */
  think(T, t) {
    const up = from(t, 0.1, 0.3);
    T.gazeX = -0.7 * from(t, 0, 0.05) + 1.3 * from(t, 1.5, 1.55);
    T.gazeY = 0.8 * from(t, 0, 0.05);
    T.headZ += 0.2 * up - 0.34 * from(t, 1.6, 1.8);
    T.headX += -0.06 * up;
    T.chestLean += 0.04 * up;
    T.earLz += 0.25 * up;
    paw(T, 'R', -0.035, 0.45, 0.225 + 0.008 * sin(t * 9), up);
  },

  /** From nose to tail, as a wet fox does. */
  shake(T, t) {
    const hard = during(t, 0.12, 0.3, 0.75, 1.1);
    const ready = during(t, 0, 0.1, 0.14, 0.3);
    T.hipsY += -0.02 * ready;
    T.headX += 0.12 * ready + 0.08 * hard;
    T.headTwist = sin(t * 40) * 0.42 * hard;
    T.chestTwist = sin(t * 40 - 0.9) * 0.2 * hard;
    T.tailTwist = sin(t * 40 - 2) * 0.7 * hard;
    T.lids = max(ready, hard);
    both(T, 'z', -0.35 * hard);
  },
});

/** Little things he does by himself while he waits, and how long each takes. `dry`: not under water. */
export const FIDGETS = Object.freeze({
  /** What was that? */
  tilt: { long: 2.1, move(T, t) {
    const k = during(t, 0, 0.12, 1.55, 1.9);
    T.headZ += (0.3 - 0.5 * from(t, 0.85, 0.95)) * k;
    T.headX += -0.04 * k;
    both(T, 'x', 0.16 * k);
    T.gazeX = 0;
    T.gazeY = 0;
  } },
  /** Nose up, short sniffs. */
  sniff: { long: 1.9, dry: true, move(T, t) {
    const k = during(t, 0, 0.2, 1.4, 1.8);
    const puff = max(0, sin(t * 21)) * (t % 0.9 < 0.55 ? 1 : 0);
    T.headX += (-0.24 - 0.045 * puff) * k;
    T.headY += 0.34 * sin(t * 2.4) * k;
    T.chestX += -0.05 * k;
    T.breath = 0.5 * puff * k;
  } },
  shake: { long: 1.2, dry: true, move: (T, t) => POSES.shake(T, t) },
  /** A wash of the paw. */
  lick: { long: 2.8, dry: true, move(T, t) {
    const k = during(t, 0, 0.25, 2.3, 2.7);
    const rub = sin(t * 9);
    T.headX += (0.2 + 0.07 * rub) * k;
    T.headZ += 0.14 * k;
    T.lids = 0.75 * k;
    T.mouth = (0.18 + 0.12 * rub) * k;
    paw(T, 'R', -0.05, 0.43 - 0.012 * rub, 0.27, k);
  } },
  /** Glad to be here. */
  wag: { long: 1.8, move(T, t) {
    const k = during(t, 0, 0.15, 1.4, 1.8);
    T.wag = 0.42 * k;
    T.wagSpeed = 12;
    T.hipsLean += sin(t * 12) * 0.03 * k;
    T.mouth = 0.35 * k;
    T.headZ += 0.08 * sin(t * 6) * k;
  } },
});
