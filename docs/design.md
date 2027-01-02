# Design notes

For P2 see [Primer](PRIMER.md) and the [review record](PRIMER_REVIEW.md). This document covers Neutral.

See the normative [shared standard](DESIGN_SYSTEM.md), [GitBucket and plugin guide](DESIGN_SYSTEM_GITBUCKET.md) and [offline examples](design-system.html).

## Reference and scope

This theme applies the **Datenwerkstatt neutral design system, version 1.4** (standard theme `neutral-blue`) to GitBucket 4.48.0. The reference specifies a quiet working surface for data work: white working areas, neutral functional surfaces, a restrained slate-blue action colour, accessible status roles, a 4 px grid, visible keyboard focus and minimal decoration.

The UI uses **Inter Variable** and code uses **OpenMono**. Both fonts are bundled locally and documented in [FONT_PROVENANCE.md](FONT_PROVENANCE.md).

GitBucket's existing AdminLTE 2.4.2 / Bootstrap 3.4.1 structure stays in place. This is a skin, not a replacement for GitBucket's server-rendered pages, JavaScript or permissions. There are no external fonts, CSS, JavaScript, icons or image requests.

## Tokens

The single source of truth is the `:root` block in [`src/theme/modern.css`](../src/theme/modern.css). Components consume semantic tokens rather than raw colour literals.

### Typography

| Token | Value / role |
| --- | --- |
| `--gbm-font-ui` | `"Inter Variable"`, system UI fallback, sans-serif |
| `--gbm-font-code` | `"OpenMono"`, system monospace fallback |
| `--gbm-weight-regular` / `medium` / `semibold` / `strong` / `brand` | 400 / 500 / 600 / 700 / 800 |
| `--gbm-space-1` … `--gbm-space-16` | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px |

Inter Variable is served as WOFF2 with `font-display: swap` and a normal/italic range of 100–900. Body copy is 16 px on a 16 px root with 1.5 line height. Form labels, navigation and table headers are 14 px; labels use medium weight and a unitless 1.42857143 line height. Headings use 600 with restrained letter-spacing. Code and diffs use OpenMono at 13 px in their main editing/reading surfaces; metadata uses 12–13 px.

### Colour roles

| Token | Value | Role |
| --- | --- | --- |
| `--gbm-surface` | `#ffffff` | Working surfaces, inputs, panels |
| `--gbm-surface-subtle` | `#f3f5f7` | Toolbars, table headers, code gutter, page wash |
| `--gbm-surface-neutral` | `#eef1f4` | Neutral badges and quiet fills |
| `--gbm-text` | `#25313c` | Main text |
| `--gbm-text-secondary` | `#5b6673` | Metadata, help text and placeholder text on tinted controls |
| `--gbm-placeholder` | `#687481` | Placeholder text on white fields |
| `--gbm-border-subtle` | `#d9dfe5` | Dividers |
| `--gbm-border-control` | `#7c8793` | Recognisable control outline |
| `--gbm-action-bg` / `--gbm-action-bg-hover` / `--gbm-action-bg-pressed` | `#2b5c8a` / `#234e75` / `#1d4162` | Primary action |
| `--gbm-action-fg` | `#ffffff` | Text on primary action |
| `--gbm-link` / `--gbm-link-hover` | `#2b5c8a` / `#234e75` | Links |
| `--gbm-selection-bg` / `--gbm-selection-fg` / `--gbm-selection-border` | `#eaf1f8` / `#2b5c8a` / `#2b5c8a` | Selected navigation and active filters |
| `--gbm-focus-ring` | `#0b5fff` | Keyboard focus ring |
| `--gbm-header-bg` / `--gbm-header-bg-hover` / `--gbm-header-bg-pressed` | `#f3f5f7` / `#e7ebef` / `#d9dfe5` | Full-width header background and its interactive states |
| `--gbm-header-fg` | `#25313c` | Navigation, icons and carets on the header |
| `--gbm-header-border` | `#d9dfe5` | Header bottom separator |
| `--gbm-header-focus-ring` | `#0b5fff` | Focus ring on the light grey header |
| `--gbm-header-input-bg` / `--gbm-header-input-fg` / `--gbm-header-input-placeholder` | `#ffffff` / `#25313c` / `#687481` | Repository search field in the header |
| `--gbm-header-input-border-focus` | `#2b5c8a` | Search field focus border |
| `--gbm-info-fg` / `bg` | `#245c83` / `#ecf3f9` | Information |
| `--gbm-success-fg` / `bg` | `#276749` / `#ebf5ef` | Success / open status |
| `--gbm-warning-fg` / `bg` | `#8a5700` / `#fff4db` | Warning |
| `--gbm-error-fg` / `bg` | `#b42318` / `#fef3f2` | Error |
| `--gbm-danger-bg` / hover / pressed | `#b42318` / `#912018` / `#751a14` | Destructive confirmation |
| `--gbm-disabled-bg` / `--gbm-disabled-text` | `#eceff2` / `#626d79` | Disabled controls (explicit colours, not opacity) |

