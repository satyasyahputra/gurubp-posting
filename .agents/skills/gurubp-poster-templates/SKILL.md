---
name: gurubp-poster-templates
description: >-
  Use when creating, modifying, or adding modular Canvas 2D poster template
  renderers for GURU BP tournament announcements, multi-slide winner reports,
  or sponsor thank-you pages inside ReactJS preview and export components.
---

# GURU BP Poster Templates

Three-mode `1080×1350` poster architecture from `tournament-report/index.html`, structured for pure Canvas 2D modules inside a Vite + ReactJS app.

## React / Vite Module Contract

- Export each template renderer as a pure function taking explicit inputs (zero global `state`, zero DOM queries):
  - `renderReport(ctx, slide, state, assets, options)`
  - `renderAnnounce(ctx, state, assets, layoutIndex)`
  - `renderThanks(ctx, state, assets, options)`
- Export a declarative `ANNOUNCE_LAYOUTS` registry (`[{ id, label, draw }, ...]`) so React thumbnail strips (`<ThumbnailStrip />`) and layout selectors stay data-driven.
- Render floating pickers (such as `<PartPicker />`) via `createPortal` (or container-clamped positioning) so they do not clip inside scrollable embedded host containers.

## 3-Mode Architecture & Universal Sponsor Bar

- **Modes**:
  - `report`: Multi-slide winner carousel (default `PLACES = 8`: `1st Place`–`8th Place`).
  - `announce`: Pre-event poster with 4 switchable layouts (`ANNOUNCE_LAYOUTS`).
  - `thanks`: Single sponsor appreciation page.
- **Universal Sponsor Bar (`drawSponsorBar`)**:
  - Occupies `y = SPONSOR_BAR (1204)` to `1350` in solid `#111111` with `[30, 30, 0, 0]` top border radius.
  - Fits all active sponsor logos (`<= 190×106` each, `24px` gap), scaling uniformly down if total width exceeds `INNER (992)`.
- **Automatic Vertical Compaction (when `hasSponsors` is true)**:
  - **Report**: Shifts body up by `lift = 48` (header `-24`, background bey `-48`) and hides the text footer (`drawFooter`).
  - **Ring**: Applies `makeRoom(ctx, 76, 0.93)` and moves venue band to `[1044, 1196]` (vs `[1112, 1262/1310]`).
  - **Big Date**: Lifts split horizon `edge = 790 - 62` (`728`) and shrinks giant day max cap by `62px`.
  - **Ticket**: Applies `makeRoom(ctx, 64, 0.93)`.
  - **Close-up**: Lifts bottom band strip `strip = 1136 - 36` (`1100`), title top, and ticket sticker by `36px`.
  - **All Announcements**: Suppresses `drawAnnounceFooter` (replaced by the sponsor bar).

---

## Template Group A: Report Juara (`renderReport`)

1. **Header (`y = 104–106`)**: Uppercase event title left (`Tomorrow` ≤50px, min 22px); `DD.MM.YYYY` date right (`Archivo` 26px).
2. **Subject Zone (left)**: Interactive player photo (base height `1050 * photoScale`, bottom-center anchored at `photoX = 290, photoY = 1240`) or hero mascot, sandwiched between `LOGO_BEY` and `SWOOSH`.
3. **Winning Combo Panel** (`PANEL = { x: 536, y: 184, w: 500, head: 58, rowMax: 290, bottom: 966 }`, `COMBO_W = 446`):
   - Flat white `30px`-chamfered card with `th.head` top bar (`Archivo` ≤32px, single-line title).
   - Up to `MAX_COMBOS = 3` rows separated by `2px` hairlines (`mix('#ffffff', th.ink, 0.16)`).
   - **Combo Types** (part-preserving `retype()` matches parts by kind when switching):
     - `3` (BX/UX): `['blade', 'ratchet', 'bit']`
     - `5` (CX): `['lock_chip', 'main_blade', 'assist_blade', 'ratchet', 'bit']`
     - `6` (CX): `['lock_chip', 'over_blade', 'metal_blade', 'assist_blade', 'ratchet', 'bit']`
   - **Part Sizes (`KIND_SIZE`)**: `blade: 210`, `main_blade: 190`, `over_blade: 180`, `metal_blade: 180`, `assist_blade: 150`, `lock_chip: 110`, `ratchet: 160`, `bit: 130`; fallback `[200, 150, 120, 120, 120, 120]`.
   - **CX Layer Stacking (`comboItems`)**: A `lock_chip` followed by `metal_blade`/`main_blade`/`over_blade` merges into one concentric stack (bottom-to-top `CX_STACK = ['metal_blade', 'main_blade', 'over_blade']`, chip on top) at size `270` if multi-layer or `210` if single-layer.
   - **Missing Image Fallback**: Dashed `3px` stroke (`[8, 8]`) — circle for first item, `14px`-rounded rect for others — plus part label inside.
4. **Slanted Bottom Band** (`BAND_TOP = 1052`, `SLOPE = tan(-7°)`):
   - Straddling `72px`-tall chamfered chips (`y = -36`, `c = 16`): rank tag (`th.tag` / `th.tagText`, `Tomorrow 40`) + optional note (`th.ink` / `#ffffff`, `Archivo 30`).
   - 1–2 line blader name (`Tomorrow`, cap `156` with sponsors / `168` without).
   - Optional corner mascot (when `s.photo` exists).
   - Bottom-left logo + `BEYBLADE X` / `PURWOKERTO` lockup (`cy = 1284`, hidden when sponsor bar is active).

---

## Template Group B: Announcement (`renderAnnounce`, 4 Layouts)

All announcements read `{ title, label, date, time, timeNote, venue, address, fee, feeNote, highlight, footer, layout, mascot, color }`.

