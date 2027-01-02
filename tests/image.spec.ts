import { DEMO } from './support';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { login, model, repo } from './primer/support';

const theme = process.env.EXPECT_THEME ?? 'primer';
if (!['primer', 'modern'].includes(theme)) throw Error('Expected primer or modern');
const primer = theme === 'primer';
const sqlFile = '/mira/sql-katas/blob/main/queries/running_totals.sql';
const css = '@import url(/assets/theme/theme.css);';
test.use({ locale: 'en-US', reducedMotion: 'reduce', actionTimeout: 15_000 });

async function checkOcticon(target: Locator, name: string) {
  const svg = readFileSync('node_modules/@primer/octicons/build/svg/' + name + '-16.svg', 'utf8');
  await expect(target).toBeVisible();
  const icon = await target.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return { mask: style.maskImage, display: style.display, width: style.width };
  });
  expect(icon.display).not.toBe('none');
  expect(icon.width).toBe('16px');
  expect(decodeURIComponent(icon.mask)).toContain(svg);
}

async function checkSelect(field: Locator) {
  await expect(field).toHaveCSS('appearance', 'none');
  await expect(field).toHaveCSS('padding-inline-end', '32px');
  await expect(field).toHaveCSS('background-position', /8px.*50%/);
  const image = await field.evaluate(el => getComputedStyle(el).backgroundImage);
  const svg = readFileSync('node_modules/@primer/octicons/build/svg/chevron-down-16.svg', 'utf8');
  expect(decodeURIComponent(image)).toContain(svg.split('</svg>')[0]);
}

async function checkMode(page: Page, scheme: 'light' | 'dark') {
  const dark = primer && scheme === 'dark';
  await expect(page.locator('html')).toHaveCSS('color-scheme', dark ? 'dark' : 'light');
  await expect(page.locator('html')).not.toHaveAttribute('data-color-mode');
  if (primer) {
    await expect(page.locator('body')).toHaveCSS('background-color', dark ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)');
  } else {
    await expect(page.locator('body')).toHaveCSS('font-family', /Inter Variable/);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('14px "Inter Variable"'))).toBe(true);
  }
}

for (const scheme of ['light', 'dark'] as const) {
  test('Primer repository and profile colours in ' + scheme, async ({ page }) => {
    test.skip(!primer);
    await page.emulateMedia({ colorScheme: scheme });
    const dark = scheme === 'dark';
    const text = dark ? 'rgb(240, 246, 252)' : 'rgb(31, 35, 40)';
    const muted = dark ? 'rgb(145, 152, 161)' : 'rgb(89, 99, 110)';
    const surface = dark ? 'rgb(21, 27, 35)' : 'rgb(246, 248, 250)';
    const border = dark ? 'rgb(61, 68, 77)' : 'rgb(209, 217, 224)';
    const accent = dark ? 'rgb(68, 147, 248)' : 'rgb(9, 105, 218)';
    const done = dark ? 'rgb(137, 87, 229)' : 'rgb(130, 80, 223)';
    const check = (selector: string, property: string, value: string) =>
      expect(page.locator(selector).first()).toHaveCSS(property, value);

    // Use a fixture with an author linked to a GitBucket account.
    await page.goto(repo + '/blob/main/sql/parcel_summary.sql');
    await check('.box-header > a.username', 'color', text);
    await check('.box-header > a.commit-message', 'color', text);
    await page.goto('/signin');
    await check('.signin-form .list-group-item', 'background-color', dark ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)');
    await login(page);
    await check('.sidebar-form', 'border-top-width', '0px');
    await check('#filter-box', 'border-top', '1px solid ' + border);
    await check('#filter-box', 'border-radius', '6px');
    await page.locator('#filter-box').focus();
    await check('#filter-box', 'outline-width', '2px');
    await page.goto('/mira');
    await check('.user-panel .info', 'color', text);
    await check('.gbp-person .user-panel + div p', 'color', text);
    await checkOcticon(page.locator('.user-panel + div .octicon-link'), 'link');
    await checkOcticon(page.locator('.user-panel + div .octicon-calendar'), 'calendar');
    await page.goto(repo);
    await checkOcticon(page.locator('#readme .gbp-tree-book'), 'book');
    await page.click('.gbp-tree-code-menu > button');
    for (const glyph of ['flame', 'milestone']) {
      await checkOcticon(page.locator('.menu-icon.octicon-' + glyph), glyph);
    }
    await checkOcticon(page.locator('.sidebar-menu a[href$="/releases"] .menu-icon'), 'release');
    await checkOcticon(page.locator('.sidebar-menu a[href$="/labels"] .menu-icon'), 'tag');
    const desktop = page.locator('#repository-clone-url .octicon-desktop-download');
    if (await desktop.count()) await checkOcticon(desktop, 'desktop-download');
    await check('.file-icon .octicon-file-text', 'color', muted);
    await check('.markdown-body table', 'border-top-color', border);
    await page.goto(repo + '/branches');
    await check('.branch-meta', 'color', muted);
    await check('.branch-a-b-count .count-value', 'color', muted);
    await page.goto(repo + '/commits/main');
    await checkOcticon(page.locator('.gbp-day > h3').first(), 'git-commit');
    await check('.gbp-day > h3', 'color', muted);
    await check('.pagination .disabled span', 'background-color', surface);
    await page.locator('.gbp-subject').first().click();
    await check('.box-header a.branch', 'color', accent);
    await page.goto(repo + '/wiki');
    await checkOcticon(page.locator('#repository-url-copy .octicon-clippy'), 'copy');
    await check('#pages-index .list-group-item', 'background-color', surface);
    await page.goto(repo + '/compare/main...main');
    await check('.pullreq-info', 'background-color', surface);
    await check('.panel-default:has(h4)', 'background-color', surface);
    await page.goto(repo + '/pull/3');
    await check('#merge-pull-request div:has(> .show-command-line)', 'background-color', surface);
    await page.goto(repo + '/issues/2');
    await check('.issue-status.label-important', 'background-color', done);
    await check('.discussion-item-close .discussion-item-icon', 'background-color', done);
    await page.goto(repo + '/issues/priorities');
    await check('.priority-default-selected .octicon', 'color', accent);
    await page.goto(repo + '/new/main');
    await check('label.radio input[name="newBranch"] ~ span strong[style]', 'color', accent);
    await page.goto(model.replace('/blob/', '/blame/'));
    await check('.gbp-blame-ready .blame-info.blame-last', 'background-color',
      dark ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)');
    await check('pre.prettyprint ol.linenums li', 'border-left-width', '0px');
    await page.goto(model + '#catalog');
    await checkOcticon(page.locator('.ili-catalog .octicon-code').first(), 'code');
    await checkOcticon(page.locator('.ili-catalog .octicon-graph').first(), 'flowchart');
    await check('.ili-catalog table tbody + tbody', 'border-top-color', border);
  });

  test(theme + ' direct links, form and viewer in ' + scheme, async ({ page }, info) => {
    const failures: string[] = [];
    page.on('response', r => {
      // Revalidated CSS is served from the browser cache on a 304.
      if (r.url().includes('/assets/theme/') && !r.ok() && r.status() !== 304) failures.push(r.url());
    });
    await page.emulateMedia({ colorScheme: scheme });
    await login(page);
    expect(await (await page.request.get('/user.css')).text()).toBe(css);
    for (const [path, selector] of [
      [repo, '.file-icon'],
      [repo + '/pull/3/files', 'table.diff td.insert'],
      [model + '#catalog', '.ili-catalog table'],
      [model + '#source', '#L5 .ili-keyword'],
      [model + '#diagram', '.interlis-title'],
      [repo + '/issues/new', '#issue-title'],
    ]) {
      await page.goto(path);
      await expect(page.locator(selector).first()).toBeVisible({ timeout: 30000 });
      await checkMode(page, scheme);
      if (path === repo || path.endsWith('#diagram')) {
        await page.screenshot({ path: info.outputPath(path === repo ? 'repo.png' : 'diagram.png') });
      }
    }
    const title = page.locator('#issue-title');
    await title.fill('Unsaved');
    const before = await title.evaluate(el => getComputedStyle(el).backgroundColor);
    const next = scheme === 'light' ? 'dark' : 'light';
    await page.emulateMedia({ colorScheme: next });
    await checkMode(page, next);
    await expect(title).toHaveValue('Unsaved');
    if (primer) await expect(title).not.toHaveCSS('background-color', before);
    else await expect(title).toHaveCSS('background-color', before);
    expect(failures).toEqual([]);
  });
}

test('Primer keeps INTERLIS icons and the active underline through view changes', async ({ page }) => {
  test.skip(!primer);
  await page.goto(model + '#diagram');
  await expect(page.locator('.interlis-title').first()).toBeVisible({ timeout: 30000 });
  const tabs = page.locator('.ili-head a');
  const tools = page.locator('.ili-tools');
  await expect(tabs).toHaveCount(3);
  for (const [index, name] of ['code', 'flowchart', 'book'].entries()) {
    await checkOcticon(tabs.nth(index), name);
  }
  await checkOcticon(tools.locator('.octicon-list-unordered'), 'list-unordered');
  await checkOcticon(tools.locator('.octicon-desktop-download'), 'download');
  const full = tools.locator('[data-action=full]');
  await checkOcticon(full, 'screen-full');
  await full.click();
  await checkOcticon(full, 'screen-normal');
  await page.keyboard.press('Escape');
  await checkOcticon(full, 'screen-full');

  // Exercise the viewer's textContent changes without touching the system clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => {} },
  }));
  const share = tools.locator('[data-action=share]');
  await share.click();
  await expect(share).toHaveText('Link copied');
  await checkOcticon(share, 'link');
  await expect(share).toHaveText('Copy link');
  await checkOcticon(share, 'link');

  await page.mouse.move(0, 0);
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const dark = width === 320;
    await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
    for (const view of ['catalog', 'source', 'diagram']) {
      const link = page.locator('.ili-head a[href="#' + view + '"]');
      await link.press('Enter');
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expect(link).toHaveCSS('font-weight', '600');
      await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(link).toHaveCSS('box-shadow', dark ? /247, 129, 102/ : /253, 140, 115/);
      expect(await link.evaluate(el => {
        const bottom = el.closest('.ili-head')!.getBoundingClientRect().bottom;
        return Math.abs(bottom - el.getBoundingClientRect().bottom);
      })).toBeLessThan(1);
      if (width === 320) expect(await link.evaluate(el => getComputedStyle(el, '::before').display)).toBe('none');
    }
  }
});

test(theme + ' keeps the same selected, zoomed and panned diagram', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(model + '#diagram');
  await expect(page.locator('.interlis-title').first()).toBeVisible({ timeout: 30000 });
  await page.click('[data-action=tree]');
  const item = page.locator('.ili-tree').getByRole('button', { name: 'Baum', exact: true });
  await item.click();
  const graph = page.locator('svg.sprotty-graph');
  const original = await graph.elementHandle();
  const view = () => graph.evaluate(el => el.querySelector('g')!.getAttribute('transform'));
  const initial = await view();
  await page.click('[data-action=in]');
  await expect.poll(view).not.toBe(initial);
  const zoom = await view();
  const box = (await graph.boundingBox())!;
  await page.mouse.move(box.x + 25, box.y + 65);
  await page.mouse.down();
  await page.mouse.move(box.x + 63, box.y + 75, { steps: 6 });
  await page.mouse.up();
  await expect.poll(view).not.toBe(zoom);
  const saved = await view();
  const light = await graph.evaluate(el => getComputedStyle(el).backgroundColor);
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await checkMode(page, scheme);
    await expect(graph).toHaveCSS('background-color', primer && scheme === 'dark' ? 'rgb(13, 17, 23)' : light);
    await expect(item).toHaveAttribute('aria-pressed', 'true');
    if (primer) await expect(item).toHaveCSS('box-shadow', 'none');
    await expect(page.locator('.ili-detail h3')).toHaveText('Baum');
    expect(await original!.evaluate(el => el.isConnected)).toBe(true);
    expect(await view()).toBe(saved);
  }
});

async function centerY(locator: Locator) {
  const box = (await locator.boundingBox())!;
  return box.y + box.height / 2;
}

async function checkIssueIndent(page: Page) {
  const first = page.locator('.table-issues td:has(.issue-title)').first();
  const title = await first.locator('.issue-title').boundingBox();
  const metadata = await first.locator('.small.muted').first().boundingBox();
  expect(Math.abs(title!.x - metadata!.x)).toBeLessThanOrEqual(1);
}

async function checkListLabels(row: Locator, mobile: boolean) {
  const group = row.locator('.gbp-list-labels');
  await expect(group).toBeVisible();
  // Read one layout frame while the page is resizing between breakpoints.
  const [title, labels, meta] = await row.evaluate(el =>
    ['.issue-title', '.gbp-list-labels', '.small.muted'].map(selector =>
      el.querySelector(selector)!.getBoundingClientRect().toJSON()));
  if (mobile) {
    expect(labels.y).toBeGreaterThanOrEqual(title.y + title.height);
    expect(Math.abs(labels.x - title.x)).toBeLessThan(1);
    expect(labels.y + labels.height).toBeLessThanOrEqual(meta.y);
  } else {
    expect(labels.x).toBeGreaterThanOrEqual(title.x + title.width);
    expect(labels.y).toBeLessThan(title.y + title.height);
  }
}

async function checkEmptyList(list: Locator) {
  const empty = list.locator('.gbp-list-empty');
  await expect(empty).toBeVisible();
  await expect(empty).toHaveCSS('display', 'block', { pseudo: 'before' });
  await expect(empty).toHaveCSS('width', '24px', { pseudo: 'before' });
  await expect(list.locator('.gbp-list-head input[type=checkbox], #table-issues-batchedit')).toHaveCount(0);
}

test('Primer keeps the repository header and collapsed counts stable', async ({ page, browserName }) => {
  test.skip(!primer);
  await page.goto(repo);
  const toggle = page.locator('.sidebar-toggle');
  const branch = page.locator('.sidebar-menu a[href$="/branches"]');
  const count = branch.locator('.label');
  const name = branch.locator('span').first();
  const icon = branch.locator('.menu-icon');
  await toggle.hover();
  await expect(toggle).toHaveCSS('text-decoration-line', 'none');
  await page.locator('.main-header .logo').hover();
  await expect(page.locator('.main-header .logo')).toHaveCSS('text-decoration-line', 'none');
  await expect(page.locator('.header-title')).toHaveCSS('font-weight', '800');
  await expect(page.locator('.main-header')).toHaveCSS('height', '64px');
  await expect(toggle).toHaveCSS('width', '44px');
  expect(await toggle.evaluate(el => getComputedStyle(el, '::before').width)).toBe('24px');
  await page.click('.gbp-tree-code-menu > button');
  for (const selector of ['.sidebar-toggle', '.headbar .btn .octicon-repo-forked',
    '.gbp-tree-download', '.gbp-find-trigger .gbp-search-search', '.btn .octicon-history']) {
    const glyph = page.locator(selector).first();
    await expect(glyph).toBeVisible();
    expect(await glyph.evaluate(el => getComputedStyle(el, '::before').maskImage)).toContain('data:image/svg+xml');
  }
  const active = page.locator('.sidebar-menu > li.active > a').first();
  await expect(active).toHaveCSS('border-radius', '6px');
  const middle = await centerY(toggle);
  for (const part of ['.logo-lg img', '.header-title', '#navbar-search-input']) {
    expect(Math.abs(await centerY(page.locator(part)) - middle)).toBeLessThanOrEqual(1);
  }
  const fork = await centerY(page.locator('.headbar .btn').first());
  expect(Math.abs(await centerY(page.locator('.headbar .head > a.strong')) - fork)).toBeLessThanOrEqual(2);
  await expect(count).toHaveCSS('height', '18px');
  const border = await page.locator('#repository-url-copy').evaluate(el => getComputedStyle(el).borderColor);
  await expect(page.locator('#repository-url')).toHaveCSS('border-color', border);

  await toggle.click();
  await expect(page.locator('.main-sidebar')).toHaveCSS('width', '50px');
  await expect(active).toHaveCSS('border-radius', '0px');
  expect(Math.abs(await centerY(page.locator('.logo-mini img')) - middle)).toBeLessThanOrEqual(1);
  for (const value of ['1', '12', '888', '8888']) {
    await page.mouse.move(500, 400);
    // Exercise longer counts on the rendered GitBucket markup without changing the repository.
    await count.evaluate((el, text) => { el.textContent = text; }, value);
    await expect(branch).toHaveAccessibleName(/Branches/);
    const before = await Promise.all([branch.boundingBox(), icon.boundingBox(), count.boundingBox()]);
    const [row, glyph, badge] = before.map(box => box!);
    expect(badge.x + badge.width).toBeLessThanOrEqual(row.x + row.width);
    expect(badge.x >= glyph.x + glyph.width || badge.y >= glyph.y + glyph.height).toBe(true);
    await branch.hover();
    await expect(name).toHaveCSS('background-color', /^rgb\(/);
    expect(await Promise.all([branch.boundingBox(), icon.boundingBox(), count.boundingBox()])).toEqual(before);
  }
  await page.mouse.move(500, 400);
  await page.locator('.sidebar-menu a').first().focus();
  // macOS WebKit skips links with plain Tab by default.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
  await expect(branch).toBeFocused();
  await expect(name).toHaveCSS('clip-path', 'none');
  await expect(name).toHaveCSS('background-color', /^rgb\(/);
});

test('Primer keeps one branch divider and a rounded empty release panel', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/branches');
  const table = page.locator('table.branches');
  await expect(table).toHaveCSS('border-width', '1px');
  await expect(table.locator('thead th').first()).toHaveCSS('border-bottom-width', '0px');
  await expect(table.locator('tbody td').first()).toHaveCSS('border-top-width', '1px');
  await page.goto(repo + '/releases');
  const empty = page.locator('.gbp-release-empty');
  await expect(empty).toHaveCSS('border-width', '1px');
  await expect(empty).toHaveCSS('border-radius', '6px');
  await expect(empty).toContainText('There aren’t any releases yet');
  await expect(page.locator('.gbp-release-page input, .gbp-release-page a')).toHaveCount(0);
});

test('Primer keeps issue filters inside the viewport and preserves filtering', async ({ page }) => {
  test.skip(!primer);
  const more = page.locator('.gbp-list-more');
  const filters = page.locator('#table-issues-control');
  const toggles = filters.locator('.dropdown-toggle');
  const menu = filters.locator('.open > .dropdown-menu');

  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme: width === 1024 || width === 320 ? 'dark' : 'light' });
    await page.goto(repo + '/issues');
    await expect(toggles).toHaveCount(6);
    await expect(page.locator('.gbp-list-head input[type=checkbox]')).toHaveCount(0);
    if (width < 1024) {
      await expect(filters).toBeHidden();
      await more.press('Enter');
    }
    await expect(filters).toBeVisible();
    if (width === 1440) await checkOcticon(page.locator('.table-issues .octicon-comment').first(), 'comment');
    const border = await page.locator('#search-btn').evaluate(el => getComputedStyle(el).borderColor);
    await expect(page.locator('#search-filter-form input[name=q]')).toHaveCSS('border-color', border);
    if (width >= 768) await expect(page.locator('#navbar-search-input')).toHaveCSS('border-color', border);
    await checkIssueIndent(page);
    const statuses = page.locator('.gbp-list-head .nav-pills > li > a:has(> .badge)');
    await expect(statuses).toHaveCount(2);
    for (const link of await statuses.all()) {
      await expect(link).toHaveCSS('height', '32px');
      expect(Math.abs(await centerY(link) - await centerY(link.locator('.badge')))).toBeLessThanOrEqual(1);
      if (width >= 1024) expect(await centerY(link)).toBeCloseTo(await centerY(toggles.first()), 0);
    }
    await expect(page.locator('.nav-pills > li.active > a').first()).toHaveCSS('box-shadow', 'none');
    expect(await page.locator('.sidebar-menu > li.active').first().evaluate(el =>
      getComputedStyle(el, '::before').content)).toBe('none');
    for (const trigger of await toggles.all()) {
      await expect(trigger).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
      await trigger.click();
      await expect(menu).toBeVisible();
      await expect(trigger).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      const box = (await menu.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      const dot = menu.locator('.label-color').first();
      if (await dot.count()) {
        await expect(dot).toHaveCSS('width', '14px');
        await expect(dot).toHaveCSS('height', '14px');
        await expect(dot).toHaveCSS('border-radius', '50%');
      }
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
    }
  }
  await toggles.filter({ hasText: 'Label' }).press('Enter');
  const search = menu.locator('input');
  await search.pressSequentially('bug');
  await expect(menu.locator('a:visible')).toHaveText(['bug']);
  await menu.locator('a:visible').click();
  await expect(page).toHaveURL(/labels=bug/);
  await expect(page.locator('.gbp-list-empty')).toContainText('No issues to show.');
  await checkEmptyList(page.locator('.gbp-list-index'));
  await more.click();
  await toggles.filter({ hasText: 'Label' }).click();
  const check = menu.locator('a').filter({ hasText: 'bug' }).locator('.octicon-check');
  await expect(check).toBeVisible();
  await checkOcticon(check, 'check');
  await expect(menu.locator('.octicon-check')).toHaveCount(1);
  const empty = menu.locator('a').filter({ hasText: 'enhancement' }).locator('i.octicon');
  expect(await empty.evaluate(el => getComputedStyle(el, '::before').maskImage)).toBe('none');
  await expect(check).toHaveCSS('color', 'rgb(145, 152, 161)');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(check).toHaveCSS('color', 'rgb(89, 99, 110)');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/issues\?state=open$/);
  await expect(page.locator('.gbp-list-row').first()).toBeVisible();
});

