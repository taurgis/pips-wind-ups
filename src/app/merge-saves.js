/**
 * @file Two tabs, one save: the fields that both tabs may add to, and the mats
 * of one's own. Every other field goes to the tab that changed it (pips-engine's
 * `app/merge.js`). A level, a clever moment or a toy from before counts as added
 * here only when this tab did not have it before, so that starting again in the
 * other tab is not undone.
 */

import { createMerge, mergeList, mergeNumbers, same } from 'pips-engine/app/merge.js';
import { mergeLog } from 'pips-engine/platform/play-log.js';

/** Each place for itself: what changed here wins, the rest is as the other tab has it. */
const mergeMats = (base, ours, theirs) => theirs.map((mat, place) => (same(ours[place], base[place]) ? mat : ours[place]));

export const mergeSaves = createMerge({
  counts: 'levels',
  fields: { solved: mergeNumbers, feats: mergeList, kept: mergeNumbers, mats: mergeMats, playLog: mergeLog },
});
