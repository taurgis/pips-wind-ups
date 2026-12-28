/** The licence check, shared with the other games. Run: npm run lint:licenses */
import { licenseCli } from 'pips-engine/check/licenses.mjs';

licenseCli({ root: new URL('..', import.meta.url) });
