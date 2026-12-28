/**
 * The privacy page, `privacy.html`, put together from the files in this folder by
 * pips-engine (tools/check/privacy.mjs, which says what the marks mean). The
 * texts and who is responsible stay here.
 */
import { privacyPageIn, privacyPlugin } from 'pips-engine/check/privacy.mjs';

const HERE = new URL('./', import.meta.url);

/** @param {string} [dsn] the Sentry address of the build, empty without one */
export const privacyPage = (dsn = '') => privacyPageIn(HERE, dsn);

/** Writes the page into the build, and serves it while developing. */
export const privacy = () => privacyPlugin(HERE);
