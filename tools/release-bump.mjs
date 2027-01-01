#!/usr/bin/env node
/**
 * Bump package version and update CHANGELOG.md from [Unreleased] or git history.
 *
 * Usage:
 *   npm run release:bump -- <patch|minor|major|X.Y.Z> [--date YYYY-MM-DD] [--dry-run]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PKG_PATH = resolve(ROOT, 'package.json');
const CHANGELOG_PATH = resolve(ROOT, 'CHANGELOG.md');
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function git(args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (err) {
    if (allowFail) return null;
    const stderr = err.stderr ? String(err.stderr).trim() : err.message;
    fail(`git ${args.join(' ')} failed: ${stderr}`);
  }
}

function parseArgs(argv) {
  let target = '';
  let date = new Date().toISOString().slice(0, 10);
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--date') {
      date = argv[++i] ?? '';
      if (!DATE_RE.test(date)) fail(`Invalid --date "${date}". Expected YYYY-MM-DD.`);
    } else if (arg.startsWith('--date=')) {
      date = arg.slice('--date='.length);
      if (!DATE_RE.test(date)) fail(`Invalid --date "${date}". Expected YYYY-MM-DD.`);
    } else if (arg === '-h' || arg === '--help') {
      console.log('Usage: npm run release:bump -- <patch|minor|major|X.Y.Z> [--date YYYY-MM-DD] [--dry-run]');
      process.exit(0);
    } else if (arg.startsWith('-')) {
      fail(`Unknown flag: ${arg}`);
    } else if (!target) {
      target = arg;
    } else {
      fail(`Unexpected argument: ${arg}`);
    }
  }

  if (!target) {
    fail('Missing version bump. Usage: npm run release:bump -- <patch|minor|major|X.Y.Z> [--date YYYY-MM-DD] [--dry-run]');
  }
  return { target, date, dryRun };
}

function computeNextVersion(current, target) {
  const m = SEMVER_RE.exec(current);
  if (!m) fail(`Current package.json version "${current}" is not valid X.Y.Z SemVer.`);
  const [major, minor, patch] = m.slice(1).map(Number);

  if (target === 'patch') return `${major}.${minor}.${patch + 1}`;
  if (target === 'minor') return `${major}.${minor + 1}.0`;
  if (target === 'major') return `${major + 1}.0.0`;
  if (SEMVER_RE.test(target)) return target;
  fail(`Invalid bump target "${target}". Expected patch, minor, major, or X.Y.Z.`);
}

function parseGitHubRepoUrl(remoteUrl) {
  if (!remoteUrl) return null;
  const cleaned = remoteUrl.replace(/\.git$/, '');
  const httpsMatch = /^https?:\/\/github\.com\/([^/]+\/[^/]+)$/.exec(cleaned);
  if (httpsMatch) return `https://github.com/${httpsMatch[1]}`;
  const sshMatch = /^git@github\.com:([^/]+\/[^/]+)$/.exec(cleaned);
  if (sshMatch) return `https://github.com/${sshMatch[1]}`;
  return null;
}

function buildSectionFromCommits(lastTag) {
  const range = lastTag ? `${lastTag}..HEAD` : 'HEAD';
  const raw = git(['log', range, '--pretty=format:%s', '--no-merges'], { allowFail: true });
  if (!raw) return '';

  const subjects = raw
    .split('\n')
    .map((s) => s.trim())
    .filter((s) => s && !/^chore\(release\):/i.test(s));

  if (!subjects.length) return '';

  const groups = {
    Added: [],
    Changed: [],
    Deprecated: [],
    Removed: [],
    Fixed: [],
    Security: [],
  };

  for (const subject of subjects) {
    const cc = /^(feat|fix|refactor|perf|style|build|chore|docs|test|security|deprecate|remove)(?:\([^)]*\))?!?:\s*(.+)$/i.exec(subject);
    if (cc) {
      const kind = cc[1].toLowerCase();
      const text = cc[2].trim();
      const entry = `- ${text.charAt(0).toUpperCase()}${text.slice(1)}`;
      if (kind === 'feat') groups.Added.push(entry);
      else if (kind === 'fix') groups.Fixed.push(entry);
      else if (kind === 'security') groups.Security.push(entry);
      else if (kind === 'deprecate') groups.Deprecated.push(entry);
      else if (kind === 'remove') groups.Removed.push(entry);
      else groups.Changed.push(entry);
    } else {
      groups.Changed.push(`- ${subject}`);
    }
  }

  const parts = [];
  for (const [heading, items] of Object.entries(groups)) {
    if (items.length) {
      parts.push(`### ${heading}\n${items.join('\n')}`);
    }
  }
  return parts.join('\n\n');
}

function updateReferenceLinks(content, nextVersion, prevVersion, githubBase) {
  if (!githubBase) return content;

  const linkLineRe = /^\[[^\]]+\]:\s*https?:\/\/\S+$/gm;
  const existingLinks = [...content.matchAll(linkLineRe)];
  const unreleasedLink = `[Unreleased]: ${githubBase}/compare/v${nextVersion}...HEAD`;
  const releaseLink = prevVersion
    ? `[${nextVersion}]: ${githubBase}/compare/v${prevVersion}...v${nextVersion}`
    : `[${nextVersion}]: ${githubBase}/releases/tag/v${nextVersion}`;

  if (!existingLinks.length) {
    return `${content.trimEnd()}\n\n${unreleasedLink}\n${releaseLink}\n`;
  }

  const firstIdx = existingLinks[0].index;
  const body = content.slice(0, firstIdx).trimEnd();
  const restLines = content
    .slice(firstIdx)
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('[Unreleased]:') && !line.startsWith(`[${nextVersion}]:`));

  return `${body}\n\n${unreleasedLink}\n${releaseLink}\n${restLines.join('\n')}\n`;
}

function main() {
  const { target, date, dryRun } = parseArgs(process.argv.slice(2));
  const pkg = JSON.parse(readFileSync(PKG_PATH, 'utf8'));
  const currentVersion = pkg.version;
  const nextVersion = computeNextVersion(currentVersion, target);
  const nextTag = `v${nextVersion}`;

  const changelog = readFileSync(CHANGELOG_PATH, 'utf8');
  if (new RegExp(`^## \\[${nextVersion.replace(/\./g, '\\.')}\\]`, 'm').test(changelog)) {
    fail(`CHANGELOG.md already contains a section for [${nextVersion}].`);
  }
  if (git(['rev-parse', '-q', '--verify', `refs/tags/${nextTag}`], { allowFail: true })) {
    fail(`Git tag "${nextTag}" already exists locally.`);
  }

  const unreleasedHeaderRe = /^## \[Unreleased\]\s*$/m;
  const unreleasedMatch = unreleasedHeaderRe.exec(changelog);
  if (!unreleasedMatch) {
    fail('CHANGELOG.md is missing an "## [Unreleased]" heading.');
  }

  const afterUnreleasedIdx = unreleasedMatch.index + unreleasedMatch[0].length;
  const rest = changelog.slice(afterUnreleasedIdx);
  const nextSectionMatch = /^## \[[^\]]+\]/m.exec(rest);
  const refBlockMatch = /^\[[^\]]+\]:\s*https?:\/\//m.exec(rest);
  const endOffset = nextSectionMatch
    ? nextSectionMatch.index
    : refBlockMatch
      ? refBlockMatch.index
      : rest.length;

  const unreleasedBody = rest
    .slice(0, endOffset)
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  const lastTag = git(['describe', '--tags', '--abbrev=0', '--match', 'v*'], { allowFail: true });
  let releaseBody = unreleasedBody;
  let source = '[Unreleased]';

  if (!releaseBody) {
    releaseBody = buildSectionFromCommits(lastTag);
    source = lastTag ? `git log ${lastTag}..HEAD` : 'git log HEAD';
  }

  if (!releaseBody) {
    fail('No unreleased entries in CHANGELOG.md and no non-release commits found to generate notes.');
  }

  const prevVersionMatch = nextSectionMatch
    ? /^## \[(\d+\.\d+\.\d+)\]/.exec(rest.slice(nextSectionMatch.index))
    : null;
  const prevVersion = prevVersionMatch ? prevVersionMatch[1] : null;

  const before = changelog.slice(0, afterUnreleasedIdx).trimEnd();
  const after = rest.slice(endOffset).trimStart();
  let updatedChangelog = `${before}\n\n## [${nextVersion}] - ${date}\n\n${releaseBody}\n\n${after}`;
  if (!after) updatedChangelog = `${updatedChangelog.trimEnd()}\n`;

  const remoteUrl = git(['remote', 'get-url', 'origin'], { allowFail: true });
  const githubBase = parseGitHubRepoUrl(remoteUrl);
  updatedChangelog = updateReferenceLinks(updatedChangelog, nextVersion, prevVersion, githubBase);

  console.log(`Bump: ${currentVersion} -> ${nextVersion} (${date})`);
  console.log(`Notes source: ${source}`);
  if (!githubBase) {
    console.log('Comparison links: skipped (no GitHub origin remote configured)');
  }

  if (dryRun) {
    console.log('\n--- Planned CHANGELOG.md section ---');
    console.log(`## [${nextVersion}] - ${date}\n\n${releaseBody}`);
    console.log('--- End dry run (no files modified) ---');
    return;
  }

  writeFileSync(CHANGELOG_PATH, updatedChangelog, 'utf8');
  execFileSync('npm', ['version', nextVersion, '--no-git-tag-version'], {
    cwd: ROOT,
    stdio: 'inherit',
  });

  console.log('\nUpdated CHANGELOG.md, package.json, and package-lock.json.');
  console.log('Next steps:');
  console.log(`  git add CHANGELOG.md package.json package-lock.json`);
  console.log(`  git commit -m "chore(release): ${nextTag}"`);
  console.log(`  npm run release:tag`);
}

main();
