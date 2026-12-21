/**
 * Playroom, levels 1-8. STUB for package B3: one level with two toys.
 *
 * @type {import('../contracts.js').Level[]}
 */
export default [
  {
    id: 1,
    room: 1,
    cols: 4,
    rows: 4,
    toys: [
      { kind: 'mouse', at: [0, 1], dir: 'R' },
      { kind: 'robot', at: [2, 1], dir: 'D' },
    ],
    teach: 'play.teach.tap',
    hand: [1],
  },
];
