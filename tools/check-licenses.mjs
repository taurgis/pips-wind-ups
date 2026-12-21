/**
 * Licence compliance gate, taken from Pip's Pocket Forts. Checks the licences in
 * package-lock.json and the notices for everything bundled in dist/.
 *
 * Run: npm run lint:licenses
 * Options: [distDir] | --lockfile-only | --root <dir> --dist <dir>
 */

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLockfileLicenses } from './license/lockfile.mjs';
import { checkNoticesAndDist } from './license/notices.mjs';

const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

// --- 4. Orchestrator & CLI ---------------------------------------------------

export function runLicenseCheck({
  rootDir = defaultRoot,
  distDir = join(rootDir, 'dist'),
  lockfileOnly = false,
} = {}) {
  const failures = [];
  const warnings = [];

  const lockfilePath = join(rootDir, 'package-lock.json');
  let lockStats = { total: 0, prod: 0, dev: 0, scopedExceptionsUsed: 0 };

  if (!existsSync(lockfilePath)) {
    failures.push(`lockfile: package-lock.json not found at ${lockfilePath}`);
  } else {
    try {
      const lockData = JSON.parse(readFileSync(lockfilePath, 'utf8'));
      const lockResult = checkLockfileLicenses(lockData);
      failures.push(...lockResult.failures);
      lockStats = lockResult.stats;
    } catch (err) {
      failures.push(`lockfile: failed to parse package-lock.json: ${err.message}`);
    }
  }

  const noticeResult = checkNoticesAndDist({ rootDir, distDir, lockfileOnly });
  failures.push(...noticeResult.failures);
  warnings.push(...noticeResult.warnings);

  return {
    failures,
    warnings,
    stats: {
      ...lockStats,
      bundledCount: noticeResult.bundledCount,
      sectionCount: noticeResult.sectionCount,
      lockfileOnly,
    },
  };
}

function parseCliArgs(argv) {
  let rootDir = defaultRoot;
  let distArg = null;
  let lockfileOnly = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--lockfile-only') {
      lockfileOnly = true;
    } else if (arg === '--root' && argv[i + 1]) {
      rootDir = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--dist' && argv[i + 1]) {
      distArg = argv[i + 1];
      i += 1;
    } else if (!arg.startsWith('-') && !distArg) {
      distArg = arg;
    }
  }

  const distDir = distArg
    ? (isAbsolute(distArg) ? distArg : join(rootDir, distArg))
    : join(rootDir, 'dist');

  return { rootDir, distDir, lockfileOnly };
}

// realpath on both sides: from a symlinked path (/tmp -> /private/tmp) a plain
// compare would skip the check and exit 0 (a silent false pass).
const realOrSelf = (path) => { try { return realpathSync(path); } catch { return path; } };
const isMain = process.argv[1] && realOrSelf(resolve(process.argv[1])) === realOrSelf(fileURLToPath(import.meta.url));

if (isMain) {
  const opts = parseCliArgs(process.argv.slice(2));
  const { failures, warnings, stats } = runLicenseCheck(opts);

  if (warnings.length) {
    console.log('LICENSE CHECK WARNINGS:');
    for (const w of warnings) console.log('  ' + w);
  }
  if (failures.length) {
    console.error('LICENSE COMPLIANCE FAILURES:');
    for (const f of failures) console.error('  ' + f);
    process.exit(1);
  }

  const modeSummary = stats.lockfileOnly
    ? 'lockfile-only mode (dist/ checks skipped)'
    : `${stats.bundledCount} bundled runtime component(s) verified against ${stats.sectionCount} notice section(s)`;
  console.log(
    `LICENSE CHECK OK — ${stats.total} lockfile packages (${stats.prod} prod, ${stats.dev} dev, ` +
    `${stats.scopedExceptionsUsed} scoped dev exceptions); ${modeSummary}`,
  );
}
