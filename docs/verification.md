# Theme verification record

## P3 Primer branch and tag picker

Infra `c5c71dd`. The Chromium image suite passed 86 tests and skipped the admin write on retained data. Verified the generated assets and 62 runtime checks. All twelve targeted tests passed across Chromium, Firefox and WebKit. Covered repository roots, directories, source files, INTERLIS files, blame and history in both colour modes. Tested guest permissions, tab changes, keyboard navigation, search clearing, empty states, duplicate names, modal layout at 320 px and button focus restoration.

On an isolated GitBucket instance, created develop via keyboard, made it the default and verified the distinction between the default and the selected main branch. Pushed 20 local tags and selected v1.0.17 by keyboard. Simulated denied API access to verify the badge is omitted and local search still works. Mobile sizes were tested in desktop browser engines without a hardware phone or on-screen keyboard.

[Light](screenshots/primer/ref-light.png) · [Dark](screenshots/primer/ref-dark.png) · [Create](screenshots/primer/ref-create.png) · [Mobile](screenshots/primer/ref-mobile.png) · [Tags](screenshots/primer/ref-tags.png)

## P3 Primer repository tree

Infra `ff596a2`. The Chromium image suite passed 84 tests and skipped the admin write on retained data. After the responsive grid fix, the rebuilt image passed 61 runtime checks and the five targeted repository tests in each of Chromium, WebKit and Firefox. Checked both colour schemes at 1440, 1024, 390 and 320 px, guest and writer actions, README navigation, branch and tag tabs, menu bounds and folder ZIP paths. The full suite was not rerun after the grid fix.

Verified HTTP clone and directory clipboard values, the t shortcut and local commit API fallback with a missing matching row. No SSH clone endpoint was configured.

[Light](screenshots/primer/tree-light.png) · [Dark and contents](screenshots/primer/tree-dark.png) · [Mobile](screenshots/primer/tree-mobile.png) · [Code](screenshots/primer/tree-code.png) · [Directory](screenshots/primer/tree-folder.png)

## P3 Primer browser uploads

Infra `08d1137`. The full image suite passed 82 tests and skipped the disposable-only admin write. Verified four Primer assets and 60 runtime checks. The targeted Playwright runs passed all 12 file editor and upload tests in Chromium, Firefox and WebKit. Upload tests intercept temporary file requests and form submissions. They cover both colour modes, keyboard selection, pending transfers, size and server errors, removal, the submitted file IDs, branch choice and responsive widths from 320 to 1440 px.

On a disposable instance, uploaded three files and removed one before committing the other two to main. A mobile drop event with a real upload created a branch and pull request. Checked leave-page cancellation and observed progress at 12%, 27% and 41% during a throttled upload before cancelling it. The disposable container was removed.

[Light](screenshots/primer/upload-light.png) · [Dark](screenshots/primer/upload-dark.png) · [Progress](screenshots/primer/upload-progress.png) · [Mobile error](screenshots/primer/upload-mobile.png) · [Commit](screenshots/primer/upload-commit.png)

## P3 Primer file editor

Infra `b1c9066`. All four generated assets and 59 runtime checks passed. The first Chromium image run passed 79 tests and skipped the admin write. Its single failure expected the former collapsed toolbar. Updated the border test for the visible toolbar and fixed focus restoration on WebKit. The final image passed all five targeted tests in each of Chromium, Firefox and WebKit, including new Markdown and existing SQL files, mobile controls, the commit dialog and snippet editing. The full suite was not repeated after the focus fix.

A disposable instance with an empty initial commit accepted a first SQL file, a mobile edit and a branch edit that opened a pull request. Verified the unsaved changes prompt separately in Chromium.

[Light](screenshots/primer/file-editor-light.png) · [Dark](screenshots/primer/file-editor-dark.png) · [Mobile](screenshots/primer/file-editor-mobile.png) · [Commit](screenshots/primer/file-editor-commit.png)

## P3 Primer empty repository

Infra `4665e0b`. All four generated assets and 58 runtime checks passed. The image suite passed 78 tests and skipped the retained-data admin write. Browser fixtures for writer and guest states passed in both colour schemes across Chromium, Firefox and WebKit with a non-default branch and HTTPS/SSH switching.

A disposable GitBucket instance served real empty repositories. Verified HTTP-only and HTTP/SSH setup, clipboard contents, horizontal scrolling and guest views from 320 to 1280 px. Both command sequences pushed to temporary local remotes, including a local branch named local-work targeting main. No SSH network push was performed. GitBucket 4.48.0 returned HTTP 500 for both new and upload on an unborn branch. After initialization with an empty commit, the editor saved README.md and the repository showed two commits.

[Desktop](screenshots/primer/empty-repository-desktop.png) · [Mobile](screenshots/primer/empty-repository-mobile.png) · [HTTP only](screenshots/primer/empty-repository-http.png) · [Guest](screenshots/primer/empty-repository-guest.png)

## P3 Primer repository creation

Built with infra `1831a82`. Four generated assets and 57 runtime checks passed. The full image suite passed 76 tests with the retained-data admin write skipped. Chromium, Firefox and WebKit passed the form tests in both colour schemes. Checks cover owner changes, path preview, visibility, layout and omission of the inactive source URL from form data.

A disposable instance created all four initialization variants under both a user and a group. Verified empty setup, initial commits, README files and imports from a local HTTP Git repository after creation completed. Anonymous requests returned 401 for both private empty-commit repositories and 200 for the public imports. Checked required name and source URL errors.

[Desktop light](screenshots/primer/repository-form-1280.png) · [Visibility dark](screenshots/primer/repository-form-1024.png) · [Mobile light](screenshots/primer/repository-form-320.png) · [Mobile dark](screenshots/primer/repository-form-390.png)

## P3 Primer search

Built with infra `54b3aea`. All four generated assets and 56 runtime checks passed. The full image suite passed 74 tests and skipped the retained-data admin write. Chromium, Firefox and WebKit passed both colour schemes for search and the native select regression on the labels page. Search categories now use links, so the select test exercises the label sort instead.

Checked layouts at 320, 390, 800 and 1100 CSS pixels and captured desktop views at 1280. Confirmed repository search, empty states, file finder filtering and keyboard control, scope switching, and query retention. Six code excerpts started at lines 6, 6, 3, 1, 6 and 6 with matching source anchors. The SQL example opened and highlighted line 3.

[Repositories](screenshots/primer/search-repositories.png) · [Code](screenshots/primer/search-code.png) · [Mobile code](screenshots/primer/search-code-mobile.png) · [Issues](screenshots/primer/search-issues.png) · [Finder](screenshots/primer/search-finder.png) · [Header](screenshots/primer/search-header.png)

## P3 Primer snippets

All four generated assets and 55 runtime checks passed. The image suite passed 72 tests with the retained-data admin write skipped. The six extra browser runs checked the form in Chromium, Firefox and WebKit in both colour schemes, including syntax colours, wrap, added files, the visibility field and Escape.

A separate loopback instance with disposable data exercised creation, private and secret visibility, editing two files, a second user's fork, Markdown, comments, revision diffs and copying a selected line range. Chromium checked the list, detail, revisions, forks and forms at 320, 390 and 1280 CSS pixels in both modes without page overflow.

[List](screenshots/primer/snippet-list390light.png) · [Detail](screenshots/primer/snippet-detail1280dark.png) · [Mobile detail](screenshots/primer/snippet-detail390light.png) · [Revisions](screenshots/primer/snippet-history390dark.png) · [Editor](screenshots/primer/snippet-create1280light.png) · [Mobile editor](screenshots/primer/snippet-create390dark.png)

## P3 Primer group forms and Service Hooks, 2026-12-30

Built with infra `bcf5dec`. The full image suite passed 70 tests and skipped the disposable admin write case. All four generated assets and 54 runtime checks passed. Chromium, Firefox and WebKit passed 12 light and dark group form and personal settings cases. Checked creation, editing, hook list and new hook in Chromium from 320 to 1280 CSS pixels. The populated hook list and edit form were also checked at 320, 390 and 1280 in both modes. No horizontal page overflow was observed.

A disposable instance on loopback accepted a new group with an uploaded PNG and two managers. The edited role persisted across reload. Removing the final manager role showed the warning. A loopback webhook was created with JSON and Push, then updated to include Create. No external delivery or destructive actions were tested.

[Create](screenshots/primer/group-form-New1280light.png) · [Edit](screenshots/primer/group-form-Edit1280light.png) · [Mobile](screenshots/primer/group-form-Edit390dark.png) · [Members](screenshots/primer/group-form-Members390dark.png) · [Hook list](screenshots/primer/group-form-HookList390dark.png) · [New hook](screenshots/primer/group-form-HookNew1280light.png) · [Edit hook](screenshots/primer/group-form-HookEdit390dark.png)

## P3 Primer group profiles, 2026-12-30

Built with infra `9b65049`. All four generated assets and 53 runtime checks passed. The full image suite passed 68 tests and skipped the disposable admin write case. Chromium, Firefox and WebKit passed the six group cases in light and dark modes. Chromium layout checks covered 1280, 1024, 768, 390, 375 and 320 CSS pixels with both colour schemes. No horizontal overflow or wrapped navigation row was observed.

The guest view uses the original group. Browser-only fixtures extend the signed-in view with a second repository, a second role and an SQL snippet to check sorting, combined filters and highlighting without writing group data.

[Guest](screenshots/primer/group-profile-guest390light.png) · [Members](screenshots/primer/group-profile-members1280light.png) · [Mobile members](screenshots/primer/group-profile-members390dark.png) · [Repositories](screenshots/primer/group-profile-repos1280dark.png) · [Small screen](screenshots/primer/group-profile-repos320light.png) · [Snippet](screenshots/primer/group-profile-snippets390dark.png)

## P3 Primer user profiles, 2026-12-30

Built with infra `9b65049`. All twelve profile cases passed in Chromium, Firefox and WebKit. The full suite passed 66 tests on rerun with the disposable admin write test skipped. A diff comment preview timed out once during the concurrent run. All four generated assets and 53 runtime checks passed. Checked guest and owner views, search combined with visibility, activity grouping, More navigation and group profile isolation. Chromium layout checks covered 1280, 1024, 768, 390, 375 and 320 CSS pixels in light and dark modes without page overflow. A disposable GitBucket instance served an SQL snippet for a visual check in both modes. The retained instance supplied the empty snippet view.

[Profile](screenshots/primer/user-profile-repos1280light.png) · [Guest](screenshots/primer/user-profile-guest390dark.png) · [Small screen](screenshots/primer/user-profile-repos320light.png) · [Activity](screenshots/primer/user-profile-activity1280light.png) · [Mobile activity](screenshots/primer/user-profile-activity390dark.png) · [Empty snippets](screenshots/primer/user-profile-snippets390dark.png) · [SQL](screenshots/primer/user-profile-code1200light.png) · [Mobile SQL](screenshots/primer/user-profile-code390dark.png)

## P3 Primer dashboard, 2026-12-30

Built with infra `ef62cf3`. The full image suite passed 64 cases and skipped the disposable admin write test on retained data. All four Primer assets and 52 runtime checks passed. The six dashboard cases passed in Chromium, Firefox and WebKit with light and dark colour schemes. Guest checks covered the absence of the private fixture and personal shortcuts. Authenticated checks covered activity filters, expanding groups, repository filtering and personal issue and pull request lists.

Checked the personal feed, repositories, issues, pull requests and guest feed in Chromium at 1440, 1024, 768, 390, 375 and 320 CSS pixels in both modes. No page overflow or wrapping of the navigation row. The activity selector now fits the longest option and moves below the heading at narrow widths.

[Desktop feed](screenshots/primer/dashboard-feed-1440-light.png) · [Mobile feed](screenshots/primer/dashboard-feed-390-dark.png) · [Expanded group](screenshots/primer/dashboard-group-390-dark.png) · [Guest](screenshots/primer/dashboard-guest-390-dark.png) · [More](screenshots/primer/dashboard-more-320-light.png) · [Repositories](screenshots/primer/dashboard-repos-390-dark.png) · [Issues](screenshots/primer/dashboard-issues-1440-light.png) · [Pull requests](screenshots/primer/dashboard-pulls-390-dark.png)

## P3 Primer site administration, 2026-12-30

Built with infra `a3a01d9`. The admin CSS and packaged JAR in the disposable and regular instances had identical SHA-256 checksums. `npm run primer:check` and `./scripts/smoke-test.sh --primer` passed (four generated assets, 51 runtime checks).

- Playwright 1.66.1, `npm run test:image -- --fully-parallel --workers=2` exited 0 (62 Chromium passes, one admin write skipped). A parallel Firefox run timed out resizing during navigation. After waiting for the destination heading before resizing, `npm run test:image -- --browser=all --workers=2 --grep 'Primer site administration' --timeout=30000` exited 0 (six passes in Chromium, Firefox and WebKit).
- Checked 12 states at widths 320, 390, 768, 1024 and 1440 px in light and dark modes with Chromium. No document overflow. Checked the radio labels separately at 320 px after removing Bootstrap offsets.
- Captures include [users](screenshots/primer/admin-users-1440-light.png), [mobile users](screenshots/primer/admin-users-390-dark.png), [new user](screenshots/primer/admin-newuser-1440-light.png), [edit group](screenshots/primer/admin-editgroup-390-dark.png), [system](screenshots/primer/admin-system-1440-light.png), [authentication](screenshots/primer/admin-systemauthentication-390-dark.png), [plugins](screenshots/primer/admin-plugins-390-dark.png), [INTERLIS](screenshots/primer/admin-interlis-390-dark.png), [data](screenshots/primer/admin-data-390-dark.png), [SQL](screenshots/primer/admin-dbviewer-1440-light.png) and [mobile SQL](screenshots/primer/admin-dbviewer-390-dark.png).
- On isolated storage created and edited users and groups, checked image upload, deactivation, member and manager roles, the unsaved draft prompt, INTERLIS persistence, and a read-only SQL query with literal values. The isolated admin write test passed with `DISPOSABLE_GITBUCKET=yes`. Removed the disposable container and volume. No data imports, plugin removal, account deletion or live external authentication checks.