test('Primer issue list shares label layout and bulk actions and preserves closed filters', async ({ page }) => {
  test.skip(!primer);
  const requests: string[] = [];
  page.on('request', req => { if (req.url().includes('/api/v3/repos/') && req.url().includes('/pulls')) requests.push(req.url()); });
  await login(page);
  await page.goto(repo + '/issues');
  const list = page.locator('.gbp-list-index');
  const row = list.locator('.gbp-list-row').first();
  const header = list.locator('.gbp-list-head');
  const icon = row.locator('.gbp-list-status');
  await expect(list.getByRole('textbox', { name: 'Search issues' })).toBeVisible();
  await expect(list.getByRole('link', { name: 'New issue' })).toHaveAttribute('href', repo + '/issues/new');
  await checkOcticon(icon, 'issue-opened');
  await expect(row.locator('.gbp-list-labels .label-color')).toHaveCount(2);
  await expect(row.locator('.avatar-mini')).toHaveCSS('border-radius', '50%');
  await expect(row.locator('.small.muted')).toHaveText(/#1 · mira opened /);
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1024 ? 'dark' : 'light' });
    await checkIssueIndent(page);
    await checkListLabels(row, width < 768);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(44);
    // Read both rectangles in one frame while Firefox adjusts scroll after a resize.
    const [avatarY, commentsY] = await row.evaluate(el =>
      ['.avatar-mini', '.issue-comment-count'].map(selector => {
        const rect = el.querySelector(selector)!.getBoundingClientRect();
        return rect.y + rect.height / 2;
      }));
    expect(Math.abs(avatarY - commentsY)).toBeLessThan(1);
  }
  const all = header.getByRole('checkbox', { name: 'Select all issues' });
  await all.check();
  await expect(row.locator('input')).toBeChecked();
  await expect(header.locator('#table-issues-batchedit')).toBeVisible();
  await all.uncheck();
  await header.getByRole('link', { name: /Closed/ }).click();
  await checkOcticon(icon, 'issue-closed');
  await expect(icon).toHaveAccessibleName('Closed');
  await expect(row.locator('a.issue-title')).toHaveAttribute('href', repo + '/issues/2');
  await page.goto(repo + '/issues?q=is%3Aclosed%20label%3Abug');
  await checkEmptyList(list);
  await list.getByRole('link', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/issues\?state=closed$/);
  await expect(icon).toHaveAccessibleName('Closed');
  expect(requests).toHaveLength(0);
});

test('Primer preserves bulk actions and pull request tab positions', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/pulls');
  await checkIssueIndent(page);
  const all = page.locator('.table-issues th input[type=checkbox]');
  await all.check();
  const action = page.locator('#table-issues-batchedit .dropdown-toggle').first();
  await expect(action).toBeVisible();
  await expect(action).not.toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
  await all.uncheck();
  await expect(page.locator('#table-issues-control')).toBeVisible();

  let initial: number[] | undefined;
  for (const suffix of ['', '/commits', '/files']) {
    await page.goto(repo + '/pull/3' + suffix);
    const tabs = page.locator('#pullreq-tab > li > a');
    await expect(tabs).toHaveCount(3);
    const positions = await tabs.evaluateAll(links => links.map(link => link.getBoundingClientRect().x));
    initial ??= positions;
    expect(positions).toEqual(initial);
  }
});

test('Primer preserves source ranges and search offsets without decimal punctuation', async ({ page }) => {
  test.skip(!primer);
  await page.emulateMedia({ colorScheme: 'light' });
  const sql = '/mira/sql-katas/blob/main/queries/running_totals.sql';
  const lines = page.locator('pre.prettyprint ol.linenums > li');
  for (const path of [sql, model.replace('/blob/', '/blame/')]) {
    await page.goto(path + '#L2-L4');
    await expect(lines.first()).toHaveCSS('list-style-type', 'gbp-line-number');
    await expect(page.locator('ol.linenums > li:is(.highlight,.highlight-dark)')).toHaveCount(3);
    await expect(lines.nth(2)).toHaveCSS('background-color', 'rgb(255, 251, 220)');
  }
  await page.goto(repo + '/search?type=code&q=parcel');
  await expect(lines.first()).toHaveCSS('list-style-type', 'gbp-line-number');
  await expect(page.locator('ol.linenums > li[value]:not([value="1"])').first()).toBeVisible();
  await page.goto(model + '#L2-L4');
  await expect(page.locator('.ili-source .ili-mark > a')).toHaveText(['2', '3', '4']);
});

test('admin settings cannot override the packaged import', async ({ page }) => {
  test.skip(process.env.DISPOSABLE_GITBUCKET !== 'yes', 'Writes system settings. Requires a disposable demo.');
  await login(page, true);
  await page.goto('/admin/system');
  const field = page.locator('#userDefinedCss');
  for (const value of ['@import url(/__theme/modern.css);', 'body { color: red }', '']) {
    await expect(field).toHaveValue(css);
    await field.fill(value);
    const [response] = await Promise.all([
      page.waitForResponse(r => r.url().endsWith('/admin/system') && r.request().method() === 'POST'),
      page.locator('input[type="submit"][value="Apply changes"]').click(),
    ]);
    expect(response.status()).toBe(302);
    await page.waitForLoadState('networkidle');
    await expect(field).toHaveValue(css);
    expect(await (await page.request.get('/user.css')).text()).toBe(css);
  }
});

