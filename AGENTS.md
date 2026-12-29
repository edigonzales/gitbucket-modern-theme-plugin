# GitBucket Modern Theme — Agent Guide

## P3 default

Edit `src/theme/primer/theme.css` and its components or `src/theme/modern/theme.css`. Keep each folder independent and local. After regenerating Primer assets run `npm run primer:check`. Rebuild the sibling GitBucket image to verify the actual package. Use `npm run test:image` with a seeded viewer and `EXPECT_THEME=modern` only when testing that alternative. Do not run the admin write case on retained data.

## Separate P2 lab

The live preview and legacy commands below apply only to the lab. Follow [PRIMER.md](docs/PRIMER.md) to select the lab project, port and GITBUCKET_URL. The symlinks `modern.css` and `fonts` keep the original lab working.

Choose the variant first. The existing rules below describe Neutral. For Primer follow [PRIMER.md](docs/PRIMER.md), edit src/theme/primer/theme.css and its modules, and run `npm run primer:check`, `npm run test:primer` and `npm run primer:report`. Keep the lab optional. Treat GitHub as a reference and original GitBucket and Neutral as separate regression baselines. Preserve the admin value and committed Neutral screenshots. Run legacy write tests only on a disposable demo copy.

## Purpose and boundary

This repository owns the independent, CSS-first modern light theme for GitBucket 4.48.0: design tokens, local fonts, design notes and reproducible UI validation. It is loaded live into the sibling `gitbucket-infra` preview through GitBucket's native user-defined CSS. It is not a GitBucket fork and is not a packaged plugin JAR in P0/P1.

The infra repository owns Docker Compose, the GitBucket runtime, Caddy, volumes, initialization, demo fixtures and seed/smoke operations. Do not duplicate its configuration here or copy theme CSS into it.

## Current implementation

- `src/theme/modern.css` is the Neutral stylesheet and default GitBucket entry point. It contains font faces, a `--gbm-` token block, the AdminLTE/Bootstrap shell overrides, components, source/diff views, admin forms and responsive rules. There is no build step.
- `src/theme/fonts/` contains local Inter Variable 4.1 (normal + italic) and OpenMono Regular and Bold (the old JetBrains file is retained but unused), with their OFL license files. `docs/FONT_PROVENANCE.md` records checksums and sources. No external CDN, remote JS, font service or telemetry is allowed.
- `docs/design.md` records the applied Datenwerkstatt neutral design system v1.4 and deliberate adaptations. Use Inter Variable for UI and OpenMono for code. See `docs/DESIGN_SYSTEM.md` and `docs/DESIGN_SYSTEM_GITBUCKET.md` for the normative rules.
- `docs/screenshots/before/` and `docs/screenshots/after/` hold real GitBucket captures, including 1440×900 baseline/themed views plus 1024×768 and 390×844 themed views. `docs/verification.md` records commands, results and open limitations.
- `tests/` contains the pinned Playwright (`@playwright/test` 1.66.1, Chromium 161) validation suite, its support helper, the optional native-admin `toggle-theme.mjs` helper and the standalone P0 live-CSS check. Node/npm are test-only prerequisites, not preview requirements.

Use the maintained detail in `docs/design.md` and `docs/verification.md`; this file is the short entry point.

## Working rules

- Read the matching skill below before starting. Skills live only in `.agents/skills/`; do not add copies under harness-specific paths.
- Use real GitBucket 4.48.0 DOM and a running preview, not invented markup. Make the smallest targeted CSS change that preserves GitBucket behavior: forms, tabs, dropdowns, dialogs, navigation, permissions, code views, diffs and existing scripts.
- Keep the daily loop free of builds: edit `../gitbucket-modern-theme-plugin/src/theme/modern.css` (from the infra checkout), save, refresh the browser. Do not add a required bundler, frontend framework, JavaScript for styling or server restart.
- Keep colour/layout decisions in `--gbm-` tokens. Avoid raw colour literals in component rules. Use 4 px control radii, a 3 px focus ring with 2 px offset, 36 px standard controls / 32 px compact controls, explicit disabled colours and shadows only on floating elements. No universal resets that can damage Ace, diffs, Markdown or plugins.
- UI copy stays English. No Dark Mode, broad layout redesign, business plugin, plugin-JAR packaging or external assets in P0/P1. The theme is intentionally plain CSS; it may not fix missing JavaScript dialog semantics, so do not claim a full accessibility audit.
- Keep the existing MIT LICENSE (as initialized) and third-party font notices. No real data, secrets or generated browser caches in commits.
- Report only checks actually run. Distinguish baseline screenshots from themed/responsive screenshots, executed browser/DOM/computed-style checks and untested browsers or manual accessibility checks.

## Commands

Run from the theme repository root. The preview must be started in the sibling infra repository first (`docker compose up -d --build`, then `./scripts/seed.sh`).

```bash
# optional browser-test prerequisites (Node 22 + npm; not needed for normal preview)
npm ci
npm run test:install          # once; downloads Playwright Chromium

# full theme validation suite; requires the running local GitBucket, root/admin and demo fixtures
npm run test:theme

# optional native-admin toggle helper (the suite manages this automatically)
node tests/toggle-theme.mjs off|on

# standalone P0 live-token acceptance check on the running preview
node tests/p0-live-css.mjs
```

The native admin value is the unquoted `@import url(/__theme/modern.css);` (GitBucket HTML-escapes quote characters inside its inline `<style>`). Clear the field in **Administration → System settings → User-defined CSS** to compare with the standard theme. In infra, the init service is deliberately one-shot so a disabled state survives a normal restart. Full start/reset commands and credentials are in `../gitbucket-infra/README.md`.

## Skills

| Skill | Path | Use when |
| --- | --- | --- |
| `gitbucket-theme-development` | `.agents/skills/gitbucket-theme-development/SKILL.md` | Adding or changing CSS, tokens, local fonts/assets, selectors or responsive styling against real GitBucket views. |
| `gitbucket-theme-validation` | `.agents/skills/gitbucket-theme-validation/SKILL.md` | Running screenshots, DOM/computed-style, contrast, keyboard, responsive or functional checks and reporting evidence honestly. |

Before doing work covered by a skill, load it in your harness or read its `SKILL.md` directly. AGENTS.md deliberately summarizes rather than duplicates skill instructions.
