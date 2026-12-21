/** @file THIRD_PARTY_NOTICES.txt must name, with its licence text, everything bundled in dist/. */

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

// --- 3. THIRD_PARTY_NOTICES.txt parsing & dist/ bundle inspection ------------

const DIVIDER_RE = /^-{20,}\s*$/;
const INTERNAL_BANNER_RE = /^SIL OPEN FONT LICENSE\b/i;
const LICENSE_TEXT_RE = /permission is hereby granted|sil open font license|apache license|redistribution and use|the software is provided|the font software is provided|copyright\b/i;

export function parseNoticeSections(noticeText) {
  const lines = noticeText.split(/\r?\n/);
  const sections = [];
  let current = null;
  let i = 0;

  while (i < lines.length) {
    if (DIVIDER_RE.test(lines[i])) {
      // Look ahead for a closing divider line within a short header block (1..8 lines).
      let closeIdx = -1;
      for (let j = i + 1; j < Math.min(i + 10, lines.length); j += 1) {
        if (DIVIDER_RE.test(lines[j])) {
          closeIdx = j;
          break;
        }
      }
      if (closeIdx > i + 1) {
        const headerLines = lines.slice(i + 1, closeIdx).map((l) => l.trim()).filter(Boolean);
        const headerText = headerLines.join('\n');
        if (headerText && !INTERNAL_BANNER_RE.test(headerText)) {
          if (current) sections.push({ header: current.header, body: current.bodyLines.join('\n').trim() });
          current = { header: headerText, bodyLines: [] };
          i = closeIdx + 1;
          continue;
        }
      }
    }
    if (current) {
      current.bodyLines.push(lines[i]);
    }
    i += 1;
  }

  if (current) {
    sections.push({ header: current.header, body: current.bodyLines.join('\n').trim() });
  }
  return sections;
}

function hasSubstantialLicenseText(body) {
  return typeof body === 'string' && body.trim().length >= 80 && LICENSE_TEXT_RE.test(body);
}

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(fullPath, out);
    else out.push(fullPath);
  }
  return out;
}

function extractFontSlug(fileName) {
  const noExt = fileName.replace(/\.(?:woff2|woff|ttf|otf)$/i, '');
  // Strip fontsource subset/weight/style/hash suffix (e.g. -latin-ext-wght-normal-BzvOKk0a)
  const subsetStripped = noExt.replace(
    /-(?:latin-ext|latin|cyrillic-ext|cyrillic|greek-ext|greek|vietnamese|hebrew|arabic|devanagari|all)(?:-[^-]+)*$/i,
    '',
  );
  if (subsetStripped !== noExt && subsetStripped) return subsetStripped.toLowerCase();
  // Fallback: strip weight/style or Vite content hash suffix
  const weightStripped = noExt.replace(/-(?:wght|\d{3})-(?:normal|italic)(?:-[^-]+)?$/i, '');
  if (weightStripped !== noExt && weightStripped) return weightStripped.toLowerCase();
  return noExt.replace(/-[A-Za-z0-9_-]{8}$/, '').toLowerCase();
}

