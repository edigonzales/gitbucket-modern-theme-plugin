# GitBucket Modern Theme — Agent Guide

## Purpose and boundary

This repository owns the independent, CSS-first modern light theme for GitBucket 4.48.0: design tokens, local assets, design notes and reproducible UI validation. It is loaded live into the sibling `gitbucket-infra` development environment; it is not a GitBucket fork and is not a packaged plugin-JAR in P0/P1.

The infra repository owns Docker Compose, the GitBucket runtime, reverse proxy, volumes, demo fixtures and seed/smoke operations. Do not duplicate its configuration here or copy theme CSS into it.

## Baseline and key files

- `src/theme/modern.css` is the single GitBucket entry point. Keep imports relative and local; no build step is required for a CSS edit.
- `src/theme/fonts/` contains the locally served Inter Variable font and its license/provenance record.
- `docs/design.md` records the applied design system, token roles and typography decisions. `docs/screenshots/` stores baseline and themed screenshots from real GitBucket pages.
- `tests/` contains the reproducible browser checks and their pinned dependencies; `docs/verification.md` records commands, environment and observed results.

The visual direction follows the Datenwerkstatt neutral design system: white working surfaces, subtle neutral greys, restrained slate-blue action colour (`#2B5C8A` family), 4 px control radius, visible 3 px focus ring and locally bundled typography. The deliberate project-specific change is to use Inter Variable for the UI instead of Source Sans 3. No external CDN or remote asset is permitted at runtime. See `docs/design.md` for the applied token mapping.

## Working rules

- Read the relevant skill below before starting matching work. Skills live only in `.agents/skills/`; do not duplicate them in harness-specific folders.
- Use real GitBucket DOM and running pages, not invented markup. Make the smallest targeted CSS change that preserves GitBucket behavior: forms, tabs, dropdowns, dialogs, navigation, permissions, code views, diffs and existing scripts.
- Work in small local commits. Do not force-push, change unrelated branches or publish a remote without explicit approval.
- The normal theme loop is edit CSS, save, refresh a real GitBucket page. Do not add a required build, bundler, frontend framework or server restart to that loop.
- Keep tokens in CSS custom properties with the `--gbm-` prefix. Do not introduce JavaScript merely for styling that CSS can do. Follow the design system's accessibility, state and spacing rules; do not claim WCAG conformance without an audit.
- Keep UI copy English. Do not add Dark Mode, a new navigation layout, business plugins or plugin-JAR packaging in P0/P1.
- Preserve the existing repository license and record third-party font licenses and provenance. Do not commit secrets, real data or generated browser caches.
- Report only checks that ran. Distinguish baseline screenshots, themed screenshots, executed browser/functionality checks and known limitations.

## Commands

Planned until P1 is implemented; the README and `docs/verification.md` will carry the maintained commands.

```bash
# From the sibling infrastructure repository: start real GitBucket and seed fixtures
cd ../gitbucket-infra
docker compose up -d --build
./scripts/seed.sh

# From this repository: run the documented theme validation
# (runner and command are added with the tests in P1)
```

The preview is normally `http://localhost:8080/`; demo credentials are documented only in the infra README. Use the theme-enabled view for normal work and the documented native admin toggle for a standard-theme comparison. Do not edit GitBucket files to switch themes.

## Skills

| Skill | Path | Use when |
| --- | --- | --- |
| `gitbucket-theme-development` | `.agents/skills/gitbucket-theme-development/SKILL.md` | Adding or changing CSS, tokens, local assets or responsive styling for real GitBucket views. |
| `gitbucket-theme-validation` | `.agents/skills/gitbucket-theme-validation/SKILL.md` | Running visual, DOM, accessibility and interaction checks, capturing before/after screenshots or deciding what was not verified. |

Before doing work covered by a skill, load it through your harness or read its `SKILL.md` directly. Do not rely on automatic skill discovery alone. AGENTS.md deliberately summarizes rather than duplicates skill instructions.
