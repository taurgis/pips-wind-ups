/**
 * @file Two tabs, one save. What another tab stored is taken over whole; only
 * what this tab changed and has not stored yet is laid on top of it.
 */

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NOTHING = Object.freeze({ seconds: 0, bonus: 0, levels: 0, sinceBreak: 0 });

/** Today's counters: what both tabs counted adds up. */
function mergeToday(base, ours, theirs) {
  // Days are YYYY-MM-DD, so a later day sorts later.
  if (ours.day !== theirs.day) return ours.day > theirs.day ? ours : theirs;
  const from = base.day === ours.day ? base : NOTHING;
  const sum = (name) => theirs[name] + Math.max(0, ours[name] - from[name]);
  return {
    day: ours.day,
    seconds: sum('seconds'),
    bonus: sum('bonus'),
    levels: sum('levels'),
    // It goes back to 0 when a break reminder is given.
    sinceBreak: ours.sinceBreak < from.sinceBreak ? ours.sinceBreak : sum('sinceBreak'),
  };
}

/**
 * A level counts as added here only when `base` did not have it, so that
 * starting again in the other tab is not undone.
 *
 * @param {Object} base the save as this tab last read or wrote it
 * @param {Object} ours the save in this tab
 * @param {Object} theirs the save that another tab stored since
 * @returns {Object} the save to go on with
 */
export function mergeSaves(base, ours, theirs) {
  const merged = { ...theirs };
  for (const [field, value] of Object.entries(ours)) {
    if (!same(value, base[field])) merged[field] = value;
  }
  const added = ours.solved.filter((id) => !base.solved.includes(id));
  merged.solved = [...new Set([...theirs.solved, ...added])].sort((a, b) => a - b);
  if (!same(ours.playToday, base.playToday)) merged.playToday = mergeToday(base.playToday, ours.playToday, theirs.playToday);
  return merged;
}