## P3 Primer personal settings, 2026-12-30

Built with infra `a579b3b`. All 50 runtime checks passed. Chromium passed 60 tests with one admin write skipped. The personal settings tests passed in Chromium, Firefox and WebKit in both colour schemes.

- Checked [profile](screenshots/primer/account-edit-1440-light.png), [mobile profile](screenshots/primer/account-edit-390-dark.png), notifications, [syntax preview](screenshots/primer/account-preferences-390-dark.png), [SSH](screenshots/primer/account-ssh-390-dark.png), GPG, tokens, webhook list, creation and [editing](screenshots/primer/account-edit-hook-1440-light.png), and Danger Zone. No document overflow at 320, 390, 768 and 1440 px in either scheme.
- Loaded 30 preview palettes. Saved Tomorrow Night on a disposable account and matched the C++ keyword and background colours in source and Blame.
- Used isolated storage for avatar replacement, notification changes, a local webhook, a temporary token and SSH/GPG validation errors. Confirmed the unsaved profile warning. SSH was enabled only on the isolated instance. Removed that container and volume.

## P3 Primer repository settings, 2026-12-30

Built with infra `512a9e8`. The eight settings pages, branch protection, webhook creation and editing, and issue field creation and editing fit at 320, 390, 768 and 1440 px in light and dark schemes. The settings tests passed in Chromium, Firefox and WebKit. All 49 runtime checks passed. The complete Chromium suite passed 58 tests with the retained-data admin write case skipped.

- Compared [General](screenshots/primer/settings-options-1440-light.png), [Collaborators](screenshots/primer/settings-collaborators-390-light.png), [branch protection](screenshots/primer/settings-branches-main-390-light.png), [field editor](screenshots/primer/settings-edit-field-390-dark.png), [webhook editor](screenshots/primer/settings-edit-hook-1440-dark.png), [deploy keys](screenshots/primer/settings-deploykey-390-dark.png) and [Danger Zone](screenshots/primer/settings-danger-390-dark.png).
- On an isolated volume saved public and private access, the external wiki URL, a Guest collaborator, branch protection, an issue field, a loopback webhook, a read-only deploy key and Pages settings. Confirmed the unsaved navigation prompt and checked the stock maintenance, transfer, rename and deletion confirmation handlers without executing those actions. Removed the disposable instance and volume.

## P3 Primer wiki, 2026-12-30

Built with infra `93a22f1`. Checked the [reader](screenshots/primer/wiki-reader-1440-light.png), [mobile reader](screenshots/primer/wiki-reader-390-dark.png), [editor](screenshots/primer/wiki-edit-390-dark.png), [preview](screenshots/primer/wiki-preview-1440-light.png), [history](screenshots/primer/wiki-history-390-light.png) and [comparison](screenshots/primer/wiki-compare-390-dark.png). No document overflow at 320, 390, 768 and 1440 px in either colour scheme.

- On disposable data created and edited Guide, compared two revisions and added a custom sidebar and footer. Verified the expanded index showed only Guide as current, a saved Ace theme survived a system mode change and cancelling a dirty draft triggered a warning. Guest access on the seeded repository showed no editing controls.
- 48 runtime checks passed. The Chromium image suite passed 56 tests with the admin write case skipped. After refining the index highlight and custom sidebar visibility, ran the wiki subset again across Chromium, Firefox and WebKit.

## P3 Primer milestone forms and bug badge, 2026-12-30

Built from theme base `bf1db07` with infra `6d2dbc7`. Inspected [new](screenshots/primer/milestone-new-1440-light.png), [calendar](screenshots/primer/milestone-new-390-dark.png), [preview](screenshots/primer/milestone-edit-1024-dark.png) and [mobile editing](screenshots/primer/milestone-edit-320-light.png). Both forms fit at 320, 390, 768, 1024 and 1440 px with the calendar open and closed in both colour schemes.

- On a disposable instance verified creation, editing, clearing the date, invalid dates, closing and reopening, required title, dirty cancellation and successful saves. After a simulated preview HTTP 503 the retry rendered Markdown and submitting from Preview preserved the source. Removed the instance and its volume.
- White on the stock bug badge's displayed red has a 4.76 to 1 contrast ratio. Verified both modes, unchanged stored colour and automatic foreground selection after renaming.
- Assets regenerated and checked, Compose validated, image rebuilt and 47 runtime checks passed. Served form CSS matched the checkout. Six targeted form and label tests passed across Chromium, Firefox and WebKit. Full Chromium suite passed 54 tests with the retained-data admin write case skipped.

## P3 Primer milestones, 2026-12-30

Built from theme base `3ce5669` with infra `b90f597`. Inspected the overview on [desktop](screenshots/primer/milestones-1440-light.png) and [mobile](screenshots/primer/milestones-390-dark.png), plus the detail with [open](screenshots/primer/milestone-detail-320-light.png) and [closed](screenshots/primer/milestone-detail-1024-dark.png) issues.

- Used a disposable instance with four milestones and eight issues. Verified 0%, 25% and 75% progress, an overdue date, missing date, closed state, Markdown, four sort orders, open and closed count links, select all, edit navigation, close, reopen and delete cancellation. Tested milestone filtering in both issue and pull request lists. Removed the instance and volume afterwards.
- Checked guest and writer layouts for the overview and two details at 320, 390, 768, 1024 and 1440 px in light and dark modes. All progress bars measured 8 px high and the page width stayed within the viewport. The retained demo has no milestones. The automated test uses browser-only responses to cover populated views without modifying it.
- Primer asset generation and verification, Compose validation, image rebuild and all 46 runtime checks passed. Served milestone CSS matched the checkout. All 12 targeted milestone and issue/PR list checks passed across Chromium, Firefox and WebKit. The extended detail test also passed on all three engines. The full Chromium suite passed 53 tests with the retained-data admin write test skipped.

## P3 Primer priorities, 2026-12-30

Built from theme base `a144a0c` with infra `594f753`. Inspected [desktop](screenshots/primer/priorities-1440-light.png), [mobile](screenshots/primer/priorities-390-dark.png), [creation](screenshots/primer/priorities-create-320-light.png) and [editing](screenshots/primer/priorities-edit-390-dark.png). Checked the 1024 px dark form, both list filters and a 390 px issue with an assigned priority.

- The disposable instance persisted drag and keyboard moves and the default after reload. Created, edited and deleted priorities, verified duplicate names, the 255-character description limit, random colour, cancellation, empty state and creation after deleting the last entry. Created an issue with a priority and followed its filtered count link. Removed the instance and its volume.
- GitBucket 4.48 still calls jQuery's removed size() method in the priority delete and count callbacks. The priorities route restores that method only if missing.
- Regenerated and verified Primer assets, rebuilt the image and passed 45 runtime checks. Served priorities CSS matched the checkout. All 12 targeted priority and label tests passed in Chromium, Firefox and WebKit. The full Chromium run passed 52 tests with the retained-data admin write case skipped.

## P3 Primer repository labels, 2026-12-30

Built from theme base `a3ddf9b` with infra `594f753`. Reviewed [the list](screenshots/primer/labels-list-1440-light.png), [mobile creation](screenshots/primer/labels-create-390-dark.png), [editing](screenshots/primer/labels-edit-1024-dark.png) and [narrow editing](screenshots/primer/labels-edit-320-light.png). No page overflow at these sizes. Issue and pull request badges, the sidebar and matching timeline events measured 22 px high at weight 600.

- Created, renamed, recoloured and deleted a label on a disposable loopback instance. Checked duplicate names, invalid colours, random colours, picker interaction, cancellation, deletion down to zero and creation from empty. GitBucket's picker still normalizes some inputs on blur, including shorthand hex. The disposable instance and its volume were removed.
- Regenerated and verified the Primer assets. Compose validation, image rebuild and all 44 runtime checks passed. Served labels CSS matched the checkout.
- The full Chromium suite passed 50 tests with the retained-data admin write test skipped. One Firefox run reported a 48 px avatar offset while the 320 px screenshot showed alignment. The issue list test now measures both positions in the same browser frame with the same subpixel tolerance. The final targeted run passed all 15 label, issue list and pull list checks across Chromium, Firefox and WebKit.

## P3 Primer release forms, 2026-12-30

Built from theme base `e9dc83d` with infra `4af9b72`. Inspected [create on desktop](screenshots/primer/release-create-1440-light.png), [create on mobile](screenshots/primer/release-create-390-dark.png), [edit on desktop](screenshots/primer/release-edit-1024-dark.png) and [edit on mobile](screenshots/primer/release-edit-320-light.png) using real tags on a disposable instance of the rebuilt image. Both forms fit 320, 390, 768 and 1440 px in both modes.

- Appended a changelog without losing existing Markdown. The 390 px Write and Preview panels both measured 409 px. Verified required-title validation and keyboard file selection. Simulated HTTP 413 and confirmed the upload error was visible and submission re-enabled.
- Published a release with one CSV, added a second file on edit, then removed the first. Checked downloaded contents after each save. The existing file on a separate release returned HTTP 200 with the expected bytes via the corrected asset route. Cancel after removing it from the form kept the published attachment. Removed the disposable instance and volume afterwards.
- `npm run primer:assets`, `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` succeeded. All 43 runtime checks passed. Served release, conversation and icon CSS matched the checkout.
- The repeatable release form test uses browser response fixtures to avoid writes. The mobile layout tests measure related elements in one browser evaluation to avoid comparing different scroll offsets during resize.
- `npm run test:image -- --output=/tmp/gb-rf3-out --browser=all --workers=1 --grep 'Primer release|Primer new issue|Primer compare'` passed 15 checks across Chromium, Firefox and WebKit. The full `npm run test:image -- --output=/tmp/gb-rf-full-out` passed 48 Chromium tests. The retained-data admin write test was skipped.

## P3 Primer release overview and detail, 2026-12-30

Built with infra `d5a481b` on theme base `a396f00`. Inspected the [empty demo](screenshots/primer/releases-empty-1440-light.png) and used a separate disposable GitBucket instance for the [list](screenshots/primer/releases-list-1440-light.png), [mobile list](screenshots/primer/releases-list-390-dark.png), [detail](screenshots/primer/releases-detail-1024-dark.png) and [mobile detail](screenshots/primer/releases-detail-320-light.png). The temporary repository had three Git tags, two published releases, Markdown notes and two CSV assets. Both CSV downloads and both source archives returned 200. Verified guest restrictions, Create release for a plain tag, Edit navigation, and dismissed the delete confirmation. No retained repository data changed.

- Tested light and dark modes at 1440, 390 and 320 px for horizontal overflow on all three views. Intercepting the latest API with a 404 suppressed the badge and kept all four downloads accessible.
- `npm run primer:assets`, `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` exited 0. All 43 runtime checks passed. Served release, icon and theme styles matched the source.
- `npm run test:image -- --output=/tmp/gb-releases-out --browser=all --workers=2 --grep 'Primer releases|rounded empty release'` passed 6 tests in Chromium, Firefox and WebKit. Automated checks insert sample release markup into the local response so that regular test runs need no repository writes.
- `npm run test:image -- --output=/tmp/gb-rel-full-out` passed 47 Chromium tests. The admin write test was skipped on retained data.

## P3 Primer branch overview, 2026-12-30

Built with infra `0119e89` on theme base `5db9b56`. Inspected civic-data as a contributor in [desktop light](screenshots/primer/branches-1440-light.png), [desktop dark](screenshots/primer/branches-1024-dark.png), [mobile light](screenshots/primer/branches-320-light.png) and [mobile dark](screenshots/primer/branches-390-dark.png). Verified that feature/parcel-metrics shows 0 behind and 1 ahead and links to the main...feature/parcel-metrics comparison. Also checked the single-branch guest view. Intercepted browser responses simulated draft, merged and closed pull requests, protected branches, long names, large counts and a delete confirmation that was dismissed. No branches were modified.

- `npm run primer:assets`, `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` exited 0. All 42 runtime checks passed. Served branch, icon and theme styles matched the source files.
- `npm run test:image -- --output=/tmp/gb-branches3-out --browser=all --workers=2 --grep 'Primer branches'` passed 6 tests across Chromium, Firefox and WebKit. The test fixture inserts at the opening tbody because the template omits the closing tag. The comparison assertion locates the protected row independently of sorting.
- `npm run test:image -- --output=/tmp/gb-branches-final-out` passed 46 Chromium tests. The admin write test was skipped on retained data.

## P3 Primer pull request comparison, 2026-12-30

Built from theme base `d7aa132` with infra `1976534`. Inspected the civic-data comparison of main and feature/parcel-metrics at [1440 px](screenshots/primer/compare-1440-light.png), [1024 px](screenshots/primer/compare-1024-dark.png), [390 px](screenshots/primer/compare-390-dark.png) and [320 px](screenshots/primer/compare-320-files-light.png). The selector, form, statistics, history and diff had matching edges at each width. The draft menu fits at 320 px. Verified the read-only guest view and an authenticated merge check. Simulated a different fork name and a failed merge check in Chromium via intercepted responses. No fork or pull request was created.

