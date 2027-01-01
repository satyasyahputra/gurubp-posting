---
name: gurubp-themes-color
description: >-
  Use when applying, extending, or auditing GURU BP poster color themes,
  multi-rank palettes, shared TypeScript/React color modules, WCAG
  contrast-derived text/ink colors, or high-visibility sticker and 3D lockup
  color combinations.
---

# GURU BP Themes & Color System

Multi-rank color architecture, WCAG contrast derivation, and surface-collision guards from `tournament-report/index.html`, structured for shared Vite + ReactJS modules.

## React / Vite Integration

- Export `RANKS`, `THEMES`, `STICKERS`, `palette()`, `stickerColors()`, `lockupColors()`, `rgbGap()`, `contrast()`, `mix()`, `chipOnWhite()`, and `faintSymbol()` from a pure, tree-shakeable module (`src/theme/colors.ts`) with zero DOM or React imports.
- Memoize derived palette results (`useMemo`) in React editor controls and accept an optional `themes` prop on `<TournamentReport />` so host apps can override or extend the default palette registry.
- Render theme and rank selectors with a `<ThemeSwatch tuple={...} />` React component using the `172deg` linear-gradient preview below.

## Multi-Rank Theme Structure (`RANKS` & `THEMES`)

Each entry in `THEMES` is `[label, rank1, rank2, rank3, rank4to8]`, matching `RANKS = ['Juara 1', 'Juara 2', 'Juara 3', 'Juara 4–8']`:

- Report slides assign `color = Math.min(i, 3)` by default (slides 4–8 share index `3`).
- Announcement and Thanks posters let users pick any of the 4 rank sets (`0..3`).
- Each rank set is a 4-tuple **`[field, band, symbol, tag]`**:
  - `field`: primary poster background (or bey ring fill in `Lingkaran`)
  - `band`: slanted bottom band, logo swoosh, and primary body in `Lingkaran`/`Tiket`
  - `symbol`: background `LOGO_BEY` silhouette tint
  - `tag`: rank chip (`1ST PLACE`) and highlight badge fill

## Built-In Themes (10 Themes × 4 Rank Tuples)

| Theme ID | Label | Juara 1 `[field, band, symbol, tag]` | Juara 2 | Juara 3 | Juara 4–8 |
| --- | --- | --- | --- | --- | --- |
| `gurubp` | GuruBp color theme | `#00c0fc, #000c60, #ffffff, #ffffff` | `#e4e6ec, #000c60, #00c0fc, #00c0fc` | `#000c60, #00c0fc, #293379, #ffffff` | `#000c60, #e4e6ec, #293379, #00c0fc` |
| `podium` | Emas perak perunggu | `#f2b829, #1a1408, #ffdd7a, #ffffff` | `#c9ced6, #1b1e24, #e9ecf1, #ffffff` | `#c77b43, #23140a, #e0a376, #ffffff` | `#1b1d22, #3a3e47, #2f3238, #f2b829` |
| `red` | Merah hitam | `#d4122a, #14060a, #f0566a, #ffd23f` | `#f3ece8, #d4122a, #f5bfc0, #14060a` | `#14060a, #d4122a, #3a1a20, #ffd23f` | `#14060a, #f3ece8, #3a1a20, #d4122a` |
| `yellow` | Kuning hitam | `#ffd21f, #111111, #ffffff, #ffffff` | `#f5f1e4, #111111, #ffe27a, #ffd21f` | `#111111, #ffd21f, #2e2d26, #111111` | `#111111, #f5f1e4, #2e2d26, #111111` |
| `green` | Hijau neon | `#7bd321, #101418, #b4ec74, #ffffff` | `#eef3e6, #101418, #c0e690, #7bd321` | `#101418, #7bd321, #2b3a2f, #ffffff` | `#101418, #eef3e6, #2b3a2f, #7bd321` |
| `orange` | Oranye | `#ff5a1f, #23130d, #ff9468, #ffffff` | `#f4f4f4, #ff5a1f, #ffc4ad, #23130d` | `#23130d, #ff5a1f, #45291d, #ffffff` | `#23130d, #f4f4f4, #45291d, #ff5a1f` |
| `purple` | Ungu pink | `#6b2fd6, #ff8ad8, #8f5bea, #ffffff` | `#ff8ad8, #1c0b45, #ffb3e6, #ffffff` | `#1c0b45, #6b2fd6, #34206a, #ff8ad8` | `#1c0b45, #f0e6ff, #34206a, #ff8ad8` |
| `teal` | Hijau krem | `#0e7c66, #f5e6c8, #1b9a80, #0e7c66` | `#f5e6c8, #0e7c66, #e3cfa4, #f2b134` | `#0a3129, #0e7c66, #1d4a40, #f2b134` | `#0a3129, #f5e6c8, #1d4a40, #0e7c66` |
| `pink` | Pink marun | `#ff5c8a, #3a0d22, #ff93b1, #ffffff` | `#ffe9ee, #ff5c8a, #ffc9d6, #3a0d22` | `#3a0d22, #ff5c8a, #5a2440, #ffffff` | `#3a0d22, #ffe9ee, #5a2440, #ff5c8a` |
| `mono` | Hitam putih | `#f2f2f2, #111111, #d0d0d0, #ffffff` | `#b9bcc2, #111111, #d3d5da, #ffffff` | `#4a4d54, #f2f2f2, #5e626a, #111111` | `#17181b, #b9bcc2, #2f3136, #ffffff` |

