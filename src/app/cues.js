/**
 * @file What the board's cues sound like: the moment comes from the board, and
 * the game adds what only it knows, how full the chest is and whose voice to play.
 */

/**
 * The cues of one tap. Only the toy that was tapped, and its friend, speak: in a
 * chain the clockwork rattles alone.
 *
 * @param {import('../contracts.js').Level} level
 * @param {import('../contracts.js').Outcome} outcome of the tap
 * @param {number} inChest toys in the chest before the tap
 * @param {import('../contracts.js').Audio['sfx']} sfx
 */
export function cuesFor(level, outcome, inChest, sfx) {
  const { toys } = level;
  const tapped = outcome.type === 'drive' ? outcome.steps[0].drivers?.map((driver) => driver.toy) ?? [] : [];
  return (cue, detail = {}) => {
    if (cue === 'chest') sfx(cue, { count: inChest + detail.step, total: toys.length });
    else if (cue === 'drive' && tapped.includes(detail.toy)) sfx(cue, { kind: toys[detail.toy].kind });
    else sfx(cue, { kind: detail.kind });
  };
}

/** The end of a tidied room: its toy calls as it hops out of the chest, and yawns as it falls asleep. */
export const bedCues = ({ kind }, sfx) => (cue) => sfx(cue, cue === 'wind' ? { kind } : undefined);
