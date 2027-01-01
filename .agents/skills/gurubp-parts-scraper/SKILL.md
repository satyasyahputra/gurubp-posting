---
name: gurubp-parts-scraper
description: >-
  Use when scraping, syncing, or repairing Beyblade X part images and the
  public/parts/index.json catalog from beybladehub.app (blades, ratchets, bits,
  accessories), running tools/fetch_parts.py, or triggering/debugging the
  manual "Sync parts images" GitHub workflow that opens a PR for new parts.
---

# GURU BP Parts Scraper

Scrapes Beyblade X part images and catalog metadata from `beybladehub.app` into `public/parts/` using the stdlib-only Python script `tools/fetch_parts.py`.

## Sources

Always use the **`/en/`** locale prefix. The bare URLs without `/en/` serve Traditional Chinese (`zh-Hant`) markup whose card structure/text is not parsed correctly for English names.

- `https://beybladehub.app/en/parts/blades` (from `https://beybladehub.app/parts/blades`)
- `https://beybladehub.app/en/parts/ratchets` (from `https://beybladehub.app/parts/ratchets`)
- `https://beybladehub.app/en/parts/bits` (from `https://beybladehub.app/parts/bits`)
- `https://beybladehub.app/en/parts/accessories` (from `https://beybladehub.app/parts/accessories`)

Images are hosted on `https://img.beybladehub.app/`.

## Output Layout & Schema

- `public/parts/img/<id>.<ext>` — original `.webp` or `.png` images (served with `crossOrigin="anonymous"` by the app).
- `public/parts/index.json` — JSON array of metadata objects, formatted with `json.dumps(meta, ensure_ascii=False, indent=4)` (LF line endings, **no trailing newline**).

| Key | Description |
| --- | --- |
| `id` | Unique part identifier matching the filename stem (e.g. `blade-DrSw`, `accessory-BX-09`). |
| `k` | Kind: `blade`, `ratchet`, `bit`, `lock_chip`, `main_blade`, `assist_blade`, `over_blade`, `metal_blade`, or `accessory`. |
| `n` | Display name (max 60 chars). |
| `c` | Short code (bit code such as `GB`, max 8 chars; `""` for other kinds). |
| `t` | Type (`Attack`, `Balance`, `Stamina`, `Defense`), or capitalized section category for accessories (`Launcher`, `Grip`, `Stadium`, `Case`, `Tool`, `Sticker`), max 20 chars. |
| `s` | Series/product code (e.g. `BX-01`, `CX-13`, `BXG-02`), max 20 chars. |
| `f` | Image filename under `public/parts/img/` (e.g. `blade-DrSw.webp`). |

### ID Conventions & `CX_KINDS`

- Blades: `blade-<codeOrSlug>` (e.g. `blade-DrSw` → `k: "blade"`).
- CX blade sub-parts: `blade-cx-<part>-<code>` mapped through `CX_KINDS`:
  - `chip` → `lock_chip` (e.g. `blade-cx-chip-Dr`)
  - `main` → `main_blade` (e.g. `blade-cx-main-Br`)
  - `assist` → `assist_blade` (e.g. `blade-cx-assist-S`)
  - `over` → `over_blade` (e.g. `blade-cx-over-B`)
  - `metal` → `metal_blade` (e.g. `blade-cx-metal-Bl`)
  - fallback → `cx_<part>`
- Ratchets: `ratchet-<height-or-code>` (e.g. `ratchet-3-60`).
- Bits: `bit-<code>` (e.g. `bit-GB`).
- Accessories: `accessory-<code>` (e.g. `accessory-BX-09`).

## Commands

```bash
# Default merge sync (add-only, skip existing images, preserve existing metadata)
npm run parts:sync
# or directly:
python3 -I tools/fetch_parts.py

# Write a Markdown summary report
python3 -I tools/fetch_parts.py --report /tmp/parts-report.md

# Also refresh metadata (k, n, c, t, s) of existing catalog entries
python3 -I tools/fetch_parts.py --update-meta --report /tmp/parts-report.md
```

When `GITHUB_OUTPUT` is set in the environment, the script appends:

```text
new_count=<number of newly added part ids>
changed=<true|false>
```

`changed` is `true` when new parts were added, missing images were repaired, or `index.json` content changed (including metadata updates under `--update-meta`).

## Merge Semantics

- **Add-only**: Existing entries in `public/parts/index.json` are kept in their original order and never deleted.
- **Skip existing images**: Files already present in `public/parts/img/` are not re-downloaded.
- **Repair missing images**: If an existing entry's `f` file is missing from `public/parts/img/` and a matching image URL is found on the source page, it is re-downloaded.
- **Preserve metadata by default**: Existing `k`, `n`, `c`, `t`, `s` values are only overwritten when `--update-meta` is passed.
- **Minimal diff**: `index.json` is written only when its serialized content changes, using `indent=4`, `ensure_ascii=False`, LF endings, and no trailing newline.

## Markup Selectors & Troubleshooting

- **Blades, ratchets, bits**: Cards are elements with `role="button"` and `id="<prefix>-<pid>"` (`blade-`, `ratchet-`, `bit-`).
  - Image: first descendant `<img>` with `src` under `https://img.beybladehub.app/`.
  - Name: first descendant whose `class` contains `font-bold`. For bits, the card displays the short code (`c`), and the full name (`n`) is read from the panel referenced by `aria-controls` (`<span translate="no">`).
  - Meta tags: `<span>` text inside the descendant with `data-card-name`; first tag is `t`, first tag matching `^(BX|UX|CX)` supplies `s`.
- **Accessories**: Cards are `<a href="/parts/accessories/<code>">` or `<a href="/en/parts/accessories/<code>">`.
  - Category (`t`): `id` of the nearest ancestor `<section>` (`launcher`, `grip`, `stadium`, `case`, `tool`, `sticker`), capitalized. (Do not rely on `<h2>` text because some headings are in Chinese even on `/en/`.)
  - Image: first descendant `<img>`.
  - Name (`n`): first descendant whose `class` contains `font-bold`, falling back to `img alt` or `<code>`.
  - Series (`s`): first badge/span text matching `^(BXG|BX|UX|CX)-\d+` (using the matched group).
- **Troubleshooting**: Each page is checked independently. If any page returns 0 parts, the script exits loudly naming that page. Inspect the live HTML with:
  ```bash
  curl -sL -A "Mozilla/5.0" "https://beybladehub.app/en/parts/<page>" > /tmp/page.html
  ```
  Then compare against the selectors in `parse_page()` and `parse_accessories()` inside `tools/fetch_parts.py`.

## Security

Scraped HTML and remote images are treated as untrusted input:

- Part IDs and accessory codes must match `SAFE_ID` (`^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}$`).
- Image URLs must start with `https://img.beybladehub.app/`, contain no `..`, and match `SAFE_IMG` (`^[A-Za-z0-9_/.-]+\.(webp|png)$`).
- Downloaded bytes are verified by magic header (`RIFF....WEBP` for `.webp`, `\x89PNG\r\n\x1a\n` for `.png`) before writing to disk.
- Run with `python3 -I` (isolated mode).

## GitHub Workflow

`.github/workflows/sync-parts.yml` ("Sync parts images") runs **only on manual trigger** (`workflow_dispatch`).

- Optional boolean input: `update_meta` (default `false`) passes `--update-meta`.
- Runs `python3 -I tools/fetch_parts.py --report "$RUNNER_TEMP/parts-report.md"` and writes the report to `$GITHUB_STEP_SUMMARY`.
- If `changed == 'true'`, opens or updates a PR from branch `chore/sync-parts` (`peter-evans/create-pull-request@v7`) touching only `public/parts`.
- Notifies the repository owner by `@`-mentioning them in the PR body and adding them as assignee and reviewer (with label `parts-sync`).

### Required Repository Setting

In GitHub: **Settings → Actions → General → Workflow permissions**, enable:

- **Read and write permissions**
- **Allow GitHub Actions to create and approve pull requests**

## App Integration Note

Accessories (`k: "accessory"`) are catalog-only. `src/components/PartPicker.tsx` filters `parts` against `KINDS` so accessories do not appear in the Beyblade combo picker.