for (const locale of ['de', 'en', 'fr', 'it']) {
  test.describe('Primer viewer ' + locale, () => {
    test.use({ locale });
    test('keeps actions, filters and catalogue accessible across widths and modes', async ({ page, browserName }) => {
      // Default macOS WebKit uses Option-Tab to include checkboxes and buttons.
      const nextControl = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
      test.skip(!primer);
      await page.goto(model + '#diagram');
      const host = page.locator('interlis-viewer');
      await expect(host.locator('.interlis-title').first()).toBeVisible({ timeout: 30000 });
      await host.locator('[data-action=tree]').click();
      await host.locator('.ili-tree').getByRole('button', { name: 'Baum', exact: true }).click();
      await expect(host.locator('.ili-detail h3')).toHaveText('Baum');
      await checkOcticon(host.locator('.ili-scope'), 'focus-center');
      await checkOcticon(host.locator('.ili-status .ili-success'), 'check-circle');
      await checkOcticon(host.locator('.ili-search'), 'search');
      await checkOcticon(host.locator('[data-action=close]'), 'x');
      for (const [action, icon] of [['in', 'plus'], ['out', 'dash'], ['fit', 'focus-center']]) {
        await checkOcticon(host.locator('[data-action=' + action + ']'), icon);
      }
      const view = host.locator('.ili-view');
      const more = host.locator('.ili-more');
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        await checkMode(page, scheme);
        for (const width of [1024, 390, 320]) {
          await page.setViewportSize({ width, height: 844 });
          await expect.poll(() => host.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
          await expect(host.locator('.ili-tools')).toHaveCSS('height', '48px');
        }
        await view.press('Enter');
        const attrs = host.locator('.ili-attrs');
        await expect(attrs).toBeFocused();
        await checkSelect(attrs);
        await page.keyboard.press(nextControl);
        await expect(host.locator('.ili-types')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(view).toBeFocused();
        await checkOcticon(more, 'kebab-horizontal');
        await more.press('Enter');
        await expect(host.locator('[data-action=share]')).toBeFocused();
        await page.keyboard.press(nextControl);
        await page.keyboard.press('Enter');
        await expect(host.locator('dialog [name=format]')).toBeFocused();
        for (const field of await host.locator('dialog select:visible').all()) await checkSelect(field);
        await checkOcticon(host.locator('.ili-dismiss'), 'x');
        await host.locator('.ili-dismiss').press('Enter');
        await expect(more).toBeFocused();
        await host.locator('.ili-head a[href="#catalog"]').click();
        await expect(view).toBeHidden();
        const table = host.locator('.ili-table').first();
        await expect(table).toBeVisible();
        for (const width of [320, 390, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          await expect.poll(() => table.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
        }
        await host.locator('.ili-head a[href="#source"]').click();
        await expect(host.locator('#L5 :is(.ili-keyword,.ili-type,.ili-number)')).toHaveText(['MANDATORY', 'TEXT', '80']);
        for (const width of [320, 390, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          const header = host.locator('.ili-head');
          await expect(header.locator('.ili-source-copy')).toBeVisible();
          expect(await header.evaluate(el => {
            const end = el.getBoundingClientRect().bottom;
            return el.scrollWidth <= el.clientWidth && Array.from(el.querySelectorAll('a')).every(a =>
              a.scrollWidth <= a.clientWidth + 1 && Math.abs(a.getBoundingClientRect().bottom - end) < 1);
          })).toBe(true);
        }
        await host.locator('.ili-head a[href="#diagram"]').click();
        await expect(host.locator('.interlis-title').first()).toBeVisible();
      }
      await page.goto(repo + '/blob/main/model/parcels.ili#diagram');
      const diagnostic = host.locator('.ili-diagnostics button').first();
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await expect(diagnostic).toBeVisible();
        await expect(host.locator('.ili-stage')).toHaveCSS('min-height', '0px');
        await checkOcticon(diagnostic, (await diagnostic.getAttribute('class'))!.includes('danger') ? 'x-circle' : 'alert');
      }
      await diagnostic.click();
      await expect(host.locator('.ili-mark').first()).toBeVisible();
      await login(page, true);
      await page.goto('/admin/interlis');
      await expect(page.locator('interlis-admin')).toHaveAttribute('lang', locale);
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await expect(page.locator('interlis-admin [name=parallel]')).toBeVisible();
        await checkMode(page, colorScheme);
      }
    });
  });
}

test('Primer UML keeps labels clear, edges clickable and exports independent of selection', async ({ page }) => {
  test.skip(!primer);
  await page.goto(model + '#diagram');
  const canvas = page.locator('.interlis-canvas');
  const node = canvas.locator('[data-label="Baum"]');
  await expect(node.locator('.ili-class-header')).toBeVisible({ timeout: 30000 });
  await canvas.scrollIntoViewIfNeeded();
  const zoom = page.locator('[data-action=reset-zoom]');
  await expect(zoom).toHaveText('100%');
  const labels = canvas.locator('.interlis-edge-label, .interlis-end-label');
  await expect(labels).toHaveCount(4);
  const crossings = await labels.evaluateAll(elements => {
    const paths = document.querySelectorAll<SVGPathElement>('.interlis-edge-line');
    return elements.filter(label => {
      const box = label.getBoundingClientRect();
      return [...paths].some(path => {
        const matrix = path.getScreenCTM()!;
        const length = path.getTotalLength();
        for (let step = 0; step <= length; step++) {
          const pt = path.getPointAtLength(step).matrixTransform(matrix);
          if (pt.x >= box.left && pt.x <= box.right && pt.y >= box.top && pt.y <= box.bottom) return true;
        }
        return false;
      });
    }).map(el => el.textContent);
  });
  expect(crossings).toEqual([]);

  const edge = canvas.locator('.sprotty-edge').filter({ hasText: 'BaumKontrolle' });
  const middle = await centerY(edge.locator('.interlis-edge-label'));
  expect(await centerY(edge.locator('.interlis-end-label').filter({ hasText: 'kontrollen' }))).toBeLessThan(middle);
  expect(await centerY(edge.locator('.interlis-end-label').filter({ hasText: 'baum 1' }))).toBeGreaterThan(middle);
  await expect(edge.locator('.interlis-edge-hit')).toHaveCSS('stroke-width', '14px');
  const line = edge.locator('.interlis-edge-line');
  // In Baum.ili this association ends in a vertical segment. Click beside the ink.
  const point = await line.evaluate((path: SVGPathElement) => {
    const pt = path.getPointAtLength(path.getTotalLength() - 14).matrixTransform(path.getScreenCTM()!);
    return { x: pt.x + 5, y: pt.y };
  });
  await page.mouse.move(point.x, point.y);
  await expect(line).toHaveCSS('stroke', 'rgb(9, 105, 218)');
  await page.mouse.click(point.x, point.y);
  await expect(page.locator('.ili-detail h3')).toHaveText('BaumKontrolle');
  await node.locator('.interlis-title').click();
  await expect(page.locator('.ili-detail h3')).toHaveText('Baum');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const dark = colorScheme === 'dark';
    const frame = node.locator('.interlis-frame');
    await expect(frame).toHaveCSS('stroke', dark ? 'rgb(31, 111, 235)' : 'rgb(9, 105, 218)');
    await expect(frame).toHaveCSS('fill', dark ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)');
    await expect(node.locator('.ili-member-type').first()).toHaveCSS('fill', dark ? 'rgb(145, 152, 161)' : 'rgb(89, 99, 110)');
    await page.click('[data-action=in]');
    await expect(zoom).toHaveText('120%');
    await zoom.click();
    await expect(zoom).toHaveText('100%');
    await page.click('[data-action=out]');
    await expect(zoom).toHaveText('83%');
    await page.click('[data-action=fit]');
    await expect(zoom).toHaveText('100%');
    await page.click('[data-action=export]');
    await page.locator('dialog [name=format]').selectOption('svg');
    const download = page.waitForEvent('download');
    await page.click('dialog .btn-primary');
    const svg = readFileSync(await (await download).path(), 'utf8');
    expect(svg).toContain('Baumart : TEXT*100');
    expect(svg).not.toMatch(/ili-class-header|ili-member-type|interlis-edge-hit|\bselected\b/);
  }
});

test('Primer catalogue adapts each table and links the current entry to source and UML', async ({ page }) => {
  test.skip(!primer);
  await page.goto(model + '#catalog');
  const catalogue = page.locator('.ili-catalog');
  const tree = catalogue.locator('section[data-name$=".Baum"]');
  const roles = catalogue.locator('section[data-name$=".BaumKontrolle"]');
  const heading = tree.locator('.ili-catalog-head');
  await expect(heading.locator('.ili-kind-name')).toHaveText('Class', { timeout: 30000 });
  await expect(heading.locator('.ili-kind-name')).toBeVisible();
  await expect(heading.locator('h2')).toHaveCSS('font-size', '20px');
  await expect(roles.locator('.ili-kind-name')).toHaveText('Association');
  await checkOcticon(heading.locator('.octicon-code'), 'code');
  await checkOcticon(heading.locator('.octicon-graph'), 'flowchart');
  await checkOcticon(tree.locator('th[scope=rowgroup]'), 'arrow-down-right');
  const type = tree.locator('td[data-column=type]').first();
  const count = tree.locator('td[data-column=count]').first();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(tree.locator('th[scope=row]').first()).toHaveCSS('font-weight', '600');
    await expect(type).toHaveCSS('color', colorScheme === 'dark' ? 'rgb(145, 152, 161)' : 'rgb(89, 99, 110)');
    await expect(count).toHaveCSS('text-align', 'right');
    await expect(tree.locator('.ili-constraints')).toHaveCSS('background-color',
      colorScheme === 'dark' ? 'rgb(21, 27, 35)' : 'rgb(246, 248, 250)');
    for (const width of [390, 320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      // The role table is shorter and still fits when attributes need labels.
      await expect(type.locator('.ili-column')).toBeVisible({ visible: width === 320 });
      await expect(roles.locator('.ili-column').first()).toBeHidden();
      await expect.poll(() => catalogue.evaluate(el => [el, ...el.querySelectorAll('.ili-table')]
        .every(box => box.scrollWidth <= box.clientWidth))).toBe(true);
    }
  }
  await tree.locator('th[scope=rowgroup] button').click();
  await expect(catalogue.locator('section[data-name$=".Objekt"] h2')).toBeFocused();
  await heading.locator('[data-action=jump]').click();
  await expect(page.locator('.ili-source .ili-mark')).toContainText('CLASS Baum');
  await page.locator('.ili-head a[href="#catalog"]').click();
  await heading.locator('[data-action=diagram]').click();
  await expect(page.locator('.ili-detail h3')).toHaveText('Baum');
});

async function checkSourceLine(link: Locator, height: number, width: number) {
  await expect(link).toHaveCSS('font-size', '12px');
  await expect(link).toHaveCSS('padding-right', '16px');
  await expect(link).toHaveCSS('width', width + 'px');
  await expect(link).toHaveCSS('height', height + 'px');
  await expect(link.locator('..')).toHaveCSS('height', height + 'px');
}

test.describe('Primer touch source', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('keeps taller line links in both viewers and Blame', async ({ page }) => {
    test.skip(!primer);
    for (const url of [sqlFile, model + '#source', repo + '/blame/main/README.md']) {
      await page.goto(url);
      const link = page.locator('pre #L3 > a');
      await checkSourceLine(link, 24, 52);
      await link.tap();
      await expect(page).toHaveURL(/#L3$/);
    }
  });

  test('keeps 24px rows for touch reviews', async ({ page }) => {
    test.skip(!primer);
    await page.goto(repo + '/pull/3/files');
    await expect(page.locator('.diffText td.body').first()).toHaveCSS('line-height', '24px');
  });
});

test('Primer source selects stable lines, copies a revision and distinguishes errors', async ({ page }) => {
  test.skip(!primer);
  const host = page.locator('interlis-viewer');
  const pre = host.locator('.ili-source pre');
  const copy = host.locator('.ili-source-copy');
  const line = (n: number) => pre.locator('#L' + n + ' > a');
  await page.goto(model + '#source');
  await expect(pre).toHaveCSS('padding-top', '12px');
  await expect(pre.locator('.ili-keyword').first()).toHaveCSS('font-weight', '400');
  await checkSourceLine(line(8), 20, 61);
  await expect(pre.locator('.ili-keyword').first()).toHaveCSS('font-size', '12px');
  await expect(line(8)).toHaveCSS('border-right-width', '0px');
  await expect(line(8)).toHaveText('8');
  await checkOcticon(copy, 'link');
  const revision = await host.getAttribute('data-rev');
  expect(revision).toMatch(/^[a-f0-9]{40}$/);
  const url = new URL(model.replace('/main/', '/' + revision + '/'), page.url());
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (text: string) => { document.body.dataset.link = text; } },
  }));
  await copy.click();
  await expect(page.locator('body')).toHaveAttribute('data-link', url.href + '#source');
  const row = await line(8).elementHandle();
  await line(12).press('Enter');
  await expect(page).toHaveURL(/#L12$/);
  await line(9).click({ modifiers: ['Shift'] });
  await expect(page).toHaveURL(/#L9-L12$/);
  await line(8).click({ modifiers: ['Shift'] });
  await expect(page).toHaveURL(/#L8-L12$/);
  expect(await row!.evaluate(el => el.isConnected)).toBe(true);
  await expect(pre.locator('.ili-mark')).toHaveCount(5);
  await expect(line(8)).toHaveAccessibleName('Line 8 · selected');
  await expect(copy).toHaveAccessibleName('Copy link L8–L12');
  await copy.click();
  await checkOcticon(copy, 'check');
  const copied = await page.locator('body').getAttribute('data-link');
  expect(copied).toBe(url.href + '#L8-L12');
  await page.goto(copied!);
  await expect(pre.locator('.ili-mark')).toHaveCount(5);
  await page.setViewportSize({ width: 320, height: 840 });
  await pre.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  expect(await pre.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const dark = colorScheme === 'dark';
    await expect(pre.locator('#L2 .ili-string').first()).toHaveCSS('color',
      dark ? 'rgb(165, 214, 255)' : 'rgb(10, 48, 105)');
    await expect(pre.locator('#L5 .ili-number')).toHaveCSS('color',
      dark ? 'rgb(121, 192, 255)' : 'rgb(5, 80, 174)');
    await expect(pre.locator('#L8')).toHaveCSS('background-color',
      dark ? /rgba?\(187, 128, 9/ : 'rgb(255, 251, 220)');
    expect(Math.abs((await line(8).boundingBox())!.x - (await pre.boundingBox())!.x)).toBeLessThan(1);
    expect((await pre.locator('#L8').boundingBox())!.width).toBeGreaterThanOrEqual(
      await pre.evaluate(el => el.scrollWidth - 1));
    await line(8).hover();
    await expect(line(8)).toHaveCSS('text-decoration-line', 'none');
  }
  await line(9).click();
  await line(11).click({ modifiers: ['Shift'] });
  await expect(page).toHaveURL(/#L9-L11$/);
  expect(await pre.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await page.goto(repo + '/blob/main/model/parcels.ili#diagram');
  await expect(copy).toBeHidden();
  const diagnostic = host.locator('.ili-diagnostics button').first();
  await diagnostic.click();
  await expect(page).toHaveURL(/#L8$/);
  await expect(diagnostic).toContainText('Line 8 ·');
  await checkOcticon(line(8), 'x-circle');
  await expect(pre.locator('#L8')).toHaveClass(/ili-source-error/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(pre.locator('#L8')).toHaveCSS('background-color', 'rgb(255, 235, 233)');
  await line(10).click();
  await expect(pre.locator('.ili-source-error')).toHaveCount(0);
});

test('Primer regular source uses sticky links and shares the selected commit range', async ({ page }) => {
  test.skip(!primer);
  const path = sqlFile;
  await page.goto(path);
  const code = page.locator('pre.gbp-source');
  const line = (n: number) => code.locator('#L' + n + ' > a.gbp-line');
  const copy = page.locator('.gbp-copy-source');
  const shortcut = page.locator('.head a[data-hotkey="y"]');
  const revision = await shortcut.evaluate((a: HTMLAnchorElement) => a.href);
  expect(revision).toMatch(/\/blob\/[a-f0-9]{40}\/queries\/running_totals\.sql$/);
  await checkOcticon(copy, 'link');
  await expect(code.locator('#L3 .str')).toHaveText("'2026-01'");
  await expect(code.locator('#L3')).toHaveCSS('border-left-width', '0px');
  await checkSourceLine(line(3), 20, 61);
  await expect(code.locator('#L3 .str')).toHaveCSS('font-size', '12px');
  await expect(line(3)).toHaveText('3');
  await line(9).press('Enter');
  await expect(page).toHaveURL(/#L9$/);
  await line(6).click({ modifiers: ['Shift'] });
  await expect(page).toHaveURL(/#L6-L9$/);
  await line(4).click({ modifiers: ['Shift'] });
  await expect(page).toHaveURL(/#L4-L9$/);
  await expect(code.locator('.highlight')).toHaveCount(6);
  await expect(line(4)).toHaveCSS('font-weight', '600');
  await expect(copy).toHaveAccessibleName('Copy link L4–L9');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (text: string) => { document.body.dataset.link = text; } },
  }));
  await copy.click();
  await checkOcticon(copy, 'check');
  await expect(page.locator('body')).toHaveAttribute('data-link', revision + '#L4-L9');
  await page.keyboard.press('y');
  await expect(page).toHaveURL(revision + '#L4-L9');
  await expect(code.locator('.highlight')).toHaveCount(6);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 844 });
    await code.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    expect(await code.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await checkSourceLine(line(4), 20, 52);
    await expect(line(4)).toHaveCSS('position', 'sticky');
    await expect(code.locator('#L4')).toHaveCSS('background-color', colorScheme === 'light'
      ? 'rgb(255, 251, 220)' : /rgba?\(187, 128, 9/);
    expect(Math.abs((await code.boundingBox())!.x - (await line(4).boundingBox())!.x)).toBeLessThan(1);
    expect((await code.locator('#L4').boundingBox())!.width).toBeGreaterThanOrEqual(
      await code.evaluate(el => el.scrollWidth - 1));
    await line(4).click();
    await line(9).click({ modifiers: ['Shift'] });
    await expect(page).toHaveURL(/#L4-L9$/);
    expect(await code.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await page.goBack();
  await expect(page).toHaveURL(/#L4$/);
  await expect(code.locator('.highlight')).toHaveCount(1);
  await page.goForward();
  await expect(code.locator('.highlight')).toHaveCount(6);
  await page.locator('.blame-action').click();
  await expect(page.locator('.blame-info').first()).toBeVisible();
  await checkSourceLine(line(4), 20, 61);
  await expect(code.locator('.highlight')).toHaveCount(6);
  await expect(copy).toBeHidden();
  await page.locator('.blame-action').click();
  await expect(line(4)).toBeVisible();
  await expect(page).toHaveURL(revision + '#L4-L9');
  await expect(copy).toHaveAccessibleName('Copy link L4–L9');
  await page.goto(path + '#L9-L5');
  await expect(page).toHaveURL(/#L5-L9$/);
  await expect(code.locator('.highlight')).toHaveCount(5);
  await page.goto('/mira/sql-katas/blob/main/README.md');
  await expect(page.locator('.markdown-body').first()).toBeVisible();
  await expect(copy).toHaveCount(0);
  await login(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(path + '#L3-L5');
  await expect(page.locator('.gbp-file-actions .octicon-pencil')).toBeVisible();
  await expect(page.locator('.gbp-file-actions')).toHaveCSS('height', '32px');
});

test('Primer status centres INTERLIS icons, text and revision', async ({ page }) => {
  test.skip(!primer);
  for (const state of ['success', 'failure', 'warning']) {
    const path = state === 'failure' ? repo + '/blob/main/model/parcels.ili' : model;
    if (state === 'warning') {
      // The retained demo has no partial model. Keep the real nodes and simulate its status.
      await page.route('**/interlis/diagram?*', async route => {
        const response = await route.fetch();
        await route.fulfill({ response, json: { ...await response.json(), status: 'PARTIAL' } });
      }, { times: 1 });
    }
    await page.goto(path + '#diagram');
    const status = page.locator('.ili-status');
    await expect(status.locator('.ili-revision')).toBeVisible({ timeout: 30000 });
    await expect(status.locator('.ili-' + state)).toBeVisible();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(status).toHaveCSS('align-items', 'center');
      expect(await status.evaluate(el => {
        const centre = (r: DOMRect) => r.top + r.height / 2;
        const mid = centre(el.getBoundingClientRect());
        return Array.from(el.children).every(child =>
          Math.abs(centre(child.getBoundingClientRect()) - mid) < 1);
      })).toBe(true);
    }
  }
});

test('Primer select chevrons leave room for the text and preserve keyboard selection', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/issues/labels');
  const field = page.getByLabel('Sort labels');
  await checkSelect(field);
  await field.focus();
  await page.keyboard.press('f');
  await expect(field).toHaveValue('issues');
  await page.emulateMedia({ forcedColors: 'active' });
  if (await page.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
    await expect(field).not.toHaveCSS('appearance', 'none');
    await expect(field).toHaveCSS('background-image', 'none');
  }
});

test('Primer Blame aligns consecutive single-line commits after reflow', async ({ page }) => {
  test.skip(!primer);
  // Reuse the two real commits, alternating the first lines and the last line.
  await page.route(url => url.pathname.includes('/get-blame/') && url.pathname.endsWith('/README.md'), async route => {
    const response = await route.fetch();
    const data = await response.json();
    const [first, second] = data.blame;
    const lines = [...first.lines, ...second.lines];
    second.lines = [1, 3, lines.length - 1];
    first.lines = lines.filter(line => !second.lines.includes(line));
    await route.fulfill({ response, json: data });
  });
  await page.goto(repo + '/blame/main/README.md');
  const panel = page.locator('.gbp-blame-ready');
  const commits = panel.locator('.blame-info');
  await expect(commits).toHaveCount(6);
  await expect(commits.first().locator('img')).toHaveCSS('width', '20px');
  await expect(commits.first().locator('.blame-commit-title')).toHaveCSS('white-space', 'nowrap');
  for (const width of [1440, 390, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => panel.evaluate(el => {
      const starts = [...el.querySelectorAll('li.blame-sep')];
      const bottom = el.querySelector('ol.linenums')!.getBoundingClientRect().bottom;
      return [...el.querySelectorAll('.blame-info')].every((commit, i) => {
        const box = commit.getBoundingClientRect();
        const line = starts[i].getBoundingClientRect();
        if (innerWidth < 768) return Math.abs(box.bottom - line.top) < 1 && line.height === 20;
        const end = starts[i + 1]?.getBoundingClientRect().top ?? bottom;
        return Math.abs(line.top - box.top) < 1 &&
          Math.abs(end - box.bottom) < 1 && box.height >= 36;
      }) && document.documentElement.scrollWidth <= innerWidth;
    })).toBe(true);
  }
  await panel.locator('#L3 > a').click();
  await expect(page).toHaveURL(/#L3$/);
});

test('Primer diff opens a review without covering neighbouring lines', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/pull/3/files');
  const line = page.locator('.diffText td.insert:has(.add-comment)').first();
  await line.hover();
  const add = line.locator('.add-comment');
  await expect(add).toHaveCSS('height', '20px');
  await add.hover();
  expect((await add.boundingBox())!.y).toBeCloseTo((await line.boundingBox())!.y, 0);
  await add.click();
  const editor = page.locator('.inline-comment-form').first();
  await expect(editor.locator('textarea')).toBeVisible();
  await checkOcticon(editor.locator('.fa-bold'), 'bold');
  await page.emulateMedia({ colorScheme: 'dark' });
  await line.hover();
  await expect(line.locator('..')).toHaveCSS('background-color', 'rgb(13, 17, 23)');
  await page.setViewportSize({ width: 390, height: 844 });
  await editor.locator('textarea').fill('**Review draft**');
  await editor.getByText('Preview', { exact: true }).click();
  await expect(editor.locator('.markdown-body strong')).toHaveText('Review draft');
  await editor.getByText('Write', { exact: true }).click();
  await expect(editor.locator('textarea')).toHaveValue('**Review draft**');
  await editor.locator('input[value=Cancel]').click();
  await expect(editor).toHaveCount(0);
});

test('Primer diff keeps Unified gutters visible and Split columns balanced', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/pull/3/files');
  const diff = page.locator('.diffText').first();
  await expect(diff.locator('td.insert').first()).toBeVisible();
  await page.locator('#btn-unified').click();
  const row = diff.locator('table.inlinediff tr:has(td.insert)').first();
  await expect(row.locator('td.body')).toHaveCSS('line-height', '20px');
  await expect(row.locator('td.body')).toHaveCSS('font-size', '12px');
  const line = row.locator('th.newline');
  await expect(line).toHaveCSS('width', '48px');
  await line.click();
  await expect(row).toHaveClass(/highlight/);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(row.locator('td.body')).toHaveCSS('white-space', 'pre-wrap');
  await expect(line).toHaveCSS('position', 'sticky');
  expect(await diff.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  await expect(row).toHaveClass(/highlight/);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#btn-split').click();
  const split = page.locator('.diffText table.diff:not(.inlinediff)');
  await expect(split.first()).toBeVisible();
  await expect(split.first().locator('th.oldline').first()).toHaveCSS('width', '44px');
  await expect(split.first().locator('td.body').first()).toHaveCSS('line-height', '20px');
  for (const table of await split.all()) {
    const cells = table.locator('tr:has(td.insert)').first().locator('td.body');
    if (await cells.count() === 0) continue;
    const [oldWidth, newWidth] = await cells.evaluateAll(els => els.map(el => el.clientWidth));
    expect(Math.abs(oldWidth - newWidth)).toBeLessThanOrEqual(2);
  }
  const empty = split.locator('th.oldline:not([line-number]) + td.insert').first();
  await expect(empty).toBeVisible();
  expect(await empty.evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
  expect(await empty.evaluate(el => getComputedStyle(el).backgroundColor))
    .not.toBe(await empty.evaluate(el => getComputedStyle(el.nextElementSibling!.nextElementSibling!).backgroundColor));
  await page.setViewportSize({ width: 390, height: 844 });
  await diff.evaluate(el => { el.scrollLeft = 120; });
  await expect.poll(() => diff.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('Primer form borders stay single in the editor, comparisons and stacked settings', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  const mine = '/mira/interlis-viewer-demo';
  for (const [width, colorScheme] of [[1440, 'light'], [390, 'dark']] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme });
    const border = colorScheme === 'dark' ? 'rgb(61, 68, 77)' : 'rgb(209, 217, 224)';
    await page.goto(mine + '/edit/main/Baum.ili');
    const toolbar = page.locator('.gbp-file-tools');
    await expect(toolbar).toBeVisible();
    await expect(toolbar).toHaveCSS('border-top', '1px solid ' + border);
    await expect(toolbar).toHaveCSS('border-bottom', '1px solid ' + border);
    await expect(page.locator('.gbp-file-tools + table')).toHaveCSS('border-top-width', '0px');
    await page.goto(repo + '/compare/main...main');
    const form = (await page.locator('.pullreq-info').boundingBox())!;
    const result = (await page.locator('.content-wrapper > .panel:has(h4)').boundingBox())!;
    expect(result.x).toBeCloseTo(form.x, 0);
    expect(result.width).toBeCloseTo(form.width, 0);
    await page.goto(mine + '/settings/branches');
    const field = page.locator('select#defaultBranch');
    await expect(field).toHaveCSS('border', '1px solid ' + border);
    await expect(field).toHaveCSS('box-shadow', 'none');
    if (width < 768) {
      const box = (await field.boundingBox())!;
      const action = (await page.locator('#defaultBranch ~ input[type=submit]').boundingBox())!;
      expect(action.y - box.y - box.height).toBeGreaterThanOrEqual(8);
    }
    await field.focus();
    await expect(field).toHaveCSS('outline-style', 'solid');
  }
});

test('Primer INTERLIS stage owns its outer edges and export fields use a single border', async ({ page }) => {
  test.skip(!primer);
  await page.goto(model + '#diagram');
  const host = page.locator('interlis-viewer');
  await expect(host.locator('.interlis-title').first()).toBeVisible({ timeout: 30000 });
  await host.locator('[data-action=tree]').click();
  const tree = host.locator('.ili-tree');
  await tree.getByRole('button', { name: 'Baum', exact: true }).click();
  const detail = host.locator('.ili-detail');
  await expect(detail).toBeVisible();
  await expect(tree).toHaveCSS('border-right-width', '1px');
  await expect(detail).toHaveCSS('border-left-width', '1px');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(host.locator('.ili-stage')).toHaveCSS('border-block-width', '1px');
  await expect(tree).toHaveCSS('border-top-width', '0px');
  await expect(tree).toHaveCSS('border-bottom-width', '1px');
  await expect(detail).toHaveCSS('border-top-width', '1px');
  await expect(detail).toHaveCSS('border-bottom-width', '0px');
  await page.setViewportSize({ width: 1440, height: 900 });
  await host.locator('[data-action=export]').first().click();
  const file = host.locator('dialog input[name=file]');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const edge = await host.locator('.ili-stage').evaluate(el => getComputedStyle(el).borderTop);
    await expect(file).toHaveCSS('border', edge);
    await expect(file).toHaveCSS('box-shadow', 'none');
  }
});

test('Primer history shares repository, file and PR actions across modes and widths', async ({ page }) => {
  test.skip(!primer);
  for (const path of ['/commits/main', '/commits/main/README.md', '/pull/3/commits']) {
    await page.goto(repo + path);
    const item = page.locator('.gbp-day li').first();
    const sha = item.locator('.gbp-sha');
    const commit = await sha.getAttribute('href');
    const id = commit!.split('/').pop()!;
    expect(id).toMatch(/^[0-9a-f]{40}$/);
    await expect(sha).toHaveText(id.slice(0, 7));
    await expect(item.locator('.gbp-subject').first()).toHaveJSProperty('href', new URL(commit!, page.url()).href);
    await expect(item.locator('.gbp-byline img')).toHaveCSS('width', '16px');
    // PRs use native tooltips. The repository template initializes Bootstrap.
    await expect(item.locator('.gbp-byline [data-toggle=tooltip]').last()).toHaveAttribute(
      path.startsWith('/pull/') ? 'title' : 'data-original-title', /\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/);
    const browse = item.getByRole('link', { name: 'Browse files at this commit' });
    await checkOcticon(browse, 'code');
    await expect(browse).toHaveAttribute('href', repo + '/tree/' + id);
    const copy = item.getByRole('button', { name: 'Copy full SHA' });
    await checkOcticon(copy, 'copy');
    for (const width of [1440, 1024, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const colorScheme of ['dark', 'light'] as const) {
        await page.emulateMedia({ colorScheme });
        await checkMode(page, colorScheme);
        await expect(item.locator('.gbp-summary')).toHaveCSS('font-size', width < 768 ? '15px' : '16px');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        // Sample both edges in one layout pass while the sidebar is transitioning.
        const stacked = await item.evaluate(row =>
          row.querySelector('.gbp-sha')!.getBoundingClientRect().top >=
          row.querySelector('.gbp-byline')!.getBoundingClientRect().bottom);
        expect(stacked).toBe(width < 768);
      }
    }
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => { document.body.dataset.copied = text; } },
    }));
    await copy.press('Enter');
    await checkOcticon(item.getByRole('button', { name: 'SHA copied' }), 'check');
    await expect(page.locator('body')).toHaveAttribute('data-copied', id);
    await browse.click();
    await expect(page).toHaveURL(repo + '/tree/' + id);
  }
});

test('Primer history groups adjacent commits and preserves references and descriptions', async ({ page }) => {
  test.skip(!primer);
  // The seed has one short message per day. Exercise the other 4.48 template
  // branches in the browser response only, without writing to the repository.
  const url = repo + '/commits/main';
  await page.route(url, async route => {
    const response = await route.fetch();
    const html = (await response.text())
      .replace(/<th rowspan="1" width="100">([^<]+)<\/th>([\s\S]*?)<th rowspan="1" width="100">[^<]+<\/th>/,
        '<th rowspan="2" width="100">$1</th>$2')
      .replace(/(<div class="pull-right text-right">)\s*(<a [^>]*class="monospace commit-message strong")/,
        '$1<span class="gpg-verified">Verified</span>$2')
      .replace('<span class="muted">committed', '<span class="text-pending">1 pending</span><span class="muted">committed')
      .replace(/docs: describe the fixture scope and extension point\s*<br>/,
        'docs: see <a href="' + repo + '/issues/2">#2</a> ' + 'x'.repeat(140) +
        '<a class="omit">...</a><br><pre class="commit-description" id="description-example" style="display:none">' +
        'y'.repeat(140) + '</pre>');
    await route.fulfill({ response, body: html });
  });
  await page.goto(url);
  const day = page.locator('.gbp-day').first();
  await expect(day.locator('li')).toHaveCount(2);
  await expect(day.getByText('#2', { exact: true })).toHaveAttribute('href', repo + '/issues/2');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(day.locator('.gbp-byline .gpg-verified')).toHaveCSS('color',
      colorScheme === 'light' ? 'rgb(26, 127, 55)' : 'rgb(63, 185, 80)');
    await expect(day.locator('.gbp-byline .text-pending')).toHaveCSS('color',
      colorScheme === 'light' ? 'rgb(154, 103, 0)' : 'rgb(210, 153, 34)');
  }
  const expand = day.getByRole('button', { name: 'Toggle commit description' });
  await checkOcticon(expand, 'ellipsis');
  await expect(day.locator('pre')).toBeHidden();
  await expand.press('Space');
  await expect(expand).toHaveAttribute('aria-expanded', 'true');
  await expect(day.locator('pre')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expand.press('Enter');
  await expect(day.locator('pre')).toBeHidden();
});

test('Primer PR tabs stay in one scrollable row and keyboard navigation reveals each tab', async ({ page, browserName }) => {
  test.skip(!primer);
  const pr = repo + '/pull/3';
  const nav = page.locator('#pullreq-tab');
  const links = nav.locator('a');
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const suffix of ['', '/commits', '/files']) {
      await page.goto(pr + suffix);
      await expect(page.locator('.gbp-history')).toHaveCount(suffix === '/commits' ? 1 : 0);
      await expect(nav.locator('.active a')).toBeInViewport({ ratio: 0.99 });
      const layout = await nav.evaluate(el => {
        const boxes = Array.from(el.querySelectorAll('a'), a => a.getBoundingClientRect());
        return {
          overflow: el.scrollWidth > el.clientWidth,
          aligned: boxes.every((box, i) => box.top === boxes[0].top && (!i || box.left >= boxes[i - 1].right)),
        };
      });
      expect(layout).toEqual({ aligned: true, overflow: width === 320 });
    }
  }
  await links.last().focus();
  // macOS WebKit uses Option+Tab to include links in keyboard navigation.
  const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.keyboard.press('Shift+' + tab);
  await page.keyboard.press('Shift+' + tab);
  await expect(links.first()).toBeFocused();
  await expect(links.first()).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press(tab);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(pr + '/commits');
  const title = page.locator('.gbp-subject').first();
  const href = await title.getAttribute('href');
  await title.press('Enter');
  await expect(page).toHaveURL(href!);
  await expect(page.locator('.diff-outside').first()).toBeVisible();
});

test('Primer PR history rounds the outer hover corners for single and grouped commits', async ({ page }) => {
  test.skip(!primer);
  const url = repo + '/pull/3/commits';
  const group = page.locator('.gbp-day > ol').first();
  const items = group.locator(':scope > li');
  for (const count of [1, 2]) {
    if (count === 2) {
      // Reuse the seed's PR row in the response only. Include a separate author,
      // status and body as in GitBucket's optional commit template branches.
      await page.route(url, async route => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          /(<th rowspan="1" width="100">[^<]+<\/th>)\s*(<td>[\s\S]*?<\/td>)\s*<\/tr>/,
          (_, heading, cell) => {
            const second = cell
              .replace(/feat: add municipality totals for parcel reporting<\/a>\s*<br>/,
                'Review totals</a><a class="omit">...</a><br>' +
                '<pre class="commit-description" id="extra" style="display:none">Details</pre>')
              .replace('<span class="muted">committed', '<span class="muted">authored yesterday</span>' +
                '<a class="username" href="/mira">Mira</a><span class="muted">committed')
              .replace('class="username">Alex Beispiel</a>', 'class="username">Alex Beispiel</a><span class="text-success">1 check</span>');
            return heading.replace('rowspan="1"', 'rowspan="2"') + cell + '</tr><tr>' + second + '</tr>';
          });
        await route.fulfill({ response, body });
      });
    }
    await page.goto(url);
    await expect(items).toHaveCount(count);
    await expect(group).toHaveCSS('border-radius', '6px');
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      for (let i = 0; i < count; i++) {
        const row = items.nth(i);
        await row.hover({ position: { x: 8, y: 8 } });
        await expect(row).toHaveCSS('background-color',
          colorScheme === 'light' ? 'rgb(246, 248, 250)' : 'rgb(21, 27, 35)');
        for (const side of ['left', 'right']) {
          await expect(row).toHaveCSS('border-top-' + side + '-radius', i === 0 ? '5px' : '0px');
          await expect(row).toHaveCSS('border-bottom-' + side + '-radius', i === count - 1 ? '5px' : '0px');
        }
      }
    }
  }
  await expect(items.last().locator('.gbp-subject')).toHaveText('Review totals');
  await expect(items.last().locator('.gbp-byline .username')).toHaveText(['Alex Beispiel', 'Mira']);
  await expect(items.last().locator('.text-success')).toHaveText('1 check');
  await items.last().locator('.gbp-expand').press('Space');
  await expect(items.last().locator('.commit-description')).toBeVisible();
});

test('Primer PR conversation keeps guest permissions and matches sidebar labels', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/pull/3');
  const guide = page.locator('#merge-pull-request');
  await expect(guide.locator('.small')).toBeVisible();
  await expect(guide.locator('.small')).toContainText('write access');
  await expect(guide.locator('#merge-pull-request-button')).toHaveCount(0);
  const event = page.locator('#comment-list .discussion-item-add-label').first();
  const badge = event.locator('code');
  const label = page.locator('.col-md-3 .label-list .issue-label').first();
  await expect(badge).toHaveText(await label.innerText());
  await expect(badge).toHaveCSS('background-color', await label.evaluate(el => getComputedStyle(el).backgroundColor));
  await checkOcticon(event.locator('.octicon-tag'), 'tag');
  // Simulate the sidebar refresh in the browser only. Never edit server data.
  await label.evaluate(el => el.closest('li')!.remove());
  await expect(badge).not.toHaveClass(/gbp-event-label/);
  await expect(badge).toHaveText('enhancement');
});

