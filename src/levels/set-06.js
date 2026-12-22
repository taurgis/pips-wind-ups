/**
 * Set 6, levels 41-48: Pond (room 6), first visit, rhythm B, page 2 (package L7a). New here: the jumping frog.
 * In the game since page 2 went live (`index.js`).
 * `npm run levels find -- --level 41` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 41: two jumps in one tap: the frog hops over the mouse, lands, and hops over the robot too.
  {
    id: 41,
    room: 6,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'robot', at: [1, 0], dir: 'R', color: 5 },
      { kind: 'mouse', at: [0, 1], dir: 'U', color: 3 },
      { kind: 'mouse', at: [1, 2], dir: 'R', color: 1 },
      { kind: 'robot', at: [3, 2], dir: 'R', color: 0 },
      { kind: 'frog', at: [1, 3], dir: 'U', color: 2 },
      { kind: 'robot', at: [2, 4], dir: 'L', color: 4 },
    ],
    teach: 'play.teach.frog',
    hand: [4],
    dots: 1,
  },
  // 42: a frog fenced in on four sides, and still it can leave.
  {
    id: 42,
    room: 6,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 1], dir: 'L', color: 2 },
      { kind: 'robot', at: [4, 1], dir: 'R', color: 3 },
      { kind: 'mouse', at: [2, 2], dir: 'D', color: 4 },
      { kind: 'robot', at: [1, 3], dir: 'U', color: 0 },
      { kind: 'frog', at: [2, 3], dir: 'U', color: 5 },
      { kind: 'mouse', at: [3, 3], dir: 'L', color: 1, sleep: 1 },
      { kind: 'robot', at: [2, 4], dir: 'R', color: 2, sleep: 1 },
      { kind: 'robot', at: [0, 5], dir: 'U', color: 5 },
      { kind: 'mouse', at: [4, 5], dir: 'U', color: 0 },
    ],
    dots: 2,
    wish: { parade: 3 },
  },
  // 43: two frogs in opposite corners can both start, and only one of them should.
  {
    id: 43,
    room: 6,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'D', color: 3, sleep: 1 },
      { kind: 'frog', at: [3, 0], dir: 'L', color: 0 },
      { kind: 'mouse', at: [2, 1], dir: 'L', color: 2, sleep: 1 },
      { kind: 'mouse', at: [1, 3], dir: 'R', color: 1 },
      { kind: 'frog', at: [0, 3], dir: 'R', color: 4 },
      { kind: 'robot', at: [3, 3], dir: 'U', color: 5, sleep: 1 },
    ],
    dots: 3,
    wish: { parade: 4 },
  },
  // 44: three trains lie like logs in the pond, and the frog hops over all of them.
  {
    id: 44,
    room: 6,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'U', color: 0 },
      { kind: 'robot', at: [4, 0], dir: 'D', color: 1 },
      { kind: 'train', at: [2, 1], dir: 'L', color: 2 },
      { kind: 'robot', at: [4, 2], dir: 'R', color: 3, sleep: 1 },
      { kind: 'train', at: [2, 3], dir: 'R', color: 4 },
      { kind: 'robot', at: [0, 4], dir: 'L', color: 5, sleep: 1 },
      { kind: 'train', at: [2, 5], dir: 'L', color: 2 },
      { kind: 'robot', at: [0, 6], dir: 'U', color: 1, sleep: 1 },
      { kind: 'frog', at: [2, 6], dir: 'U', color: 5 },
      { kind: 'robot', at: [4, 6], dir: 'D', color: 0 },
    ],
    dots: 2,
    wish: { toy: 1, keys: 3 },
  },
  // 45: a big cross with the frog where the two lines meet.
  {
    id: 45,
    room: 6,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'mouse', at: [2, 0], dir: 'U', color: 1 },
      { kind: 'robot', at: [2, 1], dir: 'D', color: 0, sleep: 1 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 2 },
      { kind: 'mouse', at: [1, 2], dir: 'U', color: 4, sleep: 1 },
      { kind: 'frog', at: [2, 2], dir: 'U', color: 3 },
      { kind: 'mouse', at: [3, 2], dir: 'U', color: 5 },
      { kind: 'mouse', at: [4, 2], dir: 'D', color: 0 },
      { kind: 'robot', at: [2, 3], dir: 'R', color: 1 },
      { kind: 'robot', at: [2, 4], dir: 'L', color: 4 },
    ],
    dots: 2,
  },
  // 46: an oval pond with one frog in the middle of it.
  {
    id: 46,
    room: 6,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'robot', at: [1, 0], dir: 'L', color: 4, sleep: 1 },
      { kind: 'mouse', at: [2, 0], dir: 'U', color: 1, sleep: 1 },
      { kind: 'mouse', at: [0, 1], dir: 'L', color: 2 },
      { kind: 'robot', at: [3, 1], dir: 'U', color: 1 },
      { kind: 'frog', at: [1, 2], dir: 'D', color: 0 },
      { kind: 'mouse', at: [0, 4], dir: 'U', color: 5, sleep: 1 },
      { kind: 'robot', at: [3, 4], dir: 'L', color: 4 },
      { kind: 'robot', at: [1, 5], dir: 'R', color: 3 },
      { kind: 'mouse', at: [2, 5], dir: 'U', color: 1 },
    ],
    dots: 2,
    wish: { toy: 6, keys: 3 },
  },
  // 47: a frog face: two frogs for eyes and a row of toys for a smile.
  {
    id: 47,
    room: 6,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'frog', at: [1, 0], dir: 'D', color: 1 },
      { kind: 'frog', at: [3, 0], dir: 'D', color: 3 },
      { kind: 'robot', at: [0, 1], dir: 'D', color: 2 },
      { kind: 'mouse', at: [2, 1], dir: 'R', color: 4, sleep: 1 },
      { kind: 'mouse', at: [4, 1], dir: 'D', color: 5, sleep: 1 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 0, sleep: 1 },
      { kind: 'mouse', at: [4, 2], dir: 'D', color: 3, sleep: 1 },
      { kind: 'mouse', at: [0, 4], dir: 'L', color: 4 },
      { kind: 'mouse', at: [4, 4], dir: 'R', color: 5 },
      { kind: 'mouse', at: [1, 5], dir: 'U', color: 2 },
      { kind: 'robot', at: [2, 5], dir: 'L', color: 0 },
      { kind: 'robot', at: [3, 5], dir: 'U', color: 1 },
    ],
    dots: 2,
    wish: { toy: 10, keys: 4 },
  },
  // 48: a frog choir: five sleeping frogs in a cross, and one tap that sends six.
  {
    id: 48,
    room: 6,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'D', color: 2 },
      { kind: 'mouse', at: [4, 0], dir: 'D', color: 5 },
      { kind: 'frog', at: [1, 1], dir: 'L', color: 4, sleep: 1 },
      { kind: 'frog', at: [3, 1], dir: 'R', color: 0, sleep: 1 },
      { kind: 'frog', at: [2, 2], dir: 'L', color: 1, sleep: 1 },
      { kind: 'frog', at: [1, 3], dir: 'U', color: 3, sleep: 1 },
      { kind: 'frog', at: [3, 3], dir: 'U', color: 3, sleep: 1 },
      { kind: 'mouse', at: [0, 4], dir: 'L', color: 1 },
      { kind: 'robot', at: [4, 4], dir: 'R', color: 4 },
      { kind: 'frog', at: [2, 5], dir: 'U', color: 0 },
    ],
    dots: 1,
    wish: { parade: 6 },
  },
];
