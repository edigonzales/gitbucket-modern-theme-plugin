---
name: gitbucket-theme-development
description: Develop or modify the GitBucket modern light theme CSS, design tokens, local typography and responsive styling. Use when adding or changing visual styles, selectors, tokens or layout behavior on real GitBucket pages.
---

# Theme development workflow

Use this workflow for theme changes. Use `gitbucket-theme-validation` for a full visual or functional test pass after the change.

## Procedure

1. Read `AGENTS.md`, `docs/design.md`, the relevant section of `src/theme/modern.css` and the running page/DOM. Start the sibling infra preview and seed it if needed; never design against a mockup. Confirm `/__theme/modern.css` is loaded through the native `@import url(/__theme/modern.css);` and that the browser is showing the themed page.
2. Identify the real GitBucket/AdminLTE/Bootstrap class from the rendered DOM (browser devtools or a short Playwright evaluate). The pages use an AdminLTE header/sidebar, `.content-wrapper > .content`, `.head`, `.nav-tabs`, `.panel.issue-comment-box`, `.markdown-body`, `.box-header` + `.box-content-bottom`, `.prettyprint.linenums`, `.diff-outside table.diff`, `.form-horizontal`, `.dropdown-menu` etc. Keep selectors specific enough to beat existing AdminLTE rules without a broad reset.
3. Choose an existing `--gbm-` token in the token block. Add a role token only when a real new role is needed; keep literals out of component rules. Black/white/status contrast already comes from the design-system palette. Inter Variable is the one requested departure from Source Sans 3; code stays JetBrains Mono. Font URLs are relative to the CSS (`./fonts/...`) so they resolve correctly under `/__theme/`.
4. Make the smallest appropriate change. Preserve existing controls, hidden inputs, JS hooks, form semantics, link targets, layout show/hide logic and dialogs. Do not use a global `*` reset, hide focus, remove content or add JavaScript for styling. Use `!important` only for documented GitBucket/AdminLTE conflicts (inline styles or status rules), with a short comment.
5. After saving, reload the real page. Do not rebuild the theme, image, WAR or plugin and do not restart GitBucket. Confirm via computed styles or a screenshot that the change is visible and check the network panel for failed CSS/font requests.
6. Check the affected view at 1440×900, 1024×768 and 390×844 widths when the change is layout-related. Exercise the affected state: tabs, dropdown, modal/facebox, form focus/error/disabled, diff/source horizontal scrolling, mobile sidebar and keyboard focus. Ensure no page-level horizontal overflow; put wide content inside an internal scroll container.
7. Update docs/screenshots when visual behavior changes and run `npm run test:theme` in the theme repository for the affected coverage. Record changes to tokens, design decisions or limitations in `docs/design.md` and `docs/verification.md` in the same small local commit.

## Known implementation notes

- The theme entry point is only `src/theme/modern.css`; keep it that way unless a split has a clear maintenance benefit. There is no build tool.
- GitBucket's `.btn-success` is its primary action class: it maps to the slate-blue action tokens, while `.label-success` stays a success status. `.label-*` status colours must re-assert their light role palette because AdminLTE uses `!important` for white-on-colour defaults.
- The header is a 56 px brand-blue bar (`--gbm-header-bg: #2b5c8a`) with white logo/navigation/icons and darker `--gbm-header-bg-hover`/`--gbm-header-bg-pressed` states; its white focus ring (`--gbm-header-focus-ring`) is a deliberate contrast exception to the default blue ring. Its search field is white with dark text, while header dropdowns remain white with dark text. Use the `--gbm-header-*` tokens for further header work. The sidebar is 232 px and becomes off-canvas below 768 px. Selected navigation and active tabs use a light selection fill plus a 2 px inset contour, not colour alone. Shadows belong only to floating menus, tooltips and dialogs.
- The unquoted import matters: a quoted import in `userDefinedCss` is HTML-escaped in the inline style. Do not "fix" this by editing GitBucket templates; the infra initializer writes the valid unquoted form and keeps the native admin toggle usable.
- Mobile: the file table scrolls inside itself (`:has(td.file-icon)`), `.diffText` scrolls horizontally, and the diff header stacks its controls. Keep those paths intact when editing layout.

## Guardrails

- No CDN, remote font, remote icon/JS or runtime network dependency. The UI font is the locally bundled Inter Variable with its license record; code uses local JetBrains Mono then a system monospace fallback.
- No Sass, Tailwind, Vite or framework without a demonstrated need; no JavaScript where CSS works. Do not rewrite server-rendered markup just to make styling easier.
- Do not claim WCAG conformance. Use the design-system contrast roles, visible focus and non-colour cues, and call out what was not audited.
- Do not commit generated caches (`node_modules`, `test-results`, `playwright-report`) or real data.