test('Primer PR conversation adapts its timeline, controls and editor without submitting', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/pull/3');
  const guide = page.locator('#merge-pull-request');
  await expect(guide.locator('.merge-indicator-success')).toBeVisible();
  await expect(guide.getByText('Merging can be performed automatically.', { exact: true }).filter({ visible: true })).toHaveCount(1);
  const editor = page.locator('.col-md-9 > form .tabbable');
  const buttons = editor.locator('.navbar-btn i');
  const icons = ['bold', 'italic', 'code', 'link', 'heading', 'quote', 'list-unordered', 'list-ordered', 'tasklist'];
  for (const [i, icon] of icons.entries()) await checkOcticon(buttons.nth(i), icon);
  const card = page.locator('#comment-list > .panel').first();
  const avatar = card.locator('.panel-heading img').first();
  const author = page.locator('#comment-list .discussion-item-header a.username').first();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(author).toHaveCSS('color', await page.locator('body').evaluate(el => getComputedStyle(el).color));
    await expect(card.locator('.panel-body')).toHaveCSS('border-bottom-left-radius', '5px');
    await expect(editor.locator('.tab-content')).toHaveCSS('border-bottom-right-radius', '5px');
    for (const width of [1440, 1024, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(avatar).toHaveCSS('width', width >= 768 ? '40px' : '24px');
      const image = (await avatar.boundingBox())!;
      const panel = (await card.boundingBox())!;
      expect(image.x + image.width < panel.x).toBe(width >= 768);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
  for (const selector of ['.col-md-3 button.dropdown-toggle', '#merge-strategy-btn', '.dropup button.dropdown-toggle']) {
    const toggle = page.locator(selector).first();
    await toggle.click();
    const menu = page.locator('.dropdown-menu:visible').first();
    await expect(menu).toBeVisible();
    const box = (await menu.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await toggle.click();
    await expect(menu).toBeHidden();
  }
  const field = editor.locator('textarea');
  await field.fill('**Unsaved preview**');
  await expect(editor).toHaveCSS('outline-width', '2px');
  await expect(editor).toHaveCSS('outline-style', 'solid');
  await expect(field).toHaveCSS('outline-style', 'none');
  await editor.getByText('Preview', { exact: true }).click();
  await expect(editor.locator('.markdown-body strong')).toHaveText('Unsaved preview');
  await expect(editor.locator('.markdown-body')).toHaveCSS('padding-left', '16px');
  await expect(editor.locator('.markdown-body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await editor.getByText('Write', { exact: true }).click();
  await expect(field).toHaveValue('**Unsaved preview**');
  await field.fill('');
});

test('Primer PR files preserve paths, navigation and per-file actions after redraw', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/pull/3/files');
  const total = page.locator('.gbp-files-total');
  const files = page.locator('table.diff-outside');
  const first = files.first();
  const toggle = page.locator('#toggle-file-list');
  const menu = first.locator('.gbp-file-more');
  await expect(total).toHaveText('+42−0');
  await expect(total.locator('.diffstat-bar > span')).toHaveCount(5);
  await expect(first.locator('td.skip')).toHaveText('@@ -23,4 +23,9 @@');
  await checkOcticon(toggle, 'file-diff');
  await checkOcticon(menu, 'kebab-horizontal');
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#commit-file-list li')).toHaveCount(3);
  await page.locator('#commit-file-list li a').nth(1).click();
  await expect(page).toHaveURL(/#diff-1$/);
  await toggle.click();
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (text: string) => { document.body.dataset.copied = text; } },
  }));
  const copy = files.last().locator('.gbp-copy-path');
  await copy.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-copied', 'src/main/java/ch/datenwerkstatt/civic/ParcelMetrics.java');
  await checkOcticon(copy, 'check');
  const collapse = first.locator('.gbp-toggle-diff');
  await collapse.press('Enter');
  await expect(first.locator('.diffText')).toBeHidden();
  await checkOcticon(collapse, 'chevron-right');
  await collapse.press('Space');
  await expect(first.locator('.diffText')).toBeVisible();
  await menu.press('Enter');
  await expect(first.locator('.gbp-view-file')).toHaveAttribute('href', /\/blob\/[a-f0-9]{40}\/README\.md$/);
  await first.locator('.ignore-whitespace').check();
  await expect(first.locator('td.skip')).toHaveText('@@ -23,4 +23,9 @@');
  await expect(files.nth(1).locator('.ignore-whitespace')).not.toBeChecked();
  await first.locator('.toggle-notes').uncheck();
  await expect(files.nth(1).locator('.toggle-notes')).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(first.locator('.gbp-file-menu')).toBeHidden();
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    for (const width of [1440, 1024, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await files.last().locator('.gbp-file-more').click();
      const box = (await files.last().locator('.gbp-file-menu').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await first.locator('.file-hash').click();
      await expect(files.last().locator('.gbp-file-menu')).toBeHidden();
      const head = files.last().locator('th.box-header');
      const stat = (await head.locator('.diffstat').boundingBox())!;
      const icon = (await head.locator('.gbp-toggle-diff').boundingBox())!;
      expect(Math.abs(stat.y + stat.height / 2 - icon.y - icon.height / 2)).toBeLessThan(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

test('Primer PR files refresh mixed totals and suppress incomplete statistics', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/pull/3/files?diff=split');
  const total = page.locator('.gbp-files-total');
  await expect(total).toHaveText('+42−0');
  // Vary only the browser's inputs to the GitBucket diff renderer.
  await page.locator('#oldText-0').evaluate(el => el.setAttribute('data-val', 'one\ntwo\nthree\nfour'));
  await page.locator('#newText-0').evaluate(el => el.setAttribute('data-val', 'one\nchange\nfour'));
  await page.locator('.gbp-file-more').first().click();
  await page.locator('.ignore-whitespace').first().check();
  await expect(total).toHaveText('+39−2');
  await expect(total.locator('.diffstat-bar > .text-diff-deleted')).toHaveCount(1);
  await page.locator('.diffText').first().evaluate(el => el.replaceChildren());
  await expect(total).toBeEmpty();
});

test('Primer pull list keeps the shared header, menus and rows aligned', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/pulls');
  const list = page.locator('.gbp-list-index');
  const header = list.locator('.gbp-list-head');
  const row = list.locator('.gbp-list-row').first();
  const more = header.locator('.gbp-list-more');
  const controls = header.locator('#table-issues-control');
  const menu = controls.locator('.open > .dropdown-menu');
  const all = header.locator('input[type=checkbox]');
  await expect(header.locator('.nav-pills .active a')).toContainText('Open');
  await expect(list.getByRole('textbox', { name: 'Search pull requests' })).toBeVisible();
  await checkOcticon(row.locator('.gbp-list-status'), 'git-pull-request');
  await expect(row.locator('.small.muted')).toHaveText(/#3 · mira opened /);
  await expect(row.locator('.label-color')).toHaveCSS('padding-left', '8px');
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1024 ? 'dark' : 'light' });
    await checkIssueIndent(page);
    if (width !== 768) await checkListLabels(row, width <= 390);
    const x = async (el: Locator) => (await el.boundingBox())!.x;
    expect(Math.abs(await x(all) - await x(row.locator('input')))).toBeLessThan(1);
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width >= 1024) {
      await expect(controls).toBeVisible();
      expect(await centerY(row.locator('.issue-comment-count'))).toBeCloseTo(await centerY(row), 0);
    } else {
      await expect(controls).toBeHidden();
      await checkOcticon(more, 'kebab-horizontal');
      await more.press('Enter');
      await expect(controls).toBeVisible();
    }
    if (width === 1024 || width === 320) {
      for (const button of await controls.locator('.dropdown-toggle').all()) {
        await button.click();
        await expect(menu).toBeVisible();
        const box = (await menu.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        await page.keyboard.press('Escape');
        await expect(menu).toBeHidden();
      }
    }
    if (width < 1024) {
      await more.press('Escape');
      await expect(controls).toBeHidden();
    }
  }
  await all.check();
  await expect(header.locator('#table-issues-batchedit')).toBeVisible();
  await expect(more).toBeHidden();
  await all.uncheck();
  await more.click();
  await controls.getByRole('button', { name: 'Label' }).click();
  await menu.getByText('enhancement', { exact: true }).click();
  await expect(page).toHaveURL(/labels=enhancement/);
  await expect(row).toBeVisible();
  await header.getByText('Closed', { exact: false }).first().click();
  await expect(list.locator('.gbp-list-empty')).toContainText('No pull requests to show.');
  await checkEmptyList(list);
  await list.getByRole('link', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/pulls\?state=closed$/);
  await expect(list.getByRole('link', { name: 'Clear filters' })).toHaveCount(0);
});

test('Primer pull list shows merge outcomes by number with a neutral fallback', async ({ page }) => {
  test.skip(!primer);
  // Use the guest view of the open fixture as the closed list, without changing the PR.
  const html = await (await page.request.get(repo + '/pulls')).text();
  await page.route('**/civic-data/pulls?state=closed', route => route.fulfill({
    contentType: 'text/html',
    body: html.replace(/class="active"(>\s*<a href="\?state=open)/, 'class=""$1')
      .replace(/class=""(>\s*<a href="\?state=closed)/, 'class="active"$1'),
  }));
  let merged = true;
  await page.route('**/api/v3/repos/**/pulls?*', route => route.fulfill({
    json: [{ number: 10, state: 'closed', merged: !merged }, { number: 3, state: 'closed', merged }],
  }));
  await page.goto(repo + '/pulls?state=closed');
  const icon = page.locator('.gbp-list-status');
  await expect(icon).toHaveAccessibleName('Merged');
  await checkOcticon(icon, 'git-merge');
  await expect(page.locator('.gbp-list-head input[type=checkbox]')).toHaveCount(0);
  merged = false;
  await page.reload();
  await expect(icon).toHaveAccessibleName('Closed without merging');
  await checkOcticon(icon, 'git-pull-request-closed');
  await page.route('**/api/v3/repos/**/pulls?*', route => route.fulfill({ status: 403 }));
  await page.reload();
  await expect(icon).toHaveAttribute('data-state', 'unknown');
  await expect(page.locator('.issue-title')).toBeVisible();
});

test('Primer issue detail uses the shared timeline without PR controls', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/issues/2');
  const thread = page.locator('.gbp-thread');
  await expect(thread.locator('#issueContent')).toBeVisible();
  await expect(page.locator('#merge-pull-request, .gbp-issue-detail form textarea')).toHaveCount(0);
  await checkOcticon(page.locator('.gbp-issue-summary .issue-status'), 'issue-closed');
  await checkOcticon(thread.locator('.discussion-item-close .octicon-circle-slash'), 'issue-closed');
  await checkOcticon(page.locator('#label-milestone'), 'milestone');
  await expect(thread.locator('a[href="#comment-2"]')).toBeVisible();
  // Emulate an AJAX refresh locally without assigning a priority.
  const priority = page.locator('#label-priority');
  await priority.evaluate(el => {
    const link = document.createElement('a');
    link.className = 'issue-priority';
    link.style.backgroundColor = '#fc2929';
    link.textContent = 'high';
    el.replaceChildren(link);
  });
  await expect(priority.locator('a')).toHaveCSS('background-color', 'rgb(252, 41, 41)', { pseudo: 'before' });
});

test('Primer issue detail keeps actions inside cards and preserves drafts across modes', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  for (const id of [1, 2]) {
    await page.goto(repo + '/issues/' + id);
    const summary = page.locator('.gbp-issue-summary');
    await checkOcticon(summary.locator('.issue-status'), id === 1 ? 'issue-opened' : 'issue-closed');
    await expect(summary).toContainText('·');
    await expect(page.locator('#label-assigned img').first()).toHaveCSS('width', '24px');
    const card = page.locator('.gbp-thread > .panel').first();
    await expect(card.locator('.panel-body')).toHaveCSS('border-bottom-left-radius', '5px');
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(summary.locator('.username')).toHaveCSS('color', await page.locator('body').evaluate(el => getComputedStyle(el).color));
      for (const width of [1440, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        await expect(card.locator('.panel-heading img').first()).toHaveCSS('width', width >= 768 ? '40px' : '24px');
        await expect(page.locator('h1.body-title')).toHaveCSS('font-size', width >= 768 ? '32px' : '22px');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const actions = page.locator('.gbp-thread .panel-heading .pull-right a');
        expect(await actions.count()).toBeGreaterThan(0);
        expect(await actions.evaluateAll(links => links.every(link => {
          const box = link.getBoundingClientRect();
          const head = link.closest('.panel-heading')!.getBoundingClientRect();
          return box.bottom <= head.bottom && box.right <= head.right;
        }))).toBe(true);
      }
    }
  }
  const editor = page.locator('.gbp-issue-detail .col-md-9 > form .tabbable');
  await checkOcticon(editor.locator('.fa-bold'), 'bold');
  const draft = editor.locator('textarea');
  await draft.fill('**Local draft**');
  await editor.getByText('Preview', { exact: true }).click();
  await expect(editor.locator('.markdown-body strong')).toHaveText('Local draft');
  await editor.getByText('Write', { exact: true }).click();
  await expect(draft).toHaveValue('**Local draft**');
  await draft.fill('');
});

test('Primer new issue keeps the draft, editor height and mobile action order', async ({ page, browserName }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/issues/new');
  const form = page.locator('form:has(.gbp-new-issue)');
  const title = form.getByLabel('Add a title', { exact: true });
  const description = form.getByLabel('Add a description', { exact: true });
  const editor = form.locator('.tabbable');
  const sidebar = form.locator('.col-md-3');
  const submit = form.getByRole('button', { name: 'Create issue', exact: true });
  await expect(form.getByRole('heading', { name: 'Create new issue' })).toBeVisible();
  await expect(title).toHaveCSS('height', '40px');
  await expect(description).toHaveCSS('min-height', '240px');
  await expect(submit).toHaveAttribute('type', 'submit');
  await expect(submit).toHaveAttribute('onclick', /checkCustomFieldErrors/);
  await checkOcticon(editor.locator('.attachable .clickable'), 'paperclip');
  const tools = editor.locator('.navbar-btn i');
  for (const [i, name] of ['bold','italic','code','link','heading','quote','list-unordered','list-ordered','tasklist'].entries()) {
    await checkOcticon(tools.nth(i), name);
  }
  const draft = '**Unsaved draft**';
  await title.fill('Example');
  await description.fill(draft);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1024 ? 'dark' : 'light' });
    await expect.poll(() => editor.evaluate(el => el.style.getPropertyValue('--write-height') === el.offsetHeight + 'px')).toBe(true);
    // Take one layout snapshot so scroll anchoring during resize cannot skew relative positions.
    const [before, side, action] = await form.evaluate(el =>
      ['.tabbable', '.col-md-3', '.align-right input[type=submit]'].map(selector =>
        el.querySelector(selector)!.getBoundingClientRect().toJSON()));
    if (width < 992) {
      expect(side.y).toBeGreaterThanOrEqual(before.y + before.height);
      expect(action.y).toBeGreaterThanOrEqual(side.y + side.height);
    } else {
      expect(side.x).toBeGreaterThan(before.x + before.width);
      expect(action.x + action.width).toBeCloseTo(before.x + before.width, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await editor.getByText('Preview', { exact: true }).click();
    await expect(editor.locator('.markdown-body strong')).toHaveText('Unsaved draft');
    expect((await editor.boundingBox())!.height).toBeCloseTo(before.height, 0);
    await editor.getByText('Write', { exact: true }).click();
    await expect(description).toHaveValue(draft);
    await expect(title).toHaveValue('Example');
  }
  for (const name of ['Labels', 'Priority', 'Milestone', 'Assignee']) {
    const toggle = sidebar.getByRole('button', { name: 'Edit ' + name });
    await checkOcticon(toggle, 'gear');
    await toggle.click();
    const menu = sidebar.locator('.open .dropdown-menu').first();
    await expect(menu).toBeVisible();
    const box = (await menu.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    await toggle.click();
    await expect(menu).toBeHidden();
  }
  await sidebar.getByRole('button', { name: 'Edit Assignee' }).focus();
  // WebKit on macOS uses Option-Tab to include buttons in keyboard navigation.
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
  await expect(submit).toBeFocused();
});

test('Primer compare keeps branch menus usable and reports real mergeability', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/compare/main...main');
  await expect(page.locator('.gbp-compare-title')).toHaveText('Compare changes');
  await expect(page.locator('.gbp-merge-state')).toBeHidden();
  const edit = page.locator('#compare-edit');
  const buttons = edit.locator('.btn-group > button:visible');
  await expect(buttons).toHaveCount(2);
  await buttons.last().click();
  await edit.locator('.forked-branch[data-branch="feature/parcel-metrics"]').click();
  await expect(page.locator('.gbp-compare-title')).toHaveText('Open a pull request');
  const state = page.locator('.check-conflict');
  await expect(state).toContainText('Able to merge');
  const checked = page.waitForResponse(r => r.url().includes('/mergecheck'));
  await page.locator('#check-conflict-button').click();
  expect((await checked).ok()).toBeTruthy();
  await expect(state).toContainText('Able to merge');
  const forks = page.locator('.gbp-forks');
  await forks.click();
  await expect(buttons).toHaveCount(4);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const button of await buttons.all()) {
      await button.click();
      const menu = edit.locator('.dropdown-menu:visible');
      await expect(menu).toBeVisible();
      const box = (await menu.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
    }
  }
  await forks.click();
  await expect(buttons).toHaveCount(2);
});

test('Primer compare shares the issue editor, commit timeline and files controls', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/compare/main...feature/parcel-metrics');
  const form = page.locator('#pull-request-form');
  const description = form.getByLabel('Add a description', { exact: true });
  await expect(form.getByLabel('Add a title', { exact: true })).toHaveValue(/municipality totals/);
  await description.fill('**Unsaved draft**');
  await form.getByText('Preview', { exact: true }).click();
  await expect(form.locator('.tabbable strong').filter({ hasText: 'Unsaved draft' })).toBeVisible();
  await form.getByText('Write', { exact: true }).click();
  const toggle = form.getByLabel('Pull request type');
  await toggle.click();
  await form.locator('#draft-request').press('Enter');
  await expect(form.locator('#is-draft')).toHaveValue('true');
  await expect(form.locator('#submit-button')).toHaveValue('Create draft request');
  await expect(page.locator('.gbp-compare-stats td')).toHaveCount(4);
  await expect(page.locator('.gbp-compare-commits .gbp-sha')).toHaveText('6b31232');
  await expect(page.locator('.gbp-compare-files .gbp-files-total')).toHaveText('+42−0');
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1024 ? 'dark' : 'light' });
    const bounds = (await form.boundingBox())!;
    for (const area of ['.gbp-compare','.gbp-compare-stats','.gbp-compare-commits','.gbp-compare-files']) {
      const box = (await page.locator(area).boundingBox())!;
      expect(box.x).toBeCloseTo(bounds.x, 0);
      expect(box.width).toBeCloseTo(bounds.width, 0);
    }
    if (width < 992) {
      const gap = await form.evaluate(el => el.querySelector('#submit-button + button')!.getBoundingClientRect().top -
        el.querySelector('.col-md-3')!.getBoundingClientRect().bottom);
      expect(gap).toBeGreaterThanOrEqual(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await toggle.click();
  await form.locator('#pull-request').click();
  await expect(form.locator('#is-draft')).toHaveValue('false');
  await expect(description).toHaveValue('**Unsaved draft**');
  await page.locator('#toggle-file-list').click();
  await expect(page.locator('#commit-file-list li')).toHaveCount(3);
  await page.locator('#btn-split').click();
  await expect(page.locator('.diffText table.diff:not(.inlinediff)').first()).toBeVisible();
});

test('Primer branches preserve names, compare direction and permission checks', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/branches');
  const table = page.locator('table.gbp-branches');
  const rows = table.locator('tbody tr:visible');
  const name = 'feature/parcel-metrics';
  const feature = rows.filter({ hasText: name });
  await expect(rows.first().locator('.badge')).toHaveText('Default');
  await expect(feature.locator('.gbp-behind .count-value')).toHaveText('0');
  await expect(feature.locator('.gbp-ahead .count-value')).toHaveText('1');
  await expect(feature.locator('.gbp-branch-pr')).toHaveAttribute('href', repo + '/pull/3');
  await checkOcticon(feature.locator('.gbp-branch-pr'), 'git-pull-request');
  await expect(feature.locator('[aria-disabled=true]')).not.toHaveAttribute('href');
  await expect(feature.locator('[aria-disabled=true]')).toHaveAttribute('data-original-title', /open pull request/);
  await expect(feature.locator('.branch-meta img')).toHaveJSProperty('complete', true);
  const search = page.getByRole('searchbox', { name: 'Search branches' });
  await search.fill('PARCEL');
  await expect(rows).toHaveCount(1);
  await search.fill('Alex');
  await expect(rows).toHaveCount(0);
  await expect(page.locator('.gbp-branches-empty')).toHaveText('No matching branches');
  await search.fill('');
  await expect(rows).toHaveCount(2);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (text: string) => { document.body.dataset.copied = text; } },
  }));
  const copy = feature.locator('.gbp-copy-branch');
  await checkOcticon(copy, 'copy');
  await copy.press('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-copied', name);
  await checkOcticon(copy, 'check');
  await feature.locator('.gbp-ahead a').click();
  await expect(page).toHaveURL(/compare\/main\.\.\.feature\/parcel-metrics$/);
  await expect(page.locator('#pull-request-form')).toBeVisible();
});

