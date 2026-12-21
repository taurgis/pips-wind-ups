/** @file SPDX allowlists and the check of package-lock.json. */

export const PROD_LICENSE_ALLOWLIST = new Set([
  'MIT',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'Apache-2.0',
  'OFL-1.1',
  '0BSD',
  'CC0-1.0',
  'Unlicense',
  'MIT-0',
]);

export const DEV_LICENSE_ALLOWLIST = new Set([
  ...PROD_LICENSE_ALLOWLIST,
  'BlueOak-1.0.0',
]);

// Explicit scoped exceptions for existing development-only packages.
// These licenses are intentionally blocked from production dependencies.
export const DEV_SCOPED_EXCEPTIONS = [
  { license: 'MPL-2.0', packagePattern: /^lightningcss(?:-.+)?$/ },
  { license: 'CC-BY-4.0', packagePattern: /^caniuse-lite$/ },
];

// --- 1. SPDX expression evaluation -------------------------------------------

function tokenizeSpdx(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: ch, value: ch });
      i += 1;
      continue;
    }
    const rest = expr.slice(i);
    const match = rest.match(/^[A-Za-z0-9.+_-]+/);
    if (!match) {
      return { error: `unexpected character "${ch}" in SPDX expression "${expr}"` };
    }
    const word = match[0];
    if (word === 'OR' || word === 'AND') {
      tokens.push({ type: word, value: word });
    } else {
      tokens.push({ type: 'ID', value: word });
    }
    i += word.length;
  }
  return { tokens };
}

export function evaluateSpdxExpression(expr, isAllowedId) {
  if (typeof expr !== 'string' || !expr.trim()) {
    return { ok: false, disallowedIds: [], reason: 'missing license metadata' };
  }
  const trimmed = expr.trim();
  const lexed = tokenizeSpdx(trimmed);
  if (lexed.error) {
    return { ok: false, disallowedIds: [], reason: lexed.error };
  }
  const { tokens } = lexed;
  if (!tokens.length) {
    return { ok: false, disallowedIds: [], reason: 'empty license metadata' };
  }

  let pos = 0;
  const disallowedIds = new Set();

  function parseOr() {
    let result = parseAnd();
    while (pos < tokens.length && tokens[pos].type === 'OR') {
      pos += 1;
      const right = parseAnd();
      result = result || right;
    }
    return result;
  }

  function parseAnd() {
    let result = parsePrimary();
    while (pos < tokens.length && tokens[pos].type === 'AND') {
      pos += 1;
      const right = parsePrimary();
      result = result && right;
    }
    return result;
  }

  function parsePrimary() {
    if (pos >= tokens.length) {
      throw new Error(`unexpected end of SPDX expression "${trimmed}"`);
    }
    const tok = tokens[pos];
    if (tok.type === '(') {
      pos += 1;
      const inner = parseOr();
      if (pos >= tokens.length || tokens[pos].type !== ')') {
        throw new Error(`unclosed "(" in SPDX expression "${trimmed}"`);
      }
      pos += 1;
      return inner;
    }
    if (tok.type === 'ID') {
      pos += 1;
      const allowed = Boolean(isAllowedId(tok.value));
      if (!allowed) disallowedIds.add(tok.value);
      return allowed;
    }
    throw new Error(`unexpected token "${tok.value}" in SPDX expression "${trimmed}"`);
  }

  try {
    const ok = parseOr();
    if (pos < tokens.length) {
      return {
        ok: false,
        disallowedIds: [...disallowedIds],
        reason: `unexpected token "${tokens[pos].value}" in SPDX expression "${trimmed}"`,
      };
    }
    return {
      ok,
      disallowedIds: ok ? [] : [...disallowedIds],
    };
  } catch (err) {
    return {
      ok: false,
      disallowedIds: [...disallowedIds],
      reason: err.message,
    };
  }
}

// --- 2. Lockfile SPDX allowlist check ----------------------------------------

function extractPackageNameFromPath(pkgPath) {
  const matches = [...pkgPath.matchAll(/node_modules\/(@[^/]+\/[^/]+|[^/]+)/g)];
  return matches.length ? matches[matches.length - 1][1] : pkgPath;
}

function isAllowedForPackage(licenseId, pkgName, isDev) {
  if (!isDev) {
    return PROD_LICENSE_ALLOWLIST.has(licenseId);
  }
  if (DEV_LICENSE_ALLOWLIST.has(licenseId)) {
    return true;
  }
  return DEV_SCOPED_EXCEPTIONS.some(
    (ex) => ex.license === licenseId && ex.packagePattern.test(pkgName),
  );
}

export function checkLockfileLicenses(lockfileData) {
  const failures = [];
  const stats = { total: 0, prod: 0, dev: 0, scopedExceptionsUsed: 0 };

  if (!lockfileData || typeof lockfileData !== 'object' || !lockfileData.packages || typeof lockfileData.packages !== 'object') {
    failures.push('package-lock.json: missing or invalid "packages" map');
    return { failures, stats };
  }

  for (const [pkgPath, pkg] of Object.entries(lockfileData.packages)) {
    if (!pkgPath) continue; // root project entry
    if (!pkg || typeof pkg !== 'object') {
      failures.push(`lockfile: invalid package entry at ${pkgPath}`);
      continue;
    }
    if (pkg.link === true) continue; // workspace symlink

    const pkgName = pkg.name || extractPackageNameFromPath(pkgPath);
    const isDev = Boolean(pkg.dev || pkg.devOptional);
    const scope = isDev ? 'development' : 'production';

    stats.total += 1;
    if (isDev) stats.dev += 1;
    else stats.prod += 1;

    if (typeof pkg.license !== 'string' || !pkg.license.trim()) {
      failures.push(`lockfile: ${pkgName} (${pkgPath}, ${scope}) is missing license metadata`);
      continue;
    }

    let usedScopedException = false;
    const evaluation = evaluateSpdxExpression(pkg.license, (licenseId) => {
      const allowed = isAllowedForPackage(licenseId, pkgName, isDev);
      if (allowed && isDev && !DEV_LICENSE_ALLOWLIST.has(licenseId)) {
        usedScopedException = true;
      }
      return allowed;
    });

    if (usedScopedException && evaluation.ok) {
      stats.scopedExceptionsUsed += 1;
    }

    if (!evaluation.ok) {
      const detail = evaluation.reason
        ? evaluation.reason
        : `disallowed license "${pkg.license}" for ${scope} dependencies`;
      failures.push(`lockfile: ${pkgName} (${pkgPath}, ${scope}) — ${detail}`);
    }
  }

  return { failures, stats };
}