Info, success, warning and error are separate roles. `--gbm-danger-*` is reserved for destructive actions. Status is never conveyed only by colour: status labels retain words, issue state has "Open"/"Closed" text, and added/deleted diff lines carry both a background and a solid inset line at the start of the code cell.

### Geometry and elevation

| Token | Value |
| --- | --- |
| `--gbm-radius-control` | 4 px for controls, menus, dialogs, panes |
| `--gbm-border-width` | 1 px |
| `--gbm-selection-width` | 2 px collapsed sidebar and tab markers |
| `--gbm-control-min-height` | 36 px |
| `--gbm-control-compact-min-height` | 32 px |
| `--gbm-touch-target-min-size` | 44 px for coarse pointers |
| `--gbm-focus-width` | 3 px |
| `--gbm-focus-offset` | 2 px |
| `--gbm-header-height` | 56 px |
| `--gbm-sidebar-width` | 232 px |
| `--gbm-shadow-floating` | Two-layer soft shadow, only for floating menus, tooltips, dialogs/facebox |
| `--gbm-shadow-none` | `none` for ordinary panels |

Cards do not receive shadows. The sidebar, header, panels, tables, file lists and comment panels are separated by borders and spacing. The sign-in card uses a border only.

### Syntax and diff roles

Source files, highlighted Markdown blocks and diffs use the INTERLIS syntax palette via `--gbm-code-*` tokens. Prettify keywords (`.kwd`) use OpenMono Bold (700) in blue `#005cb8`, types use green `#007342`, and strings and numbers use dark orange `#a34200`. Comments and punctuation stay grey (`#5b6673`).

Diff roles are `--gbm-diff-add-bg`, `--gbm-diff-add-line`, `--gbm-diff-del-bg`, `--gbm-diff-del-line` and `--gbm-diff-context-bg`. Added code additionally gets an inset green line, deleted code an inset red line; old/new line numbers remain available. Diffs scroll inside their own `.diffText` container rather than widening the page.

## Shell and layout

