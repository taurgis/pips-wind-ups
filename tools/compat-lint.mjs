/**
 * The floor of Safari/iOS 15, sources and bundle, shared with the other games
 * (pips-engine, tools/check/compat.mjs). Run: npm run lint:compat [distDir]
 */
import * as acorn from 'acorn';
import { compatCli } from 'pips-engine/check/compat.mjs';

compatCli({ root: new URL('..', import.meta.url), acorn });
