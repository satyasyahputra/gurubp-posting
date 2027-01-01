#!/usr/bin/env node
/**
 * Validate there are no unreleased changes, create an annotated v<version> tag,
 * and push the release commit + tag to GitHub (triggers tag-only Pages deploy).
 *
 * Usage:
 *   npm run release:tag -- [--remote origin] [--local-only] [--dry-run]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PKG_PATH = resolve(ROOT, 'package.json');
const CHANGELOG_PATH = resolve(ROOT, 'CHANGELOG.md');
const SEMVER_RE = /^\d+\.\d+\.\d+$/;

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
  let remote = 'origin';
  let localOnly = false;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--local-only') {
      localOnly = true;
    } else if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--remote') {
      remote = argv[++i] ?? '';
      if (!remote) fail('Missing value for --remote.');
    } else if (arg.startsWith('--remote=')) {
      remote = arg.slice('--remote='.length);
      if (!remote) fail('Missing value for --remote.');
    } else if (arg === '-h' || arg === '--help') {
      console.log('Usage: npm run release:tag -- [--remote origin] [--local-only] [--dry-run]');
      process.exit(0);
    } else {
      fail(`Unknown argument: ${arg}`);
    }
  }

  return { remote, localOnly, dryRun };
}

function validateChangelog(version) {
  const changelog = readFileSync(CHANGELOG_PATH, 'utf8');
  const unreleasedMatch = /^## \[Unreleased\]\s*$/m.exec(changelog);
  if (!unreleasedMatch) {
    fail('CHANGELOG.md is missing an "## [Unreleased]" heading.');
  }

  const afterUnreleased = changelog.slice(unreleasedMatch.index + unreleasedMatch[0].length);
  const nextSectionMatch = /^## \[([^\]]+)\](?:\s*-\s*\d{4}-\d{2}-\d{2})?/m.exec(afterUnreleased);
  const refBlockMatch = /^\[[^\]]+\]:\s*https?:\/\//m.exec(afterUnreleased);
  const endOffset = nextSectionMatch
    ? nextSectionMatch.index
    : refBlockMatch
      ? refBlockMatch.index
      : afterUnreleased.length;

  const unreleasedContent = afterUnreleased
    .slice(0, endOffset)
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  if (unreleasedContent) {
    fail(
      `CHANGELOG.md still has unreleased changes under "## [Unreleased]":\n${unreleasedContent}\nRun "npm run release:bump -- <patch|minor|major>" and commit before tagging.`,
    );
  }

  if (!nextSectionMatch) {
    fail('CHANGELOG.md has no released version section after "## [Unreleased]".');
  }

  const topVersion = nextSectionMatch[1];
  if (topVersion !== version) {
    fail(
      `Version mismatch: package.json is "${version}", but top CHANGELOG.md release is "[${topVersion}]".`,
    );
  }

  const versionDateRe = new RegExp(`^## \\[${version.replace(/\./g, '\\.')}\\] - \\d{4}-\\d{2}-\\d{2}\\s*$`, 'm');
  if (!versionDateRe.test(changelog)) {
    fail(`CHANGELOG.md heading for [${version}] must include a date ("## [${version}] - YYYY-MM-DD").`);
  }
}

function main() {
  const { remote, localOnly, dryRun } = parseArgs(process.argv.slice(2));

  // 1. Clean working tree
  const status = git(['status', '--porcelain']);
  if (status) {
    fail(
      `Working tree has uncommitted changes:\n${status}\nCommit or stash all changes before creating a release tag.`,
    );
  }

  // 2. Valid SemVer in package.json
  const pkg = JSON.parse(readFileSync(PKG_PATH, 'utf8'));
  const version = pkg.version;
  if (!SEMVER_RE.test(version)) {
    fail(`package.json version "${version}" is not valid X.Y.Z SemVer.`);
  }
  const tag = `v${version}`;

  // 3. No unreleased changes in CHANGELOG.md & version match
  validateChangelog(version);

  // 4. No commits after the last CHANGELOG.md update
  const headCommit = git(['rev-parse', 'HEAD']);
  const lastChangelogCommit = git(['log', '-n', '1', '--format=%H', '--', 'CHANGELOG.md'], { allowFail: true });
  if (!lastChangelogCommit) {
    fail('CHANGELOG.md has not been committed yet.');
  }
  if (lastChangelogCommit !== headCommit) {
    const pending = git(['log', `${lastChangelogCommit}..HEAD`, '--oneline']);
    fail(
      `There are commits after the last CHANGELOG.md update:\n${pending}\nRun "npm run release:bump -- <patch|minor|major>" and commit first.`,
    );
  }

  // 5. Tag must not already exist locally
  if (git(['rev-parse', '-q', '--verify', `refs/tags/${tag}`], { allowFail: true })) {
    fail(`Tag "${tag}" already exists locally.`);
  }

  // 6. Remote checks (unless --local-only)
  if (!localOnly) {
    const remoteUrl = git(['remote', 'get-url', remote], { allowFail: true });
    if (!remoteUrl) {
      fail(`Git remote "${remote}" is not configured. Add it or pass --local-only.`);
    }
    const existingRemoteTag = git(['ls-remote', '--tags', remote, `refs/tags/${tag}`], { allowFail: true });
    if (existingRemoteTag) {
      fail(`Tag "${tag}" already exists on remote "${remote}".`);
    }
  }

  console.log(`Validated release ${tag}: clean tree, empty [Unreleased], HEAD matches CHANGELOG.md.`);

  if (dryRun) {
    console.log('\nPlanned commands (dry run):');
    console.log(`  git tag -a ${tag} -m "Release ${tag}"`);
    if (!localOnly) {
      console.log(`  git push ${remote} HEAD`);
      console.log(`  git push ${remote} ${tag}`);
    }
    return;
  }

  execFileSync('git', ['tag', '-a', tag, '-m', `Release ${tag}`], { cwd: ROOT, stdio: 'inherit' });
  console.log(`Created local annotated tag ${tag}.`);

  if (!localOnly) {
    execFileSync('git', ['push', remote, 'HEAD'], { cwd: ROOT, stdio: 'inherit' });
    execFileSync('git', ['push', remote, tag], { cwd: ROOT, stdio: 'inherit' });
    console.log(`Pushed HEAD and ${tag} to ${remote}.`);
  }
}

main();