- The 56 px light grey header has a 1 px separator. The GitBucket mark and wordmark use the text colour (`#25313c`). The wordmark uses Inter at weight 800. A CSS mask uses the local GitBucket SVG for both logo sizes. Navigation links, icons and carets use dark text on light grey with neutral hover and pressed states.
- The header search field has a white background, dark text and the standard placeholder colour. It uses the same focus outline as the clone field. Floating dropdowns remain white surfaces with dark text.
- The sidebar is a white column (232 px, a small adaptation from GitBucket's 230 px baseline to keep the existing AdminLTE geometry) with a 1 px separator. Links are 14 px medium-weight, have 40 px rows and 4 px corners.
- The active sidebar link keeps its light blue fill. A separate rounded bar in the selected text colour (`#2b5c8a`) spans 75% of its height with a 4 px gap. The collapsed sidebar uses a 2 px bar and gap. Horizontal tabs and filters use a light blue fill and blue text with a 2 px bottom accent on tabs and left-aligned filter pills.
- The standard page uses a white working surface with 24 px vertical / 28 px horizontal content padding. At widths below 768 px the menu toggle, logo and account actions share a single 56 px header, the sidebar becomes an off-canvas panel and the content padding becomes 16 px. The mobile menu slides in over the page; the desktop sidebar-collapse behaviour is retained.
- The default focus ring is `3px solid var(--gbm-focus-ring)` (`#0b5fff`) with a 2 px offset. A more specific rule for header and sidebar links keeps the ring outside these navigation containers. Focused form controls, including the header search and clone URL, use a continuous 3 px action-blue outline. The negative offset overlaps the existing border so the field keeps its dimensions on click and keyboard focus.
- Links inside running prose (Markdown, discussion text, readme paragraphs) are always underlined; navigation and button-shaped links are not. No visited colour is introduced.

## Component mapping

| GitBucket / Bootstrap element | Theme treatment |
| --- | --- |
| `.btn`, `.btn-default` | 36 px secondary buttons with a visible control border; white surface, neutral hover, explicit disabled roles |
| `.btn-success`, `.btn-primary` | Primary action: slate-blue fill (not green), white text, darker hover/pressed states |
| `.btn-danger` | Filled destructive confirmation; destructive meaning is also in the text |
| `.btn-sm` | 32 px compact buttons for dense toolbars |
| `.nav-tabs` | A neutral divider runs under the tab strip. Active tabs have a light blue fill and a 2 px blue underline. The keyboard focus ring remains independent. |
| `.nav-pills` / issue filters | Rounded 4 px filter links; the active filter uses the same fill, underline and 14 px medium text as tabs |
| `.label-*`, `.badge` | Small 4 px status labels; AdminLTE status colours are replaced by light semantic pairs with dark-enough foreground contrast. Issue label colours keep GitBucket's inline contrast-aware colours. |
| `.form-control` | 36 px control, 1 px control outline, 4 px radius, white surface, explicit focus/readonly/disabled/error states |
| `.panel`, `.box-header`, `.box-content-bottom` | White surfaces with 1 px borders; subtle headers; no card shadows |
| Files page | The commit row and files share a 1 px frame with 4 px corners. The README header uses white and matches the 13 px author metadata. README and file viewer headers draw a single 1 px divider above the body. The clone field and copy button share the control border colour. |
| `.alert-*` | Full notice surface using the corresponding light status pair; text/alias links remain readable; no decorative side stripe |
| `.dropdown-menu` | Floating white menu, 1 px border, 4 px radius, one soft shadow. Rows are at least 36 px high or 44 px with a coarse pointer. Filter inputs reserve 4 px on either side inside the menu. |
| `#facebox` / Bootstrap modal | 4 px corners, 24 px internal spacing, floating shadow, clear close control |
| `.markdown-body` | Readable 16 px prose, 1.5 rem page-like h1 inside README, section borders, code blocks, table borders and underlined prose links |
| `.box-header` / source file viewer | Box header plus code pane; OpenMono, 13 px, line-number gutter, horizontal internal scroll at small widths |
| `.issue-comment-box` | Bordered panel with subtle header, 16–18 px body padding, readable metadata |
| `.diff-outside` / `table.diff` | File header, diff stat, light add/delete rows, syntax tokens, no hover yellow flash; internal horizontal scroll; 1024/390 layouts keep controls visible |
| Admin forms (`/admin/system`, repo settings) | Existing Bootstrap form-horizontal grids remain; labels, controls, hints, tabs, dividers and primary save button use the shared theme |

### GitBucket-specific adaptations

- **`.btn-success` is the primary action in GitBucket templates.** It is mapped to the design system's action role rather than to a green fill. `.label-success` stays a status success role.
- **AdminLTE uses `!important` for status colours and sidebar count badges.** The theme re-asserts its light status pairs and neutral count badges with scoped `!important` declarations. Other `!important` uses are limited to overriding GitBucket's inline 24 px toolbar height, inline header icon colours and a few layout values that would otherwise clip the theme; they are commented in the stylesheet where they occur.
- **The Markdown page heading** is 24 px with a restrained bottom divider. Section headings use 18 px. This keeps README pages readable without turning every block into a card.
- **Selected tabs** keep the selection fill when the keyboard ring appears around the focused link.
- **Responsive tables:** at 390 px the repository file table and diff table scroll inside their own boxes; the page itself does not widen. Diff file headers become a wrapping flex row so "Ignore Space", "Show notes" and "View" remain reachable. Mobile issue/PR search clears the floated tabs and uses a full-width input group.

## Accessibility notes

- Text, control and state contrast targets follow WCAG 2.2 AA. The tokens match the reference palette; the reference appendix's computed pairs are the baseline. The Playwright suite additionally recomputes contrast for the core token pairs it uses (see [verification.md](verification.md)).
- Links and buttons use a 3 px blue keyboard ring, including in the header. Standard form fields use a 3 px action-blue outline. The suite checks navigation text in its default, hover and pressed states, plus branding, focus, search text and placeholder contrast.
- Inputs keep labels and native semantics. Required fields are not marked with asterisks; no required field is hidden. Error text is also a text message, not only a red border.
- Contrast and status are backed by labels or shape: "Open"/"Closed", plus/minus diff region cues, input borders and focus contours.
- Touch/coarse-pointer rules raise button, input, navigation and menu rows to at least 44 px.
- No claim of full WCAG conformance is made. A full manual audit, screen-reader check and cross-browser pass remain open.

## Deliberate omissions (out of scope)

No Dark Mode, no new navigation hierarchy, no JavaScript-driven layout, no custom frontend framework or build step, no external icon set, no plugin JAR and no business plugin UI. Those belong to later phases; the tokens are ready to be reused by them.

## Repository typography and alignment

The file tree uses 14 px Inter with 1.5 line height and 8 px vertical padding. With collapsed borders this gives a 38 px row at default zoom. GitBucket absolutely positions clipped text, so the theme centres each line within its cell while preserving the upstream ellipsis. Timestamps use secondary text. Compact buttons use 14 px. List titles use 15 px semibold, metadata 13 px and reading text 16 px.

The signed-in toolbar gives the clone field less space on narrow desktop layouts to keep file actions on one line. The copy action still uses the full URL.

## Toolbar spacing and responsive layout

Use 8 px gaps between independent actions, 12 px between form choices and 16 px between repository sections. The filter header uses the subtle surface. Empty issue and pull request results use the regular surface. GitBucket still controls the bulk-edit toggle.

At 991 px and below, the issue filters form a three-column grid, dropping to two columns below 390 px. Menus align towards the inside of the viewport. Tablet headers let the search field shrink before the account menu wraps. On phones, repository actions follow the name on a separate line. The file toolbar keeps the clone field available, trading some vertical space for access to the same actions. On coarse pointers the clone field matches its 44 px copy button.

Below 768 px, issue search and the create action share a row when space allows. The mobile toolbar uses 4 px row gaps and 8 px section spacing. Coarse-pointer buttons retain their 44 px minimum height.

On phones, the clone field shares a row with the branch selector and file actions when they fit. Narrow fields scroll internally and retain the full copy value. Below 360 px or with a long branch name the toolbar can wrap. The branch menu spans the toolbar so it can open from either edge without clipping.


## Activity and list typography

The page, section, list title, list body and metadata size tokens resolve to 24, 18, 15, 14 and 13 px at the default root size. README and comment prose remain at 16 px. Feed activities use 14/20 and timestamps 13/18 with a 4 px gap and 12 px vertical padding. Repository descriptions have 2 px separation from adjacent lines. Issue and commit metadata have a 4 px top margin.

On narrow screens, short activity links move as a unit. Long references can still wrap. The dashboard tabs have less horizontal padding, and commit actions sit above the message on phones.

At 768 px and above, the collapsed sidebar centres the mini logo, selection and repository icons on the 25 px axis. Narrow Octicons 4 glyphs have optical offsets within their boxes. Counts use 9 px tabular figures with 2 px insets from the top and right edges of the link. They grow left and keep the same position on hover.

### Management lists

Labels and priorities use the feed scale (14/20 for primary information, 13/18 for counts). Only their display rows use wrapping flex layout. The label or description takes spare space so counts and actions can stay together. Mobile priority descriptions take a full line. Milestone titles use 15 px semibold, with 14 px descriptions and 13 px progress and date text. Branch names and Wiki page links use 14 px, their metadata 13 px. Reading text and compact editor fields keep their existing sizes.

GitBucket 4.48.0 marks its empty issue-table cells with an inline grey background. Match that marker for empty-state padding, since a table with a single item can also lack an issue title.

### Commit and diff typography

The commit summary uses a 15 px semibold title and 13 px metadata. The file controls and toolbar use 14 px labels with 32 px buttons. Centre the controls in each file header independently of the adjacent code. Match the line height of the changed-files link to the toolbar because GitBucket emits the preceding word as bare text.

OpenMono Regular and Bold serve source, hashes, line numbers and diffs locally. Source and diff text share a 13/20 scale. Override the diff library's cell-level Courier rule. Split mode uses two equal columns with wrapping and a 40 rem minimum table width. This avoids unbounded intrinsic sizing of two 50% cells plus gutters. Narrow screens scroll inside the file.

Repository and diff toolbars use the same 8 px gap between separate actions. Adjacent grouped buttons overlap their borders by 1 px to draw a single divider.

### Shared actions and button groups

Use the same 8 px horizontal gap for independent actions in issues, pull requests, the Wiki, form footers, file actions and administration. Keep related controls such as Raw, Blame and History joined with a single 1 px divider. Markdown tools form two joined groups separated by 8 px. The repository's create and upload icons are independent actions even though the template puts them in a Bootstrap button group. On phones the clone field gives up a little width to preserve the two-row layout at 390 px. The vertical gap between these rows stays 4 px.

Commit summaries use collapsed table borders with a borderless title cell. Diff panels own their outer border. The visible body supplies the separator, and the nested code table has no frame.

### Editor and Markdown edges

The file editor's table supplies the separator below its toolbar. When Bootstrap collapses the file or Wiki toolbar on a narrow screen, the empty bar has no border. The scrollable Markdown block supplies the rounded frame. Cells draw only internal separators.


### Corner radii

Use the 4 px control token on free outer corners of framed lists, tables, file headers and bodies, controls, priority links and Wiki placeholders. For attached sections, round only the exposed ends. Mini avatars keep their stock 2 px radius, radio buttons and circular indicators remain round. Tables use separate borders with zero spacing and a single separator per join. Avoid clipping overflow on action tables so dropdowns and keyboard focus can extend past the frame.

### Inline code and table rows

Inline code uses OpenMono on a subtle fill without a border. The surrounding preformatted block keeps its own frame. Markdown and Bootstrap tables use a uniform body background without alternating stripes. Headers, hover feedback and semantic diff colours remain distinct.

### Neutral borders

Use one 1 px subtle border (#D9DFE5) for framed content and separators. Controls and attached calendar addons use a 1 px solid control border (#7C8793). Wiki placeholders, avatar targets and file drop areas use the dashed version. The dashboard search input owns its frame, and the file drop table owns its outer edge. Preserve focus, active, status and diff indicators.

### Control heights

Use 36 px for single-line forms and their actions, including the global repository search and merge selector. Compact filters, sidebar search and toolbar controls remain 32 px. The reduced vertical padding leaves space for 16 px text. Textareas retain their original vertical padding and can grow.

### Control typography

Single-line fields, selects, buttons and menu entries use 14 px. Inputs and dropdown triggers use regular weight. Actions and menu entries use medium weight. Below 768 px, editable text inputs including dropdown filters use 16 px. Textareas keep 16 px at both widths. The read-only clone URL uses OpenMono at 13 px to match source text. Control heights remain 32 and 36 px.

### Optical alignment

Keep the 32 and 36 px hit areas and centre narrow Octicon glyphs independently. Balance the README pencil button's inline padding before applying the same glyph correction as the file viewer. Use a one-pixel vertical adjustment for the header search and selected action captions. Standard selects reserve 28 px on the arrow side. Compact editor selects keep their existing horizontal padding and share the Code button's centre when on the same row.

### Checkboxes and radio buttons

Native controls use 16 px for a fine pointer and 20 px for a coarse pointer, independent of viewport width. Reserve the control width plus 8 px before the text or its leading icon. Use the first line height for vertical alignment so the label and description can wrap. The existing label remains clickable. Diff options use an 8 px flex gap. Issue and pull request titles share a cell with the selector and align with the first filter row. Standalone Wiki revision selectors centre within their column.

### Form spacing

Use 4 px between a field and supporting text or a visible validation message, 8 px from a stacked caption to its control, 12 px between options, 16 px between regular field groups or before actions and 24 px before a new thematic fieldset. Keep the existing desktop administration columns and align their captions with the first control. On repository creation, group each caption with its field. Below 768 px, stack the owner above the repository name and omit the separator.

### Form typography

Use 16/24 px semibold for form sections and 14/20 px medium for field captions. Use 13/19 px medium for inline validation messages and 14/20 px regular for error alerts and database warnings. Keep choices at 14/20 px regular and explanations at 13/19 px regular on both desktop and mobile. Preserve emphasis on branch names, monospace samples and the larger sign-in page heading. The repository owner and name use definition terms as field captions. Align their separator using the 20 px caption height and the 8 px field gap.

### Form colours

Use the primary text colour for actionable checkbox labels, including file diffs. Keep help and metadata secondary. White fields use the placeholder token, while grey disabled and read-only fields retain the darker secondary text for contrast. Danger cells in settings tables use the same error surface as sign-in alerts.

### Status messages

Use 14/20 px regular for alerts with 12 px vertical and 16 px horizontal padding and 16 px after standalone notices. Leave 8 px between the branch help text and its nested warning. Merge status uses a 14 px semibold title, 13/19 px secondary explanation and a 12 px gap after the indicator.

GitBucket 4.48 uses the same info helper for different outcomes. Use success green for the dedicated branch protection confirmation and dismissible notices immediately before recognised settings forms or panels (system, repository, default branch, profile, group and webhooks). Keep ordinary notices blue, including the file finder and site announcements. This relies on the structure of the surrounding page. CSS cannot classify arbitrary message text.

### Dialog and popup sizing

Fork, tag and webhook dialogs use 16/22 px semibold titles, 14/20 px body text, 12 px vertical header padding and 16 px content padding. Reserve a 44 px close target. Allow the fork action to wrap below the title and keep an 8 px gap between avatars and names. Facebox centres independently of the initial viewport width.

On phones, align the watch menu to the left edge of its button. Comparison selectors wrap independently. The comparison toolbar bounds the menu and CSS anchor positioning follows the open button. Browsers without anchor positioning use the left edge of the toolbar. Keep 8 × 12 px padding in header menu rows, a 44 px minimum touch target, and the existing tooltip and autocomplete scales. Calendar selection uses the action colour and neighbouring months use secondary text.

### Table density and contrast

Use 14 px for data and 13 px for secondary details and technical identifiers. Preserve 15 px semibold titles and the separate reading and source-code scales. Use 8 px vertical cell padding for compact tables, 10 px for management lists and 12 px for grouped user rows. Give account separators 8 px of space on each side. Keep branch counts together and allow system properties and Wiki history to wrap inside the available width.

The stock red (#fc2929) and orange (#fc5629) swatches use black text and icons. This is a foreground override for those two background colours only. It preserves stored colours and does not evaluate arbitrary custom palettes.

### List alignment

Start issue and pull request metadata at the title's left edge. Keep checkboxes aligned with the first line, even when titles wrap. Centre comment actions and avatars on the author line. Align the Wiki heading to the comparison control, including its 44 px touch target. Leave 4 px after contact icons in account rows.

Keep branch actions together on the right with 8 px gaps, reduced to 6 px on phones to leave room for the branch name. In mobile priority rows, push Edit and Delete to the right while retaining the star and count on the left. Give plugin headings equal horizontal insets.

### Badges and counts

Counters, file sizes and issue labels use 12 px medium text on a 16 px line with 2 px vertical padding. Keep 4 px between stacked labels. Allow long names to wrap. Branch and issue states use 12 px semibold with 4 px vertical padding. Management swatches retain their 14 px type and 28 px single-line height. Keep repository colours and the separate expanded and collapsed sidebar geometry. Active tab and filter counters use the selection foreground on white. The Wiki count uses the same neutral palette as inactive tabs.

### Inline badge alignment

Raise tab, filter and Wiki counters and inline issue labels by 1.5 CSS px relative to the baseline. Issue status and file size use 2 px. Move only the tag and flame glyphs in management swatches down 1 px for optical centring. Keep sidebar and branch geometry independent.

### Responsive navigation

Use 12 px horizontal padding and 4 px gaps for desktop tabs and filters. Reduce gutters on mobile before wrapping whole tabs. Retain 44 px minimum touch heights. The Markdown toolbar keeps its float layout with the Write and Preview links above the toolbar hit area. Commit pagination uses 14 px medium text and a 32 px control height.

### Icon alignment and colour

Use the same Octicons 4 optical offsets in both sidebar states. Move the repository and fork glyphs 3 px right inside their existing boxes. Only the desktop repository heading needs a 2 px vertical correction. Add 4 px between the diff icon and short ID and before commit-option text. Use secondary text for repository, Wiki and diff icons and the success foreground for the positive merge check and its message. Use 18 px priority stars with neutral and selection colours.

### Page gutters and vertical spacing

Keep 28 px horizontal gutters on desktop, 20 px from 768 through 991 px and 16 px on phones. The compare view places its result outside the main content element, so its wrapper supplies the shared gutter. Discussion and account columns keep their interior gap on desktop and use the entire content width when stacked. Limit the standalone repository creation form and its heading to a centred 880 px content column.

Separate page tabs and their content by 16 px. Use 16 px around the issue, Wiki and commit comment dividers. Preserve the larger gaps between diffs and the compact editor tabs.

### Narrow repository views

Up to 991 px, keep Blame annotations beside a separately scrollable code column. GitBucket calculates row offsets from the code, so the shared container provides the positioning context. Short annotations scroll within their line span and expand on hover or keyboard focus. Keep issue, pull request and commit actions above the title and leave 8 px before the next row. Limit milestone and webhook controls to the available width and keep the native 500 px maximum. On desktop, use 16 px above and below the metadata dividers in discussions.

The mobile file list uses a scroll-driven gradient at the right edge. It fades over the last tenth of the horizontal scroll range. Browsers without scroll-driven animations retain the scrollable table without the cue.

## File header

File views use the same 13 px metadata and 12 px inner inset as the repository list. The commit subject stays at 14 px and the size badge at 12 px. Flex alignment accommodates both plain author text and profile links. Actions wrap as a group at narrow widths.

## Source line numbers

File views use the secondary text colour for right-aligned decimal line numbers. A single character space separates the digits from the vertical rule. The browser's list counter supplies the number without a trailing period. The INTERLIS viewer uses the same spacing with clickable line anchors.

## Rendered Markdown in Primer

Documents use 16 px body type and discussions use 14 px, both with 1.5 line spacing. The rendered component shares headings, tables, lists, quotes, inline code and fenced blocks across saved content and previews. Only saved headings expose permanent links. The wiki uses the same code and heading actions. Sources, Ace, diffs and INTERLIS retain their own layout.

The theme decorates GitBucket’s sanitised output. It recognises the five GitHub alert markers at the start of quoted paragraphs, including adjacent markers in a single blockquote. It preserves the existing inline elements. GitBucket sometimes merges adjacent quotes or removes soft breaks, so original paragraph boundaries cannot always be reconstructed. No raw HTML is restored. Details and keycap styling applies only where the renderer retains the elements.

### Extended Markdown

The companion gitbucket-markdown-plugin preserves native details, summary and kbd markup. The disclosure marker stays native, with a visible keyboard focus outline, a 44 px mobile summary target and reduced indentation on small screens. Keycaps use the Primer monospace stack, muted surface and inset lower edge. All presentation rules are scoped to rendered Markdown.

### Markdown pictures

Keep the original image in its text flow. The viewer is offered for unlinked images with a long side of at least 160 CSS pixels and a short side of at least 60, based on author dimensions or the intrinsic size. Empty alt text denotes decoration. Linked images, small icons, badges and generated graphics retain their own behaviour. A missing image with alt text gets a compact fallback.

The modal uses the browser-selected currentSrc as an image, with a separate light or dark canvas for transparent content. It shares zoom, fitting and gestures with diagrams and formulas. Use +, −, 0 and F with the viewport focused. Escape closes the dialog. Downloads are limited to same-origin sources. The server must serve a browser-decodable image type. In particular, the GitBucket raw endpoint can serve SVG as text/plain.

### SVG file preview

Primer uses the GitBucket Raw link to pin the static SVG preview to the displayed commit. The Source panel keeps native XML highlighting, selectable line numbers and links. A line fragment opens Source. Preview scales to the available width and offers zoom, fit, expansion and download of the cleaned drawing. Raw still addresses the original file. The image viewer background can be changed without modifying author colours.

### Raster file preview

The Primer file viewer shares its viewport, keyboard shortcuts, touch gestures and canvas picker with SVG and expanded Markdown images. Raster images retain their native img element (including animated GIFs). Fitting caps the scale at 100% and limits height to 560 px or 70% of the viewport. Small images are centred in at least 160 px of vertical space. The toolbar wraps on narrow containers.

The paintbrush opens a native select for Automatic, White, Black or Checkerboard. Automatic follows the theme. Expansion inherits the current canvas and allows temporary changes without altering the underlying view. Copy and download in the file header use GitBucket’s commit-pinned Raw link. SVG download still returns the static preview. Raster decoding remains browser-native.
