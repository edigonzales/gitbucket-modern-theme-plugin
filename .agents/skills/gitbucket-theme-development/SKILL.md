---
name: gitbucket-theme-development
description: Develop or modify the GitBucket modern light theme CSS, design tokens, local typography and responsive styling. Use when adding or changing visual styles, selectors, tokens or layout behavior on real GitBucket pages.
---

# Theme development workflow

Use this workflow for theme changes. Use `gitbucket-theme-validation` for a full visual or functional test pass after the change.

## Procedure

1. Read `AGENTS.md`, `docs/design.md`, the relevant section of `src/theme/modern.css` and the current page/DOM in the running GitBucket preview. Inspect the real markup and existing Bootstrap rules rather than inventing selectors. Confirm the theme is actually loaded through the live mount.
2. Choose the relevant existing `--gbm-` semantic token. If a new token is required, define its role in the token block, keep literal colours there rather than in component rules, and respect the Datenwerkstatt palette and contrast targets. Inter Variable is the only deliberate substitution for the reference design system; do not load Source Sans 3.
3. Make the smallest appropriate CSS change. Use the actual DOM structure, low-specificity selectors and shared tokens. Do not restyle functional logic or remove focus outlines. Use `!important` only when necessary and add a short comment explaining the override.
4. Reload the real GitBucket page after saving; never rebuild the image, WAR or plugin and never restart GitBucket for a CSS edit. Check the browser network for failed CSS/font/asset requests.
5. Verify the affected view at desktop, medium and narrow widths. Exercise the controls affected by the rule: tabs, dropdowns, dialogs, forms, file/diff scroll regions and keyboard focus. Ensure the change does not cause page-level horizontal overflow or hide actions.
6. If the change affects the README, screenshots, token list, design notes or validation coverage, update them in the same small local commit. Record any visual limitation instead of hiding it.

## Guardrails

- No CDN, remote font or remote JavaScript asset. The UI font is the locally bundled Inter Variable with a license record; code uses local/system monospace.
- No Sass, Tailwind, Vite or JavaScript framework unless a demonstrated need outweighs the P1 preference for plain CSS. No script needed for a CSS-only effect.
- Do not replace GitBucket's server-rendered structure or rewrite HTML just to make styling easier.
- Preserve all GitBucket functionality, links, form semantics, permissions and modal behavior. Colour alone must not be the only status or selection cue.
- Use 3 px focus rings with 2 px offset, readable disabled text, 4 px control radii and restrained shadows only on floating elements. Do not make every block a card.
- Keep the local font path relative so it resolves through `/__theme/`; remember relative URLs resolve from the requested CSS location, not from the page path.