- `npm run primer:assets`, `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` exited 0. All 41 runtime checks passed. Served theme, comparison, conversation, files and icon CSS matched the checkout.
- `npm run test:image -- --output=/tmp/gb-prform3-out --browser=all --workers=2 --grep 'Primer compare|Primer new issue|Primer PR files|Primer history shares'` passed 18 tests across Chromium, Firefox and WebKit. Covered branch selection, merge recheck, draft switching, preview, mobile order, commit SHA and split diff.
- `npm run test:image -- --output=/tmp/gb-prform-full-out` passed 44 Chromium tests. Skipped the admin write case on retained data.

## P3 Primer new issue form, 2026-12-30

Built with infra `77e5710` and changes on theme base `5eb38b2`. Inspected an unsaved civic-data draft in [light](screenshots/primer/new-issue-1440-light.png) and [dark preview](screenshots/primer/new-issue-1440-dark-preview.png) at 1440 px and on emulated mobile screens at [390 px](screenshots/primer/new-issue-390-dark.png) and [320 px](screenshots/primer/new-issue-320-light.png). The second build reserves the complete editor height in Preview including the second toolbar row. At 320 px both views measured 430 px for the sample draft. Selected a label, priority and assignee locally. No issue was submitted and no file was uploaded.

- `npm run primer:assets`, `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` exited 0. All 40 runtime checks passed. The served conversation and icon CSS matched the checkout.
- Playwright 1.66.1, `npm run test:image -- --output=/tmp/gb-new-issue2-out --browser=all --workers=2 --grep 'Primer new issue|Primer issue detail|Primer PR conversation'` exited 0 with 15 passes. Checked draft preservation, gear menus, editor height and action order at 320, 390, 768, 1024 and 1440 px. The WebKit test uses Option-Tab on macOS to include buttons.
- `npm run test:image -- --output=/tmp/gb-new-full-out` exited 0 with 42 passes in Chromium. The disposable admin write test was skipped on retained data.

## P3 Primer issue details, 2026-12-30