test('Primer branches fit long names and retain GitBucket actions in both modes', async ({ page }) => {
  test.skip(!primer);
  // Exercise optional states in local responses, without creating branches or PRs.
  await page.route('**/api/v3/repos/**/pulls?*', route => route.fulfill({ json: [{ number: 3, draft: true }] }));
  await page.route('**/civic-data/branches', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace('<tbody>', `<tbody>
      <tr>
        <td class="branch-details"><span class="octicon octicon-shield"></span>
          <a href="${repo}/tree/test">feature/${'abc'.repeat(44)}</a>
          <span class="branch-meta">Unknown author</span></td>
        <td class="branch-a-b-count"><div class="count-value">12004</div><div class="count-value">35009</div></td>
        <td class="text-right"><div class="branch-action">
          <a class="btn btn-default" href="${repo}/compare/main...test?quick=true">Create pull request</a>
        </div></td>
      </tr>`);
    await route.fulfill({ response, body });
  });
  await page.goto(repo + '/branches');
  const table = page.locator('table.gbp-branches');
  await expect(table.locator('.delete-branch')).toHaveCount(0);
  await expect(table.locator('.gbp-branch-pr')).toHaveAttribute('data-state', 'draft');
  await checkOcticon(table.locator('.gbp-branch-pr'), 'git-pull-request-draft');
  await checkOcticon(table.locator('.octicon-shield'), 'shield');
  await expect(table.locator('tr:has(.octicon-shield) .gbp-behind a')).toHaveAttribute('href', /test\?quick=true$/);
  const compare = table.locator('.gbp-branch-compare');
  await checkOcticon(compare, 'git-compare');
  for (const width of [1440, 1024, 992, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1024 ? 'dark' : 'light' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const bounds = (await table.boundingBox())!;
    for (const item of await table.locator('tbody a:visible, tbody button:visible').all()) {
      const box = (await item.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(bounds.x);
      expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
    }
    if (width < 992) {
      await expect(table.locator('.gbp-count-label').first()).toBeVisible();
      await expect(table.locator('.gbp-branch-author').first()).toBeVisible();
    }
  }
});

test('Primer releases distinguish tags, latest assets and detail actions', async ({ page }) => {
  test.skip(!primer);
  // Exercise the 4.48 template variants on the empty demo page without writing to the repo.
  const path = repo + '/releases';
  const sha = 'a'.repeat(40);
  const filename = 'export-' + 'parcel'.repeat(18) + '.zip';
  const row = (tag: string, name = '', detail = false) => `
    <div class="col-md-2 text-right">
      <a class="strong" href="${repo}/tree/${tag}">${tag}</a>
      <a class="monospace" href="${repo}/commit/${sha}">aaaaaaa</a>
      <span class="muted">yesterday</span>
    </div>
    <div class="col-md-10"><div class="markdown-body">
      ${!name ? '<div>Tag notes</div>' : `
        <h3>${detail ? name + '<div class="pull-right"><form id="delete-form"><a id="edit">Edit</a></form></div>'
          : '<a href="' + path + '/' + tag + '">' + name + '</a>'}</h3>
        <p class="muted">Demo released this yesterday</p>
        <h2>Changes</h2><ul><li>Keep this list</li></ul>`}
      <ul ${detail ? 'id="attachedFiles"' : ''}>
        ${name ? `<li><a href="${path}/${tag}/assets/id"><i class="octicon octicon-file"></i>${filename}</a><span class="label label-default">11 bytes</span></li>` : ''}
        <li><a href="${repo}/archive/${tag}.zip">Source code (zip)</a></li>
      </ul>
    </div></div>`;
  await page.route('**/api/v3/repos/**/releases/latest', route => route.fulfill({ json: { tag_name: 'v2' } }));
  await page.route('**/civic-data/releases*', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/<table class="table table-bordered table-releases">[\s\S]*?<\/table>/,
      '<table class="table-releases"><tbody>' + [row('v3'), row('v2', 'Parcel tools'), row('v1', 'Initial')]
        .map(content => '<tr><td>' + content + '</td></tr>').join('') + '</tbody></table>');
    await route.fulfill({ response, body });
  });
  await page.route('**/civic-data/releases/v2', async route => {
    const response = await route.fetch({ url: new URL(path, route.request().url()).href });
    const body = (await response.text()).replace(/<table class="table table-bordered table-releases">[\s\S]*?<\/table>/,
      '<div class="row">' + row('v2','Parcel tools',true) + '</div>');
    await route.fulfill({ response, body });
  });
  await page.goto(path);
  const cards = page.locator('.gbp-release-card:visible');
  const latest = page.locator('.gbp-release-card:has(.gbp-release-latest)');
  await expect(cards).toHaveCount(3);
  await expect(latest.locator('h2.gbp-release-name')).toHaveText('Parcel tools');
  await expect(latest.locator('.gbp-release-count')).toHaveText('2');
  await expect(latest.locator('details')).toHaveJSProperty('open', true);
  await expect(cards.last().locator('details')).toHaveJSProperty('open', false);
  await expect(cards.first().locator('.gbp-release-archives a')).toHaveAttribute('href', repo + '/archive/v3.zip');
  const search = page.locator('.gbp-release-search input');
  for (const term of ['PARCEL','v2']) {
    await search.fill(term);
    await expect(cards).toHaveCount(1);
    await expect(latest).toBeVisible();
  }
  await search.fill('missing');
  await expect(cards).toHaveCount(0);
  await expect(page.locator('.gbp-release-status')).toContainText('No matching');
  await search.fill('');
  await latest.locator('summary').press('Enter');
  await expect(latest.locator('details')).toHaveJSProperty('open', false);
  await latest.locator('h2.gbp-release-name a').click();
  await expect(page.locator('.gbp-release-back')).toHaveAttribute('href', path);
  await expect(page.locator('#delete-form #edit')).toBeVisible();
  await expect(latest.locator('.markdown-body li')).toHaveText('Keep this list');
  await checkOcticon(latest.locator('.octicon-file'), 'package');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (value: string) => { document.body.dataset.sha = value; } },
  }));
  await latest.locator('.gbp-release-copy').click();
  await expect(page.locator('body')).toHaveAttribute('data-sha', sha);
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: width === 390 || width === 1024 ? 'dark' : 'light' });
    await expect(latest.locator('details a').first()).toHaveText(filename);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('Primer release forms share editor styling and keep staged assets separate from downloads', async ({ page }) => {
  test.skip(!primer);
  const releases = repo + '/releases';
  const detail = releases + '/v1.2';
  const filename = 'parcel-' + 'results'.repeat(16) + '.csv';
  // Supply just the form fragment on an empty release page. No repository writes.
  const item = (id: string) => `<li><a href="${repo}/_release/v1.2/${id}">${filename}</a>
    <a class="remove" href="#">(remove)</a><input type="hidden" name="file:${id}" value="${filename}"></li>`;
  await page.route('**/civic-data/releases/v1.2/*', async route => {
    const response = await route.fetch({ url: new URL(releases, route.request().url()).href });
    const edit = route.request().url().endsWith('/edit');
    const form = `<form method="post"><div><div>
      <h3>${edit ? 'Update' : 'New'} release for v1.2</h3>
      <span id="error-name"></span><input id="release-name" value="Parcel tools" class="form-control">
      <div class="pull-right"><label for="insert-changelog-tag">Previous tag:</label>
        <select id="insert-changelog-tag"><option>v1.1</option></select>
        <input type="button" id="insert-changelog-button"></div>
      <div class="tabbable"><div class="attachable"><textarea id="notes" name="content">Keep me</textarea></div></div>
      <ul id="assets-list">${edit ? item('original') : ''}</ul>
      <div><div id="drop"></div></div>
      <div class="align-right"><input type="submit" class="btn btn-success" formaction="${detail}/${edit ? 'edit' : 'create'}"></div>
    </div></div></form>`;
    const body = (await response.text()).replace(/<table class="table table-bordered table-releases">[\s\S]*?<\/table>/, form);
    await route.fulfill({ response, body });
  });
  for (const mode of ['create', 'edit']) {
    const edit = mode === 'edit';
    await page.goto(detail + '/' + mode);
    const form = page.locator('.gbp-release-form');
    await expect(form.getByLabel('Release title')).toHaveValue('Parcel tools');
    await expect(form.getByLabel('Release notes')).toHaveValue('Keep me');
    await expect(form.locator('.gbp-release-ref')).toHaveText('v1.2');
    await expect(form.locator('input[type=submit]')).toHaveValue(edit ? 'Update release' : 'Publish release');
    await expect(form.getByText('Cancel')).toHaveAttribute('href', edit ? detail : releases);
    await checkOcticon(form.locator('#drop'), 'upload');
    const count = form.locator('.gbp-assets-heading .badge');
    await expect(count).toHaveText(edit ? '1' : '0');
    if (edit) {
      await expect(form.locator('a.gbp-asset-name')).toHaveAttribute('href', detail + '/assets/original');
      await checkOcticon(form.locator('.remove'), 'trash');
    }
    const list = form.locator('#assets-list');
    await list.evaluate((ul, html) => ul.insertAdjacentHTML('beforeend', html), item('new'));
    await expect(count).toHaveText(edit ? '2' : '1');
    await expect(list.locator('.gbp-pending')).toBeVisible();
    await expect(list.locator('a.gbp-asset-name')).toHaveCount(edit ? 1 : 0);
    await expect(list.locator('input[name="file:new"]')).toHaveValue(filename);
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const gap = await form.evaluate(el => el.querySelector('.tabbable')!.getBoundingClientRect().top -
        el.querySelector('.gbp-changelog')!.getBoundingClientRect().bottom);
      expect(gap).toBeGreaterThanOrEqual(0);
    }
    await list.locator('li').last().evaluate(el => el.remove());
    await expect(count).toHaveText(edit ? '1' : '0');
  }
});

test('Primer labels filter and sort without granting guest actions', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/issues/labels');
  await checkOcticon(page.locator('.gbp-label-title'), 'tag');
  await expect(page.locator('#new-label-button, .gbp-label-edit, .gbp-label-delete')).toHaveCount(0);
  const rows = page.locator('.gbp-label-table tbody tr[data-name]:visible');
  const total = page.locator('.gbp-label-bar span');
  await expect(total).toHaveText('8 labels');
  await page.getByLabel('Sort labels').selectOption('-issues');
  const count = rows.first().locator('.gbp-label-count');
  await checkOcticon(count, 'issue-opened');
  await expect(count).toHaveAttribute('title', '1 open issue');
  await expect(count).toHaveAttribute('href', /issues\?labels=enhancement$/);
  const filter = page.getByLabel('Search labels');
  await filter.fill('no such label');
  await expect(page.locator('.gbp-label-empty')).toBeVisible();
  await filter.fill('WONT');
  await expect(rows).toHaveCount(1);
  await expect(total).toHaveText('1 of 8 labels');
  await expect(rows.locator('.gbp-label-pill')).toHaveCSS('color', 'rgb(0, 0, 0)');
  await filter.clear();
  await expect(rows).toHaveCount(8);
});

test('Primer labels preview uses list geometry and fits mobile editors', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/issues/labels');
  await page.locator('#new-label-button').click();
  await page.locator('#labelName-new').fill('Review');
  const preview = page.locator('.gbp-label-form .gbp-label-pill');
  await expect(preview).toHaveText('Review');
  for (const [width, colorScheme] of [[320, 'light'], [390, 'dark'], [1024, 'dark'], [1440, 'light']] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme });
    const dark = colorScheme === 'dark';
    await page.locator('#labelColor-new').fill(dark ? '#000000' : '#ffffff');
    await expect(preview).toHaveCSS('color', dark ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)');
    await expect(page.locator('#label-color-new .input-group-addon i')).toHaveCSS('background-color',
      dark ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)');
    await expect(preview).toHaveCSS('height', '22px');
    await expect(page.locator('tbody .milestone .gbp-label-pill').first()).toHaveCSS('height', '22px');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.locator('#cancel-new').click();
  await page.locator('.gbp-label-edit').first().click();
  await expect(preview).toHaveText('bug');
  await expect(preview).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(page.locator('tr[data-name="bug"] .milestone .gbp-label-pill')).toHaveCSS('color', 'rgb(255, 255, 255)');
  await checkOcticon(page.locator('.gbp-label-random'), 'sync');
  await page.locator('.label-edit-cancel').click();
  await expect(preview).toHaveCount(0);
});

test('Primer priorities retain rank, issue filters and guest permissions', async ({ page }) => {
  test.skip(!primer);
  await page.goto(repo + '/issues/priorities');
  await checkOcticon(page.locator('.gbp-priority-title'), 'flame');
  await expect(page.locator('#new-priority-button, .priority-sort-handle, .gbp-label-delete, a.priority-default')).toHaveCount(0);
  await expect(page.locator('.priority-row .gbp-priority')).toHaveText(['highest', 'very high', 'high', 'important', 'default']);
  await expect(page.locator('.gbp-default')).toHaveText('Default');
  await expect(page.locator('.gbp-label-count').first()).toHaveAttribute('href', /issues\?priority=highest&state=open$/);
  for (const path of ['/issues', '/pulls']) {
    await page.goto(repo + path);
    const filter = page.locator('.dropdown-menu a[href*="priority=highest"] .gbp-priority').first();
    await expect(filter).toHaveText('highest');
  }
});

test('Primer priorities show an editable preview and keep mobile actions in view', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  await page.goto(repo + '/issues/priorities');
  await checkOcticon(page.locator('.priority-sort-handle i').first(), 'grabber');
  await expect(page.locator('.priority-default-selected')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#new-priority-button').click();
  await page.locator('#priorityName-new').fill('Needs review');
  await page.locator('#priorityColor-new').fill('#8250df');
  const preview = page.locator('.gbp-label-form .gbp-priority');
  await expect(preview).toHaveText('Needs review');
  await expect(preview).toHaveCSS('background-color', 'rgb(130, 80, 223)', { pseudo: 'before' });
  for (const width of [1440, 1024, 390, 320]) {
    await page.emulateMedia({ colorScheme: width === 390 || width === 1024 ? 'dark' : 'light' });
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('#submit-new')).toBeInViewport({ ratio: 1 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.locator('.gbp-label-form').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await page.locator('#cancel-new').click();
  await page.locator('.gbp-label-edit').first().click();
  await expect(preview).toHaveText('highest');
  await page.locator('.priority-edit-cancel').click();
  await page.goto(repo + '/issues/new');
  await page.locator('[title="Edit Priority"]').click();
  await page.locator('a.priority[data-name="highest"]').click();
  await expect(page.locator('#label-priority .gbp-priority')).toHaveText('highest');
  await page.goto(repo + '/pull/3');
  await expect(page.locator('a.priority[data-name="highest"] .gbp-priority')).toHaveText('highest');
});

test('Primer milestones keep state links and responsive progress without writing repository data', async ({ page }) => {
  test.skip(!primer);
  const path = repo + '/issues/milestones';
  await page.goto(path);
  await checkOcticon(page.locator('.gbp-ms-heading'), 'milestone');
  await expect(page.locator('.gbp-ms-more')).toHaveCount(0);
  await page.locator('.gbp-ms-states a[href$=closed]').click();
  await expect(page.locator('.gbp-ms-states [aria-current]')).toContainText('Closed');

  // Use the actual empty repository shell with representative 4.48 milestone rows.
  function row(id: number, date: string, percent: number) {
    return `<tr><td><div class="milestone row">
      <div class="col-md-4"><a href="${repo}/milestone/${id}" class="milestone-title">Release ${id}</a>
        <div><span class="muted">${date}</span></div></div>
      <div class="col-md-8"><div class="progress" style="height:12px">
        <div class="progress-bar" role="progressbar" aria-valuenow="${percent}" style="width:${percent}%"></div></div>
        <div><div>${percent}% complete 1 open 3 closed</div><div class="milestone-menu"></div></div></div></div>
        <div class="milestone-description markdown-body"><p>Keep <strong>markup</strong></p></div></td></tr>`;
  }
  const rows = row(1, 'No due date', 50) + row(2, 'Due by 2028-03-10', 75) + row(3, 'Due by 2027-02-01', 25);
  await page.route('**/civic-data/issues/milestones', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/(<tr>\s*<th>\s*<a class="button-link[\s\S]*?<tbody>)[\s\S]*?<\/tbody>/,
      '$1' + rows + '</tbody>');
    await route.fulfill({ response, body });
  });
  await page.goto(path);
  const sort = page.getByLabel('Sort milestones');
  const titles = page.locator('.milestone-title');
  for (const [key, order] of [['due', '321'], ['-due', '231'], ['percent', '312'], ['-percent', '213']]) {
    await sort.selectOption(key);
    await expect(titles).toHaveText([...order].map(id => 'Release ' + id));
  }
  await expect(page.locator('.gbp-ms-stats a').nth(1)).toHaveAttribute('href', /milestone\/2\?state=closed$/);
  await expect(page.locator('.milestone-description strong').first()).toHaveText('markup');
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
    await expect(page.locator('.progress').first()).toHaveCSS('height', '8px');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }

  // The same packaged script enhances the detail route. Reuse a single row
  // with GitBucket's separate issue navigation and empty issue table.
  await page.route('**/civic-data/milestone/2', async route => {
    const response = await route.fetch({ url: new URL(path, route.request().url()).href });
    const detail = `<table class="table table-issues"><tbody>${row(2, 'Due by 2028-03-10', 75)}</tbody></table>
      <ul class="nav nav-pills"><li class="active"><a href="?state=open">Open</a></li>
        <li><a href="?state=closed">Closed</a></li></ul>
      <table class="table table-issues"><thead><tr><th></th></tr></thead><tbody>
        <tr><td>No issues and pull requests to show.</td></tr></tbody></table>`;
    const body = (await response.text()).replace(/<table class="table table-bordered table-hover table-issues">[\s\S]*?<\/table>/, detail);
    await route.fulfill({ response, body });
  });
  await page.goto(repo + '/milestone/2');
  await expect(page.locator('.gbp-ms-detail h1')).toHaveText('Release 2');
  await expect(page.locator('.gbp-ms-heading')).toHaveAttribute('href', path);
  await expect(page.locator('.gbp-ms-issues [aria-current]')).toHaveText('Open');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75');
});