## Ordered Sticker Palettes (`STICKERS`, priority best-first)

| Theme ID | Candidate Colors (pick first 3 passing `rgbGap`) |
| --- | --- |
| `gurubp` | `#ffd23f, #ffffff, #ff5a4f, #00c0fc, #000c60` |
| `podium` | `#ffffff, #f2b829, #e0482e, #c9ced6, #1a1408` |
| `red` | `#ffd23f, #ffffff, #5fd0e0, #14060a, #d4122a` |
| `yellow` | `#ff5a1f, #ffffff, #3fb6e8, #111111, #ffd21f` |
| `green` | `#ffd23f, #ffffff, #ff5fa2, #101418, #7bd321` |
| `orange` | `#ffd23f, #ffffff, #5fd0e0, #23130d, #ff5a1f` |
| `purple` | `#ffd23f, #ffffff, #5fe0d0, #ff8ad8, #1c0b45` |
| `teal` | `#f2b134, #ffffff, #e8593a, #0a3129, #0e7c66` |
| `pink` | `#ffd23f, #ffffff, #5fd0e0, #3a0d22, #ff5c8a` |
| `mono` | `#ffffff, #8d929b, #111111, #b5b9c0, #4a4d54` |

## Algorithmic Palette Derivation (`palette([field, band, symbol, tag])`)

1. **WCAG Relative Luminance & Contrast**:
   - Linearize each RGB channel: `v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4`.
   - `luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b`.
   - `contrast(a, b) = (hi + 0.05) / (lo + 0.05)`.
2. **Harmonized Deep `ink`**:
   - Start with `base` = whichever of `field` or `band` has higher contrast against `#ffffff`.
   - Iteratively mix toward `#000000` (`t = 0.42`, step `+0.05`) until `contrast(ink, '#ffffff') >= 16`.
   - Preserves the theme's hue undertone while guaranteeing ultra-high contrast on white panels.
3. **Derived Foreground Roles**:
   - `text(bg) = contrast(bg, '#ffffff') >= contrast(bg, ink) ? '#ffffff' : ink`
   - `on = text(field)` (text on main background)
   - `name = text(band)` (text on slanted band)
   - `tagText = text(tag)` (text inside rank/highlight chips)
   - `head = contrast(band, '#ffffff') >= 4.5 ? band : ink` (WCAG AA `4.5:1` for white combo panel header text)

## Contextual Contrast & Surface-Collision Guards

- **Euclidean RGB Distance (`rgbGap`)**: `Math.hypot(dR, dG, dB)` (range `0..441.67`).
- **Sticker Triplet Picker (`stickerColors`)**: Greedily selects 3 unique colors from `STICKERS[theme]` using relaxing `rgbGap` thresholds `[110, 80, 50, 0]` against `th.band`, `th.field`, and previously selected stickers so `burst`, `watch`, and `ticket` stay distinct from both poster zones and one another.
- **3D Lockup Colors (`lockupColors`)**:
  - `line`: first rank `field` in the theme with `rgbGap(c, '#ffffff') > 60`.
  - `fill: '#ffffff'`, `edge: '#ffffff'`, `deep: th.ink`.
  - `text`: highest contrast between `th.ink` and `#ffffff` against `line` (perched date).
  - `venue`: `contrast(line, th.ink) >= 4.5 ? line : '#ffffff'`.
- **Collision Fallbacks**:
  - `chipOnWhite(th)`: If `contrast(th.tag, '#ffffff') < 1.5`, swap to `{ tag: th.field, tagText: th.on }` (prevents white tags disappearing on white ticket stubs).
  - **Big Date highlight**: If `contrast(th.tag, th.field) < 1.5`, swap to `{ tag: th.band, tagText: th.name }`.
  - `faintSymbol(th)`: Soften background bey to `mix(th.symbol, th.field, 0.72)` whenever foreground text/cards sit over it (`Tiket`, `Close-up`, `Thanks`).
  - **Thanks banner**: Pick the first color in `[th.band, th.tag, themes[theme][1][0]]` with `rgbGap > 90` against both `th.field` and `#ffffff` (fallback `th.ink`).

## `<ThemeSwatch />` Preview

Render miniature rank/theme tiles mirroring the `-7°` (`172deg` CSS gradient) poster geometry:

```tsx
export function ThemeSwatch({ set: [field, band, , tag] }: { set: readonly [string, string, string, string] }) {
  return (
    <i style={{ background: `linear-gradient(172deg, ${field} 60%, ${band} 61%)` }}>
      <b style={{ background: tag }} />
    </i>
  );
}
```
