---
name: gurubp-character-mascot
description: >-
  Use when integrating, cropping, positioning, or pairing GURU BP character mascots
  (Xantoso/XNTS and rival BSTN) across posters, UI headers, Vite static asset
  imports, React mascot registries, or asset build scripts.
---

# GURU BP Character Mascot

Asset specs, Vite/React registry conventions, rotation defaults, placement math, Z-order rules, and pairing logic for **Xantoso (`XNTS`)** and rival **BSTN**.

## Character Roster

| ID | UI Label | Source Sheet (`../XANTOSO-Maskot/`) | `ffmpeg` Crop (`w:h:x:y`) | Output Height | Role |
| --- | --- | --- | --- | --- | --- |
| `laugh` | Tertawa | `XNTS_render_emoji.png` | `548:660:589:555` | `660px` | Primary pose; default for announcements, thanks, & slide 1 |
| `glasses` | Tenang | `XNTS_render_emoji.png` | `500:660:65:555` | `660px` | Slide rotation pose 2 |
| `think` | Berpikir | `XNTS_render_emoji.png` | `514:662:608:1461` | `660px` | Slide rotation pose 3 |
| `angry` | Tegas | `XNTS_render_emoji.png` | `496:662:68:1461` | `660px` | Slide rotation pose 4 |
| `dizzy` | Pusing | `XNTS_render_emoji.png` | `500:660:1162:555` | `660px` | Opt-in expression (not in default rotation) |
| `bstn` | BSTN | `BSTN_fill.png` | `568:700:989:346` | `660px` | Opt-in rival character & automatic Close-up foil |
| `face` | — | `XNTS_render_fill.png` | `484:484:622:1458` | `160px` | UI sidebar avatar (`72×72`, `object-fit: cover; object-position: top`) |

## Vite + ReactJS Asset Registry

In a Vite + ReactJS project, export individual PNG ES imports in `src/assets/brand.ts` instead of `window.MASCOT` globals (keep `mascot.js` only if maintaining a legacy `file://` standalone HTML build):

```ts
import laugh from './mascots/laugh.png';
import glasses from './mascots/glasses.png';
import think from './mascots/think.png';
import angry from './mascots/angry.png';
import dizzy from './mascots/dizzy.png';
import bstn from './mascots/bstn.png';
import face from './mascots/face.png';

export const MASCOT_SRCS = { laugh, glasses, think, angry, dizzy, bstn, face } as const;
export const MASCOT_OPTIONS = [
  ['laugh', 'Tertawa'],
  ['glasses', 'Tenang'],
  ['think', 'Berpikir'],
  ['angry', 'Tegas'],
  ['dizzy', 'Pusing'],
  ['bstn', 'BSTN'],
] as const;
export type MascotId = (typeof MASCOT_OPTIONS)[number][0];
```

Pass loaded `HTMLImageElement` instances through the `assets` object into pure Canvas 2D renderers.

## Default Assignment Rules

- **Report Slides**: Rotate only the first four Xantoso poses via `defaultMascot(i) = MASCOT_OPTIONS[i % 4][0]` (`laugh` → `glasses` → `think` → `angry`). `dizzy` and `bstn` are opt-in. Report slides also allow clearing the mascot (`""`).
- **Announcement & Thanks Posters**: Default to `laugh` (no empty option in UI).

## Context-Aware Placement & Z-Order

| Poster Context | Geometry (`cx, bottom, h` or `x, y, w, h`) | Z-Order & Interaction Rules |
| --- | --- | --- |
| **Report (no player photo)** | `h = 760`, `cx = 300`, `bottom = 1080` (`x = 300 - w/2`, `y = 1080 - h`) | Hero figure; clipped to `SWOOSH_ABOVE` when `style.symbol` is on; **behind** `SWOOSH` and bottom `band`. |
| **Report (with player photo)** | `h = Math.min(430, floor - panelBottom + 24)`, `right = W - 26`, `bottom = floor` | Corner cameo **in front of** bottom `band`. `floor` = `SPONSOR_BAR + lift + 6` (with sponsors) or `H - 14` (without). Clamps blader name & footer width to `right = box[0] - 16`. |
| **Announce — Lingkaran** | `cx = 540`, `bottom = 869` (`RING.y + 301`), `h = 602` | Stands centered inside the white bey core, behind surrounding stickers. |
| **Announce — Tanggal besar** | `cx = 540`, `bottom = edge + 18`, `h = 540 - lift` | Stands on the horizon line between the left and right date digits (`edge = 790 - lift`). |
| **Announce — Tiket** | `cx = 540`, `bottom = 614`, `h = 550` | Drawn after the rotated ticket so it climbs out over the upper title band. |
| **Announce — Close-up** | Main: `cx = 472`, `bottom = 1262`, `h = 1120` | Set `ctx.imageSmoothingQuality = 'high'` before upscaling `660px` source art. Rival drawn behind main mascot (see below). |
| **Thanks Sponsor** | `right = W - 26`, `bottom = H - 14`, `h = H - 14 - 1070 + 24` (`290`) | Corner cameo over the bottom band; clamps `TERIMA KASIH ATAS DUKUNGANNYA!` width to `right = W - 26 - mw - 24`. |

### Close-Up Rival Pairing Rule

Never let a character face off against itself:

- Default (`a.mascot !== 'bstn'`): draw `bstn` behind at `cx = 1082, bottom = 1210, h = 960`.
- When `a.mascot === 'bstn'`: swap the background rival to `laugh` at `cx = 940, bottom = 1130, h = 860`.

## Asset Rebuild Pipeline (`tools/build_mascot.sh`)

Requires `ffmpeg`. Process each sheet crop with Lanczos scaling:

```bash
ffmpeg -v error -y -i "$SRC/$file" \
  -vf "crop=$crop,scale=-2:$height:flags=lanczos" \
  -pix_fmt rgba -compression_level 9 -pred mixed -frames:v 1 "$out.png"
```

- **Vite + ReactJS mode (preferred)**: write output PNGs directly to `src/assets/mascots/<id>.png` so Vite handles hashing, caching, and optimal bundling.
- **Legacy `file://` mode**: base64-encode each PNG (newlines stripped) into `mascot.js` as `window.MASCOT.<id>='data:image/png;base64,...';`.
