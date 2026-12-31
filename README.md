# GitBucket themes

GitBucket 4.48.0 uses **Primer** by default. A direct link to a repository, diff or [Baum.ili](http://localhost:8080/mira/interlis-viewer-demo/blob/main/Baum.ili#diagram) follows the browser's light or dark preference. Changing that preference updates the open page with CSS alone. Neutral (Modern) is the alternative light theme.

[Snippets](http://localhost:8080/gist) use compact previews, file-specific line links and collapsible revision diffs. In the [editor](http://localhost:8080/gist/_new), the filename selects the Ace language. The visibility button submits the original Gist form with its current selection. New snippets default to Public unless the server selects another option.

Press `/` outside an editor or tap the mobile magnifier to [find a repository](http://localhost:8080/search). Enter searches repository names. On repository pages, choose **Search in …** to search inside that repository instead. Code, Issues, Pull requests and Wiki links keep the query. In [code results](http://localhost:8080/mira/sql-katas/search?type=code&q=select), click a line number to open the source at that line. The [file finder](http://localhost:8080/mira/sql-katas/find/main) retains GitBucket's arrow keys, Enter and Escape.

When [creating a repository](http://localhost:8080/new), choose **Empty commit** to add the first file in GitBucket’s browser editor. **Empty repository** has no commit and opens Quick setup for the first Git push. The copy buttons use the selected clone protocol. The commands assume an unused remote name `origin`. For an existing repository the current commit is pushed to the server's suggested branch without renaming the local branch. If branch names differ, repeat the explicit push command for later updates.

The [file editor](http://localhost:8080/mira/sql-katas/new/main) shares Ace typography and automatic syntax colours with snippets. Choose **Primer (system)** under the gear to clear an explicit Ace theme. On small screens the gear also contains indentation and wrapping. Preview renders Markdown or shows GitBucket’s diff. **Commit changes…** opens the original branch choices with a suggested message. Escape keeps the draft.

[Upload files](http://localhost:8080/mira/sql-katas/upload/main) by dropping files or activating **Choose your files**. GitBucket transfers files to temporary storage before the commit. Each row shows progress, an error or a check mark. Remove failed files before committing. The limit comes from the running instance. **Remove all** clears the selection and cancels active transfers. Uploads and edits use the same commit dialog.

The [repository tree](http://localhost:8080/datenwerkstatt/civic-data) groups writable actions under **Add file**. **Code** holds the available clone and download options. In subdirectories the ZIP link keeps GitBucket’s path filter. Press `t` to find a file, or use the list icon on a rendered README to jump to a heading. The latest subject comes from a matching commit link in the file table or, when missing, the same GitBucket instance’s commit API.

Open the branch selector in the tree, file viewer, blame or commit history to filter GitBucket’s branch and tag links. Use Up and Down to focus results, Enter to follow a link, and Escape to return to the trigger. Focus either tab and press Left or Right to change lists. Only the explicit creation button submits GitBucket’s existing branch form. The first open asks the local repository API for the default branch. The badge is omitted if unavailable.

## Build

Keep the P3 checkouts side by side. From the theme checkout run the following for a fresh instance. Existing P2 installations should first follow the [migration and backup instructions](../gitbucket-infra/README.md#migrate-from-p2).

```sh
cd ../gitbucket-infra
docker compose up -d --build --wait gitbucket
./scripts/seed.sh
./scripts/smoke-test.sh
```

Open [GitBucket](http://localhost:8080/). The [Dockerfile](../gitbucket-infra/Dockerfile) selects one theme directory and packages its static assets in the extracted web application. To ship Neutral, change the source of the theme COPY from `/primer/` to `/modern/` and rebuild. There is no runtime selector. No host npm installation or plugin is required for styling.

| Build source | Contents |
| --- | --- |
| [primer](src/theme/primer/) | [theme.css](src/theme/primer/theme.css), component rules, generated Primer tokens, Octicons, licenses and the source links plugin |
| [modern](src/theme/modern/) | [theme.css](src/theme/modern/theme.css), local fonts and licenses |

Each folder is independent and uses relative URLs. GitBucket serves the selected entry at `/assets/theme/theme.css`. The fixed Java system property takes priority over native admin CSS. See the [infra README](../gitbucket-infra/README.md) before editing saved settings.

## Source files

Primer uses 12 px monospace text and 20 px line height in regular files, INTERLIS source, Unified and Split diffs and Blame. When a coarse pointer is available, line height increases to 24 px, including on touch laptops. Unified keeps two sticky 48 px number columns. Split uses 44 px per side and wraps long lines.

On the [SQL fixture](http://localhost:8080/mira/sql-katas/blob/main/queries/running_totals.sql#L3-L5) click a line number or focus it and press Enter. Shift-click another line to select a range in either direction. Copy link uses GitBucket’s own commit URL and preserves the selected range, as does the native `y` shortcut. Without clipboard access the button displays the URL for manual copying.

The [Primer source links hook](src/theme/primer/source-links/) is built into the P3 image. It augments Prettify files after line numbering is ready. Search results, rendered Markdown and the INTERLIS viewer retain their own controls. The shared [source styles](src/theme/primer/components/source.css) keep line numbers visible when scrolling horizontally. The CSS-only P2 lab does not load this hook.

In [Blame](http://localhost:8080/datenwerkstatt/civic-data/blame/main/README.md), the hook reads GitBucket's commit boundaries once and passes the line counts to CSS. A single-line range reserves 36 px for its two caption lines. At widths up to 767 px each caption sits above its code and remains visible while scrolling horizontally. Commit hashes, previous revisions and age indicators come from GitBucket.

## Commit history

The P3 Primer plugin loads [history.js](src/theme/primer/source-links/history.js) on [repository](http://localhost:8080/datenwerkstatt/civic-data/commits/main), [file](http://localhost:8080/datenwerkstatt/civic-data/commits/main/README.md) and [pull request](http://localhost:8080/datenwerkstatt/civic-data/pull/3/commits) history pages. It uses the existing day groups and links in the GitBucket 4.48 table. Without the script or when the expected table structure is missing, GitBucket keeps its original view. Only the Commits tab loads the history script within a pull request. It keeps the existing diff links, commit order, authors and check summaries. On narrow screens the three tabs scroll horizontally when needed.

Open the diff via the title or abbreviated SHA. The copy button copies the full SHA with a manual fallback. The code icon opens the tree at that revision. Expand a longer description with the ellipsis button. The [timeline styles](src/theme/primer/components/history.css) move actions below the message and hide the timeline rail up to 767 px. Rebuild with the matching sibling Dockerfile that includes all script resources in the plugin.

## Issue and pull request lists

[Issues](http://localhost:8080/datenwerkstatt/civic-data/issues) and [Pull requests](http://localhost:8080/datenwerkstatt/civic-data/pulls) share [issue-list.js](src/theme/primer/source-links/issue-list.js) and [issue-list.css](src/theme/primer/components/issue-list.css). GitBucket's search form, filter menus and bulk actions stay in place. The dashboard uses the original table. On empty filtered lists, **Clear filters** returns to the selected Open or Closed tab.

Below 750 px of list width, use the ellipsis to reveal the filters. At 460 px or less, labels wrap on their own line below the title. Entries without labels leave no gap. Both thresholds use the space available after the sidebar.

Open issues use the green issue icon and closed issues use the purple check. Neither requires an API request. GitBucket 4.48 omits the merge outcome from the list markup. A nonempty Closed pull request list makes one read-only request to the local pull request API, using the active tab filters and page. Matching PR numbers get a purple merge or a red closed icon. A neutral closed icon means that the outcome could not be confirmed, for example if the API returned a different page. Open and empty lists require no extra request.

## Creating issues

The [release form](src/theme/primer/source-links/release-form.js) keeps the selected tag fixed and uses GitBucket's original changelog, Markdown preview, validation and upload handlers. The release assets area is separate from Markdown attachments. Existing downloads use the release detail route and the stored file ID. A new upload stays marked Pending until the release is saved. Cancel returns to the list when creating and to the release when editing. The [shared editor](src/theme/primer/source-links/editor.js) preserves the Write panel height in Preview on release, issue and pull request forms.

[Group forms](src/theme/primer/source-links/group-form.js) use the shared account settings navigation, uploader and webhook editor. Creation previews the profile URL and initial. The role selectors update the native radio labels and hidden membership field, including users added with Typeahead. At least one manager must remain. The original group deletion link retains GitBucket's confirmation.

[User profiles](src/theme/primer/source-links/profile.js) share dashboard navigation, repository search and activity grouping. The profile column moves above the tabs on phones. Counts and type filters reflect the repositories rendered for the viewer. The edit link comes from GitBucket. Group profiles use a horizontal header above Repositories, Members and Snippets. Search matches member names and combines with the role selector when the group has both roles. Multiple repositories can be sorted by name or by most recent update. If timestamps are missing, the default option restores the original order. Filtering and sorting operate on the rendered rows.

Snippet previews request one same-origin detail page per visible entry. Only the first code block is displayed, up to six lines or 2400 characters, with local Prettify highlighting. Files without a code block or with an unavailable preview retain their original link and metadata.

[Dashboard](src/theme/primer/source-links/dashboard.js) uses only the server-rendered tabs, repositories, creation link and events. The public feed gets the same local activity filter. Consecutive entries with a recognised matching action, actor and repository can be expanded to reveal the original rows. GitBucket 4.48 supplies English messages instead of typed events. Unknown actions stay visible under All activity. Search operates on the loaded repositories and combines with the native owner filter.

Dashboard issues and pull requests reuse the repository list layout. GitBucket supplies no cross-repository merge flag here, so closed pulls retain a neutral status. The image uses UTC for the dashboard timestamps. On small screens More exposes the remaining dashboard destinations.

[Site administration](src/theme/primer/source-links/admin.js) shares the account navigation, groups system options inside the existing tabs and keeps the stock user and group forms. Search filters the loaded accounts locally. The bundled source-links plugin cannot be uninstalled from the read-only image. The INTERLIS settings link appears only if installed.

In Data export / import, search narrows the visible tables. Select all and Clear selection apply to the entire list and the count includes hidden selections. The database viewer keeps GitBucket's own SQL mode, query execution and Auto Run Query setting. It uses Ace's GitHub and Tomorrow Night palettes as the system appearance changes. On phones, open Tables to browse the schema.

[Personal settings](src/theme/primer/source-links/account-settings.js) group profile, notifications, syntax highlighting, access, webhooks and account removal. On phones a disclosure replaces the sidebar. The profile keeps GitBucket's avatar uploader and a single save action. SSH keys appear when enabled on the server. Personal and repository webhooks share [the same enhancement](src/theme/primer/source-links/settings-hooks.js).

[Syntax highlighting](src/theme/primer/source-links/syntax.js) follows the system with the default GitHub v2 palette. Other choices reuse the selected local Prettify colours for the preview, standard file view and Blame. The surrounding interface, diffs and INTERLIS viewer keep their own colours.

[Repository settings](src/theme/primer/source-links/settings.js) group the existing settings links in a sidebar that collapses below 768 px. The Issues and Wiki access selectors drive the original radio groups and external URL controls. GitBucket handles every submission, including branch protection and custom field edits. The Webhooks list shows configured events without implying delivery health. The maintenance action and Danger Zone retain their original confirmation handlers.

[Wiki pages](src/theme/primer/source-links/wiki.js) use a collapsible index, Markdown heading links and copy controls. The editor retains GitBucket’s Ace settings and server preview. Without a saved theme it follows the system colour scheme. GitBucket enables attachments on edit routes. Select two revisions to compare them.

[Milestone forms](src/theme/primer/source-links/milestone-form.js) share a responsive layout for new and existing milestones. They keep GitBucket's calendar and validation, check dates strictly in YYYY-MM-DD format and use the repository preview endpoint with milestone Markdown options. Cancel returns to the milestone list. The browser can warn about unsaved edits, including when closing or reopening a milestone.

The [milestone overview](http://localhost:8080/datenwerkstatt/civic-data/issues/milestones) shares its progress bar and action menu with the single milestone view. [milestones.js](src/theme/primer/source-links/milestones.js) keeps the existing Markdown, permissions and issue filters. Sort uses the milestones in the current state. Undated entries come last in either date order. GitBucket supplies closure times instead of due dates for closed entries, so only progress sorting is offered there. Counts link to the milestone's open and closed issues and pull requests.

The [priority overview](http://localhost:8080/datenwerkstatt/civic-data/issues/priorities) preserves repository rank. Drag a grip or focus it and press ↑ or ↓ to move one position. The star toggles the default. [labels.js](src/theme/primer/source-links/labels.js) shares the inline colour editor and issue count links with labels. Priority pills use the saved colour for the dot and derive their tint in CSS across issue and pull request lists, sidebars and menus.

The [labels overview](http://localhost:8080/datenwerkstatt/civic-data/issues/labels) searches and sorts repository labels locally by name or open issue count. [labels.js](src/theme/primer/source-links/labels.js) enhances GitBucket's inline forms with a preview, random colour and a six-digit hex field. It keeps the existing issue links, colour picker, permission checks, AJAX requests and deletion confirmation. Issue and pull request lists, sidebars and matching discussion events share the same badge styling and contrast calculation. Filter swatches remain separate. The bug badge uses white type and displays the stock red as #df2424 for contrast while retaining the stored #fc2929 in the colour picker.

The [release overview](http://localhost:8080/datenwerkstatt/civic-data/releases) filters names and tags on the current page. [releases.js](src/theme/primer/source-links/releases.js) reuses the server-rendered Markdown, archive links and permission-dependent controls. Tags without a release have compact rows. Only a matching tag from the repository's `releases/latest` API gets the Latest badge and an expanded Assets list. If the endpoint is unavailable the downloads can still be expanded manually. A single release always opens with its downloads visible.

The [branch overview](http://localhost:8080/datenwerkstatt/civic-data/branches) filters loaded branch names locally. It puts the default branch first and links Behind and Ahead counts to the comparison. Registered authors use lazy-loaded local avatars. The table switches to stacked rows below 992 px. GitBucket keeps control of protected branches, CI indicators, delete permissions and confirmations. When the table shows open pull requests, [branches.js](src/theme/primer/source-links/branches.js) consults the same-origin pull request list for draft flags. If the API is unavailable, GitBucket's original Open status remains.

The [pull request comparison](http://localhost:8080/datenwerkstatt/civic-data/compare/main...feature/parcel-metrics) shows the base and head branches with GitBucket's merge check. **Compare across forks** reveals the repository selectors. They stay visible when the repositories differ. Signed-in contributors can switch between a regular request and a draft in the editor. On mobile the submit action follows the metadata. The comparison reuses the daily commit timeline and Files changed controls. GitBucket supplies dates at day precision here.

The [new issue form](http://localhost:8080/datenwerkstatt/civic-data/issues/new) shares the discussion editor and sidebar styling. On screens narrower than 992 px the metadata follows the description and **Create issue** comes last. The desktop grid places the same submit control below the editor. The form keeps GitBucket's fields, custom validation, Markdown preview and upload handlers. Preview reserves the height of the editor including the toolbar and upload hint, and expands for longer content.

## Issue details and pull request conversations

The [open issue](http://localhost:8080/datenwerkstatt/civic-data/issues/1), [closed issue](http://localhost:8080/datenwerkstatt/civic-data/issues/2) and [Conversation tab](http://localhost:8080/datenwerkstatt/civic-data/pull/3) share [conversation styles](src/theme/primer/components/conversation.css). GitBucket keeps its own forms and permissions. Avatars move inside comment headers on narrow screens.

On issues, [conversation.js](src/theme/primer/source-links/conversation.js) groups existing cards and events into a timeline and reads the current priority colour from the sidebar. On both page types it matches label events to the current sidebar by exact name. Historical labels without a match keep their original text. Only pull requests use the merge guide and its duplicate summary check.

## Files Changed

On the [PR diff](http://localhost:8080/datenwerkstatt/civic-data/pull/3/files), expand the file count to jump to a file. The copy button uses the full path even when the mobile header truncates it. The three-dot menu keeps GitBucket's whitespace and note settings local to the file. The file link opens that revision. Press Escape to close the menu.

[files.js](src/theme/primer/source-links/files.js) reads GitBucket's rendered line counts and refreshes them after a redraw. A total is shown only when every listed file has a numeric diff. Section markers describe the contiguous old and new line ranges actually displayed. Mobile Unified wraps code at up to 767 px. Split scrolls inside each card. The [file styles](src/theme/primer/components/files.css) reuse the Conversation editor and its locally bundled toolbar icons.

## INTERLIS viewer

The [viewer plugin](../gitbucket-interlis-plugin/README.md) supplies the responsive controls, localised labels and catalogue markup. Install the matching JAR on the target instance when updating those features. The Primer image supplies the [scoped component rules](src/theme/primer/components/plugins.css) and local SVG masks. The tree highlights the inspected element and identifies the current diagram scope with a focus icon. Link targets inside the inspector retain their link colour.

## Validation

For browser tests install Node 22, run `npm ci`, `npm run test:install` and optionally `npx playwright install webkit`. Use a seeded local instance with the [INTERLIS viewer and model fixtures](docs/PRIMER.md#viewer-in-der-lokalen-demo).

```sh
npm run primer:check
npm run test:image
npm run test:image -- --browser=webkit
```

`GITBUCKET_URL` defaults to http://localhost:8080. Use `EXPECT_THEME=modern npm run test:image` for a Neutral build. These settings only tell the tests what to expect. The admin write test requires a disposable demo and explicit `DISPOSABLE_GITBUCKET=yes`. It saves old, custom and empty CSS values in the local configuration file. Avoid running it against persistent user data.

## Development lab

The [P2 comparison lab and viewer guide](docs/PRIMER.md) covers live edits and comparison screenshots. It uses a separate Compose project. Files in `src/theme/` outside the two build directories exist for development only. The relative symlinks `modern.css` and `fonts` keep the older lab URLs and offline guide working. Use a checkout with symlink support for that workflow.

Only run `npm run test:theme`, `node tests/toggle-theme.mjs` and `node tests/p0-live-css.mjs` against a disposable lab. They write settings or screenshots. P3 results are in [the validation record](docs/verification.md).

## Design system

- [Shared standard in German](docs/DESIGN_SYSTEM.md) · [GitBucket and plugin guidelines](docs/DESIGN_SYSTEM_GITBUCKET.md)
- [Offline component guide](docs/design-system.html) — download the file and open it locally. The fonts, examples and licence texts are embedded.

Run `node scripts/design-system.mjs` after editing the theme or [guide template](scripts/design-system.template.html). Check the generated Markdown tables and HTML with `node scripts/design-system.mjs --check`. Run `npx playwright test tests/design-system.spec.ts` for offline browser checks. These steps are only for documentation.

## Neutral theme anatomy

### Tokens

All theme values are CSS custom properties on `:root`, with the `--gbm-` prefix. The complete list, including syntax and diff tokens, is at the top of `src/theme/modern/theme.css` and explained in [docs/design.md](docs/design.md).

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

- UI: locally bundled **Inter Variable 4.1** (`src/theme/modern/fonts/InterVariable.woff2`, with italic), OFL-1.1.
- Code: locally bundled **OpenMono Regular and Bold**, OFL-1.1.
- Fonts are declared with relative `@font-face` URLs so they resolve under `/assets/theme/fonts/` in the image.
- There are no remote font, CDN, icon or JavaScript requests. GitBucket's existing local icons remain in use.

See [docs/FONT_PROVENANCE.md](docs/FONT_PROVENANCE.md) for checksums, source URLs and license files.

### Covered GitBucket surfaces

The stylesheet targets the DOM of GitBucket 4.48.0, not a mockup: the AdminLTE/Bootstrap header and sidebar, dashboard tabs and activity feed, repository file list and README, syntax-highlighted source view, commits, issue/PR lists and detail pages, comment panels, markdown, code diffs, repository settings, administration forms, buttons, dropdowns, tabs, badges, alerts, facebox dialogs and the Bootstrap modal/tooltip primitives. Mobile and tablet rules exist for the main shell and the high-density views.

Functional markup and JavaScript are untouched. The theme only changes presentation. When GitBucket changes its DOM, selectors must be re-checked against a running 4.48.0 instance.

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
