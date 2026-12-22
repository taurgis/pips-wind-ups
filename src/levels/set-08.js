/**
 * Set 8, levels 57-64: Clockmaker (room 7), first visit, rhythm B, page 2 (package L7a). New here: the alarm clock.
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 57` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 57: one ring, and all four sleepers in the corners wake up and leave.
  {
    id: 57,
    room: 7,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'U', color: 5, sleep: 1 },
      { kind: 'mouse', at: [3, 0], dir: 'U', color: 2, sleep: 1 },
      { kind: 'clock', at: [1, 2], dir: 'R', color: 3 },
      { kind: 'mouse', at: [0, 4], dir: 'L', color: 1, sleep: 1 },
      { kind: 'robot', at: [3, 4], dir: 'R', color: 0, sleep: 1 },
    ],
    teach: 'play.teach.clock',
    hand: [2],
    dots: 1,
  },
  // 58: the alarm clock sits where the two arms of a big X cross.
  {
    id: 58,
    room: 7,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'D', color: 0 },
      { kind: 'robot', at: [4, 0], dir: 'D', color: 2 },
      { kind: 'mouse', at: [1, 1], dir: 'L', color: 3 },
      { kind: 'robot', at: [3, 1], dir: 'L', color: 4 },
      { kind: 'clock', at: [2, 2], dir: 'U', color: 5 },
      { kind: 'mouse', at: [1, 3], dir: 'U', color: 1, sleep: 1 },
      { kind: 'robot', at: [3, 3], dir: 'L', color: 5 },
      { kind: 'robot', at: [0, 4], dir: 'D', color: 0, sleep: 1 },
      { kind: 'mouse', at: [4, 4], dir: 'L', color: 3 },
    ],
    dots: 2,
    wish: { toy: 1, keys: 3 },
  },
  // 59: a tiny pinwheel: ring at the right moment and two taps empty the mat.
  {
    id: 59,
    room: 7,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'robot', at: [1, 0], dir: 'D', color: 0, sleep: 1 },
      { kind: 'robot', at: [2, 1], dir: 'U', color: 1 },
      { kind: 'mouse', at: [0, 2], dir: 'R', color: 2, sleep: 1 },
      { kind: 'clock', at: [1, 2], dir: 'D', color: 4 },
      { kind: 'robot', at: [2, 3], dir: 'U', color: 3, sleep: 1 },
    ],
    dots: 3,
    wish: { parade: 4 },
  },
  // 60: a round clock face with the alarm clock in the middle.
  {
    id: 60,
    room: 7,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [2, 0], dir: 'U', color: 5, sleep: 1 },
      { kind: 'mouse', at: [1, 1], dir: 'D', color: 2 },
      { kind: 'robot', at: [3, 1], dir: 'D', color: 3 },
      { kind: 'robot', at: [0, 3], dir: 'D', color: 4, sleep: 1 },
      { kind: 'clock', at: [2, 3], dir: 'D', color: 1 },
      { kind: 'mouse', at: [4, 3], dir: 'D', color: 0, sleep: 1 },
      { kind: 'robot', at: [1, 5], dir: 'R', color: 3, sleep: 1 },
      { kind: 'mouse', at: [3, 5], dir: 'R', color: 2 },
      { kind: 'robot', at: [2, 6], dir: 'D', color: 4 },
    ],
    dots: 2,
    wish: { toy: 1, keys: 4 },
  },
  // 61: the hours stand around the clock in the middle.
  {
    id: 61,
    room: 7,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'L', color: 2 },
      { kind: 'robot', at: [2, 0], dir: 'L', color: 1 },
      { kind: 'robot', at: [4, 0], dir: 'R', color: 0 },
      { kind: 'mouse', at: [0, 2], dir: 'L', color: 5 },
      { kind: 'clock', at: [2, 2], dir: 'D', color: 3 },
      { kind: 'mouse', at: [4, 2], dir: 'U', color: 4, sleep: 1 },
      { kind: 'mouse', at: [0, 4], dir: 'D', color: 2, sleep: 1 },
      { kind: 'mouse', at: [3, 3], dir: 'U', color: 5 },
      { kind: 'mouse', at: [4, 4], dir: 'R', color: 4 },
    ],
    dots: 2,
  },
  // 62: a clock tower with its pendulum, and ringing at once is the mistake.
  {
    id: 62,
    room: 7,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'U', color: 4 },
      { kind: 'robot', at: [1, 0], dir: 'D', color: 1 },
      { kind: 'robot', at: [2, 0], dir: 'D', color: 5 },
      { kind: 'clock', at: [1, 2], dir: 'R', color: 0 },
      { kind: 'robot', at: [1, 3], dir: 'R', color: 2, sleep: 1 },
      { kind: 'mouse', at: [1, 4], dir: 'L', color: 3, sleep: 1 },
      { kind: 'robot', at: [0, 5], dir: 'U', color: 3, sleep: 1 },
      { kind: 'robot', at: [1, 5], dir: 'L', color: 1 },
      { kind: 'robot', at: [2, 5], dir: 'R', color: 5 },
    ],
    dots: 2,
    wish: { toy: 1, keys: 4 },
  },
  // 63: a clock house: a pointed roof, two walls, and the alarm clock inside.
  {
    id: 63,
    room: 7,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [2, 0], dir: 'R', color: 4, sleep: 1 },
      { kind: 'robot', at: [1, 1], dir: 'D', color: 1 },
      { kind: 'mouse', at: [3, 1], dir: 'R', color: 2 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 3, sleep: 1 },
      { kind: 'mouse', at: [4, 2], dir: 'D', color: 5, sleep: 1 },
      { kind: 'mouse', at: [0, 3], dir: 'D', color: 0 },
      { kind: 'clock', at: [2, 3], dir: 'D', color: 0 },
      { kind: 'mouse', at: [4, 3], dir: 'D', color: 4 },
      { kind: 'mouse', at: [0, 4], dir: 'L', color: 3 },
      { kind: 'mouse', at: [2, 4], dir: 'L', color: 5, sleep: 1 },
      { kind: 'mouse', at: [4, 4], dir: 'R', color: 1 },
      { kind: 'mouse', at: [0, 5], dir: 'L', color: 2 },
      { kind: 'mouse', at: [4, 5], dir: 'R', color: 2 },
    ],
    dots: 2,
    wish: { toy: 0, keys: 3 },
  },
  // 64: everyone dozes around the clock, and one ring can send seven home.
  {
    id: 64,
    room: 7,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'U', color: 4, sleep: 1 },
      { kind: 'mouse', at: [2, 0], dir: 'R', color: 0, sleep: 1 },
      { kind: 'robot', at: [4, 0], dir: 'U', color: 3, sleep: 1 },
      { kind: 'robot', at: [0, 2], dir: 'L', color: 5 },
      { kind: 'clock', at: [2, 2], dir: 'L', color: 2 },
      { kind: 'mouse', at: [4, 2], dir: 'R', color: 1 },
      { kind: 'robot', at: [0, 4], dir: 'U', color: 1, sleep: 1 },
      { kind: 'robot', at: [2, 4], dir: 'U', color: 4 },
      { kind: 'mouse', at: [4, 4], dir: 'U', color: 2, sleep: 1 },
      { kind: 'robot', at: [1, 5], dir: 'D', color: 3 },
      { kind: 'mouse', at: [3, 5], dir: 'D', color: 5, sleep: 1 },
    ],
    dots: 2,
    wish: { toy: 7, keys: 4 },
  },
];
