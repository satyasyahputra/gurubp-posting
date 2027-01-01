---
name: gurubp-workarounds
description: >-
  Use when handling Vite asset CORS vs offline file:// tainted-canvas export,
  aligning uncalibrated multi-layer Beyblade photos, feathering non-cutout
  portraits, fixing canvas font/arc metrics, persisting image-heavy projects in
  IndexedDB, or avoiding ReactJS canvas and StrictMode pitfalls.
---

# GURU BP Technical Workarounds

Engineering workarounds solved in `tournament-report/index.html` and `tournament-report/tools/`, updated for Vite + ReactJS.

## 1. Canvas CORS & Tainted-Canvas Export (`Vite/HTTP` vs Legacy `file://`)

- **Vite + ReactJS (HTTP/HTTPS — preferred)**:
  - **Replace** `window.*` base64 JS wrappers and dynamic `<script>` injection (`parts/js/*.js`).
  - Import static brand/mascot/sponsor images via ES module imports (`src/assets/`).
  - Serve catalog images from `public/parts/` (or `assetBaseUrl`) and set `im.crossOrigin = 'anonymous'` before assigning `im.src` so `canvas.toBlob()` works without tainting.
  - Still validate any user-imported data URIs in `.json` files against `/^data:image\/(png|webp|jpeg|gif);base64,[A-Za-z0-9+/=]+$/`.
- **Legacy `file://` standalone HTML only**:
  - Opening HTML directly via `file://` treats local images as cross-origin and blocks `fetch()`. Pack static assets into `window.*` data-URI scripts (`default-logo.js`, `logo-bey.js`, `mascot.js`, `sponsors.js`) and wrap catalog images as `parts/js/<id>.js` calling `window.__bhPart(id, dataUri)`.

## 2. Uncalibrated Multi-Layer Part Scaling (`cxFit`)

- **Problem**: Scraped CX Beyblade part photos (`metal_blade`, `over_blade`, `main_blade`, `lock_chip`) are each cropped tightly to different dimensions with no shared center or scale.
- **Solution**: Measure physical mating geometry directly from pixel alpha (`d[i * 4 + 3] > 127`) on an offscreen canvas (`willReadFrequently: true`) and cache in a `WeakMap`:
  - **Reference Units** (unit = radius of `metal_blade` center hole; whole bey width `CX_WIDTH = 3.2`):
    - `metal_blade`: `{ unit: 1, hole: 0.313 }`
    - `over_blade`: `{ unit: 0.516, hole: 0.174 }`
    - `main_blade`: `{ unit: 0.516, hole: 0.163 }`
    - `lock_chip`: `CHIP_UNIT = 0.685` (body radius without prongs)
  - **Ring Blades**: Flood-fill transparent pixels from `(w >> 1, h >> 1)` to get center hole area `n` and centroid `(cx, cy)`. Derive `r = Math.sqrt(n / Math.PI)` and `unit = r / ring.unit`. If a photo already has a chip inside the hole or an unusual opening (`Math.abs(r / w / ring.hole - 1) > 0.25`), fall back to `r = ring.hole * w` and `(w / 2, h / 2)`.
  - **Lock Chips**: Compute solid-pixel centroid `(cx, cy)`, cast 90 radial rays (`0..89`, `4°` apart) from outside inward to the first solid pixel, and take the **median** (`reach[45] / CHIP_UNIT`) to ignore the 3 narrow locking prongs.
  - **Aligned Draw**: Scale each layer by `z = sz / CX_WIDTH / f.unit` at `(x + sz / 2 - f.cx * z, imgCy - f.cy * z)`.

## 3. Raster Logo Icon Cutout & Bounded Tint Cache

- **Extraction (`tools/build_logo_bey.py`)**:
  - Convert logo (`1801×1768`) to raw RGBA via `ffmpeg`, crop `(345, 60, 960, 720)`, threshold silver pixels brighter than navy/halftone via `max(0, min(255, (r - 28) * 7))` for `a >= 200`.
  - Run 4-connected component labeling and **discard any component touching the crop boundary** (removes neighboring glows/sticker borders) or with `<= 60` pixels.
  - Write pure `#ffffff` RGB + mask alpha PNG and keep original placement coordinates `{ x: 368, y: 77, w: 915, h: 676 }` so posters rebuild the exact logo alignment.
- **Runtime Tint Cache (`drawBey`)**:
  - Recolor onto an offscreen canvas with `globalCompositeOperation = 'source-in'`.
  - Clear the `Map` cache whenever `tints.size > 12` so continuous color changes do not leak offscreen canvases.

## 4. Non-Cutout Portrait Feathering (`fadeEdges`)

