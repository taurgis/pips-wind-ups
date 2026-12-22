/**
 * @file What the board's cues sound and feel like: the moment comes from the
 * board, and the game adds what only it knows, how full the chest is and whose
 * voice to play.
 */

/** Milliseconds a landing in the chest is felt, and the one that fills it. */
const LANDED = 15;
const FULL = 30;

/**
 * The cues of one tap. Only the toy that was tapped, and its friend, speak: in a
 * chain the clockwork rattles alone.
 *
 * @param {import('../contracts.js').Level} level
 * @param {import('../contracts.js').Outcome} outcome of the tap
 * @param {number} inChest toys in the chest before the tap
 * @param {import('../contracts.js').Audio['sfx']} sfx
 * @param {(ms: number) => void} [feel] a buzz in the hand, with each toy that lands
 */
export function cuesFor(level, outcome, inChest, sfx, feel = () => {}) {
  const { toys } = level;
  const tapped = outcome.type === 'drive' ? outcome.steps[0].drivers?.map((driver) => driver.toy) ?? [] : [];
  return (cue, detail = {}) => {
    if (cue === 'chest') {
      const count = inChest + detail.step;
      sfx(cue, { count, total: toys.length });
      feel(count + 1 === toys.length ? FULL : LANDED);
    } else if (cue === 'drive' && tapped.includes(detail.toy)) sfx(cue, { kind: toys[detail.toy].kind });
    else sfx(cue, { kind: detail.kind });
  };
}

/** The end of a tidied room: its toy calls as it hops out of the chest, and yawns as it falls asleep. */
export const bedCues = ({ kind }, sfx) => (cue) => sfx(cue, cue === 'wind' ? { kind } : undefined);
