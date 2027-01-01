---
name: gurubp-design-style
description: >-
  Use when designing, building, or styling GURU BP (Guyub Rukun Beyblade Purwokerto)
  social media graphics, canvas posters, Vite + ReactJS components, or embeddable
  editor UIs to apply the brand's geometric motifs, typography rules, deconstructed
  logo layering, and industrial UI palette.
---

# GURU BP Design Style

Visual identity and layout language extracted from the GURU BP Tournament Report generator (`tournament-report/index.html`), adapted for standalone and embeddable Vite + ReactJS apps.

## Canvas Geometry

- **Dimensions**: `W = 1080`, `H = 1350` (`4:5` portrait Instagram ratio).
- **Safe Margins**: `EDGE = 44`, `INNER = W - EDGE * 2` (`992px`).

## Typography System

- **Display Face**: `900 <size>px Tomorrow, Impact, sans-serif` — always uppercase for event headlines, blader names, place chips, big dates, highlight badges, and 3D lockups.
- **Label & UI Face**: `800 <size>px Archivo, system-ui, sans-serif` on canvas; weights `400..800` at `14px/1.4` in the companion editor UI.
- **Vite + ReactJS Font Bundling**: Prefer `@fontsource/tomorrow` (`900`) and `@fontsource/archivo` (`400..800`) imported in the app entry so embedded React hosts always render exact brand typography offline or across domains. Gate canvas draws/exports on `document.fonts.load(...)`.
- **Small-Size Counter Guard**: `Tomorrow` `900` fills in its counters at small sizes. Switch to `Archivo` `800` whenever computed cap height drops below `30px` (Ring venue line) or `24px` (Close-up venue line), and use `Archivo` for the two-line footer lockup (`BEYBLADE X` / `PURWOKERTO`).
- **True Ink-Bound Lockups (`fitWidth`, `titleLines`, `nameLines`)**:
  - Measure rendered glyph bounds via `actualBoundingBoxLeft + actualBoundingBoxRight` and cap height via `actualBoundingBoxAscent` of `'H'` or `'E'`, never raw advance width (`measureText().width`).
  - **Multi-line Titles**: Preserve user-entered `\n` breaks (up to 3 lines); otherwise test every 1-, 2-, and 3-line word split and choose the split that maximizes the smallest line's cap height. Set each line to equal width.
  - **Blader Names**: Split into two lines at a space only if the two-line font size (capped at `70px` so it clears the logo below) is strictly `> 1.15×` the single-line size.
  - **Footer Lockup**: Scale `BEYBLADE X` and `PURWOKERTO` to identical ink width (`Math.min(270, right - x)`, `11px` vertical gap), vertically centered beside the logo (`300×100` max contain box, left-aligned, `24px` gap).

## Signature Geometric Motifs

Sampled directly from the `1801×1768` GURU BP main logo:

1. **`-7°` Climbing Shear** (`SLOPE = Math.tan(-7 * Math.PI / 180)`):
   - Mirrors the upward-right tilt of the logo's wordmark.
   - Apply via `ctx.transform(1, SLOPE, 0, 1, 0, y)` on the bottom band (`BAND_TOP = 1052`), straddling rank/note chips, blader name, and the Close-up 3D title lockup.
2. **Asymmetric Opposite-Corner Chamfer (`chamfer(ctx, x, y, w, h, c)`)**:
   - Cuts only **top-left** and **bottom-right** corners; top-right and bottom-left remain sharp `90°` angles.
   - Standard cut sizes:
     - `c = 30`: white combo panel and Thanks sponsor card
     - `c = 26`: Thanks top section banner (`OUR SPONSOR`)
     - `c = 16`: report place/note chips
     - `c = 15`: announcement highlight badge
     - `c = 34`: tilted entry ticket silhouette
3. **Deconstructed Logo Sandwich** (`LOGO_SCALE = 1.06`, `LOGO_AT = { x: -570, y: 120 }`):
   - Reconstructs the logo in depth around the foreground subject:
     1. Flat tinted bey silhouette (`logo-bey.png` / legacy `window.LOGO_BEY`) on the background.
     2. Subject (player photo or hero mascot) clipped to `SWOOSH_ABOVE`.
     3. Vector `SWOOSH` (`Path2D`) filled with `th.band` sweeping across the front of the subject.
