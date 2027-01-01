---
name: github-pages-tag-deploy
description: >-
  Use when creating, updating, or troubleshooting a GitHub Actions workflow that
  builds a Vite or static web application and deploys it to GitHub Pages
  automatically only when a Git release tag is pushed.
---

# GitHub Pages Deploy on Tag

Standard GitHub Actions workflow for building and deploying a Vite/static app to GitHub Pages **only on version tags** (`v*`), never on regular branch pushes.

## Trigger Policy

- **Auto-deploy**: `on.push.tags: ['v*']` (e.g. `v1.0.0`, `v1.2.3`).
- **Manual fallback**: Optional `workflow_dispatch` for re-deploying a release ref without creating a dummy tag.
- **No branch triggers**: Do not add `branches: [main]` so routine commits do not redeploy production.

## Workflow Template (`.github/workflows/deploy-pages.yml`)

```yaml
name: Deploy to GitHub Pages

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Typecheck
        run: npm run typecheck

      - name: Build
        run: npm run build

      - name: Configure Pages
        uses: actions/configure-pages@v5

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

> Adjust `node-version` if `.nvmrc` / `package.json#engines` specifies a different major version, and remove the `Typecheck` step if the project has no `typecheck` script.

## Vite Subpath & Static Asset Rules

- Set `base: './'` in `vite.config.ts` (or `'/<repo-name>/'` when using client-side history routing).
- Resolve runtime fetches to files in `public/` through `import.meta.env.BASE_URL` (never hardcode root-relative `/parts/...` paths), otherwise assets 404 on project pages (`https://<user>.github.io/<repo>/`).
- Ensure `package-lock.json` is committed so `npm ci` succeeds deterministically.

## Repository Prerequisite

In GitHub: **Settings → Pages → Build and deployment → Source** must be set to **GitHub Actions**.

## Verification

1. Run locally before tagging:
   ```bash
   npm ci && npm run typecheck && npm run build
   ```
2. After pushing a `v*` tag, verify deployment status and URL:
   ```bash
   gh run list --workflow=deploy-pages.yml --limit 5
   ```
   Confirm the `build` and `deploy` jobs succeed and static assets in `dist/` load without 404s on the published Pages URL.
