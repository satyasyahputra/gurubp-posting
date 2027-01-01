# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.1] - 2027-01-01

### Added
- Add beybladehub parts scraper skill, accessories sync, and manual PR workflow

### Changed
- ci: bump GitHub Actions to Node 24 majors
- Sync 0 new parts from beybladehub.app

## [1.1.0] - 2027-01-01

### Added
- Redesign web UI with Crisp UI, mobile layout, and English copy

## [1.0.0] - 2027-01-01

### Added
- Embeddable Vite + React 19 + TypeScript application (`<TournamentReport />` exported via `src/index.ts`) with scoped CSS Modules, container-query responsiveness, and optional `storageKey`, `assetBaseUrl`, `themes`, `defaultTheme`, `initialState`, `onStateChange`, and `onExportPng` props.
- Pure Canvas 2D poster renderers (`1080×1350`) for three modes:
  - **Report juara**: Multi-slide winner report (default 8 slides) with event header, interactive player photo drag/wheel zoom & edge feathering, deconstructed logo swoosh sandwich, 3/5/6-part BX/UX/CX combo panel with alpha-geometry concentric layer alignment (`cxFit`), slanted `-7°` rank band, and universal sponsor bar compaction.
  - **Announcement**: Four switchable layouts (*Lingkaran*, *Tanggal besar*, *Tiket*, and *Close-up* with Xantoso/BSTN rival pairing and 3D extruded lockup).
  - **Thanks sponsor**: Balanced orphan-free sponsor grid (`2-3-2`, `3-2-3`, etc.), contrasting top banner, handle line wrapping, and mascot cameo.
- Ten multi-rank color themes (`gurubp`, `podium`, `red`, `yellow`, `green`, `orange`, `purple`, `teal`, `pink`, `mono`) with WCAG contrast-derived text/ink colors, sticker triplet separation, and surface-collision fallbacks.
- Bundled `@fontsource/archivo` (`400..800`) and `@fontsource/tomorrow` (`900`) web fonts and ES-imported brand, mascot (`laugh`, `glasses`, `think`, `angry`, `dizzy`, `bstn`, `face`), and built-in sponsor PNG assets under `src/assets/`.
- Local Beyblade X parts catalog under `public/parts/` (`284` part images + `index.json`), served via `fetch` + `crossOrigin="anonymous"` with portaled searchable `<PartPicker />` and custom part uploads.
- IndexedDB persistence (`400ms` debounced save/hydration) and `.json` project export/import with schema migration (`style.v` `2..10`) and unused custom library pruning.
- Updated asset build scripts under `tools/` (`build_logo_bey.py`, `build_mascot.sh`, `build_sponsors.sh`, `fetch_parts.py`) outputting directly to `src/assets/` and `public/parts/`.
- Tag-triggered GitHub Pages deployment workflow (`.github/workflows/deploy-pages.yml`) running on `v*` tags and `workflow_dispatch`.
- Eight workspace skills under `.agents/skills/` covering design style, mascots, poster templates, themes/color, technical workarounds, Vite + ReactJS embedding, GitHub Pages tag deployment, and changelog/release tagging.

### Removed
- Legacy single-file `tournament-report/` HTML bundle and redundant `parts/js/*.js` base64 wrappers.

[Unreleased]: https://github.com/satyasyahputra/gurubp-posting/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/satyasyahputra/gurubp-posting/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/satyasyahputra/gurubp-posting/compare/v1.0.0...v1.1.0
