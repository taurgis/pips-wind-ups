/**
 * Bathroom, levels 9-16. Package B3 wrote 9-10, package C4 adds the rest. The
 * lessons of 9 and 10 are proved in `tests/levels/levels-1-10.test.js`.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  {
    id: 9,
    room: 2,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'mouse', at: [2, 4], dir: 'D', color: 0 },
      { kind: 'mouse', at: [3, 3], dir: 'L', color: 1 },
      { kind: 'robot', at: [0, 3], dir: 'D', color: 2 },
      { kind: 'robot', at: [3, 5], dir: 'L', color: 3 },
      { kind: 'train', at: [0, 2], dir: 'U', color: 4 },
      { kind: 'mouse', at: [3, 2], dir: 'R', color: 5 },
      { kind: 'robot', at: [1, 5], dir: 'U', color: 1, sleep: 1 },
      { kind: 'robot', at: [2, 0], dir: 'R', color: 0, sleep: 1 },
    ],
    teach: 'play.teach.chain',
    hand: [2],
  },
  {
    id: 10,
    room: 2,
    cols: 4,
    rows: 6,
    toys: [
      { kind: 'train', at: [0, 3], dir: 'U', color: 0 },
      { kind: 'robot', at: [3, 1], dir: 'D', color: 1, sleep: 1 },
      { kind: 'mouse', at: [3, 4], dir: 'D', color: 2 },
      { kind: 'mouse', at: [2, 4], dir: 'L', color: 4, sleep: 1 },
      { kind: 'robot', at: [0, 0], dir: 'R', color: 3 },
      { kind: 'mouse', at: [2, 0], dir: 'R', color: 5 },
      { kind: 'mouse', at: [1, 2], dir: 'D', color: 1 },
      { kind: 'robot', at: [1, 3], dir: 'R', color: 2, sleep: 1 },
      { kind: 'mouse', at: [2, 5], dir: 'L', color: 0 },
    ],
    teach: 'play.teach.careful',
  },
];
