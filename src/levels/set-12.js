/**
 * Set 12, levels 89-96: Bedroom (room 9), first visit, rhythm B, page 3 (package L7b). New here: the music box.
 * Not in the game yet: `index.js` takes a page in when it goes live.
 * `npm run levels find -- --level 89` searches a place, `npm run levels check -- --draft` checks.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  // 89: the music box gives three toys a nightcap, and one toy wakes them all again.
  {
    id: 89,
    room: 9,
    cols: 4,
    rows: 5,
    toys: [
      { kind: 'mouse', at: [1, 0], dir: 'D', color: 5 },
      { kind: 'robot', at: [2, 4], dir: 'U', color: 0 },
      { kind: 'music', at: [2, 2], dir: 'U', color: 1 },
      { kind: 'robot', at: [3, 1], dir: 'D', color: 2 },
      { kind: 'mouse', at: [1, 2], dir: 'R', color: 3 },
    ],
    teach: 'play.teach.music',
    hand: [2, 1],
    dots: 1,
  },
  // 90: three in bed at the head, three at the foot, the music box between them.
  {
    id: 90,
    room: 9,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 1], dir: 'D', color: 0 },
      { kind: 'robot', at: [1, 1], dir: 'U', color: 1 },
      { kind: 'robot', at: [2, 1], dir: 'U', color: 2, sleep: 1 },
      { kind: 'mouse', at: [3, 3], dir: 'R', color: 3 },
      { kind: 'music', at: [2, 3], dir: 'D', color: 4 },
      { kind: 'robot', at: [0, 5], dir: 'L', color: 5 },
      { kind: 'robot', at: [2, 5], dir: 'L', color: 0 },
      { kind: 'robot', at: [4, 5], dir: 'R', color: 1 },
    ],
    dots: 2,
    wish: { toy: 4, keys: 4 },
  },
  // 91: a tiny mat: think who has to leave before the music starts.
  {
    id: 91,
    room: 9,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'mouse', at: [0, 0], dir: 'U', color: 1 },
      { kind: 'mouse', at: [3, 0], dir: 'L', color: 2 },
      { kind: 'music', at: [1, 1], dir: 'R', color: 3 },
      { kind: 'robot', at: [0, 1], dir: 'R', color: 4, sleep: 1 },
      { kind: 'mouse', at: [2, 3], dir: 'U', color: 5 },
      { kind: 'mouse', at: [2, 0], dir: 'L', color: 0 },
    ],
    dots: 3,
    wish: { toy: 4, keys: 3 },
  },
  // 92: a crescent moon, with the music box as its star.
  {
    id: 92,
    room: 9,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'robot', at: [2, 0], dir: 'R', color: 4 },
      { kind: 'robot', at: [3, 0], dir: 'U', color: 3 },
      { kind: 'robot', at: [1, 3], dir: 'L', color: 4 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 4 },
      { kind: 'robot', at: [0, 3], dir: 'L', color: 0 },
      { kind: 'music', at: [3, 3], dir: 'U', color: 4 },
      { kind: 'mouse', at: [0, 4], dir: 'D', color: 4, sleep: 1 },
      { kind: 'robot', at: [1, 5], dir: 'R', color: 4 },
      { kind: 'mouse', at: [2, 6], dir: 'D', color: 4, sleep: 1 },
      { kind: 'mouse', at: [3, 6], dir: 'R', color: 5 },
    ],
    dots: 2,
    wish: { toy: 5, keys: 3 },
  },
  // 93: a star with the music box in the middle.
  {
    id: 93,
    room: 9,
    cols: 5,
    rows: 5,
    toys: [
      { kind: 'mouse', at: [2, 0], dir: 'D', color: 4 },
      { kind: 'robot', at: [2, 1], dir: 'R', color: 0 },
      { kind: 'mouse', at: [0, 2], dir: 'L', color: 4 },
      { kind: 'mouse', at: [1, 2], dir: 'U', color: 0 },
      { kind: 'music', at: [2, 2], dir: 'L', color: 4 },
      { kind: 'mouse', at: [3, 2], dir: 'D', color: 0 },
      { kind: 'mouse', at: [4, 2], dir: 'D', color: 4 },
      { kind: 'robot', at: [2, 3], dir: 'R', color: 0 },
      { kind: 'mouse', at: [2, 4], dir: 'L', color: 4, sleep: 1 },
    ],
    dots: 2,
  },
  // 94: bunk beds: a row at the top, a row at the bottom, the music box in between.
  {
    id: 94,
    room: 9,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'robot', at: [0, 0], dir: 'R', color: 4 },
      { kind: 'robot', at: [1, 0], dir: 'R', color: 5 },
      { kind: 'robot', at: [3, 0], dir: 'U', color: 0, sleep: 1 },
      { kind: 'music', at: [1, 2], dir: 'U', color: 1 },
      { kind: 'mouse', at: [0, 5], dir: 'D', color: 2, sleep: 1 },
      { kind: 'mouse', at: [1, 5], dir: 'D', color: 3 },
      { kind: 'robot', at: [2, 3], dir: 'U', color: 4 },
    ],
    dots: 2,
    wish: { toy: 3, keys: 4 },
  },
  // 95: a heart around the music box.
  {
    id: 95,
    room: 9,
    cols: 5,
    rows: 7,
    toys: [
      { kind: 'mouse', at: [1, 0], dir: 'R', color: 1 },
      { kind: 'mouse', at: [3, 0], dir: 'U', color: 1 },
      { kind: 'mouse', at: [0, 1], dir: 'U', color: 1 },
      { kind: 'mouse', at: [2, 1], dir: 'L', color: 1, sleep: 1 },
      { kind: 'mouse', at: [4, 1], dir: 'L', color: 1 },
      { kind: 'mouse', at: [0, 2], dir: 'D', color: 3 },
      { kind: 'mouse', at: [4, 2], dir: 'L', color: 3, sleep: 1 },
      { kind: 'music', at: [2, 3], dir: 'L', color: 1 },
      { kind: 'mouse', at: [0, 4], dir: 'D', color: 1 },
      { kind: 'mouse', at: [4, 4], dir: 'L', color: 1, sleep: 1 },
      { kind: 'mouse', at: [1, 5], dir: 'R', color: 1, sleep: 1 },
      { kind: 'mouse', at: [3, 5], dir: 'U', color: 1 },
      { kind: 'mouse', at: [2, 6], dir: 'L', color: 1, sleep: 1 },
    ],
    dots: 3,
    wish: { toy: 4, keys: 4 },
  },
  // 96: a row of sleepers under the music box, and one tap that sends seven.
  {
    id: 96,
    room: 9,
    cols: 5,
    rows: 6,
    toys: [
      { kind: 'music', at: [0, 0], dir: 'U', color: 0 },
      { kind: 'mouse', at: [0, 1], dir: 'L', color: 1 },
      { kind: 'mouse', at: [1, 1], dir: 'U', color: 2, sleep: 1 },
      { kind: 'mouse', at: [2, 1], dir: 'U', color: 3, sleep: 1 },
      { kind: 'mouse', at: [3, 1], dir: 'L', color: 4, sleep: 1 },
      { kind: 'mouse', at: [4, 1], dir: 'L', color: 5, sleep: 1 },
      { kind: 'robot', at: [4, 2], dir: 'D', color: 0 },
      { kind: 'mouse', at: [1, 4], dir: 'L', color: 1, sleep: 1 },
      { kind: 'robot', at: [0, 5], dir: 'R', color: 2 },
      { kind: 'robot', at: [3, 2], dir: 'L', color: 3, sleep: 1 },
      { kind: 'robot', at: [2, 5], dir: 'R', color: 4 },
    ],
    dots: 2,
    wish: { parade: 7 },
  },
];
