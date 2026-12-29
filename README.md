# GitBucket Modern Theme

Use the P2 checkouts side by side for [Primer Light, Dark and System](docs/PRIMER.md). Open the [comparison](http://localhost:8080/__theme/lab.html#repo) or [Baum.ili](http://localhost:8080/__theme/lab.html#baum), select Primer and choose the mode. Reset returns to Neutral. See the [review](docs/PRIMER_REVIEW.md) and run `npm run primer:report` for the local screenshot comparison. The sections below describe the original Neutral workflow.

A standalone, CSS-first light theme for [GitBucket 4.48.0](https://github.com/gitbucket/gitbucket/releases/tag/4.48.0). It gives GitBucket a calm, modern developer-tool surface based on the Datenwerkstatt neutral design system: a light grey header, white sidebar and working surfaces, a dark GitBucket logo, subtle slate-blue actions, clear focus states and locally hosted Inter Variable typography.

The theme is independent of the GitBucket source tree. It is loaded live through the sibling [gitbucket-infra](https://github.com/edigonzales/gitbucket-infra) development environment; no fork, WAR patch or plugin build is required. A packaged plugin JAR is deliberately out of scope for this phase.

## Design system

- [Shared standard in German](docs/DESIGN_SYSTEM.md) · [GitBucket and plugin guidelines](docs/DESIGN_SYSTEM_GITBUCKET.md)
- [Offline component guide](docs/design-system.html) — download the file and open it locally. The fonts, examples and licence texts are embedded.

Run `node scripts/design-system.mjs` after editing the theme or [guide template](scripts/design-system.template.html). Check the generated Markdown tables and HTML with `node scripts/design-system.mjs --check`. Run `npx playwright test tests/design-system.spec.ts` for offline browser checks. These steps are only for documentation.

## Try it

Requirements for the preview: Docker with Compose and Git. Node.js is only needed for the optional browser validation suite.

```bash
# From the directory that contains both checkouts
git clone https://github.com/edigonzales/gitbucket-infra.git
git clone https://github.com/edigonzales/gitbucket-modern-theme-plugin.git

cd gitbucket-infra
docker compose up -d --build
./scripts/seed.sh
open http://localhost:8080
```

Log in with the local synthetic demo account `mira` / `demo-user-password` (or the GitBucket bootstrap admin `root` / `root`). These credentials are for the local demo only. The seed creates public and private repositories, source files, commit history, issues, labels and a real pull-request diff. The complete fixture and operational guide is in the [infra README](../gitbucket-infra/README.md).

### Live development loop

```text
edit ../gitbucket-modern-theme-plugin/src/theme/modern.css
save
refresh the browser
```

That is the whole loop. Caddy serves the read-only theme directory at `/__theme/` with `Cache-Control: no-store`, and GitBucket's native user-defined CSS imports it:

```css
@import url(/__theme/modern.css);
```

No Docker rebuild, WAR change, plugin compilation or GitBucket restart is part of this loop. Fonts and CSS stay in this repository. The infra environment mounts `src/theme` read-only.

On macOS/Docker Desktop, switching to a branch that temporarily replaces the `src/theme` directory while the stack is running can leave Caddy's bind mount empty. If `/__theme/modern.css` then returns 404, refresh only the mount with `cd ../gitbucket-infra && docker compose restart caddy`. Normal CSS edits need no restart and GitBucket itself never needs to be restarted for this.

### Return to the standard GitBucket theme

Use the native GitBucket setting, which is the same toggle the validation suite uses:

1. Sign in as an administrator.
2. Open **Administration → System settings → User-defined CSS**.
3. Clear the field and choose **Apply changes**. The stock GitBucket design returns and all repository data stays intact.
4. To re-enable the theme, paste `@import url(/__theme/modern.css);` and apply.

The import must stay **unquoted**. GitBucket 4.48.0 HTML-escapes double quotes in the inline `<style>` block, which would turn a quoted import into `&quot;` in a raw-text element. The unquoted form is valid both in the inline style and in GitBucket's `/user.css` route.

The theme setting is initialized once by the infra environment. It is saved in the named volume's `gitbucket.conf`, so a cleared setting stays cleared after a normal `docker compose down` / `up`; a fresh volume (`down -v`) initializes it again.

For a side-by-side comparison without toggling, the infra repository provides an optional stock-theme GitBucket instance at <http://localhost:8081> with the same synthetic fixtures. See the "Side-by-side original preview" section in the [infra README](../gitbucket-infra/README.md).

## Repository layout

```text
gitbucket-modern-theme-plugin/
├── AGENTS.md
├── .agents/skills/
│   ├── gitbucket-theme-development/SKILL.md
│   └── gitbucket-theme-validation/SKILL.md
├── src/theme/
│   ├── modern.css               # single entry point; tokens, components, views
│   └── fonts/                   # Inter Variable + OpenMono and OFL texts
├── tests/
│   ├── screenshots.spec.ts      # baseline/themed/responsive screenshots
│   ├── theme.spec.ts            # functional, focus, token and layout checks
│   ├── support.ts
│   ├── toggle-theme.mjs         # optional native-admin toggle helper
│   └── p0-live-css.mjs          # standalone P0 live-token check
├── docs/
│   ├── design.md                # applied design decisions and deviations
│   ├── FONT_PROVENANCE.md       # font source, hashes and licenses
│   ├── verification.md          # executed checks and open items
│   └── screenshots/{before,after}/
├── playwright.config.ts
├── package.json
└── package-lock.json
```

`modern.css` is plain CSS. There is no Sass, Tailwind, Vite, bundler or runtime JavaScript in the theme. The browser validation harness is a dev dependency only; it is never loaded into GitBucket.

## Theme anatomy

### Tokens

All theme values are CSS custom properties on `:root`, with the `--gbm-` prefix. The complete list, including syntax and diff tokens, is at the top of `src/theme/modern.css` and explained in [docs/design.md](docs/design.md).

| Role | Representative tokens |
| --- | --- |
| Typography | `--gbm-font-ui`, `--gbm-font-code`, `--gbm-weight-regular`, `--gbm-weight-medium`, `--gbm-weight-semibold`, `--gbm-weight-strong`, `--gbm-weight-brand` |
| Surfaces and text | `--gbm-surface`, `--gbm-surface-subtle`, `--gbm-surface-neutral`, `--gbm-text`, `--gbm-text-secondary` |
| Borders and disabled state | `--gbm-border-subtle`, `--gbm-border-control`, `--gbm-border-control-hover`, `--gbm-disabled-bg`, `--gbm-disabled-text` |
| Action and focus | `--gbm-action-bg`, `--gbm-action-bg-hover`, `--gbm-action-bg-pressed`, `--gbm-action-fg`, `--gbm-link`, `--gbm-selection-bg`, `--gbm-selection-fg`, `--gbm-focus-ring` |
| Status | `--gbm-info-*`, `--gbm-success-*`, `--gbm-warning-*`, `--gbm-error-*`, `--gbm-danger-*` |
| Code and diff | `--gbm-code-bg`, `--gbm-code-keyword`, `--gbm-code-type`, `--gbm-code-string`, `--gbm-code-comment`, `--gbm-diff-add-bg`, `--gbm-diff-del-bg` |
| Spacing and geometry | `--gbm-space-1` … `--gbm-space-16`, `--gbm-radius-control`, `--gbm-control-min-height`, `--gbm-focus-width`, `--gbm-focus-offset` |
| Header chrome | `--gbm-header-bg`, `--gbm-header-bg-hover`, `--gbm-header-bg-pressed`, `--gbm-header-fg`, `--gbm-header-border`, `--gbm-header-focus-ring`, `--gbm-header-input-*` |
| Shell and elevation | `--gbm-header-height`, `--gbm-sidebar-width`, `--gbm-shadow-floating` |

The tokens are intentionally available for a future INTERLIS or GRETL plugin, without introducing a shared UI library now.

### Typography

- UI: locally bundled **Inter Variable 4.1** (`src/theme/fonts/InterVariable.woff2`, with italic), OFL-1.1.
- Code: locally bundled **OpenMono Regular and Bold**, OFL-1.1.
- Fonts are declared with relative `@font-face` URLs so they resolve under `/__theme/fonts/` through Caddy.
- There are no remote font, CDN, icon or JavaScript requests. GitBucket's existing local icons remain in use.

See [docs/FONT_PROVENANCE.md](docs/FONT_PROVENANCE.md) for checksums, source URLs and license files.

### Covered GitBucket surfaces

The stylesheet targets the DOM of GitBucket 4.48.0, not a mockup: the AdminLTE/Bootstrap header and sidebar, dashboard tabs and activity feed, repository file list and README, syntax-highlighted source view, commits, issue/PR lists and detail pages, comment panels, markdown, code diffs, repository settings, administration forms, buttons, dropdowns, tabs, badges, alerts, facebox dialogs and the Bootstrap modal/tooltip primitives. Mobile and tablet rules exist for the main shell and the high-density views.

Functional markup and JavaScript are untouched. The theme only changes presentation. When GitBucket changes its DOM, selectors must be re-checked against a running 4.48.0 instance.

## Validation

Start and seed the real GitBucket installation first (see [Try it](#try-it)), then from this repository:

```bash
npm ci
npm run test:install   # one-time Playwright Chromium download for the test runner
npm run test:theme
```

Requirements for this optional runner: Node.js 22 and npm on the developer host. They are not required for normal preview use. The default target is `http://localhost:8080`; override it with `GITBUCKET_URL` when using another local port.

The suite:

- captures the standard-theme baseline and themed screenshots at 1440×900, 1024×768 and 390×844 for Dashboard, Repository Code, Issue Detail and Pull Request Diff using the same fixtures;
- checks for page-level horizontal overflow and the themed screenshots at the narrower screen sizes;
- verifies that diff, source and file-list areas scroll inside their own regions on narrow screens;
- checks local Inter Variable / OpenMono loading, local-only network requests, CSS MIME/no-store headers, the token palette and the light grey header's text, icon, search, hover and focus colours;
- verifies that header dropdowns stay light with dark text and that the light grey header remains intact at 390 px;
- checks keyboard focus rings on the login form, login error state, labels, search form, navigation, tabs, dropdown, fork dialog, clone copy control, settings and administration;
- calculates targeted WCAG contrast ratios for core token pairs;
- toggles the theme only through GitBucket's native admin setting and restores it in `finally` blocks.

The observed results, environment and limitations are recorded in [docs/verification.md](docs/verification.md). Screenshots live in [docs/screenshots](docs/screenshots). The test runner drives real GitBucket pages; it is not a pixel-diff framework and does not replace a full accessibility or cross-browser audit.

The optional helpers `tests/toggle-theme.mjs on|off` and `tests/p0-live-css.mjs` use the same local admin/credentials and the installed Playwright dependency. They are for manual diagnostics, not part of the normal CSS edit-refresh loop.

## Agent guidance and skills

`AGENTS.md` is the entry point. The portable skills live only in the canonical `.agents/skills/` directory:

| Skill | Path | Use when |
| --- | --- | --- |
| `gitbucket-theme-development` | `.agents/skills/gitbucket-theme-development/SKILL.md` | Changing tokens, selectors, layout or local assets for real GitBucket views. |
| `gitbucket-theme-validation` | `.agents/skills/gitbucket-theme-validation/SKILL.md` | Running screenshots, responsive, DOM, keyboard or functional checks and reporting evidence. |

The skills use the open Agent Skills format (YAML `name`/`description` only) and plain Git/shell commands. OpenCode discovers them automatically from the repository root (verified here with OpenCode 1.18.22 via `opencode debug skill`). OpenAI Codex's Agent Skills support reads project `.agents/skills/`; if a particular Codex version does not auto-discover it, `AGENTS.md` instructs the agent to read the matching `SKILL.md` directly. Codex was not installed in the verification environment, so its automatic discovery was not run there. No duplicated `.opencode/skills`, `.codex/skills` or harness-specific instructions are kept.

For explicit use in any harness:

```bash
# read the relevant workflow before changing the theme
sed -n '1,160p' .agents/skills/gitbucket-theme-development/SKILL.md
sed -n '1,160p' .agents/skills/gitbucket-theme-validation/SKILL.md
```

Links to the [infra repository](../gitbucket-infra/README.md) and its [P0/plugin findings](../gitbucket-infra/docs/p0-findings.md) are relative to the neighboring checkout.

## Known limits

- P1 is a light theme. Dark mode, broad layout changes, plugin-JAR packaging and business plugins are intentionally not implemented.
- The theme is CSS-only, so it cannot add native-dialog semantics, focus traps or missing keyboard behavior to GitBucket's existing JavaScript widgets. Existing controls and behavior are preserved rather than replaced.
- GitBucket's UI strings remain English and its original server-rendered markup remains the source of truth.
- On phones, wide diff/source/file tables scroll inside their own content region. This is deliberate; the page itself should not scroll horizontally.
- Validation ran in Chromium with Playwright 1.66.1. Firefox, WebKit, a screen-reader pass and a full WCAG audit were not executed.
- The repository license was initialized as MIT before this work and is kept as-is. New third-party font assets are documented under their own OFL-1.1 licenses; the upstream GitBucket runtime is a separate, unmodified dependency.
