---
name: gitbucket-theme-validation
description: Validate the GitBucket modern theme in a real running installation with reproducible browser checks, baseline/themed screenshots, responsive viewports, keyboard focus and functional interactions. Use before claiming a theme change is complete or when diagnosing visual regressions.
---

# Theme validation workflow

Use this workflow for visual and functional verification. Use `gitbucket-theme-development` to make the CSS change; a stylesheet read-through is not validation.

## P3 default

Use README.md for the fixed image. Both `src/theme/primer/` and `src/theme/modern/` must work independently under `/assets/theme/`. Verify direct links, system color changes and viewer state with `npm run test:image`. Use disposable data for admin writes. The lab procedures below require the separate overlay and GITBUCKET_URL from docs/PRIMER.md.

## Variant selection

For Primer use docs/PRIMER.md, npm run primer:check, npm run test:primer and npm run primer:report on the seeded 8080 stack. Include WebKit and inspect all nine real views. Keep separate contexts for Original on 8081. Compare GitHub visually, check regression against the same local mode and browser. Do not accept changed baselines automatically. The Neutral suite below writes server settings and captures. Use an isolated demo volume and working copy.

## Current reproduced setup

- Start the real preview in the sibling infra repository: `docker compose up -d --build`, then `./scripts/seed.sh`. The preview is `http://localhost:8080/` by default. Synthetic demo user `mira` / `demo-user-password`; admin `root` / `root` (local demo only). Do not add those credentials to tracked files beyond the documented README defaults.
- From this repository, run `npm ci` once, `npm run test:install` once (Chromium download), then `npm run test:theme`. The runner targets `GITBUCKET_URL` when set, otherwise `http://localhost:8080`. It uses Playwright 1.66.1 with Chromium 161 and Node 22 (test-only; normal preview does not require Node).
- The suite drives only real GitBucket pages. It uses the native admin toggle (not a mock or direct config edit) for baseline/themed switching and restores the import in `finally`.
- Screenshots go to `docs/screenshots/before/` and `docs/screenshots/after/`. Required names are `{dashboard,repo-code,issue-detail,pr-diff}-1440x900.png`; themed responsive captures use `-1024x768` and `-390x844`. Additional captures include login, source file, issue list, PR conversation, settings, admin, dropdown, fork dialog and mobile menu.

## Procedure

1. Confirm Docker is running, the preview is reachable and the synthetic fixtures exist (`./scripts/smoke-test.sh` in the infra repository). Read `docs/verification.md` and `docs/design.md` for current coverage and known limits.
2. Run `npm run test:theme` (or a targeted `npx playwright test -g "<test name>"`). Do not rely on a prior run's state: every test that needs the theme enables it through the native admin setting. If a test fails, inspect the Playwright error context/screenshot; fix the product issue or the assertion, not the reported result.
3. The suite should cover: real admin toggle baseline/themed pairs with identical fixtures/viewports, 1440×900 plus 1024×768 and 390×844 page-level overflow checks, internal diff/source/file-table scrolling, local Inter/OpenMono font loading, same-origin requests, cache/MIME headers, token values and targeted token contrast, login/keyboard focus/error state, navigation/search, tabs, dropdowns, fork facebox dialog, clone copy via clipboard permission, issues/PR diff and admin/repo settings.
4. Inspect the generated after screenshots (at least the four required 1440×900 and the mobile diff/repo views) for layout defects that assertions might miss. Add a check for a fixed defect if it is not already covered.
5. Record in `docs/verification.md` the exact command, exit code, date, browser/runner version, Git revision, viewports, executed tests and skipped/unverified areas. Keep baseline and after screenshot sets in the repository for comparison.
6. Leave the native admin setting enabled for the running preview after the test. Do not clean up with `docker compose down -v`; that destroys the synthetic data. Do not commit `test-results` or `playwright-report`.

## Manual alternatives and limits

- The optional diagnostics are `node tests/toggle-theme.mjs off|on` (same admin UI) and `node tests/p0-live-css.mjs` (records a token, edits the local CSS, refreshes, verifies the computed style, restores it and toggles the native import). They use the same local demo credentials.
- If Playwright cannot run, use a real browser, the native admin toggle, computed styles and `curl` for headers, and document exactly what was not checked. A passing HTTP check is not visual validation.
- P1 was validated only in Chromium; Firefox, WebKit, a screen-reader pass, full keyboard trap auditing of existing third-party dialogs and a complete WCAG audit remain open. Do not state or imply they passed.
- `docs/verification.md` is the report of record; keep it factual and separate executed tests from planned or skipped checks.
