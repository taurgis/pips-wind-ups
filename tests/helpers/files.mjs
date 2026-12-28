/** The files of this repository, for the tests that look at them. */
import { repository } from 'pips-engine/testing/files.mjs';

export const repo = repository(new URL('../../', import.meta.url));
export const { root, filesIn } = repo;