test('Primer milestone form preserves Markdown, validates dates and guards drafts', async ({ page }) => {
  test.skip(!primer);
  await login(page);
  const path = repo + '/issues/milestones/new';
  // Never allow a write if the date validation regresses.
  await page.route('**/milestones/new', route => route.request().method() === 'POST' ? route.abort() : route.continue());
  await page.goto(path);
  const editor = page.locator('.gbp-mf-editor');
  const date = page.locator('#dueDate');
  const toggle = page.getByRole('button', { name: 'Choose due date' });
  const draft = 'Publish **datasets** and migration guide.';
  await checkOcticon(toggle, 'calendar');
  await page.locator('#title').fill('Release 1.2');
  await page.locator('#description').fill(draft);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 880 });
    await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' });
    const height = (await editor.boundingBox())!.height;
    await editor.getByText('Preview', { exact: true }).click();
    await expect(editor.locator('.gbp-mf-preview strong')).toHaveText('datasets');
    expect((await editor.boundingBox())!.height).toEqual(height);
    await editor.getByText('Write', { exact: true }).click();
    await expect(page.locator('#description')).toHaveValue(draft);
    await toggle.click();
    const calendar = page.locator('.datepicker-days');
    await expect(calendar).toBeVisible();
    await expect(date).toHaveValue('');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await calendar.locator('.day:not(.old,.new)').nth(14).click();
    await expect(date).toHaveValue(/^\d{4}-\d{2}-15$/);
    await page.getByRole('button', { name: 'Clear due date' }).click();
    await expect(date).toHaveValue('');
  }
  const error = page.locator('#error-dueDate');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await date.fill('2027-02-31');
    await page.locator('#title').click();
    await page.locator('.gbp-mf input[type=submit]').click();
    await expect(date).toBeFocused();
    await expect(date).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.datepicker-days')).toBeHidden();
    await expect(error).toBeInViewport();
    await page.locator('#title').click();
    await expect(error).toBeVisible();
    await expect(error).toContainText('YYYY-MM-DD');
    await date.fill('2027-02-28');
    await page.locator('#title').click();
    await expect(error).toBeEmpty();
    await expect(date).toHaveAttribute('aria-invalid', 'false');
  }
  const dialog = page.waitForEvent('dialog');
  const cancel = page.locator('.gbp-mf').getByRole('link', { name: 'Cancel', exact: true }).click();
  const warning = await dialog;
  await warning.dismiss();
  await cancel;
  expect(warning.type()).toBe('beforeunload');
  await expect(page.locator('#description')).toHaveValue(draft);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer wiki reader, editor and revisions ' + colorScheme, async ({ page }) => {
    test.skip(!primer);
    await login(page);
    await page.emulateMedia({ colorScheme });
    const wiki = repo + '/wiki';
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 850 });
      await page.goto(wiki);
      const pages = page.locator('.gbp-w-pages');
      await expect(pages).toHaveJSProperty('open', width >= 768);
      if (width < 768) {
        // Stock GitBucket applies this inline style when a custom sidebar exists.
        await page.locator('#pages-index').evaluate(el => el.style.display = 'none');
        await pages.locator('summary').click();
      }
      const current = page.locator('#pages-index [aria-current=page]');
      await checkOcticon(current, 'file');
      await expect(current).toHaveText('Home');
      const bounds = await pages.boundingBox();
      const search = await page.locator('.gbp-w-search').boundingBox();
      expect(search!.x + search!.width).toBeLessThan(bounds!.x + bounds!.width);
      await expect(page.locator('.gbp-w-search [name=q]')).toBeVisible();
      await expect(page.locator('#repository-url-copy')).toBeVisible();
      await fits();
      await page.locator('.gbp-w-kebab-horizontal').click();
      await expect(page.locator('.gbp-w-actions .dropdown-menu a')).toHaveCount(2);
      await page.keyboard.press('Escape');
      await page.locator('.gbp-w-meta .gbp-w-history').click();
      await expect(page.locator('#compare')).toBeDisabled();
      await page.locator('input[name=commitId]').first().check();
      await expect(page.locator('#compare')).toBeDisabled();
      await expect(page.locator('.gbp-w-revisions tbody td:last-child').first()).toHaveText(/^[a-f0-9]{7}$/);
      await fits();
      await page.locator('.gbp-w-actions .gbp-w-pencil').click();
      await expect(page.locator('#editor')).toHaveClass(colorScheme === 'dark' ? /ace_dark/ : /ace-github/);
      await checkOcticon(page.locator('#markdown-bold'), 'bold');
      await page.locator('.gbp-w-gear').click();
      await expect(page.locator('#wrap')).toBeVisible();
      await fits();
      await page.keyboard.press('Escape');
      await page.locator('#btn-preview').click();
      await expect(page.locator('#preview .gbp-w-markdown')).toContainText('civic-data');
      await expect(page.locator('#markdown-toolbar')).toBeHidden();
      await page.locator('#btn-code').click();
      await expect(page.locator('#editor')).toBeVisible();
      await page.goto(wiki + '/_new');
      await expect(page.locator('#wiki-title')).toBeEditable();
      await expect(page.locator('#delete')).toHaveCount(0);
      await fits();
    }
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer repository settings navigation and forms ' + colorScheme, async ({ page }) => {
    test.skip(!primer);
    test.setTimeout(90_000);
    await login(page);
    await page.emulateMedia({ colorScheme });
    const base = '/mira/sql-katas/settings/';
    const menu = page.locator('.gbp-rs > details');
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(base + 'options');
    await expect(menu).toHaveJSProperty('open', true);
    await checkOcticon(menu.locator('[aria-current]'), 'gear');
    const access = page.locator('#gbp-issuesOption');
    await access.selectOption('ALL');
    await page.locator('[name=isPrivate][value=true]').check();
    await expect(access).toHaveValue('PUBLIC');
    await expect(access.locator('option[value=ALL]')).toHaveCount(0);
    await access.selectOption('DISABLE');
    await expect(page.locator('#externalIssuesUrl')).toBeEditable();
    await expect(page.locator('input[name=issuesOption]:checked')).toHaveValue('DISABLE');
    await page.setViewportSize({ width: 320, height: 820 });
    await expect(menu).toHaveJSProperty('open', false);
    await fits();
    await menu.locator('summary').click();
    await expect(menu.locator('nav a')).toHaveCount(8);
    let warning = '';
    page.once('dialog', async dialog => {
      warning = dialog.type();
      await dialog.accept();
    });
    await menu.locator('a[href$="/branches"]').click();
    await page.waitForURL(base + 'branches', { timeout: 10_000 });
    expect(warning).toBe('beforeunload');
    for (const path of ['branches', 'collaborators', 'deploykey', 'pages', 'hooks', 'hooks/new', 'danger', 'branches/main', 'issues']) {
      await page.goto(base + path);
      await expect(menu.locator('a[aria-current]')).toHaveAttribute('href', base + path.split('/')[0]);
      if (path === 'danger') {
        await expect(page.locator('#gc-form .btn-default')).toBeVisible();
        await expect(page.locator('.gbp-rs .btn-danger')).toHaveCount(3);
      }
      if (path === 'hooks/new') await expect(page.locator('#ctype')).toBeVisible();
      if (path === 'branches/main') await expect(page.locator('form[name=branchProtection]')).toBeVisible();
      if (path === 'issues') {
        await page.locator('#new-field-button').click();
        await page.locator('#fieldType-new').selectOption('enum');
        await expect(page.locator('#constraints-new')).toBeVisible();
      }
      await fits();
    }
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer personal settings and syntax preview ' + colorScheme, async ({ page }) => {
    test.skip(!primer);
    await login(page);
    await page.emulateMedia({ colorScheme });
    await page.goto('/mira/_edit');
    const account = page.locator('.gbp-account');
    const menu = account.locator('header + details');
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(account.locator('header a')).toHaveAttribute('href', '/mira');
    await checkOcticon(account.locator('.gbp-account-pencil'), 'pencil');
    await expect(account.locator('#avatar img')).toHaveCSS('width', '160px');
    await expect(account.locator('#password')).toBeHidden();
    await account.locator('.gbp-account-fold summary').click();
    await expect(account.locator('#password')).toBeVisible();
    await page.setViewportSize({ width: 320, height: 850 });
    await expect(account.locator('#avatar img')).toHaveCSS('width', '76px');
    await menu.locator('summary').click();
    await expect(menu.locator('summary span')).toHaveCSS('transform', 'none');
    await expect(menu.locator('a[aria-current]')).toHaveText('Profile');
    await fits();
    await menu.locator('a[href$="/_preferences"]').click();
    const preview = account.locator('pre.prettyprint');
    await expect(preview).toHaveCSS('font-size', '12px');
    await expect(preview).toHaveCSS('line-height', '20px');
    const keyword = preview.locator('.kwd').first();
    const original = await keyword.evaluate(el => getComputedStyle(el).color);
    await page.selectOption('#highlighterTheme', 'tomorrow-night');
    await expect(preview).toHaveCSS('background-color', 'rgb(29, 31, 33)');
    await expect(keyword).toHaveCSS('color', 'rgb(178, 148, 187)');
    await fits();
    await page.selectOption('#highlighterTheme', 'github-v2');
    await expect(keyword).toHaveCSS('color', original);
    for (const path of ['gpg', 'application', 'notifications', 'danger_zone', 'hooks', 'hooks/new']) {
      await page.goto('/mira/_' + path);
      await expect(menu.locator('a[aria-current]')).toHaveAttribute('href', '/mira/_' + path.split('/')[0]);
      if (path === 'application' || path === 'gpg') {
        await account.locator('.gbp-account-fold summary').click();
        await expect(account.locator('form [type=submit]')).toBeVisible();
      }
      if (path === 'hooks/new') await expect(account.locator('#ctype')).toBeVisible();
      if (path === 'danger_zone') await expect(account.locator('#delete-form .btn-danger')).toBeVisible();
      await fits();
    }
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer site administration ' + colorScheme, async ({ page }) => {
    test.skip(!primer);
    await login(page, true);
    await page.emulateMedia({ colorScheme });
    const admin = page.locator('.gbp-admin');
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/admin/users');
    await expect(admin.locator('header')).toContainText('Site administration');
    const search = admin.getByPlaceholder('Find a user or group');
    await search.fill('missing-+');
    await expect(admin.getByText('No matching accounts')).toBeVisible();
    await search.fill('root');
    await expect(admin.locator('a[href$="/root/_edituser"]')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await admin.locator('header + details summary').click();
    await admin.locator('nav a[href$="/admin/system"]').click();
    await expect(admin.getByText('Instance information')).toBeVisible();
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await admin.locator('#tab-system label.radio').evaluateAll(labels =>
      labels.every(label => label.getBoundingClientRect().right <= innerWidth))).toBe(true);
    await expect(admin.getByText(/The Docker image sets/)).toBeVisible();
    for (const key of ['integrations', 'authentication']) {
      await admin.locator('a[href="#' + key + '"]').click();
      await expect(admin.locator('#tab-' + key)).toBeVisible();
      await fits();
    }
    for (const path of ['users/_newuser', 'users/_newgroup', 'users/root/_edituser', 'plugins', 'interlis', 'data']) {
      await page.goto('/admin/' + path);
      await expect(admin.locator('h1')).toBeVisible();
      if (path.startsWith('users/')) await expect(admin.locator('fieldset.border-top [type=submit]')).toBeVisible();
      if (path.endsWith('_edituser')) {
        await expect(admin.locator('#password')).toBeHidden();
        await admin.locator('.gbp-account-fold summary').click();
        await expect(admin.locator('#password')).toBeVisible();
      }
      if (path === 'plugins') await expect(admin.locator('#source-links .uninstall-plugin')).toBeDisabled();
      await fits();
    }
    await admin.getByText('Clear selection').click();
    await expect(admin.locator('[name=tableNames]:checked')).toHaveCount(0);
    await admin.getByPlaceholder('Find a table').fill('account');
    await expect(admin.locator('.checkbox:visible').first()).toContainText('ACCOUNT');
    await admin.getByText('Select all').click();
    await expect(admin.locator('[name=tableNames]:not(:checked)')).toHaveCount(0);
    await page.goto('/admin/dbviewer');
    await expect(admin.locator('#table-tree')).toBeHidden();
    await admin.getByRole('button', {name:'Tables'}).click();
    await admin.getByPlaceholder('Find a table').fill('account');
    await expect(admin.locator('#table-tree .jstree-anchor:visible').first()).toContainText('ACCOUNT');
    const palette = colorScheme === 'light' ? /ace-github/ : /ace-tomorrow-night/;
    await expect(admin.locator('#editor')).toHaveClass(palette);
    await page.emulateMedia({ colorScheme: colorScheme === 'light' ? 'dark' : 'light' });
    await expect(admin.locator('#editor')).not.toHaveClass(palette);
    await fits();
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer dashboard feed, guest access and lists ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const dash = page.locator('.gbp-dashboard');
    const side = page.locator('.gbp-dash-side');
    const filter = dash.getByLabel('Filter activity');
    const fits = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await dash.locator('.nav-tabs').evaluate(t => t.getBoundingClientRect().height)).toBeLessThan(48);
    };
    await page.goto('/');
    await expect(dash.locator('.nav-tabs a')).toHaveCount(1);
    await expect(side.locator('a[href$="/new"],a[href$="/dashboard/repos"]')).toHaveCount(0);
    await expect(page.locator('a[href*="mira/field-notes"]')).toHaveCount(0);
    await expect(dash.locator('a[href="/activities.atom"]')).toBeVisible();
    await filter.selectOption('comments');
    await expect(dash.locator('.block:visible').first()).toContainText('commented');
    await filter.selectOption('all');
    await fits();
    await login(page);
    await page.goto('/');
    await expect(side.locator('a[href$="/new"]')).toBeVisible();
    await expect(side.locator('a[href$="/dashboard/repos"]')).toBeVisible();
    await expect(side.locator('a[href$="/mira/field-notes"]')).toBeVisible();
    const blocks = dash.locator('.container > .block, .gbp-dash-group > .block');
    const total = await blocks.count();
    const groups = dash.locator('.gbp-dash-group');
    for (const group of await groups.all()) {
      const children = group.locator(':scope > .block');
      expect(await children.count()).toBeGreaterThan(1);
      await expect(group.locator('summary')).toContainText(String(await children.count()));
      await group.locator('summary').click();
      await expect(children.first()).toBeVisible();
    }
    for (const value of ['repos','git','issues','pulls','comments']) {
      await filter.selectOption(value);
      await expect(dash.locator('.block:visible').first()).toBeVisible();
      await fits();
    }
    await filter.selectOption('all');
    await expect(dash.locator('.block:visible')).toHaveCount(total);
    await page.setViewportSize({width:320,height:780});
    await fits();
    await dash.locator('.gbp-dash-more summary').click();
    await dash.locator('.gbp-dash-popup a[href="/dashboard/issues"]').click();
    await expect(dash.locator('.gbp-list-row').first()).toBeVisible();
    await expect(dash.locator('.gbp-dash-context').first()).toContainText('datenwerkstatt/civic-data');
    await expect(dash.locator('.gbp-list-row time').first()).toHaveAttribute('title', /UTC$/);
    await expect(dash.locator('.gbp-list-labels').first()).toHaveCSS('display','flex');
    await dash.locator('.gbp-list-more').click();
    await expect(dash.locator('#table-issues-control')).toBeVisible();
    await fits();
    await dash.locator('.nav-pills a').last().click();
    await expect(dash.locator('.gbp-list-status').first()).toHaveAttribute('data-state','done');
    await page.goto('/dashboard/pulls');
    await expect(dash.locator('.gbp-list-status').first()).toHaveAttribute('data-state','open');
    await fits();
    await page.goto('/dashboard/repos');
    const row = dash.locator('.block[data-owner=mira]').filter({hasText:'field-notes'});
    await expect(row.locator('.gbp-dash-visibility')).toHaveText('Private');
    expect(await row.evaluate(e => e.querySelector('.repository-icon')!.getBoundingClientRect().right <
      e.querySelector('.block-header')!.getBoundingClientRect().left)).toBe(true);
    await dash.getByLabel('Filter repositories').fill('field-notes');
    await expect(dash.locator('.block:visible')).toHaveCount(1);
    await dash.locator('#owner-dropdown button').click();
    await dash.locator('#owner-dropdown a[data-name=datenwerkstatt]').click();
    await expect(dash.getByText('No matching repositories')).toBeVisible();
    await dash.getByLabel('Filter repositories').fill('');
    await expect(dash.locator('.block:visible').first()).toContainText('civic-data');
    await fits();
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer user profile, repository filters and snippets ' + colorScheme, async ({ page }) => {
    test.skip(!primer);
    await page.emulateMedia({ colorScheme });
    await page.goto('/mira');
    const profile = page.locator('.gbp-person');
    await expect(profile.locator('h1')).toHaveText('Mira Beispiel');
    await expect(profile.locator('.avatar')).toHaveCSS('width','160px');
    await expect(profile.locator('a[href$="/_edit"]')).toHaveCount(0);
    await expect(page.locator('.gbp-profile-repo.private')).toHaveCount(0);
    await expect(page.locator('.gbp-profile-count')).toHaveText(String(await page.locator('.gbp-profile-repo').count()));
    await login(page);
    await page.goto('/mira');
    await expect(profile.locator('a[href="/mira/_edit"]')).toBeVisible();
    const search = page.getByLabel('Filter repositories');
    await page.getByLabel('Repository type').selectOption('private');
    await expect(page.locator('.gbp-profile-repo:visible')).toContainText('field-notes');
    await search.fill('sql-katas');
    await expect(page.getByText('No matching repositories')).toBeVisible();
    await page.getByLabel('Repository type').selectOption('all');
    await expect(page.locator('.gbp-profile-repo:visible')).toContainText('sql-katas');
    await page.setViewportSize({ width:320, height:780 });
    await expect(profile.locator('.avatar')).toHaveCSS('width','72px');
    await page.locator('.gbp-dash-bar a[href$="?tab=activity"]:visible').click();
    await expect(page.locator('.gbp-dash-rss')).toHaveAttribute('href','/mira.atom');
    await page.getByLabel('Filter activity').selectOption('git');
    await page.locator('.gbp-dash-group summary:visible').first().click();
    await expect(page.locator('.gbp-dash-group[open] .block').first()).toBeVisible();
    await page.locator('.gbp-dash-more summary').click();
    await page.locator('.gbp-dash-popup a[href="/gist/mira/_profile"]').click();
    await expect(profile.locator('h1')).toBeVisible();
    await expect(page.locator('[data-profile=snippets] a[href*="/gist/_new"]')).toBeVisible();
    await expect(page.locator('.nav-tabs .active a')).toHaveCSS('font-weight','600');
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).resolves.toBe(true);
    await page.goto('/datenwerkstatt');
    await expect(profile).toHaveCount(0);
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer group profile, members, sorting and code preview ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await page.goto('/datenwerkstatt?tab=members');
    const header = page.locator('.gbp-org');
    await expect(header.locator('h1')).toHaveText('datenwerkstatt');
    await expect(header.locator('img.avatar')).toHaveCSS('width','100px');
    await expect(header.locator('.btn')).toHaveCount(0);
    await expect(page.locator('.gbp-role').first()).toHaveText('Manager');
    await expect(page.getByLabel('Member role')).toHaveCount(0);
    await login(page);
    // Add a second member, repository and a code fixture only in the browser.
    await page.route('**/gist/datenwerkstatt/demo', route => route.fulfill({
      contentType:'text/html', body:'<pre class="prettyprint blob">SELECT 1 AS total;</pre>'
    }));
    await page.route(/\/(?:datenwerkstatt(?:\?tab=members)?|gist\/datenwerkstatt\/_profile)$/, async route => {
      const response = await route.fetch();
      const url = route.request().url();
      const extra = url.endsWith('members')
        ? '<div class="block"><div class="block-header"><a href="/alex"><img class="avatar-mini" src="/alex/_avatar"></a> <a href="/alex">alex</a></div></div>'
        : url.endsWith('_profile')
          ? '<div class="block"><div class="repository-icon"><i class="octicon-gist"></i></div><div class="repository-content"><div class="block-header"><a href="/gist/datenwerkstatt/demo">query.sql</a></div></div></div>'
          : '<div class="block"><div class="repository-icon"></div><div class="repository-content"><div class="block-header"><a href="/datenwerkstatt/alpha">alpha</a></div><span class="muted"><span data-toggle="tooltip" title="2023-01-01 00:00:00">3 years ago</span></span></div></div>';
      const html = await response.text();
      const body = url.endsWith('_profile') ? html.replace('No snippets',extra) : html.replace(/(<ul class="nav nav-tabs"[^>]*>[\s\S]*?<\/ul>)/, '$1' + extra);
      await route.fulfill({response,body});
    });
    await page.goto('/datenwerkstatt');
    await expect(header.locator('a[href="/datenwerkstatt/_editgroup"]')).toBeVisible();
    const names = page.locator('.gbp-profile-repo:visible .block-header a');
    const sort = page.getByLabel('Sort repositories');
    await expect(names.first()).toHaveText('civic-data');
    await sort.selectOption('name');
    await expect(names.first()).toHaveText('alpha');
    await page.getByLabel('Filter repositories').fill('alpha');
    await sort.selectOption('updated');
    await expect(names).toHaveText(['alpha']);
    await page.getByLabel('Filter repositories').clear();
    await expect(names.first()).toHaveText('civic-data');
    await page.setViewportSize({width:320,height:800});
    const avatar = header.locator('img.avatar');
    await expect(avatar).toHaveCSS('width','64px');
    const details = header.locator('.gbp-org-details');
    expect((await details.boundingBox())!.width).toBeGreaterThan(270);
    expect((await details.boundingBox())!.y).toBeGreaterThan((await avatar.boundingBox())!.y + 63);
    await page.locator('.nav-tabs a[href$="?tab=members"]').click();
    await expect(page.locator('.gbp-profile-count')).toHaveText('2');
    const role = page.getByLabel('Member role');
    const search = page.getByLabel('Find a member');
    await role.selectOption('Member');
    await expect(page.locator('.gbp-member:visible')).toContainText('alex');
    await search.fill('MiRa');
    await expect(page.getByText('No matching members')).toBeVisible();
    await role.selectOption('Manager');
    await expect(page.locator('.gbp-member:visible')).toContainText('mira');
    await page.locator('.gbp-dash-more summary').click();
    await page.locator('.gbp-dash-popup a[href$="/_profile"]').click();
    await expect(page.locator('.gbp-preview')).toHaveText('SELECT 1 AS total;');
    await expect(page.locator('.gbp-preview span').first()).toBeVisible();
    await expect(header.locator('h1')).toHaveText('datenwerkstatt');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer group forms and service hooks ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await login(page);
    await page.goto('/groups/new');
    const root = page.locator('.gbp-group-settings');
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await root.locator('#groupName').fill('geodata');
    await expect(root.locator('#group-name-help')).toContainText('/geodata');
    await expect(root.locator('.gbp-initial')).toHaveText('G');
    await expect(root.locator('#delete')).toHaveCount(0);
    const user = root.getByLabel('Find a user');
    await user.pressSequentially('alex');
    await expect(root.locator('.typeahead .active')).toBeVisible();
    await user.press('Enter');
    await expect(root.locator('#members')).toHaveValue('mira:true,alex:false');
    await user.fill('alex');
    await root.getByLabel('Add member').click();
    await expect(root.locator('#error-members')).toContainText('already');
    await root.getByLabel('Role for mira').selectOption('false');
    await expect(root.locator('.gbp-manager-warning')).toBeVisible();
    await root.getByLabel('Role for alex').selectOption('true');
    await expect(root.locator('.gbp-manager-warning')).toBeHidden();
    await expect(root.locator('#members')).toHaveValue('mira:false,alex:true');
    await page.setViewportSize({width:320,height:800});
    await fits();
    await root.getByLabel('Remove alex').click();
    await expect(root.locator('.gbp-group-count')).toHaveText('1');
    await expect(root.locator('.gbp-manager-warning')).toBeVisible();
    await page.goto('/datenwerkstatt/_editgroup');
    await expect(root.locator('#groupName')).toHaveJSProperty('readOnly',true);
    await expect(root.locator('#avatar img')).toHaveCSS('width','80px');
    await expect(root.locator('.gbp-group-danger button#delete')).toHaveAttribute('type','button');
    await fits();
    await root.locator('header + details summary').click();
    await root.locator('nav a[href$="/_hooks"]').click();
    await root.locator('a[href$="/_hooks/new"]').click();
    await expect(root.locator('h1')).toHaveText('New webhook');
    await expect(root.locator('.gbp-group-actions a')).toHaveAttribute('href','/datenwerkstatt/_hooks');
    await root.locator('#ctype').selectOption('json');
    await expect(root.locator('input[name="events.push"]')).toBeChecked();
    await fits();
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test('Primer snippet editor and visibility in ' + scheme, async ({ page }) => {
    test.skip(!primer);
    await page.emulateMedia({ colorScheme: scheme });
    await login(page);
    await page.goto('/gist');
    await expect(page.locator('.gbp-gist .head')).toBeVisible();
    await page.goto('/gist/_new');
    const editor = page.locator('#editor-0');
    await expect(editor).toHaveCSS('background-color', scheme === 'dark' ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)');
    await expect(editor).toHaveCSS('line-height', '20px');
    await page.fill('#fileName-0', 'test.js');
    await expect.poll(() => editor.evaluate(el => (el as any).env.editor.session.getMode().$id)).toBe('ace/mode/javascript');
    await editor.locator('.ace_content').click();
    await page.keyboard.insertText("const title = 'Example';");
    await expect(editor.locator('.ace_storage').first()).toHaveCSS('color', scheme === 'dark' ? 'rgb(255, 123, 114)' : 'rgb(207, 34, 46)');
    await expect(editor.locator('.ace_punctuation').first()).toHaveCSS('color', scheme === 'dark' ? 'rgb(240, 246, 252)' : 'rgb(31, 35, 40)');
    await page.click('#add_file');
    await expect(page.locator('#editor-area-1 select')).toHaveCount(2);
    await page.locator('#wrap-1').selectOption('true');
    expect(await page.locator('#editor-1').evaluate(el => (el as any).env.editor.session.getUseWrapMode())).toBe(true);
    for (const width of [1100, 390, 320]) {
      await page.setViewportSize({ width, height: 820 });
      await page.click('.gbp-gist-split button');
      const options = page.locator('.gbp-gist-options');
      await expect(options).toBeVisible();
      const rect = await options.boundingBox();
      expect(rect!.x).toBeGreaterThanOrEqual(0);
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
      await expect(options).toBeHidden();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.click('.gbp-gist-split button');
    await page.click('input[name=mode][value=SECRET]');
    await expect(page.locator('#create_snippet')).toHaveValue('Create secret snippet');
    expect(await page.locator('#form').evaluate(el => new FormData(el as HTMLFormElement).get('mode'))).toBe('SECRET');
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test('Primer search categories, source offsets and keyboard in ' + scheme, async ({ page }) => {
    test.skip(!primer);
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1280, height: 840 });
    await page.goto('/mira/sql-katas');
    const header = page.locator('#navbar-search-input');
    await page.keyboard.press('/');
    await expect(header).toBeFocused();
    await expect(header).toHaveCSS('padding-left', '34px');
    await page.keyboard.type('select');
    await page.locator('.gbp-search-local').click();
    const line = page.locator('.gbp-search-line').first();
    await expect(line).toHaveAttribute('href', /running_totals.sql#L3$/);
    await line.click();
    await expect(page).toHaveURL(/running_totals.sql#L3$/);
    await expect(page.locator('li#L3')).toHaveClass(/highlight/);

    await page.setViewportSize({ width: 320, height: 820 });
    await page.locator('.gbp-search-trigger').click();
    await expect(header).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(header).toBeHidden();
    await page.keyboard.press('/');
    await header.fill('sql');
    await header.press('Enter');
    await expect(page.locator('.gbp-hit .block-header a')).toHaveText('mira/sql-katas');
    await page.goto(repo + '/search?type=issues&q=parcel');
    const tabs = page.locator('.gbp-search-tabs');
    await expect(tabs.locator('a')).toHaveText(['Code', 'Issues', 'Pull requests', 'Wiki']);
    await expect(page.locator('.gbp-hit .gbp-search-issue-closed')).toBeVisible();
    await tabs.getByText('Pull requests').click();
    await expect(page.locator('.gbp-hit a[href$="/pull/3"]')).toBeVisible();
    const input = page.locator('.gbp-results input[name=q]');
    await input.fill('civic');
    await tabs.getByText('Wiki').click();
    await expect(input).toHaveValue('civic');
    await expect(page.locator('.gbp-search-excerpt')).toContainText('wiki');
    await input.fill('absent-search-123');
    await input.press('Enter');
    await expect(page.locator('.gbp-search-empty')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    await page.goto('/mira/sql-katas/find/main');
    const finder = page.locator('#tree-finder-field');
    await expect(finder).toHaveCSS('padding-left', '34px');
    await expect(page.locator('.gbp-path').first()).toBeVisible();
    await finder.press('ArrowDown');
    await expect(page.locator('a.gbp-path.navigation-focus')).toHaveText('queries/README.md');
    await finder.fill('running');
    await expect(page.locator('.gbp-path')).toHaveText(['queries/running_totals.sql']);
    await finder.press('Enter');
    await expect(page).toHaveURL(new RegExp(sqlFile + '$'));
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test('Primer repository creation form in ' + scheme, async ({ page }) => {
    test.skip(!primer);
    await page.emulateMedia({ colorScheme: scheme });
    await login(page);
    await page.goto('/new');
    const form = page.locator('.gbp-new #form');
    const preview = form.locator('output');
    await expect(preview).toBeHidden();
    await expect(form.locator('#error-name')).toBeHidden();
    await form.locator('#name').fill('parcel-data');
    await expect(preview).toHaveText('mira / parcel-data');
    await form.locator('#owner-dropdown button').click();
    await form.locator('a[data-name=datenwerkstatt]').click();
    await expect(form.locator('#owner-dropdown button')).toContainText('datenwerkstatt');
    await expect(preview).toHaveText('datenwerkstatt / parcel-data');
    await expect(form.locator('#sourceUrl')).toBeHidden();
    await form.locator('summary').click();
    await form.locator('.gbp-new-options label').last().click();
    await expect(form.locator('summary')).toHaveText('Private');
    await expect(form.locator('.gbp-new-options')).toBeHidden();
    await form.locator('[value=COPY]').check();
    const source = form.locator('#sourceUrl');
    await expect(source).toBeVisible();
    await source.fill('https://example.invalid/demo.git');
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({width, height: 800});
      const bounds = await form.boundingBox();
      for (const row of await form.locator('.gbp-new-init label.radio, #sourceUrl, #name, #owner-dropdown button').all()) {
        const box = await row.boundingBox();
        expect(box!.x + box!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
      }
      await expect(form.locator('.form-actions .btn')).toBeVisible();
    }
    for (const option of ['EMPTY','EMPTY_COMMIT','README']) {
      await form.locator('label.radio').filter({has: page.locator('[value=' + option + ']')}).click();
      await expect(source).toBeHidden();
      await expect(source).toBeDisabled();
      const data = await form.evaluate(el => Object.fromEntries(new FormData(el as HTMLFormElement)));
      expect(data).toMatchObject({owner:'datenwerkstatt', name:'parcel-data', isPrivate:'true', initOption:option});
      expect(data).not.toHaveProperty('sourceUrl');
    }
  });
}

// Exercise GitBucket's two empty states without creating repositories in the retained volume.
for (const scheme of ['light', 'dark'] as const) {
  test('Primer empty repository setup and read-only view in ' + scheme, async ({ page }) => {
    test.skip(!primer);
    await page.emulateMedia({ colorScheme: scheme });
    const https = 'https://example.invalid/git/team/project.git';
    const ssh = 'ssh://git@example.invalid/team/project.git';
    let writer = true;
    await page.route('**' + repo, async route => {
      const response = await route.fetch();
      const original = await response.text();
      const state = writer ? `
        <h3>Quick setup</h3>
        <div class="empty-repo-options">
          <a class="git-protocol-selector" href="${https}">HTTPS</a>
          <a class="git-protocol-selector" href="${ssh}">SSH</a>
        </div>
        <h3>Create</h3><pre>git remote add origin <span class="live-clone-url">${https}</span>
git push -u origin trunk</pre>
        <h3>Push</h3><pre>git remote add origin <span class="live-clone-url">${https}</span>
git push -u origin trunk</pre>` : '<h3>This is an empty repository</h3>';
      const start = original.indexOf('<div class="headbar">');
      expect(start).toBeGreaterThan(0);
      const header = '<div class="headbar"><div class="head"><a class="strong">project</a></div></div>';
      await route.fulfill({ response, body: original.slice(0, start) + header + state + original.slice(start) });
    });
    await page.goto(repo);
    const setup = page.locator('.gbp-setup');
    await expect(setup.getByLabel('Clone URL', {exact:true})).toHaveValue(https);
    await setup.getByRole('button', {name:'SSH',exact:true}).click();
    await expect(setup.getByLabel('Clone URL', {exact:true})).toHaveValue(ssh);
    const blocks = setup.locator('pre');
    await expect(blocks.first()).toContainText('git init -b trunk');
    await expect(blocks.last()).toContainText('HEAD:refs/heads/trunk');
    for (const block of await blocks.all()) {
      await expect(block).toContainText(ssh);
      await expect(block).toHaveCSS('line-height','20px');
    }
    await page.setViewportSize({width:320, height:800});
    for (const button of await setup.locator('button[aria-label^="Copy"]').all()) {
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    }
    writer = false;
    await page.goto(repo);
    await expect(setup).toHaveCount(0);
    await expect(page.locator('.gbp-setup-blank')).toContainText('This repository is empty');
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer file editor, preview and commit dialog in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await login(page);
    for (const create of [false, true]) {
      const file = create ? 'example.md' : 'running_totals.sql';
      const action = create ? 'create' : 'update';
      // Inspect the native submission without writing to the demo repository.
      await page.route('**/sql-katas/' + action, route => route.fulfill({status:204}));
      await page.setViewportSize({width:1440, height:900});
      await page.goto('/mira/sql-katas/' + (create ? 'new/main' : 'edit/main/queries/' + file));
      const editor = page.locator('#editor');
      const open = page.locator('.gbp-file-actions button');
      await expect(editor).toHaveCSS('line-height','20px');
      await expect(editor).toHaveCSS('background-color',colorScheme === 'dark' ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)');
      if (create) await page.fill('#newFileName', file);
      await expect.poll(() => editor.evaluate(el => (el as any).env.editor.session.getMode().$id))
        .toBe(create ? 'ace/mode/markdown' : 'ace/mode/sql');
      await editor.locator('.ace_content').click();
      await page.keyboard.insertText(create ? '# Example' : ' changed');
      await page.keyboard.press('Escape');
      for (const width of [1024,390,320]) {
        await page.setViewportSize({width,height:844});
        await expect(page.locator('#btn-preview')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
      await page.click('.gbp-file-gear');
      await page.selectOption('#theme','monokai');
      await expect(editor).toHaveClass(/ace-monokai/);
      await page.selectOption('#theme','auto');
      await expect(editor).toHaveClass(/gbp-ace/);
      await page.selectOption('#wrap','true');
      await page.selectOption('[aria-label="Tab size"]','4');
      await page.keyboard.press('Escape');
      await page.click('#btn-preview');
      await expect(page.locator(create ? '#preview h1' : '#diffText table.diff')).toContainText(create ? 'Example' : 'changed');
      await expect(page.locator('#markdown-toolbar')).toBeHidden();
      await page.click('#btn-code');
      await open.click();
      await expect(page.locator('#message')).toHaveValue((create ? 'Create ' : 'Update ') + file);
      await page.fill('#message','Test message');
      await page.keyboard.press('Escape');
      await expect(open).toBeFocused();
      await open.click();
      if (create) await page.check('dialog input[name=newBranch][value=true]');
      const post = page.waitForRequest(req => req.url().endsWith('/sql-katas/' + action) && req.method() === 'POST');
      await page.click('#commitButton');
      const data = new URLSearchParams((await post).postData()!);
      expect(data.get('message')).toBe('Test message');
      expect(data.get('content')).toContain(create ? '# Example' : 'changed');
      expect(data.get('newBranch')).toBe(String(create));
    }
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer file upload queue and shared dialog in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await login(page);
    let release!: () => void;
    const wait = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/upload/tmp', async route => {
      const payload = route.request().postDataBuffer()!.toString();
      if (payload.includes('waiting.sql')) await wait;
      if (payload.includes('failed.txt')) return route.fulfill({status:500,body:'Upload failed.'});
      await route.fulfill({body:payload.includes('waiting.sql') ? 'second' : 'first'});
    });
    await page.route('**/mira/sql-katas/upload', route => route.fulfill({status:204}));
    await page.goto('/mira/sql-katas/upload/main/queries');
    const choose = page.getByRole('button',{name:'Choose your files'});
    const open = page.locator('.gbp-file-actions button');
    const queue = page.locator('.gbp-upload-queue');
    const file = (name:string, size=25) => ({name,mimeType:'text/plain',buffer:Buffer.alloc(size)});
    await expect(open).toBeDisabled();
    await choose.focus();
    const picker = page.waitForEvent('filechooser');
    await page.keyboard.press('Enter');
    await (await picker).setFiles([file('a'.repeat(85)+'.sql'),file('waiting.sql'),file('large.txt',4194304)]);
    await expect(queue.locator('.gbp-upload-check-circle')).toHaveCount(1);
    await expect(queue.locator('progress')).toBeVisible();
    await expect(queue.locator('.gbp-upload-error')).toContainText('3 MiB');
    for (const width of [1440,1024,390,320]) {
      await page.setViewportSize({width,height:844});
      expect(await queue.evaluate(el=>el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.click('.gbp-upload-error button');
    await expect(open).toBeDisabled();
    release();
    await expect(open).toBeEnabled();
    await open.click();
    await expect(page.locator('#message')).toHaveValue('Add files via upload');
    await page.keyboard.press('Escape');
    await queue.locator('li button').first().click();
    await page.setInputFiles('input[type=file]',file('failed.txt'));
    await expect(queue.locator('.gbp-upload-error')).toContainText('Upload failed.');
    await expect(open).toBeDisabled();
    await page.click('.gbp-upload-error button');
    await open.click();
    await expect(page.locator('#message')).toHaveValue('Add waiting.sql');
    await page.fill('#message','Add query');
    await page.check('dialog input[value=true]');
    const post = page.waitForRequest(req => req.url().endsWith('/sql-katas/upload') && req.method()==='POST');
    await page.click('dialog input[type=submit]');
    const data = new URLSearchParams((await post).postData()!);
    expect(data.get('uploadFiles')?.trim()).toBe('second:waiting.sql');
    expect(data.get('path')).toBe('queries');
    expect(data.get('message')).toBe('Add query');
    expect(data.get('newBranch')).toBe('true');
    await page.keyboard.press('Escape');
    await page.setInputFiles('input[type=file]',file('more.txt'));
    await queue.getByText('Remove all').click();
    await expect(queue).toBeHidden();
    await expect(open).toBeDisabled();
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer directory listing, menus and README in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await page.goto(repo);
    await expect(page.locator('.gbp-tree-code-menu')).toBeVisible();
    await expect(page.locator('.gbp-tree-add, #readme a[aria-label="Edit README"]')).toHaveCount(0);
    await login(page);
    await page.goto(repo);
    const tree = page.locator('table.gbp-tree');
    const hash = await tree.locator('.commit-id').getAttribute('href');
    const subject = tree.locator('.gbp-tree-subject');
    await expect(subject).toHaveAttribute('href', new URL(hash!, page.url()).href);
    await expect(subject).toHaveText(await tree.locator('td a.commit-message[href="'+hash+'"]').first().innerText());
    await page.locator('.gbp-tree-count').last().click();
    await expect(page.locator('#branch-control-tab-tags')).toHaveClass(/active/);
    await page.locator('.gbp-tree-count').first().click();
    await expect(page.locator('#branch-control-tab-branches')).toHaveClass(/active/);
    await page.click('.headbar');
    await expect(page.locator('.gbp-tree-actions [data-hotkey=t]')).toHaveAttribute('href',repo+'/find/main');
    await expect(page.locator('#readme a[aria-label="Edit README"]')).toHaveAttribute('href',repo+'/edit/main/README.md');
    for (const width of [1440,1024,390,320]) {
      await page.setViewportSize({width,height:844});
      await expect(tree).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await tree.evaluate(el=>el.scrollWidth <= el.clientWidth+1)).toBe(true);
      const end = await tree.locator('tr:last-child td:last-child').boundingBox();
      const box = await tree.boundingBox();
      expect(Math.abs(end!.x + end!.width - box!.x - box!.width)).toBeLessThan(3);
      for (const selector of ['.gbp-tree-add','.gbp-tree-code-menu','.gbp-tree-toc']) {
        const menu = page.locator(selector);
        const trigger = menu.locator(':scope > :is(summary,button)');
        await trigger.click();
        const popup = menu.locator('.gbp-tree-dropdown');
        await expect(popup).toBeVisible();
        const pos = await popup.boundingBox();
        expect(pos!.x).toBeGreaterThanOrEqual(0);
        expect(pos!.x+pos!.width).toBeLessThanOrEqual(width+1);
        await page.keyboard.press('Escape');
        await expect(popup).toBeHidden();
        if (selector === '.gbp-tree-add') await expect(trigger).toBeFocused();
      }
    }
    await page.click('.gbp-tree-toc summary');
    await page.click('.gbp-tree-toc a[href="#layout"]');
    await expect(page).toHaveURL(/#layout$/);
    await expect(page.locator('#layout')).toBeInViewport();
    await page.goto('/mira/sql-katas/tree/main/queries');
    await expect(page.locator('.gbp-tree-path button')).toBeVisible();
    await expect(tree.getByLabel('Parent directory')).toHaveAttribute('href','/mira/sql-katas');
    await page.click('.gbp-tree-add > button');
    await expect(page.getByText('Upload files',{exact:true})).toHaveAttribute('href','/mira/sql-katas/upload/main/queries');
    await expect(page.getByText('Create new file',{exact:true})).toHaveAttribute('href','/mira/sql-katas/new/main/queries');
    // The mobile sheet blocks the underlying toolbar until dismissed.
    await page.mouse.click(10,100);
    await expect(page.locator('#gbp-add-panel')).toBeHidden();
    await page.click('.gbp-tree-code-menu > button');
    await expect(page.locator('.gbp-tree-code-menu a[href$="main.zip?path=queries"]')).toBeVisible();
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer branch switcher across repository views in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const trigger = page.locator('.gbp-ref-trigger > button');
    const panel = page.locator('.gbp-ref-panel');
    const search = panel.locator('input.form-control');
    const rows = panel.locator('a.gbp-ref-row:visible');
    const create = panel.locator('form button');
    await page.goto(repo);
    await trigger.click();
    await expect(create).toHaveCount(0);
    await search.fill('unused');
    await expect(panel.getByText('No matching branches')).toBeVisible();
    await page.keyboard.press('Escape');
    await login(page);
    await page.goto(repo);
    await trigger.press('Space');
    await expect(search).toBeFocused();
    await expect(rows.first()).toHaveText('mainDefault');
    await expect(rows.first()).toHaveAttribute('aria-current','page');
    await search.fill('main');
    await expect(rows).toHaveCount(1);
    await expect(create).toBeHidden();
    await search.fill('feature/new');
    await expect(rows).toHaveCount(0);
    await expect(create).toContainText('feature/new');
    await search.press('Enter');
    await expect(search).toBeFocused();
    await search.press('ArrowDown');
    await expect(create).toBeFocused();
    await panel.getByRole('tab',{name:'Tags'}).click();
    await expect(create).toBeHidden();
    await expect(rows).toHaveCount(0);
    await expect(panel.getByText('No tags yet')).toBeVisible();
    await expect(panel.locator('footer a')).toHaveAttribute('href',repo+'/releases');
    await panel.getByRole('tab',{name:'Tags'}).press('ArrowLeft');
    await expect(rows).toHaveCount(2);
    await search.fill('PARCEL');
    await expect(rows).toHaveText('feature/parcel-metrics');
    await panel.getByLabel('Clear search').click();
    await expect(search).toBeFocused();
    await search.press('ArrowUp');
    await expect(rows.last()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/tree\/feature\/parcel-metrics$/);
    await trigger.click();
    await expect(rows.first()).toHaveText('mainDefault');
    await expect(rows.last()).toHaveAttribute('aria-current','page');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.setViewportSize({width:320,height:640});
    for (const url of [repo,repo+'/tree/main/model',sqlFile,sqlFile.replace('/blob/','/blame/'),model,repo+'/commits/main']) {
      await page.goto(url);
      await trigger.click();
      await expect(page.locator('.gbp-ref-panel:modal')).toBeVisible();
      await expect(search).toBeFocused();
      const bounds = (await panel.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(15);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(305);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(640);
      await expect(rows.first()).toBeVisible();
      await panel.getByLabel('Close',{exact:true}).click();
      await expect(panel).toBeHidden();
    }
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test('Primer file deletion preview and shared dialog in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await login(page);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const writes: string[] = [];
    await page.route('**/remove', route => {
      writes.push(route.request().method());
      return route.abort();
    });
    await page.goto(sqlFile);
    await checkOcticon(page.locator('a[href*="/remove/"] .octicon-trashcan'), 'trash');
    for (const [width, url] of [[1440, sqlFile], [390, model], [320, sqlFile]] as const) {
      await page.setViewportSize({width, height:844});
      await page.goto(url.replace('/blob/', '/remove/').split('#')[0]);
      const source = await page.locator('#oldText').inputValue();
      const lines = source.replace(/\n$/, '').split('\n');
      const rows = page.locator('#diffText td.body.delete');
      await expect(rows).toHaveCount(lines.length);
      await expect(rows.first()).toHaveCSS('line-height','20px');
      await expect(page.locator('.gbp-delete-count')).toHaveText('−' + lines.length);
      const open = page.locator('.gbp-file-actions button');
      await open.click();
      const file = await page.locator('#fileName').inputValue();
      await expect(page.locator('.gbp-delete-target')).toContainText(file);
      await expect(page.locator('#message')).toHaveValue('Delete ' + file);
      await page.fill('#message','Keep draft');
      await page.check('dialog [name=newBranch][value=true]');
      await page.keyboard.press('Escape');
      await expect(open).toBeFocused();
      await open.click();
      await expect(page.locator('#message')).toHaveValue('Keep draft');
      await expect(page.locator('dialog [name=newBranch][value=true]')).toBeChecked();
      await page.fill('#message','');
      await page.click('dialog button.btn-default');
      await expect(page.locator('dialog[aria-labelledby=gbp-commit-title]')).toBeHidden();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    expect(errors).toEqual([]);
    expect(writes).toEqual([]);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer file paths, collisions and move preview in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await login(page);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/sql-katas/update', route => route.fulfill({status:204}));
    await page.goto(sqlFile.replace('/blob/','/edit/'));
    const file = page.locator('#newFileName');
    const open = page.locator('.gbp-file-actions button');
    const toggle = page.locator('.gbp-path-toggle');
    const target = page.locator('input[name=newFileName]');
    await expect(open).toBeDisabled();
    await file.press('Home');
    await file.pressSequentially('archive/');
    await expect(target).toHaveValue('queries/archive/running_totals.sql');
    await expect(file).toHaveValue('running_totals.sql');
    await expect(open).toBeEnabled();
    await file.pressSequentially('../');
    await expect(open).toBeDisabled();
    await file.press('Backspace');
    await expect(file).toHaveValue('queries/running_totals.sql');
    await toggle.click();
    for (const bad of ['../outside.sql','queries/README.md','README.md/test.sql','queries','reports//test.sql']) {
      await file.fill(bad);
      await expect(page.locator('#gbp-path-error')).toHaveText(/valid repository path|already used/);
      await expect(open).toBeDisabled();
    }
    await file.fill('queries/renamed.js');
    await expect.poll(() => page.locator('#editor').evaluate(el => (el as any).env.editor.session.getMode().$id)).toBe('ace/mode/javascript');
    await open.click();
    await expect(page.locator('#message')).toHaveValue('Rename running_totals.sql to renamed.js');
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:320,height:640});
    await file.fill('reports/monthly.sql');
    await page.click('#btn-preview');
    await expect(page.locator('.gbp-path-summary').first()).toContainText('No content changes');
    await expect(page.locator('#diffText')).toBeHidden();
    await page.click('#btn-code');
    await page.locator('#editor').evaluate(el => (el as any).env.editor.setValue('select 1;'));
    await page.click('#btn-preview');
    await expect(page.locator('#diffText')).toContainText('select 1;');
    await expect(page.locator('.gbp-path-summary').first()).toContainText('final newline');
    await open.click();
    await expect(page.locator('dialog .gbp-path-summary')).toContainText('final newline');
    await expect(page.locator('#message')).toHaveValue('Move queries/running_totals.sql to reports/monthly.sql');
    expect(await page.locator('dialog[aria-labelledby=gbp-commit-title]').evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    // Inspect the form in memory. Do not submit against retained fixtures.
    const data = new Map(await page.locator('form.gbp-file-edit').evaluate(form =>
      Array.from(new FormData(form as HTMLFormElement).entries())));
    expect(data.get('oldFileName')).toBe('queries/running_totals.sql');
    expect(data.get('newFileName')).toBe('reports/monthly.sql');
    expect(data.get('path')).toBe('');
    expect(errors).toEqual([]);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer file finder dialog and direct page in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const trigger = page.locator('.gbp-find-trigger');
    const dialog = page.locator('dialog.gbp-finder');
    const input = page.locator('#tree-finder-field');
    const rows = page.locator('.gbp-path');
    const sql = '/mira/sql-katas';
    await page.goto(sql);
    await trigger.click();
    await expect(input).toBeFocused();
    await expect(rows).toHaveCount(4);
    await input.fill('missing-test-file');
    await expect(dialog.getByRole('status')).toContainText('No matching');
    await dialog.getByLabel('Clear search').click();
    await expect(input).toBeFocused();
    await input.press('ArrowDown');
    await expect(page.locator('.gbp-path[aria-selected=true]')).toHaveText('queries/README.md');
    await input.press('ArrowUp');
    await expect(input).toHaveAttribute('aria-activedescendant','gbp-match-0');
    await input.fill('queries');
    await expect(rows.first()).toHaveAttribute('href',sql+'/tree/main/queries');
    const popup = page.waitForEvent('popup');
    await input.press('Control+Enter');
    const folder = await popup;
    await expect(folder).toHaveURL(sql+'/tree/main/queries');
    await folder.close();
    await input.press('Escape');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('t');
    await expect(input).toHaveValue('');
    await page.mouse.click(4,4);
    await expect(dialog).toBeHidden();
    await page.goto(sql+'/find/main');
    await expect(rows).toHaveCount(4);
    await input.press('Escape');
    await expect(page).toHaveURL(sql+'/tree/main');
    await page.keyboard.press('t');
    await expect(rows).toHaveCount(4);
    await input.fill('running');
    await input.press('Enter');
    await expect(page).toHaveURL(sqlFile);

    await page.setViewportSize({width:320,height:640});
    for (const url of [sqlFile,sqlFile.replace('/blob/','/blame/'),sqlFile.replace('/blob/','/commits/'),
      model+'#source',model+'#diagram',model+'#catalog',repo+'/commits/main',repo+'/tree/main/model']) {
      await page.goto(url);
      await trigger.click();
      await expect(rows.first()).toBeVisible();
      await expect(dialog.locator('.gbp-search-help')).toBeHidden();
      const box = (await dialog.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(box.y + box.height).toBeLessThanOrEqual(640);
      expect((await rows.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await dialog.getByLabel('Close',{exact:true}).click();
      await expect(trigger).toBeFocused();
    }
    await page.goto(repo+'/tree/feature/parcel-metrics');
    await page.route('**/tree-list/**', r => r.abort(), {times:1});
    await trigger.click();
    await dialog.getByRole('button',{name:'Retry'}).click();
    await input.fill('municipality_totals.sql');
    await expect(rows.first()).toHaveAttribute('href',repo+'/blob/feature/parcel-metrics/sql/municipality_totals.sql');
    expect(errors).toEqual([]);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer Code menu, CLI, directory archives and mobile sheet in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    // Capture the exact string without overwriting the user's clipboard.
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{
      writeText: async (value:string) => {
        if (document.body.dataset.rejectCopy) throw Error('Denied');
        document.body.dataset.copied = value;
      }
    }}));
    const trigger = page.locator('.gbp-tree-code-menu > button');
    const menu = page.locator('#gbp-code-panel');
    const field = menu.locator('#repository-url');
    const copy = menu.locator('#repository-url-copy');
    const tabs = menu.getByRole('tab');
    const base = '/mira/sql-katas';
    await page.goto(base);
    const url = await page.locator('#repository-url').inputValue();
    await trigger.click();
    await expect(tabs.first()).toHaveText(/^HTTPS?$/);
    await expect(field).toHaveValue(url);
    await copy.click();
    await expect(page.locator('body')).toHaveAttribute('data-copied',url);
    await expect(menu.getByRole('status')).toHaveText('Copied!');
    await expect(menu.locator('.gbp-tree-check')).toBeVisible();
    await tabs.first().press('ArrowLeft');
    await expect(tabs.last()).toBeFocused();
    await expect(field).toHaveValue('git clone ' + url);
    await copy.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-copied','git clone ' + url);
    await expect(menu.getByRole('status')).toHaveText('',{timeout:4000});
    await page.evaluate(() => document.body.dataset.rejectCopy = 'true');
    await copy.click();
    await expect(field).toBeFocused();
    await expect(menu.getByRole('status')).toContainText('manually');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page.mouse.click(5,5);
    await expect(menu).toBeHidden();

    await login(page);
    await page.goto(base+'/tree/main/queries');
    await page.route('**/mira/sql-katas',r => r.abort(),{times:1});
    await trigger.click();
    await expect(menu.getByText('Retry')).toBeVisible();
    await expect(menu.locator('a[href$="main.zip"]')).toBeVisible();
    await expect(menu.locator('a[href$="main.zip?path=queries"]')).toBeVisible();
    await menu.getByText('Retry').click();
    await expect(field).toHaveValue(url);
    await menu.getByLabel('Clone help').click();
    await expect(menu.locator('.gbp-code-hint')).toBeVisible();
    await page.keyboard.press('Escape');
    for (const width of [390,320]) {
      await page.setViewportSize({width,height:640});
      await page.goto(repo+'/tree/feature/parcel-metrics/sql');
      await trigger.click();
      await expect(page.locator('#gbp-code-panel:modal')).toBeVisible();
      await tabs.last().click();
      await expect(field).toHaveValue(/^git clone https?:\/\/.*civic-data.git$/);
      await expect(menu.locator('#repository-clone-url')).toBeHidden();
      await expect(menu.locator('a[href$="feature%2Fparcel-metrics.zip?path=sql"]')).toBeVisible();
      await expect(menu.locator('a[href$="feature%2Fparcel-metrics.zip"]')).toBeVisible();
      expect(await menu.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      expect(await field.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
      await menu.getByLabel('Close',{exact:true}).click();
      await expect(trigger).toBeFocused();
    }
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer Add file keyboard, placement and mobile dialog in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await login(page);
    await page.goto('/mira/sql-katas/tree/main/queries');
    const trigger = page.locator('.gbp-tree-add > button');
    const panel = page.locator('#gbp-add-panel');
    const items = panel.getByRole('menuitem');
    await trigger.press('ArrowDown');
    await expect(items.first()).toBeFocused();
    await items.first().press('End');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('Home');
    await expect(items.first()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.press('ArrowUp');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(items.first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(panel).toBeHidden();
    await trigger.press('Space');
    await expect(panel).toBeVisible();
    await page.setViewportSize({width:1024,height:248});
    await expect.poll(async () => (await panel.boundingBox())!.y + (await panel.boundingBox())!.height).toBeLessThan((await trigger.boundingBox())!.y);
    await page.setViewportSize({width:1024,height:768});
    await page.click('.gbp-tree-code-menu > button');
    await expect(panel).toBeHidden();
    await trigger.click();
    await expect(page.locator('#gbp-code-panel')).toBeHidden();
    await page.click('.gbp-ref-trigger > button');
    await expect(panel).toBeHidden();
    await trigger.click();
    await expect(page.locator('.gbp-ref-panel')).toBeHidden();
    await page.setViewportSize({width:320,height:640});
    await expect(panel).toBeHidden();
    await trigger.click();
    await expect(page.locator('#gbp-add-panel:modal')).toBeVisible();
    expect((await trigger.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    for (const item of await items.all()) expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await panel.getByRole('button',{name:'Close'}).click();
    await expect(trigger).toBeFocused();
    await trigger.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/new\/main\/queries$/);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer fork dialog and network in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const trigger = page.locator('.gbp-fork-trigger');
    const panel = page.locator('dialog.gbp-fork');
    const submit = panel.getByRole('button',{name:'Create fork'});
    const state = panel.getByRole('status');
    await page.goto(repo);
    await expect(trigger).toHaveAttribute('href',/signin/);
    await login(page);
    await page.goto(repo);
    await trigger.press('Enter');
    await expect(panel.getByLabel('Owner')).toHaveValue('mira');
    await expect(panel.locator('option[value=datenwerkstatt]')).toBeDisabled();
    await expect(panel.getByLabel('Repository name')).not.toBeEditable();
    await expect(state).toContainText('mira/civic-data');
    await expect(submit).toBeEnabled();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.route('**/api/v3/repos/mira/civic-data',route=>route.fulfill({json:{full_name:'mira/civic-data',fork:false}}));
    await trigger.click();
    await expect(state).toContainText('already exists');
    await expect(submit).toBeDisabled();
    await expect(state.locator('a')).toHaveAttribute('href','/mira/civic-data');
    await panel.getByText('Cancel').click();
    await page.goto('/mira/sql-katas');
    await trigger.click();
    await expect(state).toContainText('datenwerkstatt/sql-katas');
    for (const width of [1024,390,320]) {
      await page.setViewportSize({width,height:640});
      await expect(submit).toBeVisible();
      expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
      if (width<768) expect((await submit.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await panel.getByText('View forks').click();
    await expect(page.locator('.gbp-network')).toContainText('Origin');
    await expect(page.locator('.gbp-network')).toContainText('No forks yet');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer notification menu keyboard and responsive layout in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const toggle = page.locator('.gbp-watch');
    const panel = page.locator('.gbp-watch-panel');
    const rows = panel.getByRole('menuitemradio');
    await page.goto(repo);
    await expect(toggle).toHaveCount(0);
    await login(page);
    await page.goto(repo);
    await toggle.press('Space');
    await expect(panel.getByRole('menuitemradio',{checked:true})).toBeFocused();
    await page.keyboard.press('Home');
    await expect(rows.first()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(rows.last()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(rows.first()).toBeFocused();
    await page.keyboard.press('End');
    await expect(rows.last()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await toggle.press('ArrowDown');
    await page.keyboard.press('Tab');
    await expect(panel).toBeHidden();
    await toggle.click();
    await toggle.click();
    await expect(panel).toBeHidden();
    for (const width of [1024,390,320]) {
      await page.setViewportSize({width,height:640});
      await toggle.click();
      await expect(panel).toBeVisible();
      const rect = (await panel.boundingBox())!;
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x+rect.width).toBeLessThanOrEqual(width+1);
      expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
      if (width<768) {
        expect(Math.round(rect.y+rect.height)).toBe(640);
        await expect(page.locator('.gbp-watch-panel:modal')).toBeVisible();
        for (const item of await rows.all()) expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await panel.getByRole('button',{name:'Close'}).click();
      await expect(toggle).toBeFocused();
    }
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer subscription preferences and discussion controls in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const section = page.locator('.gbp-thread-notifications');
    await page.goto(repo + '/issues/2');
    await expect(section).toHaveCount(0);
    await login(page);
    for (const [path,subject,width] of [['/issues/2','issue',1440],['/pull/3','pull request',320]] as const) {
      await page.setViewportSize({width,height:844});
      await page.goto(repo + path);
      const button = section.getByRole('button');
      await expect(button).toHaveText(/^(Unsubscribe|Subscribe)$/);
      const subscribed = await button.innerText() === 'Unsubscribe';
      await expect(section.locator('#label-issue-notification')).toHaveText(
        'You’re ' + (subscribed ? '' : 'not ') + 'subscribed to this ' + subject + '.');
      await expect(section.getByRole('link')).toHaveAttribute('href','/mira/_notifications');
      if (width<768) await expect(button).toHaveCSS('height','44px');
      expect(await section.evaluate(x=>x.scrollWidth<=x.clientWidth)).toBe(true);
    }
    await page.locator('.gbp-watch').click();
    await page.locator('.gbp-watch-panel').getByRole('link',{name:'Email notification settings'}).click();
    await expect(page).toHaveURL(/\/mira\/_notifications$/);
    const group = page.getByRole('group',{name:'Email notifications'});
    await expect(group.getByRole('radio')).toHaveCount(2);
    const initial = await group.locator(':checked').inputValue();
    for (const value of ['true','false',initial]) {
      const radio = group.locator('input[value="'+value+'"]');
      await radio.check();
      expect(await radio.evaluate((x:HTMLInputElement)=>new FormData(x.form!).getAll('disable'))).toEqual([value]);
    }
    await expect(page.getByRole('button',{name:'Save preferences'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer Create new actions, keyboard and mobile sheet in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const button = page.locator('.gbp-create-trigger');
    const panel = page.locator('#gbp-create-panel');
    const links = panel.locator('a[role=menuitem]');
    await page.goto(repo);
    await expect(button).toHaveCount(0);
    await login(page);
    await page.goto('/');
    await button.press('Space');
    await expect(links).toHaveText(['New repository','Import repository','New snippet','New group']);
    await expect(links.nth(0)).toHaveAttribute('href',/\/new$/);
    await expect(links.nth(2)).toHaveAttribute('href','/gist/_new');
    await expect(links.nth(3)).toHaveAttribute('href',/\/groups\/new$/);
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await page.goto(repo);
    await button.press('ArrowDown');
    await expect(links).toHaveCount(6);
    await expect(links.first()).toBeFocused();
    await expect(links.first()).toHaveAttribute('href',repo+'/issues/new');
    await expect(links.nth(1)).toHaveAttribute('href',/\/civic-data\/compare(\?quick=true)?$/);
    await expect(button).toHaveCSS('height','32px');
    await checkOcticon(button.locator('i').first(),'plus');
    await checkOcticon(button.locator('i').last(),'triangle-down');
    await page.keyboard.press('ArrowUp');
    await expect(links.last()).toBeFocused();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(links.last()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(panel).toBeHidden();
    const avatar = page.locator('.gbp-user-trigger');
    await avatar.click();
    await expect(page.locator('#gbp-user-panel:modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await button.click();
    await expect(page.locator('#gbp-user-panel')).toBeHidden();
    await page.locator('.headbar').click({position:{x:2,y:2}});
    await expect(page).toHaveURL(repo);
    await expect(panel).toBeHidden();
    for (const width of [390,320]) {
      await page.setViewportSize({width,height:640});
      await button.click();
      await expect(page.locator('#gbp-create-panel:modal')).toBeVisible();
      const box = await panel.boundingBox();
      expect(box!.width).toBe(width);
      expect(Math.round(box!.y+box!.height)).toBe(640);
      for (const item of await links.all()) expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await panel.getByRole('button',{name:'Close'}).click();
      await expect(button).toBeFocused();
    }
    await button.press('Enter');
    await links.nth(3).press('Space');
    await expect(page).toHaveURL(/\/new\?init=import$/);
    await expect(page.locator('#sourceUrl')).toBeVisible();
    await expect(page.locator('[value=COPY]')).toBeChecked();
  });
}

test('Primer Create new respects missing actions and retries failed context lookup', async ({page}) => {
  test.skip(!primer);
  await login(page);
  // Simulate restricted header links and an absent snippets plugin, without changing server settings.
  await page.route('**/datenwerkstatt/civic-data', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replaceAll('href="/new"', 'href="#"').replaceAll('href="/gist"', 'href="#"');
    await route.fulfill({response,body});
  });
  await page.route('**/civic-data/issues',route=>route.fulfill({body:'<html></html>',contentType:'text/html'}));
  let fail = true;
  await page.route('**/civic-data/pulls',route=>fail ? route.fulfill({status:503}) : route.continue());
  await page.goto(repo);
  const button = page.locator('.gbp-create-trigger');
  const panel = page.locator('#gbp-create-panel');
  await button.click();
  await expect(panel).toContainText('Reopen to retry');
  await expect(panel.locator('a')).toHaveText(['New group']);
  await page.keyboard.press('Escape');
  fail = false;
  await button.click();
  await expect(panel.locator('a')).toHaveText(['New pull request','New group']);
});

for (const colorScheme of ['light','dark'] as const) {
  test('Primer personal navigation keyboard and mobile in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    const button = page.locator('.gbp-user-trigger');
    const panel = page.locator('#gbp-user-panel');
    const links = panel.locator('a');
    await page.goto(repo);
    await expect(button).toHaveCount(0);
    await login(page);
    await expect(button.locator('img')).toHaveCSS('width','32px');
    await page.locator('.gbp-create-trigger').click();
    await button.click();
    await expect(page.locator('#gbp-create-panel')).toBeHidden();
    await expect(panel.locator('header span')).toHaveText('Mira Beispiel');
    await expect(links).toHaveText(['Your profile','Your repositories','Your activity','Your snippets','Settings','Notifications','Sign out']);
    expect(await links.evaluateAll(as => as.map(a => a.getAttribute('href')))).toEqual([
      '/mira','/mira?tab=repositories','/mira?tab=activity','/gist/mira/_profile','/mira/_edit','/mira/_notifications','/signout'
    ]);
    await checkOcticon(links.first().locator('i'),'person');
    await expect(links.first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(links.last()).toBeFocused();
    await page.keyboard.press('Home');
    await expect(links.first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await button.press('ArrowUp');
    await expect(links.last()).toBeFocused();
    await page.mouse.click(500,300);
    await expect(panel).toBeHidden();
    await expect(button).toBeFocused();
    await page.goto(repo);
    for (const width of [390,320]) {
      await page.setViewportSize({width,height:640});
      await expect(page.locator('.main-header')).toHaveCSS('height','52px');
      await button.press('Space');
      await expect(panel).toHaveCSS('width','320px');
      await expect(links.first()).toHaveCSS('height','44px');
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth && el.matches(':modal'))).toBeTruthy();
      await panel.getByRole('button',{name:'Close'}).click();
      await expect(button).toBeFocused();
    }
    await button.press('Enter');
    await links.nth(1).press('Space');
    await expect(page).toHaveURL('/mira?tab=repositories');
  });
}

test('Primer personal navigation uses the server administration link', async ({page}) => {
  test.skip(!primer);
  await login(page,true);
  await page.locator('.gbp-user-trigger').click();
  const admin = page.locator('#gbp-user-panel').getByText('Site administration');
  await expect(admin).toHaveAttribute('href','/admin/users');
  await admin.click();
  await expect(page.locator('.gbp-admin')).toBeVisible();
});

for (const colorScheme of ['light','dark'] as const) {
  test('Primer sign-in layout, field errors and retry in ' + colorScheme, async ({page}) => {
    test.skip(!primer);
    await page.emulateMedia({colorScheme});
    await page.goto('/signin');
    await checkMode(page,colorScheme);
    await expect(page.locator('.main-header')).toBeHidden();
    await expect(page.getByRole('heading',{name:'Sign in to GitBucket'})).toBeVisible();
    await expect(page.getByRole('link',{name:'GitBucket home'})).toHaveAttribute('href',/\/$/);
    const user = page.getByLabel('Username',{exact:true});
    const password = page.getByLabel('Password',{exact:true});
    const submit = page.getByRole('button',{name:'Sign in',exact:true});
    await expect(user).toHaveAttribute('autocomplete','username');
    await expect(password).toHaveAttribute('autocomplete','current-password');
    await expect(password).toHaveAttribute('type','password');
    await expect(page.locator('form[action="/signin"]')).not.toHaveAttribute('autocomplete','off');
    for (const width of [1440,390,320]) {
      await page.setViewportSize({width,height:width === 320 ? 360 : 850});
      for (const el of [user,password,submit]) {
        await expect(el).toHaveCSS('width',Math.min(352,width-32)+'px');
        await expect(el).toHaveCSS('height','40px');
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    await page.route('**/signin/validate',route=>route.fulfill({status:503}),{times:1});
    await submit.click();
    await expect(page.getByRole('alert')).toContainText('Please try again');
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.getByRole('alert')).toHaveCount(0);
    for (const field of [user,password]) {
      await expect(field).toHaveAttribute('aria-invalid','true');
      await expect(field).toHaveAccessibleDescription(/required/);
    }
    await user.fill('synthetic-login-test');
    await password.fill('invalid-test-value');
    await submit.click();
    await expect(page.getByRole('alert')).toContainText('incorrect');
    await expect(user).toHaveValue('synthetic-login-test');
    await expect(password).toHaveValue('');
    await checkOcticon(page.locator('.alert:visible i'),'stop');
    await page.getByRole('button',{name:'Dismiss'}).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
}

test('Primer sign-in preserves redirect and hash',async ({page,baseURL})=>{
  test.skip(!primer);
  expect(['localhost','127.0.0.1']).toContain(new URL(baseURL!).hostname);
  await page.goto('/signin?redirect='+encodeURIComponent(sqlFile)+'#L3');
  await page.locator('#userName').fill(DEMO.username);
  await page.locator('#password').fill(DEMO.password);
  await page.locator('#password').press('Enter');
  await expect(page).toHaveURL(sqlFile+'#L3');
  await expect(page.locator('.gbp-user-trigger')).toBeVisible();
});
