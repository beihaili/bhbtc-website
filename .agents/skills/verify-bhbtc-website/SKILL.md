---
name: verify-bhbtc-website
description: Verify bhbtc.xyz build, types, unit tests, static asset integrity, Express routing/headers, and dual-viewport light/dark headless Chrome rendering.
---

# Verify `bhbtc-website`

Run this verification workflow before committing or deploying changes to `bhbtc.xyz`.

## 1. Typecheck, Build, Unit Tests, and GEO Verification

```bash
pnpm check
pnpm build
pnpm exec vitest run
pnpm verify:geo
```

> Order matters on fresh clones: `pnpm build` generates `dist/public` (including prerendered HTML and GEO datasets) which `client/src/data/aiCrawlerGeo.test.ts` and `pnpm verify:geo` assert against. Always run `pnpm build` **before** `pnpm exec vitest run`.

What this verifies:
- TypeScript `strict` check (`tsc --noEmit`).
- Production client bundle (`dist/public`), prerendered routes, GEO datasets, and Express server bundle (`dist/index.js`).
- Contract & security tests for `profile`, `routes`, `satoshiArchive`, `aiCrawlerGeo.test.ts`, and `assets.test.ts` (all referenced `/images/*` exist, all blog IDs appear in `sitemap.xml`, Express security/404 guards intact, light-mode primary contrast and theme-aware `.workstation-dot-grid`).
- Offline Dec-2026 AI crawler GEO verification (`pnpm verify:geo`, 7/7 checks).

## 2. Headless Chrome Dual-Viewport × Dual-Theme Smoke QA

```bash
node scripts/smoke-qa.mjs --port=41731
# Optional: save screenshots to inspect visually
node scripts/smoke-qa.mjs --port=41731 --out=/tmp/bhbtc-smoke-shots
```

Checks enforced by `scripts/smoke-qa.mjs`:
- Static endpoints `/llms.txt`, `/ai/profile.json`, `/data/satoshi-archive.json`, `/q/email-1` return `200` with `X-Content-Type-Options: nosniff`.
- Missing `/data/*`, `/assets/*`, `/images/*` return `404` (never SPA `index.html`).
- Legacy `/ai` redirects cleanly to `/lab` (no `express.static` 301 `/ai/` 404 trap).
- Zero console errors, zero local HTTP 4xx/5xx errors, zero broken `<img>` elements, zero horizontal overflow across `1440×900` and `390×844` in dark and light themes.
- `H1` contrast ratio >= 3.0 on light-mode reading pages (`/projects`, `/about`, `/contact`, `/writing`, `/writing/:id`).
- `BTCDonation` modal opens cleanly with address `12eS2k1frjtBYbCyLQR7GUmSrayko3S4L2` and QR SVG >= 150px.

## 3. Clean Teardown Check

Always ensure the temporary QA port is freed after running scripts:

```bash
lsof -i :41731 || echo "port clean"
```
