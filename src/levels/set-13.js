/**
 * Set 13, levels 97-104: Garden (room 4), second visit, rhythm A, page 3 (package L7b).
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 97` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 97: one ring of the alarm clock and nearly the whole garden runs off.
  {
    id: 97,
    room: 4,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'ladybird', at: [0, 0], dir: 'R', color: 1, sleep: 1 },
      { kind: 'mouse', at: [3, 0], dir: 'R', color: 2, sleep: 1 },
      { kind: 'robot', at: [1, 1], dir: 'L', color: 3, pair: 3 },
      { kind: 'robot', at: [2, 1], dir: 'U', color: 3, pair: 2 },
      { kind: 'clock', at: [2, 2], dir: 'R', color: 5 },
      { kind: 'mouse', at: [1, 3], dir: 'L', color: 0, sleep: 1 },
      { kind: 'robot', at: [0, 4], dir: 'U', color: 4, sleep: 1 },
    ],
    hand: [4],
    dots: 1,
  },
  // 98: two pairs of friends side by side, waiting for the music box.
  {
    id: 98,
    room: 4,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'ladybird', at: [0, 5], dir: 'U', color: 2 },
      { kind: 'robot', at: [4, 5], dir: 'U', color: 3 },
      { kind: 'robot', at: [1, 1], dir: 'R', color: 4, pair: 4 },
      { kind: 'robot', at: [3, 1], dir: 'U', color: 5, pair: 5 },
      { kind: 'robot', at: [1, 2], dir: 'D', color: 4, pair: 2 },
      { kind: 'robot', at: [3, 2], dir: 'R', color: 5, pair: 3 },
      { kind: 'music', at: [2, 4], dir: 'L', color: 0 },
      { kind: 'robot', at: [2, 5], dir: 'R', color: 1, sleep: 1 },
    ],
    dots: 2,
    wish: { toy: 2, keys: 3 },
  },
  // 99: flower beds: pairs of friends along the top and the bottom, two frogs between them.
  {
    id: 99,
    room: 4,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'ladybird', at: [0, 0], dir: 'L', color: 3, pair: 1 },
      { kind: 'ladybird', at: [1, 0], dir: 'D', color: 3, pair: 0 },
      { kind: 'ladybird', at: [3, 0], dir: 'D', color: 5, pair: 3 },
      { kind: 'ladybird', at: [4, 0], dir: 'U', color: 5, pair: 2 },
      { kind: 'frog', at: [2, 2], dir: 'D', color: 1, sleep: 1 },
      { kind: 'mouse', at: [0, 1], dir: 'R', color: 2 },
      { kind: 'mouse', at: [3, 4], dir: 'D', color: 4 },
      { kind: 'frog', at: [0, 3], dir: 'U', color: 0, sleep: 1 },
      { kind: 'robot', at: [0, 6], dir: 'L', color: 0, pair: 9 },
      { kind: 'robot', at: [1, 6], dir: 'D', color: 0, pair: 8 },
      { kind: 'robot', at: [4, 6], dir: 'L', color: 1, sleep: 1 },
    ],
    dots: 2,
    wish: { toy: 2, keys: 3 },
  },
  // 100: a tiny garden with one pair of friends in the middle and the clock above them.
  {
    id: 100,
    room: 4,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'ladybird', at: [0, 0], dir: 'R', color: 4 },
      { kind: 'robot', at: [3, 1], dir: 'U', color: 5 },
      { kind: 'clock', at: [2, 0], dir: 'U', color: 0 },
      { kind: 'robot', at: [2, 1], dir: 'R', color: 1, pair: 4 },
      { kind: 'robot', at: [2, 2], dir: 'L', color: 1, pair: 3 },
      { kind: 'mouse', at: [0, 3], dir: 'U', color: 3, sleep: 1 },
      { kind: 'mouse', at: [2, 3], dir: 'U', color: 2, sleep: 1 },
    ],
    dots: 3,
    wish: { toy: 3, keys: 4 },
  },
  // 101: a garden path from corner to corner, with friends at its start.
  {
    id: 101,
    room: 4,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'U', color: 5, sleep: 1 },
      { kind: 'ladybird', at: [1, 1], dir: 'U', color: 0, pair: 2 },
      { kind: 'ladybird', at: [2, 1], dir: 'D', color: 0, pair: 1 },
      { kind: 'music', at: [3, 4], dir: 'L', color: 2 },
      { kind: 'mouse', at: [1, 2], dir: 'D', color: 3 },
      { kind: 'ladybird', at: [0, 5], dir: 'R', color: 4, sleep: 1 },
      { kind: 'ladybird', at: [3, 5], dir: 'R', color: 1 },
    ],
    dots: 2,
    wish: { parade: 4 },
  },
  // 102: a flower: friends make the stalk and the leaves, a frog is its heart.
  {
    id: 102,
    room: 4,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'ladybird', at: [2, 0], dir: 'R', color: 0, pair: 1 },
      { kind: 'ladybird', at: [2, 1], dir: 'D', color: 0, pair: 0 },
      { kind: 'robot', at: [1, 2], dir: 'L', color: 2, sleep: 1 },
      { kind: 'robot', at: [4, 5], dir: 'U', color: 3, sleep: 1 },
      { kind: 'ladybird', at: [0, 3], dir: 'D', color: 4, pair: 5 },
      { kind: 'ladybird', at: [1, 3], dir: 'U', color: 4, pair: 4 },
      { kind: 'frog', at: [2, 3], dir: 'R', color: 1, sleep: 1 },
      { kind: 'ladybird', at: [3, 3], dir: 'U', color: 5, pair: 8 },
      { kind: 'ladybird', at: [4, 3], dir: 'R', color: 5, pair: 7 },
      { kind: 'mouse', at: [2, 4], dir: 'D', color: 3, sleep: 1 },
      { kind: 'ladybird', at: [4, 6], dir: 'D', color: 1 },
      { kind: 'robot', at: [2, 5], dir: 'R', color: 2, pair: 12 },
      { kind: 'robot', at: [2, 6], dir: 'D', color: 2, pair: 11 },
    ],
    dots: 3,
    wish: { toy: 0, keys: 4 },
  },
  // 103: a sundial: the alarm clock in the middle of the hours.
  {
    id: 103,
    room: 4,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'ladybird', at: [1, 0], dir: 'D', color: 1, pair: 1 },
      { kind: 'ladybird', at: [2, 0], dir: 'R', color: 1, pair: 0 },
      { kind: 'ladybird', at: [1, 1], dir: 'L', color: 3, sleep: 1 },
      { kind: 'ladybird', at: [3, 1], dir: 'L', color: 4 },
      { kind: 'ladybird', at: [0, 2], dir: 'D', color: 5, sleep: 1 },
      { kind: 'clock', at: [2, 2], dir: 'D', color: 0 },
      { kind: 'ladybird', at: [4, 2], dir: 'D', color: 2 },
      { kind: 'ladybird', at: [1, 3], dir: 'R', color: 2, sleep: 1 },
      { kind: 'ladybird', at: [3, 3], dir: 'D', color: 3 },
    ],
    dots: 2,
  },
  // 104: four ladybirds asleep in a row, two pairs of friends to fetch them.
  {
    id: 104,
    room: 4,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'ladybird', at: [0, 0], dir: 'U', color: 2, sleep: 1 },
      { kind: 'ladybird', at: [1, 0], dir: 'R', color: 3, sleep: 1 },
      { kind: 'ladybird', at: [2, 0], dir: 'U', color: 4, sleep: 1 },
      { kind: 'ladybird', at: [3, 0], dir: 'R', color: 5, sleep: 1 },
      { kind: 'ladybird', at: [2, 1], dir: 'L', color: 0 },
      { kind: 'music', at: [2, 3], dir: 'U', color: 1 },
      { kind: 'robot', at: [2, 4], dir: 'L', color: 2, sleep: 1 },
      { kind: 'ladybird', at: [0, 6], dir: 'D', color: 3, pair: 8 },
      { kind: 'ladybird', at: [1, 6], dir: 'U', color: 3, pair: 7 },
      { kind: 'ladybird', at: [3, 6], dir: 'L', color: 5, pair: 10 },
      { kind: 'ladybird', at: [4, 6], dir: 'U', color: 5, pair: 9 },
    ],
    dots: 1,
    wish: { toy: 9, keys: 3 },
  },
];
