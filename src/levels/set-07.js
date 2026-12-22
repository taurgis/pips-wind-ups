/**
 * Set 7, levels 49-56: Playroom (room 1), second visit, rhythm A, page 2 (package L7a).
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 49` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 49: two frogs face each other across a train, and both hop over it.
  {
    id: 49,
    room: 1,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'mouse', at: [1, 0], dir: 'D', color: 0 },
      { kind: 'frog', at: [1, 1], dir: 'D', color: 2 },
      { kind: 'train', at: [1, 2], dir: 'R', color: 4 },
      { kind: 'frog', at: [2, 3], dir: 'U', color: 1 },
      { kind: 'robot', at: [0, 4], dir: 'U', color: 3, sleep: 1 },
      { kind: 'robot', at: [3, 4], dir: 'L', color: 5 },
    ],
    dots: 1,
  },
  // 50: a little station: two long trains, and a toy in every corner.
  {
    id: 50,
    room: 1,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'R', color: 4 },
      { kind: 'mouse', at: [4, 0], dir: 'R', color: 1 },
      { kind: 'train', at: [1, 1], dir: 'R', color: 0 },
      { kind: 'train', at: [2, 3], dir: 'R', color: 3 },
      { kind: 'mouse', at: [1, 4], dir: 'U', color: 2, sleep: 1 },
      { kind: 'robot', at: [3, 4], dir: 'L', color: 5 },
      { kind: 'robot', at: [0, 5], dir: 'L', color: 1 },
      { kind: 'robot', at: [4, 5], dir: 'L', color: 3 },
    ],
    dots: 2,
    wish: { toy: 5, keys: 4 },
  },
  // 51: two arrow plates at the sides, and a frog above and below the middle.
  {
    id: 51,
    room: 1,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'U', color: 2 },
      { kind: 'robot', at: [4, 0], dir: 'L', color: 3 },
      { kind: 'frog', at: [2, 1], dir: 'D', color: 4 },
      { kind: 'mouse', at: [0, 3], dir: 'U', color: 0 },
      { kind: 'mouse', at: [2, 3], dir: 'R', color: 5, sleep: 1 },
      { kind: 'mouse', at: [4, 3], dir: 'D', color: 1 },
      { kind: 'frog', at: [2, 5], dir: 'D', color: 2 },
      { kind: 'mouse', at: [0, 6], dir: 'R', color: 5 },
      { kind: 'mouse', at: [2, 6], dir: 'D', color: 4, sleep: 1 },
      { kind: 'mouse', at: [4, 6], dir: 'D', color: 3 },
    ],
    plates: [{ at: [0, 2], dir: 'R' }, { at: [4, 2], dir: 'U' }],
    dots: 2,
    wish: { toy: 7, keys: 3 },
  },
  // 52: everyone huddles in the middle of a tiny mat.
  {
    id: 52,
    room: 1,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'R', color: 2 },
      { kind: 'robot', at: [2, 1], dir: 'L', color: 3, sleep: 1 },
      { kind: 'frog', at: [1, 1], dir: 'D', color: 1 },
      { kind: 'mouse', at: [1, 2], dir: 'L', color: 0 },
      { kind: 'frog', at: [2, 2], dir: 'U', color: 4 },
      { kind: 'mouse', at: [1, 3], dir: 'R', color: 5, sleep: 1 },
      { kind: 'robot', at: [3, 3], dir: 'U', color: 1 },
    ],
    dots: 3,
    wish: { toy: 1, keys: 3 },
  },
  // 53: two little squares of toys with an empty floor between them.
  {
    id: 53,
    room: 1,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'D', color: 1, sleep: 1 },
      { kind: 'robot', at: [2, 0], dir: 'R', color: 2 },
      { kind: 'robot', at: [1, 1], dir: 'L', color: 3 },
      { kind: 'mouse', at: [3, 1], dir: 'U', color: 4, sleep: 1 },
      { kind: 'robot', at: [0, 4], dir: 'D', color: 5 },
      { kind: 'mouse', at: [2, 4], dir: 'R', color: 0 },
      { kind: 'robot', at: [1, 5], dir: 'L', color: 5 },
      { kind: 'mouse', at: [3, 5], dir: 'R', color: 0 },
    ],
    dots: 2,
  },
  // 54: a busy crossroads: two arrow plates and two frogs between the toys.
  {
    id: 54,
    room: 1,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'U', color: 3 },
      { kind: 'mouse', at: [4, 0], dir: 'R', color: 4 },
      { kind: 'mouse', at: [1, 1], dir: 'R', color: 5 },
      { kind: 'frog', at: [2, 1], dir: 'R', color: 0 },
      { kind: 'robot', at: [3, 1], dir: 'D', color: 1 },
      { kind: 'mouse', at: [0, 3], dir: 'D', color: 2 },
      { kind: 'mouse', at: [4, 3], dir: 'U', color: 3, sleep: 1 },
      { kind: 'mouse', at: [1, 5], dir: 'U', color: 2, sleep: 1 },
      { kind: 'frog', at: [2, 5], dir: 'L', color: 4 },
      { kind: 'robot', at: [3, 5], dir: 'L', color: 5, sleep: 1 },
      { kind: 'robot', at: [0, 6], dir: 'R', color: 0 },
      { kind: 'mouse', at: [4, 6], dir: 'D', color: 1 },
    ],
    plates: [{ at: [1, 2], dir: 'R' }, { at: [3, 4], dir: 'L' }],
    dots: 2,
    wish: { toy: 5, keys: 3 },
  },
  // 55: a pinwheel of four frogs, each hopping another way.
  {
    id: 55,
    room: 1,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'frog', at: [0, 0], dir: 'D', color: 4 },
      { kind: 'mouse', at: [2, 0], dir: 'U', color: 1 },
      { kind: 'frog', at: [4, 1], dir: 'D', color: 2 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 3, sleep: 1 },
      { kind: 'robot', at: [2, 2], dir: 'R', color: 0 },
      { kind: 'robot', at: [4, 2], dir: 'D', color: 5, sleep: 1 },
      { kind: 'frog', at: [0, 3], dir: 'R', color: 4 },
      { kind: 'robot', at: [2, 4], dir: 'D', color: 5, sleep: 1 },
      { kind: 'frog', at: [4, 4], dir: 'R', color: 0 },
    ],
    dots: 2,
  },
  // 56: sleepers in a zigzag like dominoes, and one tap that sends seven.
  {
    id: 56,
    room: 1,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'U', color: 1 },
      { kind: 'mouse', at: [2, 0], dir: 'D', color: 0 },
      { kind: 'robot', at: [0, 1], dir: 'U', color: 2 },
      { kind: 'mouse', at: [1, 1], dir: 'R', color: 3, sleep: 1 },
      { kind: 'robot', at: [3, 2], dir: 'U', color: 4, sleep: 1 },
      { kind: 'mouse', at: [4, 2], dir: 'U', color: 5, sleep: 1 },
      { kind: 'robot', at: [0, 3], dir: 'L', color: 1, sleep: 1 },
      { kind: 'mouse', at: [1, 3], dir: 'L', color: 3, sleep: 1 },
      { kind: 'mouse', at: [3, 4], dir: 'L', color: 4, sleep: 1 },
      { kind: 'mouse', at: [4, 4], dir: 'D', color: 2 },
      { kind: 'mouse', at: [1, 5], dir: 'R', color: 0 },
      { kind: 'robot', at: [0, 6], dir: 'R', color: 5 },
      { kind: 'mouse', at: [4, 6], dir: 'D', color: 0 },
    ],
    dots: 1,
    wish: { parade: 7 },
  },
];
