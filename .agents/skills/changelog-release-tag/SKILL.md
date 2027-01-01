---
name: changelog-release-tag
description: >-
  Use when updating CHANGELOG.md from git history, preparing a semantic version
  release, or optionally creating an annotated git tag and pushing commits and
  tags to a remote repository.
---

# Changelog & Optional Release Tag

Standard workflow for maintaining `CHANGELOG.md` using [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) and [SemVer](https://semver.org/), with optional annotated tagging and explicit confirmation before pushing.

## `CHANGELOG.md` Format

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - YYYY-MM-DD

### Added
- User-facing feature description.

### Changed
- Notable behavior or architecture change.

### Fixed
- Bug fix description.
```

Standard categories (omit empty sections): `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`.
Optionally maintain comparison links at the bottom of the file:

```markdown
[Unreleased]: https://github.com/<owner>/<repo>/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/<owner>/<repo>/releases/tag/v1.0.0
```

## Release Procedure

1. **Inspect repository state & previous tag**:
   ```bash
   git status --short
   git describe --tags --abbrev=0 2>/dev/null || echo "NO_TAGS"
   ```
   Ensure unrelated dirty changes are not accidentally swept into the release commit.

2. **Collect commits since last tag** (or full history if no tags exist):
   ```bash
   git log <last-tag>..HEAD --oneline --no-merges
   # or if NO_TAGS:
   git log --oneline --no-merges
   ```

3. **Choose the next SemVer bump** (confirm with user if ambiguous):
   - **MAJOR** (`X.0.0`): Breaking changes.
   - **MINOR** (`x.Y.0`): Backwards-compatible new features.
   - **PATCH** (`x.y.Z`): Backwards-compatible fixes/maintenance.

4. **Update `CHANGELOG.md` and sync package version**:
   - Move items from `[Unreleased]` (or summarize commit groups in user-facing language, skipping trivial noise) under `## [X.Y.Z] - YYYY-MM-DD` (today's date).
   - If `package.json` exists, bump its version without auto-tagging:
     ```bash
     npm version X.Y.Z --no-git-tag-version
     ```

5. **Commit the release preparation**:
   ```bash
   git add CHANGELOG.md package.json package-lock.json
   git commit -m "chore(release): vX.Y.Z"
   ```

## Optional Tag & Push (Confirmation Guardrail)

**Always ask the user before creating/pushing a release tag to remote**, because pushing `v*` tags commonly triggers automated deployments (such as GitHub Pages). Present the options clearly:

1. **Changelog & commit only** — stop after local commit.
2. **Create local annotated tag** — do not push yet:
   ```bash
   git tag -a vX.Y.Z -m "Release vX.Y.Z"
   ```
3. **Create tag and push commit + tag to remote**:
   ```bash
   git tag -a vX.Y.Z -m "Release vX.Y.Z"
   git push origin HEAD && git push origin vX.Y.Z
   ```

> If a tag `vX.Y.Z` already exists locally or on remote, stop and ask instead of force-overwriting or moving it.

## Automation Scripts (When Present)

In repos with `tools/release-bump.mjs` and `tools/release-tag.mjs`:

- **Bump & update changelog**: `npm run release:bump -- <patch|minor|major|X.Y.Z> [--date YYYY-MM-DD] [--dry-run]`
  - Moves `## [Unreleased]` notes (or groups commits since the last `v*` tag if `[Unreleased]` is empty) into `## [X.Y.Z] - YYYY-MM-DD`, updates GitHub comparison links when `origin` exists, and syncs `package.json` via `npm version --no-git-tag-version`.
- **Validate, tag & push**: `npm run release:tag -- [--remote origin] [--local-only] [--dry-run]`
  - Rejects dirty working trees, non-empty `## [Unreleased]`, version mismatches, commits after the last `CHANGELOG.md` update, and existing local/remote tags before creating `vX.Y.Z` and pushing.

## Verification

1. Confirm working tree is clean: `git status --short`
2. Confirm `package.json` version matches the new `CHANGELOG.md` heading and (if created) the tag:
   ```bash
   git tag --list 'v*' --sort=-v:refname | head -n 5
   ```
3. Check that `CHANGELOG.md` has no duplicate version headings and valid markdown formatting.
4. If pushed, verify the remote tag exists (`git ls-remote --tags origin vX.Y.Z`).
