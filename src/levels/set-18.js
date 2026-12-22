/**
 * Set 18, levels 137-144: Playroom (room 1), third visit, rhythm B, page 4 (package L7c).
 * Old ideas in new pairs: the music box, frogs, shaped mats and the jack.
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 137` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 137: headphones around the music box: it starts, and a listener nods off.
  {
    id: 137,
    room: 1,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'robot', at: [1, 0], dir: 'D', color: 0 },
      { kind: 'mouse', at: [2, 0], dir: 'U', color: 3 },
      { kind: 'robot', at: [0, 1], dir: 'D', color: 2 },
      { kind: 'mouse', at: [3, 1], dir: 'D', color: 1 },
      { kind: 'robot', at: [0, 2], dir: 'D', color: 5 },
      { kind: 'mouse', at: [3, 2], dir: 'R', color: 4 },
      { kind: 'music', at: [1, 3], dir: 'L', color: 0 },
    ],
    hand: [6],
    dots: 1,
  },
  // 138: a hopscotch track, with a frog at the start ready to hop.
  {
    id: 138,
    room: 1,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'D', color: 3 },
      { kind: 'mouse', at: [2, 0], dir: 'D', color: 4, sleep: 1 },
      { kind: 'robot', at: [4, 0], dir: 'D', color: 5, sleep: 1 },
      { kind: 'mouse', at: [2, 1], dir: 'R', color: 0 },
      { kind: 'robot', at: [1, 2], dir: 'D', color: 2 },
      { kind: 'mouse', at: [3, 2], dir: 'D', color: 1 },
      { kind: 'robot', at: [2, 3], dir: 'R', color: 2, sleep: 1 },
      { kind: 'frog', at: [2, 5], dir: 'U', color: 4 },
    ],
    jacks: [{ at: [2, 4], up: false }],
    dots: 2,
    wish: { toy: 1, keys: 3 },
  },
  // 139: musical chairs: a ring around the music box on a tiny mat.
  {
    id: 139,
    room: 1,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'robot', at: [1, 0], dir: 'U', color: 0 },
      { kind: 'mouse', at: [2, 0], dir: 'L', color: 1, sleep: 1 },
      { kind: 'robot', at: [0, 1], dir: 'R', color: 2, sleep: 1 },
      { kind: 'mouse', at: [3, 1], dir: 'U', color: 5 },
      { kind: 'robot', at: [0, 2], dir: 'D', color: 3 },
      { kind: 'music', at: [3, 2], dir: 'D', color: 4 },
      { kind: 'mouse', at: [1, 3], dir: 'R', color: 1, sleep: 1 },
    ],
    dots: 3,
    wish: { parade: 3 },
  },
  // 140: a castle: two trains for towers, battlements on top, a gate at the bottom and a jack in the yard.
  {
    id: 140,
    room: 1,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'U', color: 2, sleep: 1 },
      { kind: 'mouse', at: [2, 0], dir: 'D', color: 1 },
      { kind: 'robot', at: [4, 0], dir: 'U', color: 3, sleep: 1 },
      { kind: 'mouse', at: [2, 2], dir: 'D', color: 4 },
      { kind: 'robot', at: [0, 5], dir: 'L', color: 5 },
      { kind: 'mouse', at: [4, 5], dir: 'R', color: 0 },
      { kind: 'robot', at: [0, 6], dir: 'D', color: 3, sleep: 1 },
      { kind: 'mouse', at: [4, 6], dir: 'D', color: 4, sleep: 1 },
      { kind: 'train', at: [0, 1], dir: 'D', color: 5 },
      { kind: 'train', at: [4, 1], dir: 'D', color: 2 },
    ],
    jacks: [{ at: [2, 4], up: true }],
    holes: [[1, 0], [3, 0], [2, 6]],
    dots: 2,
    wish: { toy: 1, keys: 4 },
  },
  // 141: a heart with two trains for its sides and the music box inside.
  {
    id: 141,
    room: 1,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'robot', at: [1, 0], dir: 'D', color: 3 },
      { kind: 'mouse', at: [3, 0], dir: 'L', color: 5, sleep: 1 },
      { kind: 'music', at: [2, 1], dir: 'U', color: 4 },
      { kind: 'robot', at: [1, 3], dir: 'D', color: 0 },
      { kind: 'mouse', at: [3, 3], dir: 'D', color: 1, sleep: 1 },
      { kind: 'robot', at: [2, 4], dir: 'U', color: 2 },
      { kind: 'train', at: [0, 2], dir: 'U', color: 5 },
      { kind: 'train', at: [4, 2], dir: 'U', color: 3 },
    ],
    dots: 2,
  },
  // 142: a frog's face: two frogs for eyes, two jacks for nostrils and a wide smile.
  {
    id: 142,
    room: 1,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'frog', at: [0, 0], dir: 'L', color: 2 },
      { kind: 'frog', at: [3, 0], dir: 'D', color: 3 },
      { kind: 'robot', at: [0, 3], dir: 'U', color: 4, sleep: 1 },
      { kind: 'mouse', at: [3, 3], dir: 'R', color: 5 },
      { kind: 'robot', at: [1, 4], dir: 'U', color: 0 },
      { kind: 'mouse', at: [2, 4], dir: 'U', color: 1 },
    ],
    jacks: [{ at: [1, 2], up: false }, { at: [2, 2], up: false }],
    dots: 2,
    wish: { toy: 2, keys: 3 },
  },
  // 143: a rocket with fins, and the jack as its window.
  {
    id: 143,
    room: 1,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [2, 0], dir: 'D', color: 4 },
      { kind: 'mouse', at: [1, 2], dir: 'L', color: 2, sleep: 1 },
      { kind: 'robot', at: [3, 2], dir: 'R', color: 5, sleep: 1 },
      { kind: 'mouse', at: [1, 4], dir: 'D', color: 0, sleep: 1 },
      { kind: 'robot', at: [3, 4], dir: 'L', color: 1, sleep: 1 },
      { kind: 'mouse', at: [0, 5], dir: 'D', color: 3 },
      { kind: 'robot', at: [4, 5], dir: 'D', color: 0, sleep: 1 },
      { kind: 'mouse', at: [0, 6], dir: 'D', color: 5 },
      { kind: 'robot', at: [2, 6], dir: 'L', color: 2 },
      { kind: 'mouse', at: [4, 6], dir: 'R', color: 1 },
    ],
    jacks: [{ at: [2, 3], up: true }],
    holes: [[0, 0], [1, 0], [3, 0], [4, 0], [0, 1], [4, 1]],
    dots: 3,
    wish: { toy: 0, keys: 4 },
  },
  // 144: a tower of blocks: one on top, then threes, then a row of five.
  {
    id: 144,
    room: 1,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'frog', at: [2, 0], dir: 'D', color: 1 },
      { kind: 'robot', at: [2, 1], dir: 'D', color: 0 },
      { kind: 'mouse', at: [1, 2], dir: 'U', color: 2, sleep: 1 },
      { kind: 'robot', at: [2, 2], dir: 'L', color: 3, sleep: 1 },
      { kind: 'mouse', at: [3, 2], dir: 'L', color: 5 },
      { kind: 'mouse', at: [1, 3], dir: 'U', color: 4, sleep: 1 },
      { kind: 'robot', at: [2, 3], dir: 'L', color: 2, sleep: 1 },
      { kind: 'robot', at: [3, 3], dir: 'L', color: 1 },
      { kind: 'mouse', at: [0, 4], dir: 'U', color: 0 },
      { kind: 'robot', at: [1, 4], dir: 'D', color: 5 },
      { kind: 'robot', at: [2, 4], dir: 'L', color: 3, sleep: 1 },
      { kind: 'mouse', at: [3, 4], dir: 'D', color: 4 },
      { kind: 'robot', at: [4, 4], dir: 'R', color: 1 },
    ],
    jacks: [{ at: [2, 5], up: false }],
    dots: 2,
    wish: { parade: 6 },
  },
];
