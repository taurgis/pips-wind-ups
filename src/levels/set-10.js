/**
 * Set 10, levels 73-80: Toy shop (room 8), first visit, rhythm B, page 2 (package L7a). New here: shaped mats.
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 73` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 73: the mat has a hole in the middle, and a toy can drive right into it.
  {
    id: 73,
    room: 8,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'mouse', at: [1, 0], dir: 'L', color: 4 },
      { kind: 'robot', at: [1, 1], dir: 'D', color: 5 },
      { kind: 'robot', at: [0, 2], dir: 'R', color: 0 },
      { kind: 'mouse', at: [3, 2], dir: 'L', color: 1 },
      { kind: 'mouse', at: [2, 3], dir: 'U', color: 2 },
      { kind: 'robot', at: [3, 4], dir: 'R', color: 3 },
    ],
    holes: [[1, 2], [2, 2]],
    hand: [1],
    dots: 1,
  },
  // 74: a castle with two towers, and the frog guards the gate.
  {
    id: 74,
    room: 8,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'D', color: 5 },
      { kind: 'robot', at: [4, 0], dir: 'D', color: 1 },
      { kind: 'robot', at: [2, 2], dir: 'D', color: 2 },
      { kind: 'robot', at: [0, 3], dir: 'L', color: 3 },
      { kind: 'frog', at: [2, 3], dir: 'U', color: 0 },
      { kind: 'mouse', at: [4, 3], dir: 'R', color: 4 },
      { kind: 'mouse', at: [1, 5], dir: 'U', color: 5 },
      { kind: 'robot', at: [3, 5], dir: 'L', color: 0, sleep: 1 },
    ],
    holes: [[2, 0], [2, 1]],
    dots: 2,
    wish: { toy: 7, keys: 3 },
  },
  // 75: the mat is a button with two holes.
  {
    id: 75,
    room: 8,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'mouse', at: [1, 0], dir: 'U', color: 4 },
      { kind: 'robot', at: [3, 0], dir: 'L', color: 5 },
      { kind: 'robot', at: [2, 1], dir: 'R', color: 3, sleep: 1 },
      { kind: 'robot', at: [0, 1], dir: 'D', color: 0, sleep: 1 },
      { kind: 'mouse', at: [0, 3], dir: 'R', color: 1 },
      { kind: 'robot', at: [3, 2], dir: 'U', color: 2, sleep: 1 },
    ],
    holes: [[1, 1], [2, 2]],
    dots: 3,
    wish: { toy: 1, keys: 3 },
  },
  // 76: an hourglass with the alarm clock in its narrow middle.
  {
    id: 76,
    room: 8,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'R', color: 4 },
      { kind: 'robot', at: [4, 0], dir: 'U', color: 1 },
      { kind: 'robot', at: [1, 1], dir: 'R', color: 3, sleep: 1 },
      { kind: 'robot', at: [2, 2], dir: 'R', color: 5 },
      { kind: 'clock', at: [2, 3], dir: 'R', color: 0 },
      { kind: 'mouse', at: [3, 5], dir: 'L', color: 2, sleep: 1 },
      { kind: 'robot', at: [0, 6], dir: 'D', color: 1 },
      { kind: 'mouse', at: [4, 6], dir: 'L', color: 2, sleep: 1 },
    ],
    holes: [[0, 2], [4, 2], [0, 3], [4, 3]],
    dots: 2,
    wish: { parade: 4 },
  },
  // 77: a round cake with toys around the middle.
  {
    id: 77,
    room: 8,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'robot', at: [2, 0], dir: 'U', color: 2 },
      { kind: 'mouse', at: [1, 1], dir: 'R', color: 3, sleep: 1 },
      { kind: 'mouse', at: [3, 1], dir: 'D', color: 5 },
      { kind: 'mouse', at: [0, 2], dir: 'U', color: 4 },
      { kind: 'mouse', at: [4, 2], dir: 'U', color: 0 },
      { kind: 'mouse', at: [2, 4], dir: 'U', color: 1 },
    ],
    holes: [[0, 0], [4, 0], [0, 4], [4, 4]],
    dots: 2,
  },
  // 78: two islands with water between them, and only the frog gets across.
  {
    id: 78,
    room: 8,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'R', color: 2, sleep: 1 },
      { kind: 'robot', at: [2, 1], dir: 'L', color: 3 },
      { kind: 'frog', at: [1, 1], dir: 'D', color: 4 },
      { kind: 'mouse', at: [1, 4], dir: 'R', color: 1 },
      { kind: 'mouse', at: [1, 5], dir: 'L', color: 5 },
      { kind: 'mouse', at: [3, 5], dir: 'L', color: 0, sleep: 1 },
    ],
    holes: [[0, 2], [1, 2], [2, 2], [3, 2]],
    dots: 2,
    wish: { toy: 0, keys: 3 },
  },
  // 79: the mat itself is an alarm clock, with two bells and two feet.
  {
    id: 79,
    room: 8,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [2, 0], dir: 'D', color: 0 },
      { kind: 'mouse', at: [1, 1], dir: 'U', color: 5 },
      { kind: 'mouse', at: [3, 1], dir: 'L', color: 4 },
      { kind: 'robot', at: [0, 2], dir: 'R', color: 1, sleep: 1 },
      { kind: 'robot', at: [4, 2], dir: 'D', color: 2 },
      { kind: 'clock', at: [2, 3], dir: 'R', color: 3 },
      { kind: 'robot', at: [0, 4], dir: 'D', color: 2 },
      { kind: 'mouse', at: [4, 4], dir: 'R', color: 4, sleep: 1 },
      { kind: 'mouse', at: [0, 6], dir: 'L', color: 5, sleep: 1 },
      { kind: 'robot', at: [4, 6], dir: 'R', color: 0, sleep: 1 },
    ],
    holes: [[1, 0], [3, 0], [1, 6], [2, 6], [3, 6]],
    dots: 3,
    wish: { toy: 2, keys: 4 },
  },
  // 80: a heart with the frog in the middle of it, to end the page.
  {
    id: 80,
    room: 8,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'mouse', at: [1, 0], dir: 'R', color: 0 },
      { kind: 'mouse', at: [3, 0], dir: 'L', color: 2 },
      { kind: 'robot', at: [2, 1], dir: 'D', color: 3 },
      { kind: 'mouse', at: [0, 2], dir: 'L', color: 4, sleep: 1 },
      { kind: 'frog', at: [2, 2], dir: 'U', color: 1 },
      { kind: 'robot', at: [4, 2], dir: 'R', color: 5, sleep: 1 },
      { kind: 'mouse', at: [1, 3], dir: 'U', color: 2, sleep: 1 },
      { kind: 'mouse', at: [3, 3], dir: 'U', color: 3, sleep: 1 },
      { kind: 'mouse', at: [2, 4], dir: 'L', color: 4 },
    ],
    holes: [[0, 0], [2, 0], [4, 0], [0, 4], [4, 4], [0, 5], [1, 5], [3, 5], [4, 5]],
    dots: 2,
    wish: { parade: 5 },
  },
];