4. **Surface Textures**:
   - **Optional Radial Halftone** (`style.halftone`): `step = 22` staggered dot grid (`(y / step) % 2 ? step / 2 : 0`), radius `rad = (1 - Math.min(Math.hypot(W - x, y) / 520, Math.hypot(x, 1060 - y) / 420)) * 7`, drawn when `rad > 0.8` in `mix(th.field, th.band, 0.22)`.
   - **Comic Print Screen** (Close-up announcement): Uniform `2px`-radius dots in `th.ink` at `0.1` alpha across the upper scene (`6px` vertical step, `12px` horizontal staggered step starting at `x = row % 2 ? 3 : 6`).
5. **Die-Cut 3D Sticker Lockup (`drawLockup`)**:
   - Extrudes display text down-left along `(-0.6 * d, +d)` for `d = depth..0` with `lineJoin = 'round'`.
   - Layer order: outer cutline (`edge`, width `inner + outer`), inner border (`line`, width `inner`), extruded 3D block (`deep`, `lineWidth = 6`), then crisp top fill (`it.fill`). Items with `flat: true` receive the outline only (no extrusion).
6. **Thematic Sticker Silhouettes (`STICKER_SHAPES`)**:
   - Framed with `lineJoin = 'round'`, `lineWidth = 20`, `strokeStyle = th.band`.
   - `burst`: 32-vertex star alternating outer radius `r` and inner radius `0.87r`.
   - `watch`: circle `0.93r` + top crown rectangles + `-48°` rotated side pusher + 12 clock ticks (`alpha = 0.45`, major ticks `0.11r`, minor `0.06r`).
   - `ticket`: `0.96r × 0.76r` stub with opposite-corner `0.16r` chamfers and semicircular side notches of radius `0.14r`.

## Companion Editor UI Chrome (Scoped for React Embedding)

Scope all custom properties and styles under `.themeVars` / CSS Modules rather than global `:root` or bare HTML tags so embedded host apps remain untouched. Website chrome uses a **Crisp UI** design language with **English UI copy** (while poster templates, themes, and mascots remain decoupled and unchanged):

- **Crisp UI Tokens**:
  - Light editor surfaces: `--gbp-paper: #f6f7fb`, `--gbp-panel: #ffffff`, `--gbp-field: #f8f9fc`, `--gbp-track: #eceff6`.
  - Borders & text: `--gbp-line: #e2e6f0`, `--gbp-line-strong: #cdd4e3`, `--gbp-text: #0f172a`, `--gbp-muted: #525d73`, `--gbp-ink: #0b1638`.
  - Accent & status: `--gbp-accent: #0d66e9` (Crisp cobalt primary CTA & active states), `--gbp-accent-hover: #0a56c7`, `--gbp-accent-soft: #edf4ff`, `--gbp-cyan: #00b8f4` (subtle GURU BP brand underline & active preview outline), `--gbp-danger: #d92d20`.
  - Neutral dark canvas studio: `--gbp-stage: #0f1117`, `--gbp-stage-surface: #171a23`, `--gbp-stage-line: rgba(255, 255, 255, 0.1)`.
- **Uniform Radii & Subtle Elevation**: Hairline `1px solid var(--gbp-line)` borders, `border-radius: 6px / 8px / 12px` (`--gbp-radius-sm/md/lg`), elevated white section cards (`.card`) with `--gbp-shadow-xs`, segmented mode switcher inside `--gbp-track`, and crisp focus rings.
- **Container-Aware & Mobile-First Ergonomics**:
  - Named inline container (`container: gbp / inline-size`) collapsing from `420px 1fr` desktop grid to a stacked mobile workspace at `@container gbp (max-width: 900px)` (with `@media (max-width: 900px)` fallback).
  - Mobile chrome provides a compact sticky top bar (`env(safe-area-inset-top)`) with quick `Export` CTA and a bottom navigation bar (`env(safe-area-inset-bottom)`) switching between **`Edit`**, **`Split`** (compact docked live preview + quick slide/layout stepper above the editor), and **`Preview`** (full canvas + zoom controls + horizontal snap-scrolling thumbnail strip).
  - Dynamic viewport units (`dvh`) prevent mobile browser chrome breakage, `@media (pointer: coarse)` promotes interactive target sizes to `44px` (WCAG 2.5.5), and `PartPicker` adapts to a bottom sheet on viewports `<= 640px`.
- **English Copy Standard**: All editor chrome, HTML metadata (`lang="en"`), dialogs, tooltips, and status/error messages are written in English; map built-in theme, rank, mascot, and announcement layout IDs via `src/components/uiLabels.ts` without altering poster data modules.