### 1. Lingkaran (`layoutRing`)
- Solid `th.band` background; header logo left + right-aligned label.
- **9-Tooth Spinning Bey Ring** (`RING = { x: 540, y: 568, outer: 468, tooth: 24, inner: 324, teeth: 9 }`): outer ramp `outer + tooth * (n / 24) ** 2` in `th.field`; white core circle (`12px` `th.band` stroke) clipping a pale `LOGO_BEY` (`mix(th.field, '#ffffff', 0.62)`).
- **Curved Text (`arcText`)**: Radius `mid = 396`, `maxCap = 84`, `arc = 2.75 rad`; title on top arc, `WEEKDAY D MONTH` on bottom arc, separated by two rotated `26×26` diamond markers placed halfway between text ends.
- **Stickers** (colored by `stickerColors(theme, th)`):
  - `watch` (`Time`): `(140, 984)`, `r = 122`, tilt `+0.06 rad`
  - `ticket` (`Entry fee`): `(934, 988)`, `r = 122`, tilt `-0.14 rad`
  - `burst` (highlight): `(962, 224)`, `r = 96`, tilt `+0.14 rad` when fee exists — otherwise moves to `(934, 970)`, `r = 122`, tilt `-0.14 rad`.
- **Venue**: Centered below ring (`big = 57.6px`, `address = 32.4px` max / `24px` cap).

### 2. Tanggal Besar (`layoutBigDate`)
- Split background: `th.field` (no bey symbol) above `edge = 790 - lift`, `th.band` below.
- Top-left logo + label; top-right chamfered highlight badge (guarded against blending with `th.field`).
- **Giant Split 2-Digit Day**: `maxCap = 470 - lift`, digit `0` flush to `EDGE` and digit `1` flush to `W - EDGE` so narrow dates like `11` still frame the mascot cleanly.
- Date accents on upper edge: `WEEKDAY` bottom-left (`cap 60`), `MONTH` & `YEAR` stacked bottom-right (`cap 36`).
- Lower band: full-width equalized title (`top = edge + 38, room = 272`) + dynamic `infoRow` (`Time` weight `1`, `Venue` weight `2.1`, `Entry fee` weight `1`; empty cells drop out and remaining cells expand to fill the row).

### 3. Tiket (`layoutTicket`)
- Faint-symbol `th.field` background; header logo left + right-aligned label.
- **Tilted Ticket** (`TICKET = { x: 100, y: 240, w: 880, h: 974, tear: 884, notch: 28, tilt: -4° }`, `c = 34`) over solid `#000000` offset shadow `(+16, +16)`.
- Upper `th.band` body: 3D shadowed title (`drawShadowTitle`, `top = 614, room = 226`; uses `lockupColors().line` if `rgbGap(th.band, '#ffffff') < 70`).
- Dashed tear line (`[14, 12]`, `lineWidth = 4`, `mix('#ffffff', ink, 0.45)`) with highlight chip straddling `tear` (using `chipOnWhite(th)`).
- White lower stub: up to two 2-column `infoRow`s (`[Date 1.7 | Time 1]`, `[Venue 1.7 | Entry fee 1]`), vertically centered in the stub.

### 4. Close-Up (`layoutCloseUp`)
- Faint-symbol `th.field` background (halftone disabled) + foreground mascot & background rival + `0.1`-alpha comic dot overlay + bottom `th.band` strip (`y = 1136 - lift`).
- Top-right logo (`300×128`) with right-aligned 1–2 line label beside it.
- **Floating Stickers**:
  - `burst` (highlight): `(172, 176)`, `r = 136`, tilt `-0.14 rad`
  - `watch` (`Start`): `(132, 480)`, `r = 106`, tilt `-0.08 rad` — moves up to `(168, 200)`, `r = 126` when there is no highlight
  - `ticket` (`Entry fee`): `(938, 632 - lift)`, `r = 112`, tilt `+0.10 rad`
- **`-7°` Sheared 3D Lockup**: Title at `left = 82, top = 930 - lift, width = 930, room = 268` (`depth: 24, inner: 17, outer: 9`), flat-extruded date perched at the right end of the title (`top - 22`), and outlined venue hanging below-right (`y + 56`, `inner: 12`, no depth).

---

## Template Group C: Thanks Sponsor (`renderThanks`)

- Fixed copy: `THANKS_TITLE = 'Our Sponsor'`, `THANKS_LINE = 'Terima kasih atas dukungannya!'`.
- Faint-symbol background + slanted bottom band + white `30px`-chamfered card (`THANKS = { x: 70, y: 120, w: 940, bottom: 1070, top: 196 }`).
- Overlapping `26px`-chamfered top banner (`y = 50..166`, `x = EDGE`, `w = INNER`), picking the first color from `[th.band, th.tag, themes[theme][1][0]]` with `rgbGap > 90` from both `th.field` and `#ffffff` (fallback `th.ink`).
- **Balanced Sponsor Grid (`sponsorRows(n)`)**:
  - `cols = n > 12 ? 4 : 3`, `rows = Math.ceil(n / cols)`, `extra = n % rows`.
  - Distributes extra logos symmetrically so no row has an orphan logo: if `extra` is even, extras go to outer rows; if odd and `rows` is odd, extra goes to the middle row (e.g., `7 → [2, 3, 2]`, `8 → [3, 2, 3]`).
- **Handle Wrapping (`nameHalves`)**: When a handle exceeds `cellW - 20` at `Archivo 27`, split before `.`, `_`, or space at the index minimizing `Math.max(width(a), width(b))`.
- Bottom band: `THANKS_LINE` vertically centered on the left (`room = 150`), mascot anchored bottom-right (`h = 290`).
