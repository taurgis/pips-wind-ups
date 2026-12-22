/**
 * Set 14, levels 105-112: Pond (room 6), second visit, rhythm B, page 3 (package L7b).
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 105` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 105: the first tap sends the frog straight over the music box.
  {
    id: 105,
    room: 6,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'D', color: 3 },
      { kind: 'robot', at: [2, 0], dir: 'U', color: 4 },
      { kind: 'music', at: [1, 2], dir: 'D', color: 5 },
      { kind: 'frog', at: [1, 3], dir: 'U', color: 0 },
      { kind: 'mouse', at: [0, 1], dir: 'R', color: 1 },
      { kind: 'robot', at: [3, 4], dir: 'D', color: 2 },
    ],
    hand: [3],
    dots: 1,
  },
  // 106: lily pads: toys on a slant across the pond.
  {
    id: 106,
    room: 6,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'frog', at: [0, 0], dir: 'U', color: 4 },
      { kind: 'mouse', at: [1, 4], dir: 'U', color: 5, sleep: 1 },
      { kind: 'robot', at: [1, 1], dir: 'L', color: 0 },
      { kind: 'frog', at: [2, 2], dir: 'D', color: 1 },
      { kind: 'robot', at: [3, 3], dir: 'U', color: 2 },
      { kind: 'mouse', at: [0, 4], dir: 'R', color: 3 },
      { kind: 'frog', at: [4, 4], dir: 'D', color: 4 },
      { kind: 'robot', at: [2, 5], dir: 'U', color: 5 },
    ],
    dots: 2,
    wish: { toy: 5, keys: 4 },
  },
  // 107: a frog right next to the music box in a tiny pond.
  {
    id: 107,
    room: 6,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'R', color: 5 },
      { kind: 'robot', at: [1, 2], dir: 'D', color: 0, sleep: 1 },
      { kind: 'frog', at: [1, 1], dir: 'L', color: 1, sleep: 1 },
      { kind: 'music', at: [2, 1], dir: 'L', color: 2 },
      { kind: 'mouse', at: [0, 3], dir: 'L', color: 3 },
      { kind: 'frog', at: [1, 3], dir: 'U', color: 4, sleep: 1 },
      { kind: 'robot', at: [0, 2], dir: 'U', color: 5 },
    ],
    dots: 3,
    wish: { parade: 4 },
  },
  // 108: a cross of water in the middle, and a frog that jumps right across it.
  {
    id: 108,
    room: 6,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'U', color: 0 },
      { kind: 'frog', at: [2, 0], dir: 'R', color: 1 },
      { kind: 'mouse', at: [4, 0], dir: 'D', color: 2 },
      { kind: 'robot', at: [1, 6], dir: 'U', color: 3, sleep: 1 },
      { kind: 'frog', at: [0, 3], dir: 'U', color: 4 },
      { kind: 'frog', at: [1, 0], dir: 'D', color: 5, sleep: 1 },
      { kind: 'mouse', at: [3, 5], dir: 'L', color: 0 },
      { kind: 'robot', at: [0, 6], dir: 'R', color: 1, sleep: 1 },
      { kind: 'robot', at: [2, 6], dir: 'D', color: 2 },
    ],
    holes: [[2, 2], [1, 3], [2, 3], [3, 3], [2, 4]],
    dots: 2,
    wish: { parade: 3 },
  },
  // 109: a ring of frogs and toys around the music box.
  {
    id: 109,
    room: 6,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'frog', at: [2, 0], dir: 'L', color: 1 },
      { kind: 'robot', at: [1, 2], dir: 'D', color: 2 },
      { kind: 'mouse', at: [3, 1], dir: 'R', color: 3 },
      { kind: 'frog', at: [0, 2], dir: 'D', color: 4, sleep: 1 },
      { kind: 'music', at: [2, 2], dir: 'U', color: 5 },
      { kind: 'frog', at: [4, 2], dir: 'L', color: 0 },
      { kind: 'mouse', at: [1, 3], dir: 'L', color: 1 },
      { kind: 'mouse', at: [3, 3], dir: 'L', color: 2 },
    ],
    dots: 2,
  },
  // 110: leapfrog: four frogs in one line.
  {
    id: 110,
    room: 6,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'frog', at: [1, 0], dir: 'D', color: 2, sleep: 1 },
      { kind: 'mouse', at: [3, 0], dir: 'L', color: 3 },
      { kind: 'frog', at: [1, 1], dir: 'D', color: 4 },
      { kind: 'frog', at: [1, 2], dir: 'R', color: 5 },
      { kind: 'robot', at: [0, 3], dir: 'R', color: 0 },
      { kind: 'frog', at: [1, 3], dir: 'R', color: 1 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 2 },
      { kind: 'mouse', at: [1, 4], dir: 'L', color: 3 },
    ],
    dots: 2,
    wish: { toy: 6, keys: 3 },
  },
  // 111: two little ponds, one at each end, with frogs between them.
  {
    id: 111,
    room: 6,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'D', color: 3 },
      { kind: 'frog', at: [0, 3], dir: 'U', color: 4 },
      { kind: 'robot', at: [4, 0], dir: 'L', color: 5 },
      { kind: 'mouse', at: [3, 1], dir: 'R', color: 0 },
      { kind: 'robot', at: [0, 2], dir: 'D', color: 1, sleep: 1 },
      { kind: 'frog', at: [4, 2], dir: 'D', color: 2, sleep: 1 },
      { kind: 'mouse', at: [2, 3], dir: 'L', color: 3, sleep: 1 },
      { kind: 'frog', at: [0, 1], dir: 'R', color: 4 },
      { kind: 'robot', at: [4, 4], dir: 'R', color: 5 },
      { kind: 'mouse', at: [1, 5], dir: 'R', color: 0, sleep: 1 },
      { kind: 'robot', at: [2, 6], dir: 'U', color: 1 },
      { kind: 'robot', at: [3, 4], dir: 'U', color: 2 },
    ],
    holes: [[1, 1], [3, 5]],
    dots: 3,
    wish: { toy: 0, keys: 3 },
  },
  // 112: a frog choir: four in the top row, and one tap that sets six going.
  {
    id: 112,
    room: 6,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'frog', at: [4, 2], dir: 'D', color: 4, sleep: 1 },
      { kind: 'frog', at: [1, 0], dir: 'D', color: 5 },
      { kind: 'frog', at: [2, 0], dir: 'L', color: 0, sleep: 1 },
      { kind: 'frog', at: [3, 0], dir: 'D', color: 1, sleep: 1 },
      { kind: 'frog', at: [4, 0], dir: 'R', color: 2, sleep: 1 },
      { kind: 'mouse', at: [2, 2], dir: 'L', color: 3 },
      { kind: 'mouse', at: [0, 4], dir: 'R', color: 4 },
      { kind: 'mouse', at: [4, 4], dir: 'D', color: 5, sleep: 1 },
      { kind: 'robot', at: [3, 1], dir: 'L', color: 0, sleep: 1 },
      { kind: 'robot', at: [4, 3], dir: 'L', color: 1 },
      { kind: 'robot', at: [4, 5], dir: 'R', color: 2 },
    ],
    dots: 2,
    wish: { parade: 6 },
  },
];
