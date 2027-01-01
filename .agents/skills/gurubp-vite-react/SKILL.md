---
name: gurubp-vite-react
description: >-
  Use when rewriting, structuring, building, or embedding the GURU BP Tournament
  Report tool as a Vite + ReactJS application or reusable React component.
---

# GURU BP Vite + ReactJS Standards

Architecture, embedding contract, state/canvas hooks, and Vite build conventions for rewriting `tournament-report/index.html` into a maintainable, embeddable Vite + ReactJS app.

## Architecture & Separation of Concerns

Keep Canvas 2D rendering pure and framework-agnostic so renderers work in React, Web Workers, or headless tests without DOM queries or `window.*` globals:

```text
src/
├── main.tsx                     # Standalone Vite entry
├── index.ts                     # Library export for embedding in a host React app
├── components/
│   ├── TournamentReport.tsx     # Embeddable root component
│   ├── TournamentReport.module.css
│   ├── EditorSidebar.tsx        # Mode switcher, event, theme, slide, sponsor, library controls
│   ├── ThemeSwatch.tsx          # 172deg miniature poster swatch button
│   ├── PosterStage.tsx          # Main 1080×1350 preview canvas + drag/wheel interaction
│   ├── ThumbnailStrip.tsx       # Report slide strip & Announcement layout strip
│   └── PartPicker.tsx           # Portal-rendered, viewport-clamped part selector dialog
├── canvas/
│   ├── shared.ts                # chamfer, fitWidth, titleLines, drawLockup, drawSponsorBar, cxFit
│   ├── renderReport.ts          # (ctx, state, assets, options) => void
│   ├── renderAnnounce.ts        # 4 announcement layouts + ANNOUNCE_LAYOUTS registry
│   └── renderThanks.ts          # Balanced sponsor grid + thank-you page
├── theme/
│   └── colors.ts                # RANKS, THEMES, STICKERS, palette(), stickerColors(), lockupColors()
├── state/
│   ├── types.ts                 # ProjectState, Slide, Combo, Sponsor, ThemeRegistry
│   ├── defaults.ts              # defaultState(), defaultSlides(), defaultAnnounce(), defaultThanks()
│   ├── reducer.ts               # Typed useReducer actions
│   └── normalize.ts             # Input sanitizer & schema migrator (style.v 2..10)
├── assets/
│   ├── brand.ts                 # ES imports for logo, logo-bey, mascots, sponsors
│   ├── logo.png
│   ├── logo-bey.png
│   ├── mascots/*.png
│   └── sponsors/*.png
└── hooks/
    ├── usePersistedProject.ts   # 400ms debounced IndexedDB persistence
    ├── usePosterCanvas.ts       # rAF main render + 250ms throttled offscreen thumbnail strip
    ├── usePhotoDrag.ts          # Pointer drag + native non-passive wheel zoom
    └── usePartCatalog.ts        # fetch metadata + Image(crossOrigin='anonymous') cache
```

## Embeddable React Component Contract (`<TournamentReport />`)

Export both a standalone app (`src/main.tsx`) and a reusable component (`src/components/TournamentReport.tsx`):

```ts
export interface TournamentReportProps {
  initialState?: Partial<ProjectState>;
  /** IndexedDB key; defaults to 'gurubp-report'. Pass null to disable auto-save when host-managed. */
  storageKey?: string | null;
  /** Base URL for parts/ catalog (e.g. import.meta.env.BASE_URL or CDN URL). */
  assetBaseUrl?: string;
  /** Optional theme registry override or extension from the host app. */
  themes?: ThemeRegistry;
  defaultTheme?: string;
  onStateChange?: (state: ProjectState) => void;
  /** Override default <a download> when the host app handles uploads or saving. */
  onExportPng?: (blob: Blob, filename: string) => void;
  className?: string;
}
```

### CSS Isolation for Embedding

- Scope every CSS rule and custom property under a root class (e.g. `.gbp-report`) or CSS Modules (`*.module.css`).
- **Never** style global `html`, `body`, `*`, `button`, `input`, `select`, `textarea`, `section`, `h1`, or `h2`.
- Use container-relative sizing (`height: 100%`, `min-height: 0`, `container-type: inline-size`) and `@container (max-width: 900px)` instead of assuming `100vh` or viewport-only `@media` queries, so the editor adapts cleanly inside host sidebars, modals, or dashboards.

## State, Persistence & Canvas Hooks

- **State Management**: Drive `{ mode, announce, thanks, event, style, logo, sponsors, slides, current }` + `library` via typed `useReducer`, passing both IndexedDB snapshots and imported `.json` files through the pure `normalize()` migrator.
- **`usePersistedProject`**: Debounce IndexedDB writes by `400ms`, skip persistence when `storageKey === null`, abort/clear timers on unmount, and guard against React StrictMode double-mount races.
- **`usePosterCanvas`**:
  - Trigger `requestAnimationFrame` draws on state, image-load, or font-ready changes; cancel pending frames on unmount.
  - Reuse a single offscreen `1080×1350` scratch canvas ref for thumbnail strips, throttled at `250ms` (skipped in `thanks` mode).
- **`usePhotoDrag`**:
  - Handle pointer drag (`setPointerCapture`) via React handlers or ref listeners on the main `<canvas>`.
  - Attach the `wheel` listener inside `useEffect` with `{ passive: false }` so `e.preventDefault()` works during zoom—React's synthetic `onWheel` is passive and will scroll the host page.

## Vite Asset, Font & Build Standards

- **Static Brand Assets**: Import `logo.png`, `logo-bey.png`, `mascots/*.png`, and `sponsors/*.png` as ES modules so Vite hashes or inlines them cleanly with zero `window.*` globals.
- **Large Parts Catalog**: Place `parts/` under `public/parts/` (or host behind `assetBaseUrl`), load metadata via `fetch()` JSON, and load images with `new Image()` + `img.crossOrigin = 'anonymous'`. No `parts/js/*.js` `<script>` tag injection is needed over HTTP/Vite.
- **Web Fonts**: Install and import `@fontsource/tomorrow/900.css` and `@fontsource/archivo` (`400..800`) (or ensure host loads equivalent fonts). Gate initial canvas render and PNG export on `document.fonts.load('900 40px Tomorrow')` and `document.fonts.load('800 20px Archivo')`.
- **Build Targets (`vite.config.ts`)**:
  - Standalone static build: `base: './'` for subpath-safe hosting.
  - Embeddable package build (optional `build.lib`): externalize `react` and `react-dom` in `rollupOptions.external` and emit `.d.ts` declarations.

## Verification

1. Run `npm run build` (and `npx tsc --noEmit` if using TypeScript).
2. Run `npm run preview` and verify:
   - PNG export (`canvas.toBlob`) succeeds with zero tainted-canvas / CORS errors.
   - Mouse-wheel photo zoom scales the photo without scrolling the page.
   - Mounting `<TournamentReport />` inside a styled host container leaks no CSS into surrounding elements.