Built with infra `77e5710` and the discussion changes on theme base `3da0694`. Inspected the signed-in view of civic-data [open #1 in light](screenshots/primer/issue-detail-light.png) and [closed #2 in dark](screenshots/primer/issue-detail-dark.png) at 1440 px, [open #1 at 390 px](screenshots/primer/issue-detail-mobile-dark.png) and [closed #2 at 320 px](screenshots/primer/issue-detail-mobile-light.png). Emulated widths and colour schemes. After the first pass we moved mobile timestamps below the author to keep edit and delete actions inside the header.

- `npm run primer:assets`, `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` exited 0. All 40 runtime checks passed. The served conversation and icon CSS matched the checkout.
- Playwright 1.66.1, `npm run test:image -- --output=/tmp/gb-details-out --browser=all --workers=2 --grep 'Primer issue detail|Primer PR conversation'` exited 0 with 12 passes across Chromium, Firefox and WebKit. Checked guest permissions, status icons, timeline, action placement, sidebar avatars and unsaved Markdown preview. Simulated a priority refresh in the DOM. A separate Chromium pass opened the four sidebar menus and the comment action menu at 320, 390, 1024 and 1440 px. All menus stayed within the viewport.
- `npm run test:image -- --output=/tmp/gb-detail-full-out` exited 0 with 41 Chromium passes. The disposable admin write test was skipped on retained data.

## P3 Primer repository issues and mobile labels, 2026-12-30

Built and started the Primer image with infra `77e5710` and the shared list changes on theme base `20be848`. Inspected civic-data issues in [light](screenshots/primer/issues-light.png) and [dark](screenshots/primer/issues-dark.png), [closed issues](screenshots/primer/issues-closed.png) and [pull requests](screenshots/primer/pulls-index-dark.png) at 1440 px. Checked the [empty filtered list](screenshots/primer/issues-empty.png) at 1024 px. Mobile captures show [issues at 320 px](screenshots/primer/issues-mobile-light.png), [issues at 390 px](screenshots/primer/issues-mobile-dark.png), [expanded filters](screenshots/primer/issues-filter.png), [pull requests at 320 px](screenshots/primer/pulls-labels-dark.png) and [pull requests at 390 px](screenshots/primer/pulls-labels-light.png). Colour schemes, phone sizes and touch input were emulated.

- `npm run primer:assets`, `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` exited 0. All 40 smoke checks passed. The served theme, shared list and icon CSS matched the checkout.
- A WebKit probe added unlabelled rows and long titles with multiple labels in intercepted HTML for both guest lists at 320, 390, 768, 1024 and 1440 px. There was no horizontal overflow. Checked the filter disclosure and Milestone menu by touch at the three narrow widths. The probe left repository data unchanged.
- Playwright 1.66.1, `npm run test:image -- --output=/tmp/gb-iss-browsers2-out --browser=all --workers=2 --timeout=150000 --grep 'Primer issue list|Primer keeps issue filters|Primer pull list|Primer preserves bulk'` exited 0 with 15 passes across Chromium, Firefox and WebKit. The label check measures title, labels and metadata in one frame after initial failures measuring across a resize. Verified filter clearing, status icons, keyboard menus, selection without submitting changes and no pull request API calls on issues. The merge and fallback cases use intercepted responses.
- `npm run test:image -- --output=/tmp/gb-iss-full-out` exited 1 with 38 Chromium passes, one skipped disposable admin write case and one timeout loading the English INTERLIS admin page. The first rerun encountered a 404 on the English Baum.ili catalogue. The same catalogue URL subsequently returned 200 and `npm run test:image -- --output=/tmp/gb-iss-en2-out --grep 'Primer viewer en'` exited 0 with one pass. No INTERLIS changes were made.

## P3 Primer repository pull request list, 2026-12-30

Built the Primer image with infra `33e3711` and the list changes on theme base `6d07a9f`. Inspected civic-data in [light](screenshots/primer/pulls-light.png) and [dark](screenshots/primer/pulls-dark.png) at 1440 px, [mobile light](screenshots/primer/pulls-mobile.png) and [expanded filters](screenshots/primer/pulls-filters.png) at 390 px, and the [empty list](screenshots/primer/pulls-empty.png) at 1024 px. Colour schemes, phone sizes and touch input were emulated.

- `npm run primer:check`, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` exited 0. All 40 smoke checks passed. The served theme, pull list and icon CSS matched the checkout.
- Playwright 1.66.1, `npm run test:image -- --output=/tmp/prindex-full-out` exited 0 with 38 Chromium passes. The disposable admin write test was skipped. `npm run test:image -- --output=/tmp/prindextest1-out --browser=all --workers=3 --grep 'Primer pull list|Primer preserves bulk'` exited 0 with 9 passes across Chromium, Firefox and WebKit. Checked header and checkbox alignment, filtering, bulk selection without submission and guest states. The merge and fallback regression test intercepts browser responses.
- Confirmed both closed and merged icons with real API responses after closing, reopening and merging a synthetic PR on a separate temporary instance. Removed that instance after verification. The retained repository was unchanged. Tested a second long row in the WebKit DOM and tapped the Assignee menu and backdrop at 320, 390, 768, 1024 and 1440 px without horizontal overflow.

## P3 Primer pull request Files Changed, 2026-12-30

Built and started the Primer image with infra `2d1832c` and the Files Changed changes on theme base `09e5753`. Inspected the seeded civic-data PR #3 in [light](screenshots/primer/files-light.png), [dark with navigation and options open](screenshots/primer/files-dark.png), [mobile Unified](screenshots/primer/files-mobile.png) and the [inline editor](screenshots/primer/files-review.png). Phone widths and colour schemes were emulated.

- `npm run primer:check`, Compose build and health check passed. The served Files Changed, Conversation and Octicon styles matched the checkout. `./scripts/smoke-test.sh --primer` passed 39 checks.
- Playwright image tests passed 15 cases across Chromium, Firefox and WebKit for PR diffs and Conversation. An additional Chromium run passed five tests for history, tab navigation and mixed totals.
- Tested file navigation, keyboard toggling and per-file settings. Checked menu placement and page width at 1440, 1024, 390 and 320 CSS pixels. Checked line selection, wrapping in Unified, local scrolling in Split and Markdown preview and cancellation. The path test intercepted clipboard writes.
- The retained demo contains additions only. A browser-only change to the Split input tested mixed changes and missing counts. A temporary, separately seeded instance with a synthetic line comment was used during development to inspect the thread and mobile reply editor. No comment was posted to the retained instance.

## P3 Primer pull request conversation, 2026-12-30

Rebuilt and started the Primer image with infra `a0a109d` and the conversation changes on theme base `f699da3`. Inspected the seeded civic-data PR #3 in [light](screenshots/primer/conversation-light.png), [dark](screenshots/primer/conversation-dark.png) and [mobile dark](screenshots/primer/conversation-mobile-dark.png). Checked the rounded preview surface separately. Mobile widths were emulated.

- `npm run primer:check`, Compose config, build and health checks passed. The served conversation and icon styles matched the checkout. `./scripts/smoke-test.sh --primer` passed 38 checks.
- The Chromium image suite passed 34 tests and skipped the disposable admin write before the final preview corner and toolbar scope adjustments. After those adjustments, `npm run test:image -- --browser=all --workers=3 --grep 'Primer PR conversation'` passed all six cases across Chromium, Firefox and WebKit.
- Checked guest permission text, signed-in merge status, the sidebar and event label, all nine toolbar masks, focus and unsaved Markdown preview. Tested the timeline at 1440, 1024, 390 and 320 px in both schemes. Opened the sidebar, merge strategy and comment menus at 320 px. Simulated a label removal in the browser only. No merge or comment was submitted. A conflicted PR was not available in this fixture.

## P3 Primer pull request history, 2026-12-30

Rebuilt the P3 image with the PR timeline change on theme base `58e189d` and infra `b875918`. Checked the [desktop view](screenshots/primer/history-pr-light.png), [mobile view](screenshots/primer/history-pr-mobile-dark.png) and [hover corners at 3×](screenshots/primer/history-pr-hover.png). Inspected light and dark screenshots at 1440, 1024, 390 and 320 CSS pixels. Mobile screens were emulated. The 320 px tab strip scrolls independently of the page.

- `npm run primer:check`, Compose config and rebuild, and `./scripts/smoke-test.sh --primer` passed (37 runtime checks).
- Playwright 1.66.1, `npm run test:image` passed 32 tests. The disposable admin write was skipped. `npm run test:image -- --browser=all --workers=3 --grep 'Primer PR |Primer history'` passed 12 cases in Chromium, Firefox and WebKit (both runs exited 0).
- Used the live single-commit PR for navigation, keyboard focus, copy feedback and hover. The copy test intercepted clipboard writes. A browser response variation added a second row to check grouped corners, separate author and committer, status and expandable body without changing the repository.

## P3 Primer commit history, 2026-12-29

Built the theme from `d9d07cb` plus the history change with infra `b875918`. The P3 image includes the history script as a private plugin resource. Checked the [desktop repository](screenshots/primer/history-repository-light.png) and [mobile file history](screenshots/primer/history-file-dark.png) against the seeded local instance. The same pages were captured in both modes. Phone widths were emulated.

- `npm run primer:check`, Compose build, health check and `./scripts/smoke-test.sh --primer` passed (37 checks). The deployed history stylesheet matched the checkout.
- Playwright 1.66.1, `npm run test:image` passed 29 tests and skipped the disposable admin write. One assertion compared absolute and relative URL strings. After comparing resolved links, `npm run test:image -- --last-failed` passed the remaining test. For the responsive check, sample both vertical positions in one layout pass to avoid comparing different animation frames during resize.
- On the final image, `npm run test:image -- --browser=all --workers=3 --grep 'Primer history'` passed all six cases in Chromium, Firefox and WebKit (exit 0).
- Checked desktop, tablet and phone layouts at 1440, 1024, 390 and 320 px. A browser-only response variation exercised multiple commits on one day, long messages, existing issue references, a signature badge and a pending check. The copy test captured the full SHA using a clipboard stub. Separately verified the manual copy prompt, timestamp tooltip, unchanged pull request tab and native table fallback in Chromium.

## P3 borders and field spacing, 2026-12-29

Checked Primer based on `c17b032` with infra `350342a` and viewer `e906b68`. Inspected computed border boxes and inset shadows in 46 page and interaction states, including repository settings, editor, search, administration, reviews and INTERLIS. Audited wrapped controls at 320, 390 and 820 px. An apparent collision between the open author filter and the underlying table was occluded by the menu. Focus, active tab indicators and Blame's age scale were intentionally preserved.

- `npm run primer:check`, Compose validation and rebuild, and all 36 runtime checks passed. All five served CSS files matched the checkout.
- Playwright 1.66.1, `npm run test:image` passed 24 tests (exit 0). The disposable admin write was skipped. `npm run test:image -- --browser=all --workers=3 --grep 'Primer form borders|Primer INTERLIS stage' --output=/tmp/edges-three` passed six cases across Chromium, Firefox and WebKit (exit 0).
- Reviewed light and dark captures of the file editor, mobile diagram, comparison and issue editor. An invalid export filename triggered a red border in each mode and editing it restored the normal border. Phone widths were emulated.

## P3 native selects, dashboard filter and diffs, 2026-12-29

Verified Primer based on `b4e0c19` with infra `350342a` and viewer `e906b68`. The shared inline Octicon replaces the previous Attributes-only mask. Checked the rendered search, preferences, merge, branch, webhook, custom field, editor, snippet, admin and INTERLIS toolbar/export selects. All reserved 32 px for the arrow. The previous-tag select was inspected in the upstream template only because the demo repositories had no tags. The dashboard form now has no border and the input has a single 1 px border and a visible focus outline.

- `npm run primer:check`, Compose validation and rebuild and `./scripts/smoke-test.sh --primer` passed (36 checks). The five served stylesheets matched the checkout.
- Playwright 1.66.1, `npm run test:image` passed 22 tests (exit 0) with the disposable-only admin write skipped. `npm run test:image -- --browser=all --workers=3 --grep 'Primer select|Primer diff|Primer viewer en|Primer repository and profile colours in dark' --output=/tmp/gbq-three` passed 12 cases in Chromium, Firefox and WebKit (exit 0). Coverage includes keyboard selection, the native fallback where forced colours are emulated, and layout at 1440, 1024, 390 and 320 px. Phone widths were emulated.
- Reviewed both schemes on the retained demo. Verified filtering, opened a review comment form and checked word-level insertions and deletions in an unsaved SQL preview. At 1440 px the first Split diff changed from four 286 px columns to two 48 px gutters and two 524 px code cells. Unified line numbers remained visible after horizontal scrolling at 390 px. No review comment or file change was submitted.

## P3 INTERLIS Attributes chevron, 2026-12-29

Verified the Primer change based on `d0b32df` with viewer `e906b68`. The 16 px chevron sits 8 px inside the select with 32 px reserved for the icon and spacing. The native select remains the click target. Chromium used its native arrow under emulated forced colours. Clicking the arrow opened the menu and keyboard type-ahead selected None and Own in both modes.

- Reviewed light and dark captures on the live diagram with the candidate styles in Chromium, Firefox and WebKit at 1440, 1024, 390 and 320 px. Phone widths were emulated. The rebuilt 8080 instance served identical icon and plugin CSS. Compose validation, `npm run primer:check` and all 36 runtime checks passed.
- Playwright 1.66.1, `npm run test:image` passed 20 tests (exit 0) with the disposable admin write skipped. `npm run test:image -- --browser=all --workers=3 --grep "Primer viewer en" --output=/tmp/gb-attrs-three` passed in all three engines (exit 0).

## P3 regular source and INTERLIS status, 2026-12-29

Verified Primer based on `bd78146` with infra `350342a` and viewer `e906b68`. Backed up the retained demo home while GitBucket was stopped. After the image rebuild on port 8080, the served CSS and source script matched the checkout. The installed viewer and settings checksums were unchanged. Port 8081 was left untouched.

- Compose validation, `npm run primer:check`, JS syntax and all 36 Primer runtime checks passed. Inspected a separate Neutral build for the expected font and the absence of Primer assets and the source extension. Neutral was not deployed.
- `npm run test:image` passed 20 Chromium tests with the disposable-only admin write skipped. `npm run test:image -- --browser=all --workers=3 --grep "Primer regular source|Primer status|Primer source|source ranges"` passed all 12 cases across Chromium, Firefox and WebKit. Tests covered line ranges, revision links, sticky line numbers and status alignment. The clipboard payload was captured with a test double.
- Reviewed light and dark SQL, Java and INTERLIS captures. Success and error states used demo models. A browser fixture simulated the incomplete-model warning. Icon and revision centres differed by less than 0.02 CSS px. The signed-in action row stayed on one line at 320, 390, 560, 768, 900 and 1440 px. Phone widths were emulated.

## P3 source line highlight, 2026-12-29

Checked the Primer change based on `a0dc3f8` with viewer `e906b68`. Converted the supplied display-profile screenshot to sRGB. The reference selection measured `#fffbdc`, the previous selection `#fff8c5`. Observed the new value in both running_totals.sql and Baum.ili in Chromium at 1440 × 900, and the unchanged dark selection in both. Diff row highlights use the same variable. Search matches and warning backgrounds keep their existing token.

- `npm run primer:check`, Compose validation, rebuild and all 35 runtime checks passed on port 8080. The three served stylesheets matched the checkout.
- Playwright 1.66.1, `npm run test:image` passed 18 Chromium tests with the disposable-only admin write skipped (exit 0). `npm run test:image -- --browser=all --workers=3 --grep "Primer source|source ranges"` passed all six cases in Chromium, Firefox and WebKit (exit 0). The tests include the light line colour in regular source and Blame, and both modes for INTERLIS at 320 px.

## P3 INTERLIS source, 2026-12-29

Checked Primer based on `a6b91bb` with viewer `e906b68` and infra `52b2b05` on the retained demo at port 8080. Backed up the installed JAR and settings before replacement. After rebuilding `gitbucket-p3:4.48.0-java25`, the installed JAR and both served stylesheets matched the local build and the settings checksum was unchanged. Port 8081 was left untouched.

- Viewer `tests/verify.sh` passed, including a standalone test of imported source paths, CRLF offsets and the manual copy fallback. Compose validation, `npm run primer:check` and all 35 Primer runtime checks passed.
- `npm run test:image` passed 18 Chromium tests (exit 0). The disposable-only admin write was skipped. `npm run test:image -- --browser=all --workers=3 --grep "Primer source"` passed in Chromium, Firefox and WebKit. It captures the clipboard payload with a test double, opens the commit URL, checks range selection in both directions and verifies the sticky gutter, palettes and compiler error jump.
- Reviewed light and dark Chromium captures of Baum.ili and the parcels.ili error on line 8. Checked the source header at 18 viewport widths from 320 to 1440 px in all three engines for de, en, fr and it. No clipping or overlap was detected. Phone widths were emulated.

## P3 INTERLIS object catalogue, 2026-12-29

Tested the Primer changes based on `8279eed` with viewer `e685dc6` and infra `52b2b05` in the retained 8080 demo. The installed JAR and settings were backed up first. The running JAR matched the build, the settings checksum stayed unchanged and the served plugin and Octicon styles matched the checkout. The original service on 8081 remained untouched.

- Viewer `tests/verify.sh` passed, including the wide four-column standalone fixture. The 320 px Italian test caught a clipped header extending 4 px beyond the catalogue. Constraining its hidden box fixed the overflow. Compose validation, image rebuild, `npm run primer:check` and all 35 Primer runtime checks passed.
- `npm run test:image` passed 17 Chromium tests (exit 0). The disposable-only admin settings write was skipped. `npm run test:image -- --browser=all --workers=3 --grep "Primer catalogue"` passed in Chromium, Firefox and WebKit (exit 0). It checks the labels and icons, both palettes, table layout and links to the superclass, highlighted source and selected UML class.
- Reviewed live Baum.ili captures in both modes at 1440, 390 and 320 px including the expanded model tree in German. Additional width checks in all three engines with de, en, fr and it at 320, 360, 375, 390, 420, 540, 768, 1024 and 1440 px found no horizontal overflow. At 320 px the attribute tables stacked while the role table kept its columns. Phone widths were emulated. No physical phone was tested.

## P3 INTERLIS UML diagram, 2026-12-29

Verified the Primer changes based on `2f23961` with viewer `1142f3b` and infra `52b2b05` on the retained demo. The new JAR matched the installed file, the settings checksum stayed unchanged and the server returned the exact viewer adapter CSS. The original service on 8081 was untouched.

- Viewer `tests/verify.sh`, `npm run primer:check`, Compose validation, the image rebuild and all 35 Primer smoke checks passed.
- `npm run test:image` passed 16 Chromium tests, including the viewer and read-only admin checks in four languages. The disposable-only settings write was skipped.
- `npm run test:image -- --browser=all --workers=3 --grep "Primer UML"` passed in Chromium, Firefox and WebKit. The test checks Baum.ili label clearance and role order, pointer input 5 px off the visible line, selection, zoom and SVG downloads in both modes.
- Reviewed Chromium captures in light and dark at 1440 and 390 px, including selection, relationship hover, zoom and both side panels. The fitted scale on a 316 px canvas was 45%. Switching to 100% requires panning on narrow screens. Checked mouse wheel feedback and transparent SVG and PNG exports. The clearance check covers the demo layout. Dense models can still have overlapping labels.

## P3 INTERLIS viewer controls, 2026-12-29

The retained GitBucket 4.48.0 demo used the updated viewer `1ed494f`, infra `52b2b05` and changes based on theme `3d8160a`. The original service on 8081 was left in place. The plugin JAR and settings were backed up before installation. The running JAR matched the build and the settings checksum stayed unchanged.

- `tests/verify.sh` passed in the viewer checkout, including compiler integration and the standalone viewer. `npm run primer:check`, Compose validation and the image rebuild passed. The server returned the exact icons and viewer adapter CSS from the checkout. All 35 checks in `./scripts/smoke-test.sh --primer` passed.
- `npm run test:image` passed 15 Chromium tests. The disposable-only system settings write was skipped. Viewer checks covered both modes, de/en/fr/it, keyboard interaction and focus return, Octicon masks, source, catalogue widths at 320, 390 and 1440 px, compiler diagnostics, line navigation and read-only admin form access.
- The four new viewer tests also passed in Firefox and WebKit with `npm run test:image -- --browser=firefox --grep "Primer viewer"` and the WebKit equivalent. macOS WebKit uses Option-Tab for navigating all controls. The initial Tab-only test skipped checkboxes, so the test now follows the same keyboard convention as the existing navigation checks.
- Chromium captures covered the selected class, catalogue, export dialog, mobile menus and compilation failure in both modes. Additional touch emulation in WebKit and Chromium checked the compact Italian toolbar at 320 px, preserving filters across resize, full screen, Escape and export dialog dismissal. No physical touch device was used.

## P3 Octicons and INTERLIS navigation, 2026-12-29

Tested changes based on theme `ab701b5` and infra `52b2b05` on the retained GitBucket 4.48.0 demo.

- `npm run primer:assets` and `npm run primer:check` generated and verified the local assets. The bundle contains 30 distinct Octicons. In infra, Compose validation, the rebuild with `docker compose up -d --build --wait gitbucket` and all 35 checks in `./scripts/smoke-test.sh --primer` passed. The served icons and plugin CSS matched the source files byte for byte.
- Chromium checked all 144 combinations of Source, UML Diagram and Object Catalogue in German, English, French and Italian at 320, 390, 540, 768, 1024 and 1440 px in light and dark. The active line met the divider, the links stayed on one row and no horizontal page overflow was detected. Separate checks covered keyboard focus, hover, returning from full screen and preserving the selected class after visiting the catalogue.
- `npm run test:image -- --browser=all --workers=3` passed 33 tests across Chromium, Firefox and WebKit. Three admin writes were skipped on the retained demo. The tests compare the rendered masks with the installed SVGs, check selected and unselected filter entries, and verify icon changes on entering and leaving full screen with Escape. The copy confirmation test stubs clipboard writes so the system clipboard remains unchanged.

## P3 Primer alignment and filters, 2026-12-29

Tested changes based on theme `d5c19bc` and infra `52b2b05` on the retained GitBucket 4.48.0 demo.

- `npm run primer:check` verified four assets. In infra, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` passed all 35 runtime checks. The four changed component stylesheets and generated icons served on port 8080 matched their sources byte for byte.
- `npm run test:image -- --browser=all --workers=3` passed 30 tests across Chromium, Firefox and WebKit. The three tests that write admin settings were skipped. New assertions cover the header and its icons, active row radius, search borders, status counts, filter states, metadata alignment, bulk selection and tab positions.
- Captured nine before/after pairs in Chromium, including guest issues, collapsed navigation, repository actions, pull request tabs and authenticated dark lists from 320 to 1440 px. Checked both search focus outlines and opened and closed all six filters by keyboard in both colour modes. Emulated touch at 320, 390, 768 and 1440 px to check 44 px controls and horizontal overflow.

## P3 Primer colour review, 2026-12-29

Tested changes based on theme `fa780ef` and infra `52b2b05` on the retained GitBucket 4.48.0 demo.

- `npm run primer:check` verified four assets. In infra, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` passed with 35 runtime checks. The shell, controls and content stylesheets on port 8080 matched their source files.
- `npm run test:image -- --browser=all --workers=3` passed 27 tests across Chromium, Firefox and WebKit. Three admin writes were skipped. New checks cover both colour modes for profile text, branches, commit details, wiki, comparison and merge surfaces, closed issues, icons, pagination, sign-in, the commit form, code separators and the INTERLIS catalogue.
- Checked 35 views and states in Chromium for remaining fixed colours and captured 15 details in both modes from the packaged image. The sampled project label and priority colours, Blame age borders and Ace palette were unchanged. The closed issue and mergeable pull request were verified on the demo. Closed and merged pull request badge classes were checked against the templates and simulated in the browser on the open pull request. No pull requests were changed.

## P3 Primer dropdown checkmarks, 2026-12-29

After rebuilding the image from theme base `a296852`, all 35 runtime checks and 21 browser tests passed. Three admin writes were skipped on the retained demo. Chromium, Firefox and WebKit verified the selected label checkmark changes from `#9198a1` to `#59636e` when switching from dark to light with the menu open. In Chromium the colour swatch remained 41 px from the menu edge in both modes.

## P3 Primer menus, active navigation and source numbering, 2026-12-29

Tested changes based on theme `5c75c1f` and infra `52b2b05` with Node 22.23.1 and Playwright 1.66.1.

- `npm run primer:check` verified four assets. In infra, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` passed with 35 runtime checks. All five changed component stylesheets on port 8080 matched the sources byte for byte.
- `npm run test:image -- --browser=all --workers=3` passed 21 cases in Chromium, Firefox and WebKit. Three admin writes were skipped on the retained demo. The tests cover the 800-weight wordmark on hover, active navigation, line ranges, search offsets and all six issue filter menus at 1440, 1024, 768, 390 and 320 px. Each width loads the page independently. Separate live resize checks in Firefox and WebKit opened the author menu after switching from 768 to 390 px.
- Visual checks covered light and dark menus, 14 px colour swatches including white, and SQL, Java and INTERLIS sources. Additional checks covered branch and tag switching, native search selection, profile actions, bulk editing and single-issue labels. The browser and operating system control the native option popup. No manual screen reader audit was performed.

## P3 Primer navigation and repository lists, 2026-12-29

Tested the changes based on theme `9a5b0a4` and infra `52b2b05` with Node 22.23.1 and Playwright 1.66.1. The following commands exited with 0 on the final run.

- In infra, `docker compose config --quiet`, `docker compose up -d --build --wait gitbucket` and `./scripts/smoke-test.sh --primer` passed all 35 runtime checks. The three CSS files served on port 8080 matched their sources byte for byte.
- In the theme checkout, `npm run primer:check` verified four assets. `npm run test:image -- --browser=all --workers=3` passed 15 tests across Chromium, Firefox and WebKit at 1440 × 900. The three admin writes were skipped on the retained instance. The tests accept HTTP 304 for revalidated CSS and use Option-Tab for link navigation in macOS WebKit.
- The sidebar tests substitute 1, 12, 888 and 8888 in the rendered counter. They check that the icon and count stay visible without overlapping or moving on hover. The link retains its accessible name and keyboard focus reveals the label. No manual screen reader audit was performed.
- On a separate seeded instance with one published release and a second tag, `GITBUCKET_URL=http://localhost:18087 DISPOSABLE_GITBUCKET=yes npm run test:image -- --grep 'single divider|admin settings' --browser=all` passed six tests. Only this temporary instance received admin writes.
- Chromium screenshots at 1440, 1024 and 390 px widths covered the header, clone URL, sidebar, branches and empty and populated release lists. The header shares one bottom border and measured 64 px on desktop and 52 px on mobile. The clone URL and copy button used matching borders in both modes. At 390 px the release columns stacked without a vertical divider.

## P3 single-image checks, 2026-12-29

GitBucket 4.48.0 on Linux ARM64, infra 5b0f0de, theme fc1950f and test changes fbc778e. Node 22.23.1, Playwright 1.66.1, Chromium and WebKit. All commands below exited successfully. See the [runtime evidence](../../gitbucket-infra/docs/p3.md).

- `npm run primer:assets`, `npm run primer:check` and `node scripts/design-system.mjs --check` verified the generated files and the offline guide. Neutral CSS matches the P2 source byte for byte.
- `npm run test:image` and `npm run test:image -- --browser=webkit` each passed four cases per theme on a disposable seeded instance at port 18083 with `DISPOSABLE_GITBUCKET=yes`. For Neutral the expected theme was `EXPECT_THEME=modern`. The test used the same volume across builds.
- At 1440 × 900 the tests opened real repository, pull request diff, catalogue, source, UML and issue form URLs. They checked both initial color preferences and a live change. The unsaved title survived. Diagram selection, zoom, pan and the SVG node survived light → dark → light. Neutral stayed light. Admin saves of old, custom and empty CSS had no effect on the active import.
- On the retained installation at port 8080, Chromium passed all three read-only cases. The write case was intentionally skipped there.
- For the development lab, `npm run test:primer` passed 23 cases and `npm run primer:report` captured all nine views before migration. The separate lab on port 18085 passed 43 legacy Chromium cases with `npm run test:theme` in a disposable working copy, including responsive views from 320 to 1440 px. The fonts test also passed after adding the guard against writing P3 settings. The standalone live CSS helper restored the initial token and admin setting.

These checks cover browser rendering and interaction on the local demo. They do not establish full accessibility conformance or Firefox compatibility.

## P0 and P1 historical checks

For P2 see [Primer](PRIMER.md) and the [review record](PRIMER_REVIEW.md). This document covers Neutral.

Executed on **2026-12-25** against the real local GitBucket preview; last updated after the brand-blue header change.

## Source revisions tested

- Theme CSS/fonts: `1ad9603` (`feat: add modern light theme and local fonts`)
- Theme tests/screenshots: `afb3edd` (`test: add real GitBucket theme validation and screenshots`)
- Blue header CSS: `96079f5` (`feat: apply brand-blue header with accessible contrast`)
- Blue header tests/screenshots: `d0b2fea` (`test: cover accessible blue header and refresh screenshots`)
- Infra runtime/fixtures: `f6d72fd` (`feat: add pinned GitBucket runtime and synthetic fixtures`)

The commits after those revisions are documentation/agent-guidance changes only; they do not alter the tested runtime or CSS.

## Environment

- Apple Silicon Mac, host `arm64`; Docker server `aarch64` (native, not emulated).
- Docker 29.9.2, Docker Desktop 4.97.0, Docker Compose 5.6.1.
- GitBucket 4.48.0, unmodified official WAR on embedded Jetty 10.0.26.
- Eclipse Temurin Java `25.0.5.1+2`, `25-jre-noble` index digest pinned; Caddy 2.10.2-alpine; H2 2.5.250 bundled in the WAR.
- Playwright 1.66.1 with Chromium `161.0.8219.4` (Playwright's headless Chromium); Node.js 22.23.1.
- Only synthetic fixtures from `seed/seed.py`: user `mira`, public `datenwerkstatt/civic-data`, private `mira/field-notes`, the open issue #1, closed issue #2 and pull request #3. No real data or credentials.

## Commands actually executed

| Command | Working directory | Result |
| --- | --- | --- |
| `docker compose config --quiet` | `gitbucket-infra` | Exit 0; rendered config keeps only `127.0.0.1:${GITBUCKET_PORT:-8080}` published, app volume named, theme bind read-only, no privileged service. |
| `docker compose up -d --build` | `gitbucket-infra` | Exit 0 on a clean volume; runtime built from the checksum-pinned WAR; GitBucket and Caddy healthy; init-theme exited 0. |
| `./scripts/seed.sh` | `gitbucket-infra` | Exit 0; 2 users, 1 group, 3 repositories, 2 non-PR issues and 1 PR. A second run exited 0 without duplicate data and without changing the GitBucket container ID. |
| `./scripts/smoke-test.sh` | `gitbucket-infra` | Exit 0; **23 PASS / 0 FAIL** runtime assertions. |
| `node tests/p0-live-css.mjs` | `gitbucket-modern-theme-plugin` | Exit 0; four PASS lines: token change after refresh, token restoration, admin toggle off, admin toggle on. GitBucket container ID and `StartedAt` unchanged. |
| `npm run test:theme` | `gitbucket-modern-theme-plugin` | Exit 0; **11 passed, 0 failed** in 1.9 minutes (one worker, Chromium; latest run after the blue header change). |
| `docker compose down` then `docker compose up -d` | `gitbucket-infra` | Earlier P0 run passed: issue #1 and PR #3 (including head SHA) persisted; the native CSS import was retained. |
| `THEME_DIR=/tmp/does-not-exist docker compose ... up --no-start` | `gitbucket-infra` | Earlier P0 negative check failed as intended with `bind source path does not exist`; no empty directory was created. |

The final local preview was left running after the checks, healthy and with the theme import enabled.

An operational mount detail was handled during this pass: switching Git branches temporarily replaced the theme directory, after which Docker Desktop's existing Caddy bind mount was empty and `/__theme/modern.css` returned 404. `docker compose restart caddy` (in `gitbucket-infra`) restored the read-only mount; GitBucket was not restarted. Normal CSS edits do not need this and no rebuild is involved. The theme README documents the remedy.

## Playwright tests executed

`npm run test:theme` passed these eleven tests (one worker, no retries):

1. **Capture standard-theme baseline and themed screenshots at 1440, 1024 and 390 px** — disables the theme through GitBucket's native admin form, captures all four required views at 1440×900, 1024×768 and 390×844, enables the theme again, recaptures the same fixtures/viewports, and restores it in `finally`.
2. **Capture additional real views, login, admin, dropdown, dialog and mobile menu** — login page (anonymous), source view, issue list, PR conversation, repository settings, admin system settings, open Watching dropdown, fork facebox dialog, and the 390 px mobile navigation drawer.
3. **Capture themed responsive screenshots at 1024 and 390 px** — the four required views at the two narrower viewports.
4. **Load local fonts and tokens without external requests** — checks the actual request/response log for same-origin-only traffic and successful `/__theme/` CSS and Inter/JetBrains font responses; checks `document.fonts`, the token values, `no-store` and CSS MIME, no remote `url()`/`@import` in the CSS, and computes 16 targeted token contrast ratios (including the header palette).
5. **Uses the brand-blue header with readable controls, white focus rings and light dropdowns** — verifies the computed header/logo/navbar background `#2b5c8a`, white title/nav/icon/caret colours, white search field with dark text and secondary placeholder, hover state, keyboard focus rings on logo/search/top-level nav, a white floating dropdown menu with dark entries, and the blue two-row header at 390 px.
6. **Login keeps keyboard focus visible, labels associated and errors readable** — checks initial autofocus and Tab order on the login form, the 3 px / 2 px blue focus ring on username, password and submit; submits a wrong password, checks the readable error and its error role, then signs in successfully.
7. **Renders and navigates the core repository, issue and pull-request views** — Dashboard → Repositories → repository README; Java source render (20 lines, syntax token colours); commit history (four rows, non-wrapping dates); issue list search (`We've found 1 issue`) → issue detail comments/labels; pull requests → conversation → Files Changed → three real diff files and the addition background colour.
8. **Keeps dropdowns, the fork dialog, the clone control and copy interaction working** — opens/closes the Watching and branch menus, opens/closes the fork facebox dialog, reads the clone URL, clicks the copy control and reads the value back from the clipboard.
9. **Keeps repository settings and administration pages styled and operable** — checks the admin plugins page and a real GitBucket plugin panel, repository settings tabs, the existing description value, a 40 px input and the Apply button.
10. **Keeps responsive pages usable with internal scrolling and an opening mobile menu** — asserts no page-level horizontal overflow at 1024 and 390 px for five views; checks internal horizontal scrolling for the file table, diff text and source view; opens the mobile sidebar from the header toggle.
11. **Renders the displayed theme surface in the real admin page** — verifies the native `userDefinedCss` value, primary button colour, label association, Inter body font, page wash colour and no page-level horizontal overflow.

## Responsive results

- 1440×900: all four required views fit the page width; captured for baseline and theme. The blue header, white foreground, search field, hover and focus states were checked in the browser.
- 1024×768: the theme's shell, content, tabs, buttons and controls fit; diff/source content scrolls inside its own region. No page-level horizontal overflow.
- 390×844: the blue header stacks to two 56 px rows; sidebar is off-canvas and can be opened from the header; content uses 16 px padding. No page-level horizontal overflow at 390 px.
  - Repository file table becomes an internal horizontal scroller at 390 px (minimum content width 660 px) instead of squeezing names/messages.
  - Diff blocks scroll horizontally inside `.diffText`; diff file headers wrap the Ignore Space / Show notes / View controls instead of clipping them.
  - Source `.prettyprint` blocks scroll horizontally.
  - Issue/PR search forms use a full-width input group; the tab strip and search clear their floats.
- A touch-enabled Chromium context (`hasTouch`/`isMobile`, 390×844) reported
  `(pointer: coarse)` true and navigation rows at 44 px, confirming the
  coarse-pointer rule. No physical touch device was used.

## Before/after screenshot inventory

**33 PNG files, about 3.4 MB**, all captured from the real GitBucket UI.

- `docs/screenshots/before/`: 12 files — Dashboard, Repository Code, Issue Detail and PR Diff at 1440×900, 1024×768 and 390×844, with the standard GitBucket theme via native `userDefinedCss` cleared.
- `docs/screenshots/after/`: 21 files — the same 12 fixtures/viewports with the theme, plus login, source Java file, issue list, PR conversation, repository settings, admin system settings, open Watching dropdown (1440×900), fork dialog (1440×900) and mobile menu (390×844).

The before/after pairs use the same seeded issue/PR/repository, same browser, same viewport and same logged-in demo user. The screenshot test's native admin toggle restores the theme after the run.
All after screenshots were regenerated after the brand-blue header change; the before set remains the unmodified standard GitBucket appearance.

## Contrast checks (tokens, computed in the browser)

The test reads these custom-property pairs and computes WCAG relative-luminance contrast. These are token-pair calculations, not a full rendered-page audit. Ratios below are rounded to two decimals.

| Pair | Minimum target | Measured |
| --- | --- | --- |
| main text `#25313c` on `#ffffff` | 4.5:1 | 13.26:1 |
| secondary `#5b6673` on functional `#f3f5f7` | 4.5:1 | 5.35:1 |
| primary action text `#ffffff` on `#2b5c8a` | 4.5:1 | 7.00:1 |
| selected navigation `#2b5c8a` on `#eaf1f8` | 4.5:1 | 6.14:1 |
| focus ring `#0b5fff` on `#ffffff` | 3:1 | 5.13:1 |
| control border `#7c8793` on `#ffffff` | 3:1 | 3.66:1 |
| success `#276749` on `#ebf5ef` | 4.5:1 | 6.03:1 |
| warning `#8a5700` on `#fff4db` | 4.5:1 | 5.58:1 |
| error `#b42318` on `#fef3f2` | 4.5:1 | 6.05:1 |
| header foreground `#ffffff` on `#2b5c8a` | 4.5:1 | 7.00:1 |
| header foreground `#ffffff` on hover `#234e75` | 4.5:1 | 8.68:1 |
| header foreground `#ffffff` on pressed `#1d4162` | 4.5:1 | 10.58:1 |
| header focus ring `#ffffff` on `#2b5c8a` | 3:1 | 7.00:1 |
| header search text `#25313c` on `#ffffff` | 4.5:1 | 13.26:1 |
| header search placeholder `#5b6673` on `#ffffff` | 4.5:1 | 5.84:1 |
| header boundary `#2b5c8a` against `#ffffff` | 3:1 | 7.00:1 |

The suite's assertions use the same minimum thresholds. The design-system reference's appendix was the source of the semantic roles; the test recomputes the values from the live CSS custom properties. Issue-label colours (for example GitBucket's `enhancement` label) are inline, contrast-aware colours generated by GitBucket and were not replaced.

## Defects found during the visual/functional pass and corrected

- A broad `.head .pull-right` flex rule matched the nested Watching `<ul class="dropdown-menu pull-right">`, forcing the menu open on every repository page. Scoped to `div.head > .pull-right`.
- At 390 px the repository file table squeezed commit messages to fragments. Added a self-scrolling block table with a 660 px minimum content width.
- The diff table at 1024/390 px overflowed its container and clipped file-header controls. Set the outer table to fixed layout, kept `.diffText` as the internal scroller, and stacked file-header controls on narrow screens.
- A fixed 300 px search input pushed the mobile issue/PR search controls off-screen; made the input group flex to its container and cleared the floated tab strip.
- The mobile sidebar toggle added `sidebar-open` but the sidebar stayed at `translateX(-232px)` because of selector specificity. Corrected the transform rule and matched the content slide to 232 px.
- GitBucket HTML-escaped quoted characters inside the inline user-defined CSS style. Switched the initializer to the valid unquoted `@import url(/__theme/modern.css);` form (also documented in infra).
- Clearing the native CSS setting removes the key from `gitbucket.conf`, which would have made an unconditional initializer re-enable the theme on restart. Added a one-time `.theme-css-initialized` marker in the named volume.
- The Caddy image's file capability made `cap_drop: ALL` fail at container exec. Removed only that capability drop for Caddy and kept `no-new-privileges`; documented the exception.
- The header's inline black icon colours and the sign-in panel shadow were corrected to token roles/neutral styling in the theme.
- Issue search results use a separate result layout, not the issues table; the test now asserts the real "We've found 1 issue" text and result link. Highlight marks use the warning token.
- The header was recoloured from white to Datenwerkstatt action blue at the user's request. Logo mark, wording, navigation, carets/icons and focus states were switched to white or darker header tones; the search field became white; header dropdowns remain white. The new header test and token contrast checks cover this, and all after screenshots were regenerated.

## Not executed / remaining limits

- No native **AMD64** run; AMD64 is manifest-verified only. No host architecture emulation tests.
- No Firefox, WebKit or native Safari playthrough; no physical touch device.
- No screen-reader pass, no complete keyboard-trap/dialog-semantics audit and no full WCAG conformance claim. The theme is CSS-only and does not replace GitBucket's JavaScript widgets.
- No full upstream GitBucket functional test suite; only the targeted real-instance checks above and the 23 smoke assertions ran.
- No plugin-JAR build/install smoke test was attempted; P4 and the business plugins are out of scope. The plugin architecture is a source review documented in the infra repository.
- The admin page is long at 1440×900 (the complete form is taller than the viewport) and scrolls normally; this is GitBucket's existing form structure under the design-system font/control sizing, not a hidden overlay or page-level overflow.
- No automatic browser reload/watch plugin was added; the required workflow is save + refresh.

## How to reproduce

```bash
cd gitbucket-infra
docker compose up -d --build
./scripts/seed.sh
./scripts/smoke-test.sh

cd ../gitbucket-modern-theme-plugin
npm ci
npm run test:install
npm run test:theme
```

The contrast tokens, screenshot test and live checks all require the real seeded preview. The normal CSS loop still needs only save + browser refresh; none of the Node/Playwright tooling is loaded into GitBucket.

## 2026-12-26 — Repository typography and alignment

Working tree based on 05b70a5, Playwright 1.66.1, Chromium 161.0.8219.4. Both commands exited 0.

- `npm run test:theme -- tests/theme.spec.ts` passed 8/8, including a new first-row check for height, timestamp size and alignment within 1 px.
- After adjusting the signed-in toolbar, `npm run test:theme -- tests/theme.spec.ts -g 'renders and navigates|keeps dropdowns|keeps responsive'` passed 3/3.

Captured the signed-in repository and issue list on ports 8081 and 8080 at 1440×900, 1024×768 and 390×844 without page overflow. File rows measured 37 px stock and 38 px themed at all three widths. Refreshed the corresponding themed repository screenshots and desktop issue list directly from the preview. Skipped the admin-toggle screenshot suite and other browsers.

## 2026-12-26 — Navigation selection and form focus

Working tree based on 3b9622f, Playwright 1.66.1, Chromium 161.0.8219.4. `npm run test:theme -- tests/theme.spec.ts` passed 9/9 (exit 0) after replacing a shorthand property string comparison with individual outline property checks.

Checked the active sidebar, tabs and issue filters, simultaneous selection and keyboard focus, mouse focus on issue search, stable password field bounds on Tab, and the white header ring. Compared the login, dashboard, repository and issues at 1440×900, 1024×768 and 390×844 on ports 8081 and 8080. No page overflow in the themed captures. Updated those themed desktop screenshots and the responsive dashboard and repository captures. The separate screenshot suite, other browsers and screen readers were not run.

## 2026-12-26 — Spacing, forms and responsive toolbars

Working tree based on 0b16eb2, Playwright 1.66.1, Chromium 161.0.8219.4. `npm run test:theme -- tests/theme.spec.ts` passed 10/10 (exit 0). The new touch regression test opens all six issue filters at 320, 390 and 820 px and checks horizontal menu bounds, the repository heading, tablet account menu and clone control height.

Compared the original on 8081 and theme on 8080 at 1024×768, 390×844 (touch emulation) and 1440×900 for repository files, issues, settings, login and mira/sql-katas pull requests. The themed views stayed within the viewport. Additional touch checks on files, settings, issues and pull requests at 320, 360, 390, 430, 768, 820, 991, 1024 and 1440 px found no page-level horizontal overflow. Checked that selecting and clearing all issues restores the mobile filter grid. Updated themed repository, settings, issues and login captures directly. The separate screenshot suite, other browsers and physical devices were not tested.

## 2026-12-26 — Compact phone toolbars

Based on ca156d1. Playwright 1.66.1, Chromium 161.0.8219.4. `npm run test:theme -- tests/theme.spec.ts` passed 10/10 (exit 0), including phone header height, account dropdown, issue search and create alignment, 44 px touch button and filter menu bounds.

At 390×844 with touch emulation, the first result area moved from y=517.5 to 377.5 on mira/sql-katas issues and pulls. The civic-data latest commit moved from y=388.5 to 312.5. Measured against the previous stylesheet using a browser request override. Checked for horizontal overflow on files, issues, pull requests and settings at 320, 360, 375, 390, 430, 540, 667 and 767 px. Captured stock and themed mobile views directly on 8081 and 8080. Skipped the separate screenshot suite, physical devices and other engines.

## 2026-12-26 — Compact mobile file toolbar

Based on f507c74. Chromium 161.0.8219.4 with Playwright 1.66.1. `npm run test:theme -- tests/theme.spec.ts -g 'keeps touch toolbars|keeps responsive|keeps dropdowns'` passed 3/3 (exit 0). The touch test checks the 92 px toolbar at 390 px, file actions, copying the full clone URL and branch menu bounds at 320 and 390 px.

Compared 8081 and 8080 at 320, 390 and 430 px with touch emulation. On civic-data/main at 390 px the latest commit starts at y=264.5 (previously 312.5). At 320 px and on feature/parcel-metrics at 390 px the toolbar still wraps. Checked branch menu bounds on both branches. Only targeted tests ran, without other engines or physical devices.

## 2026-12-26 — Activity and list typography

Based on 84159ce. Chromium 161.0.8219.4, Playwright 1.66.1. `npm run test:theme -- tests/theme.spec.ts` passed 11/11 (exit 0). New computed style checks cover activity sizing, repository titles and spacing, issue titles and metadata, reading text and commit history.

Compared authenticated stock and themed views at 1024×768, 1440×900 and 390×844 (touch emulation on phones). No page-level overflow observed on feed, repositories, issues, commits, files, issue detail, PR conversation or PR diff. At 1024 px the first stock/themed rows measured 61/67 px (feed), 87/88 px (repositories), 69/68 px (issues) and 58/63 px (commits). Captured views directly on ports 8081 and 8080. The separate screenshot suite, other browsers and physical devices were not run.

## 2026-12-26 — Collapsed sidebar

Based on 6215a10. Chromium 161.0.8219.4, Playwright 1.66.1. `npm run test:theme -- tests/theme.spec.ts -g 'centres the collapsed|uses the brand-blue|keeps responsive'` passed 3/3 (exit 0). On mira/sql-katas/issues/priorities at widths 768, 1024 and 1440 px the mini logo and all ten tool icon boxes centred at x=25 px. Hovering the branch count left all centres unchanged. Captured sidebar-collapsed-1024x860.png at 2x. Other browsers and the full suite were not run.

## 2026-12-26 — Collapsed sidebar counters

Based on f5cb647. Chromium 161.0.8219.4, Playwright 1.66.1. `npm run test:theme -- tests/theme.spec.ts -g 'centres the collapsed'` passed 1/1 (exit 0). At 1024 px the issue count and icon share the same vertical centre before and during hover. Refreshed the collapsed sidebar capture. Only this targeted test ran.

## 2026-12-26 — Right-aligned compact counters

Based on 6ae833f. Playwright 1.66.1, Chromium 161.0.8219.4. `npm run test:theme -- tests/theme.spec.ts -g 'centres the collapsed'` passed 1/1 (exit 0). Simulated counts 1, 42, 123 and 888 end at x=46 px inside the 50 px rail. The targeted test covers leftward growth, clearance above the icon and hover stability. Other browsers and the full suite were not run.

## 2026-12-26 — Counter top inset

Based on 547d9cd. Chromium 161.0.8219.4, Playwright 1.66.1. `npm run test:theme -- tests/theme.spec.ts -g 'centres the collapsed'` passed 1/1 (exit 0). Checked the 2 px top inset, 16 px glyph clearance, right alignment and hover stability in the collapsed sidebar. Only the targeted test ran.

## 2026-12-26 — Matching counter insets

Based on ff3cff2. Chromium 161.0.8219.4, Playwright 1.66.1. `npm run test:theme -- tests/theme.spec.ts -g 'centres the collapsed'` passed 1/1 (exit 0). Measured 2 px from the top and right link edges for simulated values 1, 42, 123 and 888. Only the targeted test ran.

### Management list typography

- Compared the stock and themed previews for mira/sql-katas at 1440, 1024 and 390 CSS px in Chromium. The first label row at 1024 px went from 79 to 59 px. Counts and actions stay on one line. At 390 px the priority description wraps separately from actions. Opened Edit and New for both lists without saving.
- Checked Wiki metadata (13 px), page links (14 px) and body paragraphs (16 px). The demo milestone list was empty. A separate temporary GitBucket 4.48.0 instance served one and two synthetic milestones with the local stylesheet injected by Playwright. Checked title, date, description and progress sizes, and document width at 390 and 1440 px.
- The paired captures in screenshots/compare show stock on the left and themed on the right. Desktop crops use a 1024 px viewport. The populated milestone comparison uses the temporary instance. No other browser engines or manual accessibility checks were run for this change.
- `npm run test:theme -- tests/theme.spec.ts` passed all 13 tests, including the new management list regression test.

### Commit view and OpenMono, 2026-12-26

- Chromium via Playwright, based on b5bfc5a. `npm run test:theme -- tests/theme.spec.ts` passed 14/14 (exit 0). After correcting the split column widths, `npm run test:theme -- tests/theme.spec.ts -g "centres commit|core repository|responsive pages"` passed 3/3 (exit 0).
- Compared the signed-out mira/sql-katas initial commit at 1440, 1309, 1024 and 390 CSS px in both modes. The paired screenshots in screenshots/compare show stock left and theme right. At 1309 px the first file's name, checkbox labels, boxes and View centres matched. Chromium platform fonts confirmed OpenMono Regular for code and gutters and Bold for the full hash. Used Space and mouse clicks on all three checkbox types and Enter on Split.
- Verified PR 3 and main...feature/parcel-metrics in civic-data, plus a temporary GitBucket wiki with two Home revisions at 1440, 1024 and 390 px. Rechecked PR and branch Split widths at 1309 px. Wiki used a local stylesheet injected by Playwright. No other browser engines tested.

2026-12-26, Chromium on f4b47c4 plus toolbar changes. Measured the 8 px Patch gap and 1 px shared borders at 390, 1024, 1309 and 1440 px. `npm run test:theme -- tests/theme.spec.ts -g "centres commit|keeps dropdowns|keeps touch toolbars"` passed 3/3 (exit 0). Detail captures in screenshots/after/bar-*.png.

### Button spacing audit, 2026-12-26

- Based on a50eb3b. Checked 54 signed-in local preview paths in Playwright Chromium at 1440 and 390 CSS px for adjacent visible buttons on the same row. Measured nearby consecutive pairs in DOM order, looking for 8 px gaps or 1 px shared edges. This does not cover every plugin, permission combination or hidden dialog.
- Opened issue and pull request title editing, label and priority creation, Wiki edit and history, and file actions. Checked admin users and group forms without submitting. Confirmed the file editor footer stays on one line at 1440, 1024, 390 and 320 px. See screenshots/compare/toolbar-comparison.png and toolbar-mobile.png for stock (left) and themed (right) browser captures.
- The first run caught a wrapped editor footer and a transient diff colour mismatch. Cleared the floated form content before laying out file actions. Changed the colour assertion to Playwright's retrying CSS check with the same expected colour.
- Final `npm run test:theme -- tests/theme.spec.ts` passed all 15 tests (exit 0).

2026-12-26 on 9c76833 plus the border fix. Chromium checked mira/sql-katas commit 720390a expanded and collapsed at 1309 px and expanded at 1440, 1024, 390 and 320 px. See screenshots/after/commit-borders.png. The targeted run of `npm run test:theme -- tests/theme.spec.ts -g "centres commit actions|renders and navigates|keeps responsive pages"` passed 3/3 (exit 0), including border checks in Unified and Split.

### Shared header and body edges, 2026-12-26

Based on c46bc86, Chromium. Reviewed computed edges across 54 signed-in paths and six admin paths at 1440 and 390 px. Checked editor and Markdown examples against stock at 1309 px and mobile at 390 px (screenshots/compare/edge-ed.png, edge-md.png, mobile-edge-ed.png). Issue and PR comment panels already had one separator. The file removal preview on mira/sql-katas/README.md stayed empty on both servers with a JavaScript split error. The ID-based diff border override there is unverified. No deletion submitted.

`npm run test:theme -- tests/theme.spec.ts -g "single edge|centres commit actions|renders and navigates|separates independent"` passed 4/4 (exit 0).

### Radius consistency, 2026-12-26

Chromium, based on 7f14486. Ran `npm run test:theme -- tests/theme.spec.ts` (exit 0, 17 passed). Checked selected computed radii across 63 distinct signed-in, admin and guest paths at 1440 and 390 CSS px. Opened the issue filter by keyboard at both widths, hit-tested the bottom of its menu and checked the focused date field and calendar addon. Compared stock and themed desktop excerpts at 1309 px and mobile labels at 390 px (screenshots/compare/radii.png and radii-labels-390.png). The audit covers the local fixtures, not every plugin or dynamic state.

### Border audit and uniform table rows, 2026-12-26

Compared visible computed CSS borders in Chromium on 63 local routes (56 viewer, 6 admin, 1 guest), stock and themed at 390 and 1440 CSS px. Regular themed frames use 1 px. Branch table header separators changed from stock 2 px #F4F4F4 to 1 px #D9DFE5. Remaining colour exceptions include the calendar addon (#D2D6DE), merge selector (#767676), sidebar search wrapper (#374850) and Wiki placeholder (dashed #DDDDDD). The survey excludes shadows, focus outlines and unopened states.

See screenshots/compare/borders.png for stock and theme excerpts. The README test checks borderless OpenMono inline code and white odd and even rows at both widths. No Bootstrap .table-striped instance appeared in the sampled views, so that override was reviewed in CSS only.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (17 passed).

### Neutral borders and dashboard search, 2026-12-26

Compared computed borders in Chromium across the same 63 local routes on stock and themed GitBucket at 390 and 1440 CSS px. Reviewed neutral exceptions including the branch counter divider, merge separator, disabled pagination, Wiki toolbar and editor selects. State colours, the Ace caret and blame markers remain separate. Confirmed a borderless dashboard search wrapper during blue input focus. Measured 4 px between editor selects at 768, 1024 and 1440 px and no page overflow at these widths or 390 px. See screenshots/compare/borders-unified.png for the paired desktop excerpts. The new Playwright check covers the dashboard, attached calendar and single file upload frame.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (18 passed).

### Control heights, 2026-12-26

Measured visible inputs, buttons, dropdowns and input addons on 63 local routes in Chromium, stock and themed at 1440 and 390 CSS px. Outside the top navigation, the themed sample had 633 compact controls at 32 px and 340 regular controls at 36 px across the two widths. The two remaining observations were the file finder's 21 px close symbol. Repeated controls count once per occurrence. Checked field and addon alignment on milestone creation and issue search, and checked focus on those fields and the merge selector at both widths. See screenshots/compare/control-heights.png and control-heights-390.png for stock and themed excerpts at 1309 and 390 px respectively.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (18 passed).

### Control typography, 2026-12-26

Compared computed font sizes and weights for visible controls on 63 local GitBucket routes at 1440 and 390 CSS px in Chromium, stock and themed. Checked placeholder sizes and opened the branch and issue author filters at both widths. Ordinary one-line controls retained 32 and 36 px heights. The file finder close symbol remains 21 px. Excluded Ace's internal text capture element from the textarea comparison. Native platform menu rendering was outside this check. The paired desktop and mobile excerpts in screenshots/compare/control-type.png and control-type-390.png use 1309 and 390 px viewports.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (19 passed).

### Control alignment, 2026-12-26

Compared 63 local paths in Chromium at 1440 and 390 CSS px on both servers. For visible button contents, estimated the bounding box of contrasting pixels inside each border. At 1x resolution the horizontal and vertical offsets were within 1 px for all 207 sampled icon-only controls in themed page content. Repeated controls count per occurrence. Text bounds vary with ascenders, descenders and browser rasterisation. All 18 themed input group attachments shared their input's vertical centre. At 1440 px the editor selects share the Code button's centre and at 1024 and 768 px the three selects remain together on the next row.

The desktop excerpts in screenshots/compare/control-icons.png (3×) and control-centres.png (2×) include centre guides for inspection only. The date example uses an unsaved sample value.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (19 passed).

### Native choice alignment, 2026-12-26

Compared stock and themed GitBucket on 63 local routes at 1440 and 390 px with a fine pointer and at 390 px with touch emulation in Chromium. Twenty routes exposed 49 checkboxes and 64 radio buttons per profile. Measured 16 px and 20 px respectively for fine and coarse pointers. The 91 directly labelled choices had an 8 px text gap, with the control centre within 1 px of the first text line. For the 14 labels with a leading icon, checked the gap to the icon on repository creation, settings and file editing. Checked alignment of issue header and row controls and the Wiki history column. Tapped a wrapped second line and a checkbox description in repository settings without submitting. See screenshots/compare/choices.png, choices-touch.png and choices-wrapped.png. Physical touch devices were not tested.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (20 passed).

### Form spacing, 2026-12-26

Audited 63 local GitBucket paths on both servers in Chromium at 1440 and 390 CSS px with a fine pointer and at 390 px with touch emulation. Nineteen routes exposed comparable form pairs. Measured 8 px above 46 labelled fields on desktop and 55 at narrow width. Consecutive field groups measured 16 px (42 desktop and 46 narrow), and all 51 adjacent choice pairs measured 12 px in each profile. Checked 4 px helper gaps in system settings. Inserted temporary validation text in existing message spans on repository creation, milestone creation, webhook creation and system settings at 390, 768, 1024 and 1440 px. Empty spans occupied no space and populated spans had a 4 px gap. No forms were submitted for this check. See screenshots/compare/form-spacing.png and form-spacing-390.png.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (21 passed).

### White navigation and repository Files view, 2026-12-27

Based on `2bfb645` with local changes. The infra smoke test (`../gitbucket-infra/scripts/smoke-test.sh`) passed all 23 checks (exit 0). `npm run test:theme` passed all 24 tests (exit 0, 2.4 minutes) with Node 22.23.1, Playwright 1.66.1 and Chromium 161.0.8219.4. The suite checked header contrast and focus, sidebar selection, collapsed icons, file frames, README title, clipboard copy, mobile menus and internal scrolling. It left the native theme import enabled.

Reviewed themed dashboard, repository, issue and PR diff captures at 1440×900 and repository and diff captures at 390×844. The suite also captured 1024×768. Kept the original stock baselines. On [mira/sql-katas](screenshots/after/sql-katas-1050x844.png), the README title and author text both measured 13 px. At widths 1440, 1024 and 390 px the page had no horizontal overflow. At 390 px the table scrolled 150 px internally. Firefox, WebKit and assistive technologies were not tested.

### Form typography

Compared 63 routes on the stock and themed previews in Chromium at 1440 and 390 CSS px, plus 390 px with touch emulation. Found relevant text on 34 routes. Per themed profile, 96 field label text runs measured 14 px / 500, 105 option text runs 14 px / 400 and 62 explanations 13 px / 400. Filled existing empty validation spans temporarily in the browser to check styling. All 80 visible examples measured 14 px / 500. This checks presentation only. The measured caption gaps stayed at 8 px, regular field group gaps at 16 px and adjacent choice gaps at 12 px.

See [desktop excerpts](screenshots/compare/form-typography.png) and [mobile excerpts](screenshots/compare/form-typography-390.png). Both show stock GitBucket on the left and the theme on the right. The theme also matched at 768 and 1024 px. Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (22 passed).

### Grey header and card dividers, 2026-12-27

Based on `32af52b` with local changes. Playwright 1.66.1 and Chromium 161.0.8219.4. The grey header run of `npm run test:theme` passed 25/25 (exit 0). Reviewed the themed dashboard, repository, issue and diff at 1440×900, repository and diff at 390×844 and collapsed navigation at 1024×860. Compare the [previous header](screenshots/compare/sql-katas-white-header.png) with the [current Files view](screenshots/after/sql-katas-1050x844.png).

After adding the card divider, `npm run test:theme -- tests/theme.spec.ts -g 'keeps a single edge|renders and navigates|uses the light grey|distinguishes active navigation'` passed 4/4 (exit 0). Verified the 1 px header frame at 1440×900, 1024×768 and 390×844 on the repository and at 1440×900 on the source viewer. Only Chromium was tested.

### Active filters and tabs, 2026-12-27

The GitBucket 4.48.0 WAR matched the SHA-256 pinned by the preview. Searching its core and bundled plugin templates for `nav-pills` and `nav-tabs` found the following 15 templates. These classes share the theme rules when a direct list item is active. Some templates, such as the issue label list, may have no active item.

| Component | Template | Controls |
| --- | --- | --- |
| Filters | dashboard/issuesnavi | Open and Closed for dashboard issues and pull requests |
| Filters | issues/list | Open and Closed for repository issues and pull requests |
| Filters | issues/milestones/milestone | Open and Closed in a milestone |
| Filters | issues/issueinfo | Stacked issue label list |
| Tabs | dashboard/tab | News feed, Repositories, Pull requests, Issues |
| Tabs | account/main | Repositories, Members, Public activity |
| Tabs | account/profilemenu | General, Danger Zone |
| Tabs | admin/settings | System settings, Integrations, Authentication |
| Tabs | helper/branchcontrol | Branches, Tags |
| Tabs | helper/preview | Write, Preview |
| Tabs | pulls/menu | Conversation, Commits, Files Changed |
| Tabs | settings/menu | Options, Collaborators, Branches, Issues, Service Hooks, Deploy Keys, Danger Zone |
| Tabs | settings/edithookform | Webhook test Request and Response |
| Tabs | gist/commentpreview | Write, Preview |
| Tabs | gist/menu | Embed, HTTP, SSH |

In Chromium, checked 16 routes at 1440 and 390 px. All 36 active links found in the DOM had a light blue fill, zero bottom border width and no box shadow. [Open filter example](screenshots/after/sql-katas-issue-filter.png). The template inventory includes conditional views and menus beyond the states exercised in the browser. Form button groups such as Created, Assigned and Mentioned retain their normal outer frames.

Based on `32af52b` with local changes. `npm run test:theme` passed 25/25 (exit 0, Playwright 1.66.1, Chromium 161.0.8219.4). Checked keyboard focus and switching from Open to Closed. Reviewed desktop and phone screenshots. Firefox and WebKit were not tested.

### Continuous field focus, 2026-12-27

Based on `32af52b` with local changes, Playwright 1.66.1 and Chromium 161.0.8219.4. Ran `npm run test:theme -- tests/theme.spec.ts -g 'uses the light grey|login keeps|distinguishes active|keeps dropdowns|keeps touch toolbars|keeps control type'` (exit 0, 6/6). The [header search](screenshots/after/focus-search.png) and [clone field](screenshots/after/focus-clone.png) both showed a 3 px solid #2B5C8A outline with a −1 px offset. Neither moved or resized on click at 1440 or 1024 px. At 390 px the clone field passed the same checks and the header search was hidden. Other browsers and the remaining tests were not run for this change.

### Dropdown spacing and width, 2026-12-27

Based on `32af52b` with local changes. Playwright 1.66.1 and Chromium 161.0.8219.4. Ran `npm run test:theme -- tests/theme.spec.ts -g 'fits pull request filters|keeps control type|keeps touch toolbars|keeps dropdowns|uses the light grey|keeps responsive'` (exit 0, 6/6). Measured all six pull request filters on desktop and issue filters at 320, 390 and 820 px with touch enabled. Each menu fit horizontally. Entries measured at least 36 px on desktop and 44 px on touch.

In the [Priority menu](screenshots/after/dropdown-priority.png), the 198 px search field previously started 4 px inside a 198 px area. It now leaves 4 px on both sides. Checked this menu and the branch selector at 1440, 1024, [390](screenshots/after/dropdown-priority-390x844.png) and 320 px. No horizontal overflow occurred. Other browsers and the remaining suite were not run for this change.

### Final theme validation, 2026-12-27

Based on `32af52b` with the accumulated theme changes. All three commands exited 0 against the local preview.

- `../gitbucket-infra/scripts/smoke-test.sh` passed 23 runtime checks.
- `npm run test:theme` passed all 26 tests in 2.5 minutes with Playwright 1.66.1 and Chromium 161.0.8219.4. Captures covered 1440×900, 1024×768 and 390×844. Reviewed the desktop dashboard, repository, issue and diff plus the mobile repository and diff. Kept the original stock baselines.
- `node tests/p0-live-css.mjs` verified live CSS refresh, restoration and the native admin toggle. The stylesheet matched its original content after the probe and the theme remained enabled.

Firefox, WebKit and assistive technologies were outside this run.

### Form colours

Checked 63 local routes on both previews in Chromium at 1440, 1024 and 390 CSS px. Compared computed foreground colours (including ::placeholder) with the effective background. The theme measured 4.77:1 for placeholders on white, 5.06:1 on the disabled import field, 12.14:1 for the 18 diff choices per width and 6.05:1 for the database notice and sign-in alert. Checked focused header search and a real failed sign-in separately. Inserted temporary sample text into existing empty field error spans for presentation checks. These are targeted checks, not a full accessibility audit.

[Comparison excerpts](screenshots/compare/form-colours.png) include the database cell at 490 px. [Mobile excerpts](screenshots/compare/form-colours-390.png) use 390 px throughout. Stock GitBucket is on the left.

Ran `npm run test:theme -- tests/theme.spec.ts` (23 passed). Switching repository creation between COPY and EMPTY changed the placeholder and field background together at all three widths.

### Error typography

Compared 63 routes on each local GitBucket instance at 390, 1024 and 1440 CSS px in Chromium. Temporarily filled existing empty validation spans with sample text in the browser. The 80 visible field messages per width measured 13/19 px medium in the theme and 14/20 px regular in stock GitBucket. Verified 14/20 px regular on a failed sign-in and the system database warning. No palette or spacing changes.

[1024 px comparison](screenshots/compare/form-errors-1024.png) and [390 px comparison](screenshots/compare/form-errors-390.png) show stock GitBucket on the left.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (23 passed).

### Status messages

Surveyed 63 local routes on both instances in Chromium at 390, 1024 and 1440 CSS px. The themed file finder notice measured 14/20 px with 12 px vertical and 16 px horizontal padding at all widths. Its mobile height fell from 122 to 86 px. Checked the merge status on the seeded pull request. See [1024 px comparison](screenshots/compare/notices-1024.png) and [390 px comparison](screenshots/compare/notices-390.png), stock GitBucket on the left.

Revealed the existing hidden branch protection confirmation and warning in the browser. The site notice is a template-based example. Tested temporary dismissible info notices at the positions used by the GitBucket templates in system settings, repository settings, default branch, account, group and both webhook panels. All seven used the green palette. These checks verify presentation without submitting settings changes or triggering actual save events.

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (24 passed). Confirmed an 8 px gap before the branch warning and no page overflow in the compared states at all three widths.

### Dialogs and popup placement

Compared ten popup types on the stock and themed instances in Chromium at 390, 1024 and 1440 CSS px. The webhook dialog was opened locally with an example address and no delivery. At 390 px, the themed watch menu started at x=16 and the comparison base menu ended at x=365. The original 461 px Facebox extends beyond both edges at that width. The themed one measured 360 px. Resizing an open fork dialog kept it horizontally centred. Checked the calendar, header menu, typeahead, branch and issue menus and diff tooltip.

Checked visible Bootstrap dropdown triggers on 63 routes by temporarily opening their menu containers in the DOM. No horizontal menu overflow at 320, 360, 390, 414, 768, 1024 and 1440 px. With touch emulation, 230 menu positions per width passed at 320, 390, 414 and 768 px. Separately exercised real clicks on the four wrapping comparison menus at 320, 390, 414 and 800 px. Firefox, WebKit, native browser prompts and assistive technologies were not tested.

Stock GitBucket appears on the left in the [desktop dialogs](screenshots/compare/dialoge-1440.png), [mobile dialogs](screenshots/compare/dialoge-390.png), [desktop menus](screenshots/compare/popups-1440.png) and [mobile menus](screenshots/compare/popups-390.png).

Ran `npm run test:theme -- tests/theme.spec.ts` in Chromium (25 passed).

### Table and list comparison

Compared both previews on 63 routes at 390, 1024 and 1440 CSS px in Chromium. Checked themed table and list bounds at 320, 360, 390, 414, 768, 1024 and 1440 px. No measured data table crossed the right viewport edge. Long diffs retain their own scrolling area. The first themed user row at 390 px measured 139 px, the Wiki revision 38 px and label rows 49 px. System properties fit the 358 px content area. Row heights depend on the text and dates in the fixtures.

Stock is on the left in the [desktop tables](screenshots/compare/tabellen-1024.png), [desktop lists](screenshots/compare/listen-1024.png), [mobile tables](screenshots/compare/tabellen-390.png) and [mobile lists](screenshots/compare/listen-390.png). Local seed timestamps differ between instances.

Ran `npm run test:theme -- tests/theme.spec.ts` (26 passed), then repeated the three affected list and management checks after the final width and counter refinements (3 passed).

### List alignment · 2026-12-27

Based on 92e5af1, Chromium 161.0.8219.4. Resampled 63 local routes at widths of 390, 1024 and 1440 px. At 1440 px the avatar, author and edit icon in the first civic-data issue header shared a centre 22 px below the top. The Wiki heading and Compare Revisions differed by 0.5 px. Checked bounds on eight affected views at 320×760, 390×844, 1024×768 and 1440×900. No page overflow or out-of-bounds table or panel was measured on those views. Checked touch emulation at 390 px for branches, Wiki history, issue detail and accounts. This pass covers Chromium only.

Stock on the left and themed on the right in [desktop headings](screenshots/compare/ausrichtung-1024.png), [desktop actions](screenshots/compare/aktionen-1024.png), [mobile headings](screenshots/compare/ausrichtung-390.png) and [mobile actions](screenshots/compare/aktionen-390.png). The two instances have different seed timestamps.

Ran `npm run test:theme -- tests/theme.spec.ts` (27 passed, exit 0), including the new alignment regression test.

### Badges and counts · 2026-12-27

Compared the two local previews on 63 routes and repeated the themed measurements after the change at 390, 1024 and 1440 px in Chromium 161.0.8219.4, based on faa9580. Measured 20 px for counters in tabs, inline and detail labels, file sizes and the priority in the new issue form, 24 px for branch and issue states and 28 px for management swatches. Checked a closed issue separately. Custom label palettes outside the fixtures and other browsers were not tested.

Stock on the left in the [issue comparisons](screenshots/compare/badges-final.png), [status and Wiki comparisons](screenshots/compare/status-final.png) and [desktop comparisons](screenshots/compare/badges-desktop-final.png). Wiki uses a desktop crop because its page index is hidden on phones. The preview databases have different fixture dates.

Ran `npm run test:theme -- tests/theme.spec.ts -g "counters, compact|management|list typography|collapsed logo|aligns list details|pull request filters|core repository|responsive pages"` (9 passed, exit 0).

### Inline badge alignment · 2026-12-27

Compared Chromium 161.0.8219.4 on the two local previews, based on f0b8272. At 390, 1024 and 1440 px the measured centre of the first issue filter count, inline issue label, issue status, file size and PR tab count matched the adjacent text range within 0.01 CSS px. The desktop Wiki counter matched at 1024 and 1440 px. Stock offsets ranged from 1.5 to 2.02 px. Inspected [enlarged desktop crops](screenshots/compare/badge-alignment.png) with stock on the left. No other browser engines tested.

Ran `npm run test:theme -- tests/theme.spec.ts -g "counters, compact|management|collapsed logo|aligns list details|responsive pages"` (6 passed, exit 0).

### Responsive tabs and navigation · 2026-12-27

Based on a62e501. Rechecked computed navigation styles on 63 routes in Chromium 161.0.8219.4 at 390, 1024 and 1440 px. Tab and filter links measured 40 px rounded, pagination 32 px. With touch emulation, Dashboard, pull request, administration and repository settings tabs measured at least 44 px at 320, 360, 390 and 414 px. At 390 px only the repository settings required two rows. See [desktop](screenshots/compare/navigation-1440.png) and [mobile](screenshots/compare/navigation-390.png) crops with stock on the left.

Ran `npm run test:theme -- tests/theme.spec.ts -g "active navigation|wraps navigation|counters, compact|core repository|mobile dialogs|repository settings|touch toolbars|responsive pages"` (8 passed, exit 0). A separate pointer check exposed a toolbar intercepting Preview clicks. After correcting the stacking order, clicked Preview, Write and all three PR tabs at 390, 1024 and 1440 px. Other engines were not tested.

Repeated `npm run test:theme -- tests/theme.spec.ts -g "wraps navigation|active navigation"` with the new editor tap check (2 passed, exit 0).

### Icon pass · 2026-12-27

Based on c0f3bb5, Chromium 161.0.8219.4. Repeated icon measurements on 63 routes at 390, 1024 and 1440 px. On six affected pages checked repository heading alignment and page overflow with touch emulation at 320, 390, 1024 and 1440 px. No horizontal page overflow on those fixtures. Compared [navigation](screenshots/compare/icons-nav.png), [priority and status icons](screenshots/compare/icons-state.png) and [mobile views](screenshots/compare/icons-mobile.png), stock on the left. Other browser engines were not checked.

Ran `npm run test:theme -- tests/theme.spec.ts -g "repository glyphs|collapsed logo|management tables|counters, compact|core repository|native choices|touch toolbars"` (7 passed, exit 0).

### Page geometry · 2026-12-27

Based on 6c39555. Resampled 63 routes at 390, 1024 and 1440 px in Chromium 161.0.8219.4. Checked nine affected routes at 320, 390, 768, 991, 992, 1024 and 1440 px for page overflow and right edges of panels and forms. No measured overflow on those fixtures. At 390 px the issue and PR discussion panels, account fields and comparison diffs measured 358 px. At 1440 px the new repository form measured 880 px and was centred. The Wiki index and article began at the same height. Other browser engines were not tested.

Stock appears on the left of the [mobile widths](screenshots/compare/layout-width.png), [mobile spacing](screenshots/compare/layout-spacing.png) and [desktop comparison](screenshots/compare/layout-desktop.png).

Ran `npm run test:theme -- tests/theme.spec.ts -g "aligns discussions|wraps navigation|core repository|mobile dialogs|repository settings|form captions|responsive pages"` (7 passed, exit 0).

### Final responsive review · 2026-12-27

Based on c1863d6 with local changes, Playwright 1.66.1 and Chromium 161.0.8219.4. The sibling infra smoke test passed 23 checks. Compared 63 routes plus one sidebar state on both preview servers at 1440×900 and 390×844 (touch emulation). No document-level horizontal overflow measured on any of the 63 themed routes at either width. See [desktop PR](screenshots/compare/final-desktop.png) and [mobile title, forms and Blame](screenshots/compare/final-mobile.png), stock on the left.

Checked Blame line alignment at widths 320, 390, 704, 768, 991, 1024 and 1440 px. The test file's two annotations began within 1 px of their respective code lines. Verified horizontal code scrolling, the file list edge at both scroll limits, its absence on a fitting list at 704 px, and issue edit/cancel. Other browser engines and physical devices were not tested.

After adjusting the tablet breakpoint and the scroll cue, ran `npm run test:theme -- tests/theme.spec.ts -g 'keeps annotations aligned|keeps responsive pages|aligns discussions|wraps navigation' --output=/tmp/gb-final-layout-tests` (4 passed, exit 0).

Ran `npm run test:theme -- tests/theme.spec.ts` during the review (32 passed, exit 0).

### Offline design system · 2026-12-27

Reference 1d6cc89, Node 22.23.1, Playwright 1.66.1, Chromium 161.0.8219.4. The theme stylesheet and font files were unchanged.

- `node scripts/design-system.mjs --check` matched both generated tables and the HTML (exit 0). Checked 115 declarations covering 111 names and 15 contrast pairs.
- `npx playwright test tests/design-system.spec.ts --max-failures=1` passed 6 checks including file-only operation at 320, 390, 768, 1024 and 1440 px by 844 px. Checked font loading, page width, navigation, focus, menus, dialog cancellation, field feedback, tab selection and variable filtering. No additional network requests observed.
- `npm run test:theme -- tests/theme.spec.ts -g 'loads local fonts|light grey header|keeps control type|distinguishes active navigation|centres commit actions|keeps annotations aligned' --output=/tmp/gb-ds-live` passed 6 targeted tests against the running application (exit 0).

Inspected desktop and mobile examples. This run did not cover the complete live suite, other engines, physical phones or screen readers. The standalone dialog uses native HTML and cannot establish keyboard support in Facebox.

## File header — 2026-12-28

Local changes on 5e09280, Chromium 161.0.8219.4, Playwright 1.66.1. The infra smoke check passed 23 checks. `npm run test:theme -- -g 'aligns file metadata'` exited 0 (one signed-in README test). Also checked anonymous Baum.ili and README.md at 1440×900, 1024×768 and 390×844 via Playwright. No page overflow in those views. Header crops in screenshots/after/file-header-* show the desktop plain author and mobile linked author. Full suite and other browsers not run for this change.

## Source gutter, 2026-12-28

On 5e09280 with local changes, `npx playwright test -g 'renders and navigates the core repository'` passed (exit 0, Playwright 1.66.1, Chromium). Additional live checks at 1440×900, 1024×768 and 390×844 found the same 86 px offset to the first code character in SQL and INTERLIS, grey numbers and no page overflow. See the desktop crops for [SQL](screenshots/after/source-gutter-sql.png) and [INTERLIS](screenshots/after/source-gutter-interlis.png). Other browsers and the full theme suite were not run for this change.

## Syntax colours, 2026-12-28

On 5e09280 with local changes, `npm run test:theme -- -g 'loads local fonts|highlights Java|renders and navigates|both diff modes'` passed 4/4 (exit 0, Playwright 1.66.1, Chromium 161.0.8219.4). Checked keyword weight and syntax colours in [Java source](screenshots/after/syntax-java.png), the unsaved Markdown issue preview and the pull request diff. The lowest calculated contrast for the new colours was 5.34:1 on the addition background. Deletion contrast was checked via tokens.

Additional source and diff checks at 1440×900, 1024×768 and 390×844 found no page-level horizontal overflow. Reviewed desktop source and mobile source and diff screenshots. The full suite and other browsers were not run for this change.
