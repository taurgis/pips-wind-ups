/**
 * Set 9, levels 65-72: Bathroom (room 2), second visit, rhythm A, page 2 (package L7a).
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 65` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 65: two ducklings nap at the far end of the bath until the bell rings.
  {
    id: 65,
    room: 2,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'duck', at: [1, 0], dir: 'D', color: 1, sleep: 1 },
      { kind: 'duck', at: [2, 0], dir: 'D', color: 0, sleep: 1 },
      { kind: 'clock', at: [1, 2], dir: 'L', color: 2 },
      { kind: 'mouse', at: [0, 4], dir: 'U', color: 3 },
      { kind: 'robot', at: [3, 4], dir: 'U', color: 4 },
    ],
    dots: 1,
  },
  // 66: the frog sits under a duck in the middle of the bath and hops over it.
  {
    id: 66,
    room: 2,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'duck', at: [1, 0], dir: 'L', color: 4 },
      { kind: 'duck', at: [3, 0], dir: 'R', color: 5 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 0, sleep: 1 },
      { kind: 'duck', at: [2, 2], dir: 'D', color: 1 },
      { kind: 'duck', at: [4, 2], dir: 'D', color: 2 },
      { kind: 'frog', at: [2, 3], dir: 'U', color: 3 },
      { kind: 'duck', at: [1, 5], dir: 'U', color: 1 },
      { kind: 'mouse', at: [3, 5], dir: 'U', color: 0, sleep: 1 },
    ],
    dots: 2,
  },
  // 67: duck families swimming two by two.
  {
    id: 67,
    room: 2,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'duck', at: [4, 0], dir: 'L', color: 0 },
      { kind: 'duck', at: [0, 1], dir: 'R', color: 4 },
      { kind: 'duck', at: [1, 1], dir: 'R', color: 5 },
      { kind: 'mouse', at: [3, 2], dir: 'U', color: 3, sleep: 1 },
      { kind: 'duck', at: [2, 3], dir: 'L', color: 1 },
      { kind: 'duck', at: [3, 3], dir: 'U', color: 2 },
      { kind: 'mouse', at: [0, 4], dir: 'L', color: 5, sleep: 1 },
      { kind: 'duck', at: [3, 5], dir: 'L', color: 0 },
      { kind: 'duck', at: [4, 5], dir: 'L', color: 4 },
      { kind: 'duck', at: [0, 6], dir: 'R', color: 1 },
      { kind: 'mouse', at: [2, 6], dir: 'U', color: 2, sleep: 1 },
    ],
    dots: 2,
    wish: { toy: 9, keys: 3 },
  },
  // 68: ducks in a loose ring around the clock, on a tiny mat.
  {
    id: 68,
    room: 2,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'duck', at: [1, 0], dir: 'R', color: 1 },
      { kind: 'duck', at: [3, 0], dir: 'U', color: 0, sleep: 1 },
      { kind: 'clock', at: [2, 1], dir: 'D', color: 5 },
      { kind: 'duck', at: [1, 2], dir: 'U', color: 2, sleep: 1 },
      { kind: 'duck', at: [0, 3], dir: 'D', color: 3 },
      { kind: 'duck', at: [3, 3], dir: 'L', color: 4 },
    ],
    dots: 3,
    wish: { toy: 3, keys: 4 },
  },
  // 69: a slanting line of ducks with the frog in it.
  {
    id: 69,
    room: 2,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'duck', at: [0, 0], dir: 'L', color: 2 },
      { kind: 'mouse', at: [3, 0], dir: 'L', color: 4, sleep: 1 },
      { kind: 'duck', at: [1, 1], dir: 'R', color: 5 },
      { kind: 'frog', at: [1, 2], dir: 'U', color: 1 },
      { kind: 'duck', at: [2, 3], dir: 'D', color: 0 },
      { kind: 'duck', at: [3, 4], dir: 'D', color: 3 },
      { kind: 'duck', at: [0, 5], dir: 'R', color: 3 },
      { kind: 'duck', at: [3, 5], dir: 'R', color: 5 },
    ],
    dots: 2,
  },
  // 70: a round pond: ducks along the edge and someone napping in the middle.
  {
    id: 70,
    room: 2,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'duck', at: [1, 0], dir: 'D', color: 2 },
      { kind: 'duck', at: [2, 0], dir: 'U', color: 0 },
      { kind: 'duck', at: [3, 0], dir: 'D', color: 4, sleep: 1 },
      { kind: 'mouse', at: [0, 1], dir: 'R', color: 3 },
      { kind: 'duck', at: [4, 1], dir: 'R', color: 1, sleep: 1 },
      { kind: 'mouse', at: [2, 3], dir: 'L', color: 5, sleep: 1 },
      { kind: 'duck', at: [0, 5], dir: 'U', color: 5 },
      { kind: 'duck', at: [4, 5], dir: 'U', color: 4 },
      { kind: 'mouse', at: [1, 6], dir: 'R', color: 0 },
      { kind: 'duck', at: [2, 6], dir: 'U', color: 1, sleep: 1 },
      { kind: 'mouse', at: [3, 6], dir: 'D', color: 2 },
    ],
    dots: 3,
    wish: { toy: 0, keys: 4 },
  },
  // 71: very tidy: a duck in every corner and a ring around the clock.
  {
    id: 71,
    room: 2,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'duck', at: [0, 0], dir: 'D', color: 3 },
      { kind: 'duck', at: [4, 0], dir: 'D', color: 1 },
      { kind: 'mouse', at: [2, 1], dir: 'D', color: 2, sleep: 1 },
      { kind: 'duck', at: [1, 2], dir: 'R', color: 4, sleep: 1 },
      { kind: 'clock', at: [2, 2], dir: 'R', color: 5 },
      { kind: 'duck', at: [3, 2], dir: 'R', color: 0 },
      { kind: 'duck', at: [2, 3], dir: 'D', color: 1 },
      { kind: 'duck', at: [0, 4], dir: 'L', color: 2 },
      { kind: 'duck', at: [4, 4], dir: 'R', color: 3 },
    ],
    dots: 2,
  },
  // 72: three rows of ducks, some awake and some napping, and a frog that hops up the middle.
  {
    id: 72,
    room: 2,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'duck', at: [0, 1], dir: 'L', color: 0 },
      { kind: 'duck', at: [1, 1], dir: 'U', color: 5, sleep: 1 },
      { kind: 'duck', at: [3, 1], dir: 'U', color: 4, sleep: 1 },
      { kind: 'duck', at: [4, 1], dir: 'R', color: 2 },
      { kind: 'duck', at: [0, 3], dir: 'L', color: 1 },
      { kind: 'duck', at: [1, 3], dir: 'U', color: 3, sleep: 1 },
      { kind: 'duck', at: [2, 3], dir: 'D', color: 0 },
      { kind: 'duck', at: [3, 3], dir: 'U', color: 1, sleep: 1 },
      { kind: 'duck', at: [4, 3], dir: 'R', color: 2 },
      { kind: 'duck', at: [1, 5], dir: 'U', color: 3, sleep: 1 },
      { kind: 'duck', at: [3, 5], dir: 'U', color: 4, sleep: 1 },
      { kind: 'frog', at: [2, 6], dir: 'U', color: 5 },
    ],
    dots: 2,
    wish: { toy: 6, keys: 4 },
  },
];
