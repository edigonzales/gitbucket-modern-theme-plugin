---
name: gitbucket-theme-validation
description: Validate the GitBucket modern theme in a real running installation with reproducible browser checks, baseline/themed screenshots, responsive viewports, keyboard focus and functional interactions. Use before claiming a theme change is complete or when diagnosing visual regressions.
---

# Theme validation workflow

Use this workflow for visual and functional verification. Use `gitbucket-theme-development` to make the CSS change; do not treat a stylesheet read-through as validation.

## Procedure

1. Confirm Docker is running and the real preview is available from the sibling infra repository. Read the current README and `docs/verification.md` for the supported commands. Use the real GitBucket application, not a static replica, and synthetic demo fixtures only.
2. Capture the standard-theme baseline when a before/after comparison is needed: turn off the native user-defined CSS import (or use the documented preview toggle) and leave data untouched. Capture the same URLs, fixture state, viewport and login state as the themed run. Restore the theme afterward. Store baseline and themed images under `docs/screenshots/` with stable descriptive names.
3. Run the documented Playwright check against the running preview. Cover the required pages and states: login, dashboard/repository list, repository code tree, source/file view, issue list/detail, pull-request list and diff, settings and administration, dialogs/dropdowns/alerts. Include at least the primary 1440×900 viewport, approximately 1024 px and 390 px widths. Tables and code may scroll internally, but the page must remain usable.
4. Check interactions and semantics, not only pixels: login or reusable session, opening repositories and source files, tabs, dropdown/Clone control, at least one dialog, one form submission or field state, visible readable diffs and keyboard focus. Check for failed theme CSS/font requests, console errors introduced by the theme and page-level horizontal overflow.
5. Inspect screenshots yourself and correct visible defects. Re-run the affected check after a correction. Record the exact command, exit code, Git revision, date, browser/runtime versions, viewports, fixture seed and which checks passed, failed or were skipped. Do not claim an accessibility audit or pixel-perfect coverage when only targeted checks ran.
6. Keep the test setup small and reproducible. The normal preview still requires only Docker Compose and Git; the browser runner is for validation. Do not add a large pixel-diff framework or broad cross-browser matrix in P1.

## Guardrails

- Do not use real data, secrets, cookies or personal screenshots. The documented local demo login is not a production credential.
- Do not generate an after image from a page with stale cached CSS; verify the computed style reflects the current live file.
- Do not hide a skipped browser check behind a passing HTTP check. If no browser runner is available, document exactly what could not be tested and leave a copy/paste command for it.
- Do not overstate WCAG AA compliance. Report measured contrast checks and targeted keyboard/state checks separately from a full audit.