export function detectBundledPackages(distDir) {
  const bundled = new Map();
  const record = (pkgId, relPath) => {
    if (!bundled.has(pkgId)) bundled.set(pkgId, new Set());
    bundled.get(pkgId).add(relPath);
  };

  if (!existsSync(distDir)) return bundled;

  const files = walkFiles(distDir);
  for (const fullPath of files) {
    const rel = relative(distDir, fullPath).split('\\').join('/');
    const baseName = rel.split('/').pop();

    if (rel.endsWith('.js.map')) {
      try {
        const map = JSON.parse(readFileSync(fullPath, 'utf8'));
        for (const source of map.sources || []) {
          if (typeof source !== 'string') continue;
          const matches = [...source.matchAll(/node_modules\/(@[^/]+\/[^/]+|[^/]+)/g)];
          if (matches.length) {
            record(matches[matches.length - 1][1], rel);
          }
        }
      } catch {
        // Malformed sourcemaps are ignored here; JS/asset checks still run.
      }
      continue;
    }

    if (rel.endsWith('.js')) {
      if (/^workbox-/i.test(baseName)) {
        record('workbox', rel);
      } else if (rel === 'sw.js') {
        const src = readFileSync(fullPath, 'utf8');
        if (/\bworkbox\b/i.test(src)) {
          record('workbox', rel);
        }
      } else if (rel.startsWith('assets/')) {
        const src = readFileSync(fullPath, 'utf8');
        if (/THREE\.WebGLRenderer|WebGLRenderer/.test(src)) {
          record('three', rel);
        }
      }
      continue;
    }

    if (rel.startsWith('assets/') && /\.(?:woff2|woff|ttf|otf)$/i.test(baseName)) {
      const slug = extractFontSlug(baseName);
      if (slug) record(`font:${slug}`, rel);
    }
  }

  return bundled;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatchingNoticeSection(pkgId, sections) {
  let patterns;
  if (pkgId === 'workbox' || pkgId.startsWith('workbox-')) {
    patterns = [/\bworkbox\b/i, new RegExp(`\\b${escapeRegExp(pkgId)}\\b`, 'i')];
  } else if (pkgId === 'three') {
    patterns = [/\bthree(?:\.js)?\b/i];
  } else if (pkgId.startsWith('font:')) {
    const slug = pkgId.slice('font:'.length);
    const flexName = slug.split('-').map(escapeRegExp).join('[-\\s]+');
    patterns = [new RegExp(`\\b${flexName}\\b`, 'i')];
  } else if (pkgId.startsWith('@fontsource-variable/') || pkgId.startsWith('@fontsource/')) {
    const slug = pkgId.split('/')[1];
    const flexName = slug.split('-').map(escapeRegExp).join('[-\\s]+');
    patterns = [new RegExp(`\\b${flexName}\\b`, 'i'), new RegExp(escapeRegExp(pkgId), 'i')];
  } else {
    const escaped = escapeRegExp(pkgId);
    patterns = [new RegExp(`(?:^|[^a-z0-9@/_-])${escaped}(?:\\.js)?(?:$|[^a-z0-9/_-])`, 'i')];
  }

  return sections.find((section) => patterns.some((re) => re.test(section.header))) || null;
}

export function checkNoticesAndDist({ rootDir, distDir, lockfileOnly = false }) {
  const failures = [];
  const warnings = [];
  const publicNoticesPath = join(rootDir, 'public', 'THIRD_PARTY_NOTICES.txt');
  let publicNoticesText = '';

  if (!existsSync(publicNoticesPath)) {
    failures.push('notices: public/THIRD_PARTY_NOTICES.txt is missing');
    return { failures, warnings, bundledCount: 0, sectionCount: 0 };
  }

  publicNoticesText = readFileSync(publicNoticesPath, 'utf8');
  if (!publicNoticesText.trim()) {
    failures.push('notices: public/THIRD_PARTY_NOTICES.txt is empty');
    return { failures, warnings, bundledCount: 0, sectionCount: 0 };
  }

  const sections = parseNoticeSections(publicNoticesText);
  if (!sections.length) {
    failures.push('notices: public/THIRD_PARTY_NOTICES.txt contains no formatted license sections');
  }

  if (lockfileOnly) {
    return { failures, warnings, bundledCount: 0, sectionCount: sections.length };
  }

  if (!existsSync(distDir)) {
    failures.push(`dist: build directory not found (${distDir}) — run "npm run build" first or pass --lockfile-only`);
    return { failures, warnings, bundledCount: 0, sectionCount: sections.length };
  }

  const distNoticesPath = join(distDir, 'THIRD_PARTY_NOTICES.txt');
  if (!existsSync(distNoticesPath)) {
    failures.push('dist: dist/THIRD_PARTY_NOTICES.txt is missing (public/THIRD_PARTY_NOTICES.txt was not copied to dist/)');
  } else {
    const distNoticesText = readFileSync(distNoticesPath, 'utf8');
    if (!distNoticesText.trim()) {
      failures.push('dist: dist/THIRD_PARTY_NOTICES.txt is empty');
    } else if (distNoticesText.replace(/\r\n/g, '\n') !== publicNoticesText.replace(/\r\n/g, '\n')) {
      failures.push('dist: dist/THIRD_PARTY_NOTICES.txt does not match public/THIRD_PARTY_NOTICES.txt');
    }
  }

  const distSwPath = join(distDir, 'sw.js');
  if (existsSync(distSwPath)) {
    const swText = readFileSync(distSwPath, 'utf8');
    if (!swText.includes('THIRD_PARTY_NOTICES.txt')) {
      failures.push('dist: dist/sw.js does not precache THIRD_PARTY_NOTICES.txt');
    }
  }

  const bundled = detectBundledPackages(distDir);
  for (const [pkgId, fileSet] of bundled.entries()) {
    const sampleFiles = [...fileSet].sort().slice(0, 3).join(', ');
    const section = findMatchingNoticeSection(pkgId, sections);
    if (!section) {
      failures.push(`notices: bundled package "${pkgId}" (from ${sampleFiles}) is missing from public/THIRD_PARTY_NOTICES.txt`);
    } else if (!hasSubstantialLicenseText(section.body)) {
      failures.push(`notices: bundled package "${pkgId}" (from ${sampleFiles}) is listed in public/THIRD_PARTY_NOTICES.txt without license text`);
    }
  }

  return { failures, warnings, bundledCount: bundled.size, sectionCount: sections.length };
}