- **Problem**: User-uploaded rectangular photos show harsh vertical and top edges against poster fields.
- **Solution**: Draw the photo onto a reusable full-size offscreen `photoLayer` canvas, switch to `globalCompositeOperation = 'destination-in'`, and apply two linear alpha gradients:
  - Horizontal: `0 → 0.2` (transparent to `#000`), `0.8 → 1.0` (`#000` to transparent).
  - Vertical: `0 → 0.18` (transparent to `#000`); bottom remains opaque so it tucks cleanly behind the foreground `SWOOSH` and bottom band.

## 5. Canvas Font Metrics & Curved Text Fixes

- **Flush Display Margins**: Always compute ink bounds via `actualBoundingBoxLeft`/`Right`/`Ascent` instead of `measureText().width` when aligning large `Tomorrow` `900` headlines or split digits.
- **Small-Size Counter Fill-In**: Fall back from `Tomorrow` `900` to `Archivo` `800` when cap height drops below `24–30px`.
- **Collapsed Spaces on Arcs (`arcText`)**: Normal space advance collapses visually around convex circles; add `+30` px per word space at the `100px` base font measurement (`wide(s) = ctx.measureText(s).width + 30 * (s.split(' ').length - 1)`).

## 6. Race-Free PNG Export, Upload Downscaling & Migration

- **Export Readiness**: Before rendering an offscreen PNG via `canvas.toBlob(..., 'image/png')`, await all image load promises and `document.fonts.load()`. Revoke object URLs after `3000ms` (or pass `(blob, filename)` to `onExportPng` in embedded mode).
- **Batch Download Throttling**: Pause `350ms` between sequential downloads in `dl-all` so browsers do not drop rapid `a.click()` downloads.
- **Client-Side Upload Downscaling (`readImage`)**: Resize uploaded files before storing in IndexedDB (`gurubp-report` / `kv`): photos `<= 1600px`, logos `<= 600px`, sponsors & custom parts `<= 500px`; encode as `image/webp` at `0.92` quality with `image/png` fallback.
- **JSON Export Pruning & Schema Migration**: Strip unused custom `library` parts during JSON export. In `normalize()`, validate types, coerce legacy string sponsor entries into `{ src, name, on }`, rewrite old CXP default handle `@cxp_team → @cxpteam.id`, and migrate `style.v` (`v2..v10`) defaults safely.

## 7. ReactJS Canvas, Event, Mobile & StrictMode Pitfalls

- **Passive `wheel` Event**: React's synthetic `onWheel` listener is passive, so `e.preventDefault()` fails silently and the host page scrolls while zooming a photo. Attach a native listener inside `useEffect` on the `<canvas>` ref with `{ passive: false }`, and remove it in cleanup.
- **Mobile Touch Pan vs Pinch-to-Zoom & Scroll Locking**: Track active pointers in a `Map` ref to handle both 1-finger pan and 2-finger pinch-to-zoom (clamping `startDist >= 10` to avoid spikes). When lifting one finger from a pinch, rebase the remaining pointer into a fresh `drag` gesture against the slide's current `photoX`/`photoY` so the photo never jumps. Only set `touch-action: none` on `<canvas>` when `canInteract` is true (`mode === 'report' && Boolean(slide.photo)`); use `touch-action: pan-y` otherwise so mobile page scrolling stays natural.
- **Native `<dialog>` Modal in StrictMode & Mobile Keyboards**:
  - Use a native `<dialog>` opened with `showModal()` (without `role="dialog"` or `aria-modal`) and set `closedby="any"` with a `pointerdown` + `pointerup` bounding-rect fallback for browsers without `closedBy` (e.g., Safari).
  - Guard `useEffect` cleanup with an `ignoreCloseRef` flag before calling `dialog.close()` so React 19 StrictMode's simulated unmount/remount does not fire the `close` listener and immediately dismiss the dialog.
  - **Never** close the picker on `window.resize`: mobile virtual keyboards trigger `resize` when focusing the search input, which would dismiss the picker mid-tap.
  - Always scope `display: flex` to `.picker[open]` (never unconditionally on `dialog`) and apply `overscroll-behavior: contain` on `:modal` and `::backdrop` (`overflow: hidden` on `::backdrop`).
- **Non-Reactive Canvas Caches**: Store `tints` (`Map`, bounded `<= 12`), `fits` (`WeakMap`), offscreen `photoLayer`, and the thumbnail scratch canvas in module scope or `useRef` — never in React state — to avoid unnecessary re-renders.
- **StrictMode & Unmount Cleanup**: Cancel pending `requestAnimationFrame` IDs, clear `250ms` thumbnail and `400ms` IndexedDB debounce timers, and revoke preview object URLs inside `useEffect` cleanups so React 18/19 StrictMode and SPA route switches never leak memory or trigger stale writes.
