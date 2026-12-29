import { expect, test } from '@playwright/test';
import { BASE_URL, DEMO, THEME_IMPORT, grantClipboard, prepareAdminPage, prepareViewerPage, waitForPage } from './support';

const TOKEN_NAMES = [
  '--gbm-font-ui',
  '--gbm-font-code',
  '--gbm-text',
  '--gbm-text-secondary',
  '--gbm-placeholder',
  '--gbm-surface',
  '--gbm-surface-subtle',
  '--gbm-border-subtle',
  '--gbm-border-control',
  '--gbm-action-bg',
  '--gbm-action-fg',
  '--gbm-link',
  '--gbm-selection-bg',
  '--gbm-selection-fg',
  '--gbm-focus-ring',
  '--gbm-header-bg',
  '--gbm-header-bg-hover',
  '--gbm-header-bg-pressed',
  '--gbm-header-fg',
  '--gbm-header-border',
  '--gbm-header-focus-ring',
  '--gbm-header-input-bg',
  '--gbm-header-input-fg',
  '--gbm-header-input-placeholder',
  '--gbm-header-input-border-focus',
  '--gbm-success-fg',
  '--gbm-success-bg',
  '--gbm-warning-fg',
  '--gbm-warning-bg',
  '--gbm-error-fg',
  '--gbm-error-bg',
  '--gbm-code-keyword',
  '--gbm-code-type',
  '--gbm-code-string',
  '--gbm-code-number',
  '--gbm-code-bg',
  '--gbm-diff-add-bg',
  '--gbm-diff-del-bg',
  '--gbm-radius-control',
  '--gbm-space-4',
  '--gbm-focus-width',
  '--gbm-focus-offset',
  '--gbm-shadow-floating',
] as const;

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(first: string, second: string): number {
  const high = Math.max(luminance(first), luminance(second));
  const low = Math.min(luminance(first), luminance(second));
  return (high + 0.05) / (low + 0.05);
}

async function getTokens(page: import('@playwright/test').Page, names: readonly string[]) {
  return page.evaluate((tokenNames) => {
    const styles = getComputedStyle(document.documentElement);
    return Object.fromEntries(
      tokenNames.map((name) => [name, styles.getPropertyValue(name).trim()]),
    );
  }, names);
}

test('loads local fonts and tokens without external requests', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const requests: string[] = [];
  const themeResponses: { path: string; status: number; contentType: string }[] = [];
  const requestFailures: string[] = [];

  page.on('request', (request) => {
    if (/^https?:/i.test(request.url())) requests.push(request.url());
  });
  page.on('requestfailed', (request) => {
    requestFailures.push(`${request.method()} ${request.url()}`);
  });
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith('/__theme/')) {
      themeResponses.push({
        path: url.pathname,
        status: response.status(),
        contentType: response.headers()['content-type'] ?? '',
      });
    }
  });

  try {
    await prepareViewerPage(page);
    await waitForPage(page, '/datenwerkstatt/civic-data');

    const fontState = await page.evaluate(async () => {
      await document.fonts.ready;
      return {
        inter: document.fonts.check("16px 'Inter Variable'"),
        mono: document.fonts.check("16px 'OpenMono'"),
        bodyFont: getComputedStyle(document.body).fontFamily,
      };
    });
    expect(fontState.inter).toBe(true);
    expect(fontState.bodyFont).toContain('Inter Variable');

    await waitForPage(
      page,
      '/datenwerkstatt/civic-data/blob/main/src/main/java/ch/datenwerkstatt/civic/ParcelSummary.java',
    );
    expect(
      await page.locator('pre.prettyprint').evaluate((element) => getComputedStyle(element).fontFamily),
    ).toContain('OpenMono');

    const origin = new URL(BASE_URL).origin;
    expect(requests.length).toBeGreaterThan(0);
    expect(
      requests.filter((requestUrl) => new URL(requestUrl).origin !== origin),
      'all runtime requests must stay on the local GitBucket origin',
    ).toEqual([]);
    expect(requestFailures, 'no runtime request should fail').toEqual([]);
    expect(themeResponses.some((entry) => entry.status >= 400)).toBe(false);
    expect(
      themeResponses.some(
        (entry) => entry.path === '/__theme/modern.css' && entry.status === 200 && entry.contentType.startsWith('text/css'),
      ),
    ).toBe(true);
    expect(
      themeResponses.some(
        (entry) => entry.path === '/__theme/fonts/InterVariable.woff2' && entry.status === 200,
      ),
    ).toBe(true);
    expect(
      themeResponses.some(
        (entry) => entry.path === '/__theme/fonts/OpenMono-Regular.ttf' && entry.status === 200,
      ),
    ).toBe(true);

    const cssResponse = await context.request.get(`${BASE_URL}/__theme/modern.css`);
    expect(cssResponse.status()).toBe(200);
    expect(cssResponse.headers()['cache-control']).toContain('no-store');
    const cssBody = await cssResponse.text();
    expect(cssBody).toContain('--gbm-action-bg: #2b5c8a;');
    expect(cssBody).not.toMatch(/url\(\s*['"]?https?:/i);
    expect(cssBody).not.toMatch(/@import\s+(url\()?['"]?https?:/i);

    const tokens = await getTokens(page, TOKEN_NAMES);
    expect(tokens['--gbm-font-ui']).toContain('Inter Variable');
    expect(tokens['--gbm-font-code']).toContain('OpenMono');
    expect(tokens['--gbm-text']).toBe('#25313c');
    expect(tokens['--gbm-action-bg']).toBe('#2b5c8a');
    expect(tokens['--gbm-action-fg']).toBe('#ffffff');
    expect(tokens['--gbm-focus-ring']).toBe('#0b5fff');
    expect(tokens['--gbm-header-bg']).toBe('#f3f5f7');
    expect(tokens['--gbm-header-fg']).toBe('#25313c');
    expect(tokens['--gbm-header-focus-ring']).toBe('#0b5fff');
    expect(tokens['--gbm-header-input-bg']).toBe('#ffffff');
    expect(tokens['--gbm-header-input-fg']).toBe('#25313c');
    expect(tokens['--gbm-radius-control']).toBe('4px');
    expect(tokens['--gbm-focus-width']).toBe('3px');
    expect(tokens['--gbm-focus-offset']).toBe('2px');
    expect(tokens['--gbm-space-4']).toBe('16px');
    expect(tokens['--gbm-shadow-floating']).not.toBe('none');

    // Targeted token contrast calculations, not a full rendered-page audit.
    const textPairs: [string, string, number, string][] = [
      ['--gbm-text', '--gbm-surface', 4.5, 'body text'],
      ['--gbm-placeholder', '--gbm-surface', 4.5, 'placeholder on white'],
      ['--gbm-text-secondary', '--gbm-surface-subtle', 4.5, 'secondary text on functional surface'],
      ['--gbm-action-fg', '--gbm-action-bg', 4.5, 'primary action'],
      ['--gbm-selection-fg', '--gbm-selection-bg', 4.5, 'selected navigation'],
      ['--gbm-success-fg', '--gbm-success-bg', 4.5, 'success status'],
      ['--gbm-warning-fg', '--gbm-warning-bg', 4.5, 'warning status'],
      ['--gbm-error-fg', '--gbm-error-bg', 4.5, 'error status'],
      ['--gbm-focus-ring', '--gbm-surface', 3, 'focus ring'],
      ['--gbm-border-control', '--gbm-surface', 3, 'control border'],
      ['--gbm-header-fg', '--gbm-header-bg', 4.5, 'header navigation'],
      ['--gbm-header-fg', '--gbm-header-bg-hover', 4.5, 'header hover'],
      ['--gbm-header-fg', '--gbm-header-bg-pressed', 4.5, 'header pressed/active'],
      ['--gbm-header-focus-ring', '--gbm-header-bg', 3, 'header focus ring'],
      ['--gbm-header-input-fg', '--gbm-header-input-bg', 4.5, 'header search text'],
      ['--gbm-header-input-placeholder', '--gbm-header-input-bg', 4.5, 'header search placeholder'],
      ['--gbm-selection-fg', '--gbm-surface', 3, 'sidebar marker'],
    ];
    for (const role of ['keyword', 'type', 'string', 'number']) {
      for (const background of ['surface', 'code-bg', 'diff-add-bg', 'diff-del-bg']) {
        textPairs.push([`--gbm-code-${role}`, `--gbm-${background}`, 4.5, 'syntax']);
      }
    }
    for (const [foreground, background, minimum, label] of textPairs) {
      const ratio = contrast(tokens[foreground], tokens[background]);
      expect(ratio, `${label}: ${foreground} on ${background} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(minimum);
    }
  } finally {
    await context.close();
  }
});

test('uses the light grey header with dark branding, readable controls, blue focus rings and light dropdowns', async ({ page }) => {
  await prepareViewerPage(page);
  await waitForPage(page, '/datenwerkstatt/civic-data');

  const header = page.locator('.main-header');
  const logo = page.locator('.main-header > .logo');
  const navbar = page.locator('.main-header .navbar');
  const topLink = navbar.locator('.nav > li > a', { hasText: 'Pull requests' }).first();
  const search = page.locator('#navbar-search-input');

  await expect(header).toHaveCSS('background-color', 'rgb(243, 245, 247)');
  await expect(logo).toHaveCSS('background-color', 'rgb(243, 245, 247)');
  await expect(navbar).toHaveCSS('background-color', 'rgb(243, 245, 247)');
  await expect(page.locator('.main-header .logo .header-title')).toHaveCSS('color', 'rgb(37, 49, 60)');
  await expect(logo.locator('.header-title')).toHaveCSS('font-weight', '800');
  await expect(logo.locator('.logo-lg img')).toHaveCSS('background-color', 'rgb(37, 49, 60)');
  await expect(topLink).toHaveCSS('color', 'rgb(37, 49, 60)');

  const iconAndCaret = await page.evaluate(() => {
    const icon = document.querySelector('.main-header .navbar .nav > li > a .octicon')!;
    const caret = document.querySelector('.main-header .navbar .nav > li > a .caret')!;
    return {
      icon: getComputedStyle(icon).color,
      caret: getComputedStyle(caret).color,
      caretBorder: getComputedStyle(caret).borderTopColor,
    };
  });
  expect(iconAndCaret.icon).toBe('rgb(37, 49, 60)');
  expect(iconAndCaret.caret).toBe('rgb(37, 49, 60)');
  expect(iconAndCaret.caretBorder).toBe('rgb(37, 49, 60)');

  await expect(search).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(search).toHaveCSS('color', 'rgb(37, 49, 60)');
  expect(
    await search.evaluate((element) => getComputedStyle(element, '::placeholder').color),
  ).toBe('rgb(104, 116, 129)');

  await topLink.hover();
  await expect(topLink).toHaveCSS('background-color', 'rgb(231, 235, 239)');
  await expect(topLink).toHaveCSS('color', 'rgb(37, 49, 60)');
  await page.mouse.move(700, 300);
  await expect(topLink).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Tab');
  await expect(logo).toBeFocused();
  expect(
    await logo.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.outlineColor, style.outlineWidth, style.outlineOffset];
    }),
  ).toEqual(['rgb(11, 95, 255)', '3px', '2px']);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
  await expect(search).toHaveCSS('outline', '3px solid rgb(43, 92, 138)');
  await expect(search).toHaveCSS('outline-offset', '-1px');

  await page.keyboard.press('Tab');
  await expect(topLink).toBeFocused();
  expect(await topLink.evaluate((element) => getComputedStyle(element).outlineColor)).toBe(
    'rgb(11, 95, 255)',
  );

  const trigger = page
    .locator('.main-header .navbar-custom-menu .navbar-nav > li.dropdown > a.dropdown-toggle.menu')
    .first();
  await trigger.click();
  const menu = page.locator('.main-header .navbar-custom-menu li.dropdown.open > .dropdown-menu').first();
  await expect(menu).toBeVisible();
  expect(await menu.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(
    'rgb(255, 255, 255)',
  );
  const firstMenuLink = menu.locator('a').first();
  await expect(firstMenuLink).toHaveCSS('color', 'rgb(37, 49, 60)');
  await page.keyboard.press('Escape');
  await page.locator('body').click({ position: { x: 700, y: 800 } });
  await expect(menu).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await waitForPage(page, '/datenwerkstatt/civic-data');
  await expect(header).toHaveCSS('background-color', 'rgb(243, 245, 247)');
  await expect(navbar).toHaveCSS('background-color', 'rgb(243, 245, 247)');
  await expect(page.locator('.main-header .logo .header-title')).toHaveCSS('color', 'rgb(37, 49, 60)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('login keeps keyboard focus visible, labels associated and errors readable', async ({ page }) => {
  await prepareViewerPage(page);
  await page.context().clearCookies();
  await waitForPage(page, '/signin');

  await expect(page.locator('label[for="userName"]')).toContainText('Username');
  await expect(page.locator('label[for="password"]')).toContainText('Password');
  await expect(page.locator('#userName')).toBeFocused();

  const focusStyle = async () =>
    page.evaluate(() => {
      const element = document.activeElement as HTMLElement;
      const style = getComputedStyle(element);
      return {
        id: element.id,
        visible: element.matches(':focus-visible'),
        width: style.outlineWidth,
        color: style.outlineColor,
        offset: style.outlineOffset,
      };
    });

  expect(await focusStyle()).toMatchObject({
    id: 'userName',
    visible: true,
    width: '3px',
    color: 'rgb(43, 92, 138)',
    offset: '-1px',
  });

  const password = page.locator('#password');
  const beforeFocus = await password.boundingBox();
  await page.keyboard.press('Tab');
  expect(await focusStyle()).toMatchObject({ id: 'password', visible: true, width: '3px' });
  expect(await password.boundingBox()).toEqual(beforeFocus);
  await expect(password).toHaveCSS('box-shadow', 'none');
  await page.keyboard.press('Tab');
  expect(await focusStyle()).toMatchObject({ visible: true, width: '3px' });

  await page.locator('#userName').fill(DEMO.username);
  await page.locator('#password').fill('wrong-password');
  await Promise.all([
    page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/signin' && response.request().method() === 'POST',
    ),
    page.locator('input[type="submit"][value="Sign in"]').click(),
  ]);
  const error = page.locator('.alert-danger');
  await expect(error).toBeVisible();
  await expect(error).toHaveCSS('font-size', '14px');
  await expect(error).toHaveCSS('font-weight', '400');
  await expect(error).toHaveCSS('line-height', '20px');
  await expect(error).toContainText('Sorry, your Username and/or Password is incorrect.');
  expect(
    await error.evaluate((element) => getComputedStyle(element).color),
  ).toBe('rgb(180, 35, 24)');

  await page.locator('#userName').fill(DEMO.username);
  await page.locator('#password').fill(DEMO.password);
  await Promise.all([
    page.waitForURL((url) => url.pathname === '/'),
    page.locator('input[type="submit"][value="Sign in"]').click(),
  ]);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('Recently updated repositories', { exact: true })).toBeVisible();
});

test('distinguishes active navigation from keyboard and field focus', async ({ page }) => {
  await prepareViewerPage(page);
  await waitForPage(page, '/');
  const expectSelection = async (link: import('@playwright/test').Locator) => {
    await expect(link).toHaveCSS('background-color', 'rgb(234, 241, 248)');
    await expect(link).toHaveCSS('border-bottom-width', '0px');
    await expect(link).toHaveCSS('box-shadow', 'none');
    await expect(link).toHaveCSS('font-weight', '500');
    expect(await link.evaluate(el => {
      const marker = getComputedStyle(el, '::after');
      return [marker.height, marker.backgroundColor, marker.bottom];
    })).toEqual(['2px', 'rgb(43, 92, 138)', '0px']);
  };
  await expectSelection(page.locator('.nav-tabs > li.active > a').first());

  await waitForPage(page, '/datenwerkstatt/civic-data/issues');
  const sidebar = page.locator('.sidebar-menu > li.active > a');
  const open = page.locator('.nav-pills > li.active > a');
  const search = page.locator('#search-filter-form input[name="q"]');
  await search.click();
  await expect(search).toHaveCSS('outline-color', 'rgb(43, 92, 138)');
  await expect(search).toHaveCSS('outline-width', '3px');
  await expect(search).toHaveCSS('outline-style', 'solid');
  await expect(open).toHaveCSS('outline-style', 'none');

  await open.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(open).toBeFocused();
  await expect(open).toHaveCSS('outline-width', '3px');
  await expectSelection(open);
  const closed = page.locator('.nav-pills > li > a', { hasText: 'Closed' });
  await closed.click();
  await expectSelection(page.locator('.nav-pills > li.active > a', { hasText: 'Closed' }));
  await expect(sidebar).toHaveCSS('box-shadow', 'none');
  await expect(sidebar).toHaveCSS('background-color', 'rgb(234, 241, 248)');
  await expect(page.locator('.main-sidebar')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  const marker = await sidebar.evaluate(link => {
    const style = getComputedStyle(link.parentElement!, '::before');
    return {
      color: style.backgroundColor,
      gap: link.offsetLeft - parseFloat(style.left) - parseFloat(style.width),
      height: parseFloat(style.height),
    };
  });
  expect(marker).toEqual({ color: await sidebar.evaluate(link => getComputedStyle(link).color), gap: 4, height: 30 });
});

test('aligns discussions, compare results and account fields to the page gutters', async ({ page }) => {
  await prepareAdminPage(page);
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const gutter = width < 768 ? 16 : width < 992 ? 20 : 28;
    const left = width < 768 ? gutter : 232 + gutter;
    for (const [path, selector] of [
      ['/datenwerkstatt/civic-data/issues/1', '.issue-comment-box'],
      ['/datenwerkstatt/civic-data/pull/3', '#comment-list .issue-comment-box'],
      ['/datenwerkstatt/civic-data/compare/main...feature/parcel-metrics', 'table.diff-outside'],
      ['/admin/users/_newuser', 'form .col-md-6 fieldset'],
    ]) {
      await waitForPage(page, path);
      const box = (await page.locator(selector).first().boundingBox())!;
      expect(box.x, path).toBeCloseTo(left);
      if (width < 992 || selector === 'table.diff-outside') {
        expect(box.x + box.width, path).toBeCloseTo(width - gutter);
      }
      if (path.endsWith('/pull/3')) {
        const tabs = (await page.locator('#pullreq-tab').boundingBox())!;
        expect(box.y - tabs.y - tabs.height).toBeCloseTo(16);
      }
    }
    await waitForPage(page, '/new');
    const form = (await page.locator('form[action="/new"]').boundingBox())!;
    expect(form.width).toBe(Math.min(880, width - 2 * gutter));
    expect(form.x + form.width / 2).toBe(width / 2);
  }
});

test('wraps navigation without losing tabs or touch targets', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    await prepareAdminPage(page);
    for (const [path, count, rows] of [
      ['/', 4, 1],
      ['/datenwerkstatt/civic-data/pull/3', 3, 1],
      ['/admin/system', 3, 1],
      ['/datenwerkstatt/civic-data/settings/options', 8, 2],
    ] as const) {
      await waitForPage(page, path);
      const links = page.locator('.nav-tabs').first().locator(':scope > li > a');
      await expect(links).toHaveCount(count);
      const boxes = await links.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
      expect(new Set(boxes.map(box => box.y)).size).toBe(rows);
      for (const box of boxes) {
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.right).toBeLessThanOrEqual(390);
      }
    }
    await waitForPage(page, '/datenwerkstatt/civic-data/issues/1');
    const editor = page.locator('.tabbable .nav-tabs').first();
    for (const title of ['Preview', 'Write']) {
      await editor.getByText(title, { exact: true }).tap();
      await expect(editor.locator('li.active')).toHaveText(title);
    }
    await waitForPage(page, '/datenwerkstatt/civic-data/commits/main');
    const pager = page.locator('.pagination li').first().locator('span, a');
    await expect(pager).toHaveCSS('font-size', '14px');
    await expect(pager).toHaveCSS('height', '32px');
  } finally {
    await page.close();
  }
});

test('keeps list typography distinct from reading text', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await prepareViewerPage(page);
  await waitForPage(page, '/');
  const entry = page.locator('.block').first();
  const time = entry.locator('.muted.small').first();
  const activity = entry.locator('.muted.small + div');
  await expect(time).toHaveCSS('font-size', '13px');
  await expect(time).toHaveCSS('margin-bottom', '4px');
  await expect(activity).toHaveCSS('font-size', '14px');
  await expect(activity).toHaveCSS('line-height', '20px');
  await expect(entry).toHaveCSS('padding-top', '12px');
  await expect(entry).toHaveCSS('padding-bottom', '12px');

  await waitForPage(page, '/dashboard/repos');
  const repository = page.locator('.repository-content').first();
  await expect(repository.locator('.block-header a')).toHaveCSS('font-size', '15px');
  await expect(repository.locator('.block-header a')).toHaveCSS('font-weight', '600');
  await expect(repository.locator('.block-header + div')).toHaveCSS('font-size', '14px');
  await expect(repository.locator('.block-header + div')).toHaveCSS('margin-top', '2px');

  await waitForPage(page, '/datenwerkstatt/civic-data/issues');
  await expect(page.locator('a.issue-title').first()).toHaveCSS('font-size', '15px');
  await expect(page.locator('.table-issues td > .small.muted').first()).toHaveCSS('margin-top', '4px');
  await waitForPage(page, '/datenwerkstatt/civic-data/issues/1');
  await expect(page.locator('h1.body-title')).toHaveCSS('font-size', '24px');
  await expect(page.locator('.markdown-body p').first()).toHaveCSS('font-size', '16px');

  await waitForPage(page, '/datenwerkstatt/civic-data/commits/main');
  const message = page.locator('.commit-avatar-image + div').first();
  await expect(message).toHaveCSS('font-size', '14px');
  await expect(message.locator('.username')).toHaveCSS('font-size', '13px');
});

test('keeps management names, counts and actions legible at narrow widths', async ({ page }) => {
  await prepareViewerPage(page);
  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const kind of ['label', 'priority']) {
      await waitForPage(page, '/mira/sql-katas/issues/' + (kind === 'label' ? 'labels' : 'priorities'));
      const row = page.locator(`.milestone.row[id^="${kind}-"]`).first();
      const name = row.locator(`[id^="${kind}-row-content-"] > span`);
      await expect(name).toHaveCSS('font-size', '14px');
      await expect(name).toHaveCSS('line-height', '20px');
      await expect(row.locator('.muted')).toHaveCSS('font-size', '13px');
      await expect(row.getByText('Edit', { exact: true })).toHaveCSS('font-size', '14px');
      await expect(page.locator(`#new-${kind}-button`)).toHaveCSS('font-size', '14px');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 1024) {
        expect(await name.evaluate(el => el.offsetHeight)).toBeLessThanOrEqual(32);
        expect(await row.evaluate(el => el.querySelector('.muted')!.getClientRects().length)).toBe(1);
      }
    }
  }
  await page.setViewportSize({ width: 320, height: 844 });
  await waitForPage(page, '/datenwerkstatt/civic-data/branches');
  const counts = page.locator('.a-b-count-widget').first().locator('.count-value');
  await expect(counts).toHaveCount(2);
  expect((await counts.first().boundingBox())!.y).toBe((await counts.last().boundingBox())!.y);
  const table = (await page.locator('table.branches').boundingBox())!;
  expect(table.x + table.width).toBeLessThanOrEqual(320);
  await waitForPage(page, '/mira/sql-katas/branches');
  await expect(page.locator('.branch-details > a').first()).toHaveCSS('font-size', '14px');
  await expect(page.locator('.branch-meta').first()).toHaveCSS('font-size', '13px');
});

test('keeps counters, compact labels and status badges on their respective scales', async ({ page }) => {
  await prepareViewerPage(page);
  const base = '/datenwerkstatt/civic-data/';
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await waitForPage(page, base + 'issues');
    const active = page.locator('.nav-pills .active .badge').first();
    await expect(active).toHaveCSS('color', 'rgb(43, 92, 138)');
    const offset = await active.evaluate(badge => {
      const text = Array.from(badge.parentElement!.childNodes).find(
        node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
      )!;
      const range = document.createRange();
      range.selectNodeContents(text);
      const label = range.getBoundingClientRect();
      const box = badge.getBoundingClientRect();
      return box.y + box.height / 2 - label.y - label.height / 2;
    });
    expect(Math.abs(offset)).toBeLessThanOrEqual(0.5);
    await expect(active).toHaveCSS('height', '20px');
    await expect(page.locator('td .label-color.small').first()).toHaveCSS('height', '20px');
    await waitForPage(page, base + 'issues/1');
    const labels = page.locator('.label-list .issue-label');
    await expect(labels.first()).toHaveCSS('height', '20px');
    const first = (await labels.first().boundingBox())!;
    const next = (await labels.nth(1).boundingBox())!;
    expect(next.y - first.y - first.height).toBeCloseTo(4);
    await expect(page.locator('.issue-status')).toHaveCSS('height', '24px');
    await waitForPage(page, base + 'branches');
    for (const selector of ['.branch-a-b-count .badge', '.branch-action .label']) {
      const status = page.locator(selector).first();
      await expect(status).toHaveCSS('font-size', '12px');
      await expect(status).toHaveCSS('height', '24px');
    }
  }
});

test('aligns list details, comment actions and branch controls', async ({ page }) => {
  await prepareAdminPage(page);
  for (const width of [390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await waitForPage(page, '/datenwerkstatt/civic-data/issues');
    const issue = page.locator('td:has(> a.issue-title)').first();
    const title = (await issue.locator('a.issue-title').boundingBox())!;
    const details = (await issue.locator('.small.muted').boundingBox())!;
    expect(Math.abs(title.x - details.x)).toBeLessThanOrEqual(1);

    for (const [path, selector] of [
      ['/datenwerkstatt/civic-data/issues/1', '.issue-comment-box .panel-heading:first-child :is(.username, .octicon-pencil)'],
      ['/datenwerkstatt/civic-data/branches', '.branch-action :is(.label, .octicon-trashcan)'],
      ['/mira/sql-katas/wiki/Home/_history', 'table:has(#compare) th :is(.pull-left, #compare)'],
    ]) {
      await waitForPage(page, path);
      const centres = await page.locator(selector).evaluateAll(elements => elements.slice(0, 2).map(el => {
        const rect = el.getBoundingClientRect();
        return rect.y + rect.height / 2;
      }));
      expect(centres, path).toHaveLength(2);
      expect(Math.abs(centres[0] - centres[1]), path).toBeLessThanOrEqual(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

test('keeps management tables compact and readable on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepareAdminPage(page);
  const properties = page.locator('#tab-system > table.table');
  await expect(properties.locator('th').first()).toHaveCSS('font-weight', '600');
  await expect(properties.locator('td').first()).toHaveCSS('font-size', '14px');
  expect(await properties.evaluate(t => t.offsetWidth <= t.parentElement!.clientWidth)).toBe(true);
  await waitForPage(page, '/admin/users');
  const account = page.locator('td:has(a[href$="/_edituser"])').first();
  await expect(account).toHaveCSS('font-size', '14px');
  await expect(account.locator('hr')).toHaveCSS('margin-top', '8px');
  await expect(account.locator('div:has(> hr)')).toHaveCSS('font-size', '13px');
  await waitForPage(page, '/mira/sql-katas/wiki/Home/_history');
  await expect(page.locator('table:has(#compare) td .muted').first()).toHaveCSS('font-size', '13px');
  for (const list of ['labels', 'priorities']) {
    await waitForPage(page, '/datenwerkstatt/civic-data/issues/' + list);
    const cell = page.locator('td:has(> .milestone.row)').first();
    await expect(cell).toHaveCSS('padding-top', '10px');
    const badge = cell.locator('span[style*="#fc2929"]').first();
    await expect(badge).toHaveCSS('color', 'rgb(0, 0, 0)');
    await expect(badge.locator('i')).toHaveCSS('color', 'rgb(0, 0, 0)');
    await expect(badge.locator('i')).toHaveCSS('top', '1px');
    if (list === 'labels') {
      const documentation = page.locator('a[id^="label-row-content-"] > span').filter({ hasText: 'documentation' });
      expect(await documentation.evaluate(el => el.offsetHeight)).toBeLessThanOrEqual(32);
    }
  }
});

test('separates independent actions and shares Markdown button borders', async ({ page }) => {
  await prepareViewerPage(page);
  const gapAfter = (selector: string) => page.locator(selector).first().evaluate(button =>
    button.nextElementSibling!.getBoundingClientRect().left - button.getBoundingClientRect().right,
  );
  await waitForPage(page, '/datenwerkstatt/civic-data/issues/1');
  expect(await gapAfter('.show-title > #edit')).toBe(8);
  await page.locator('.show-title > #edit').click();
  await expect(page.locator('.edit-title > #cancel')).toBeVisible();
  expect(await gapAfter('.edit-title > #update')).toBe(8);
  await page.locator('.edit-title > #cancel').click();
  await expect(page.locator('.show-title > #edit')).toBeVisible();

  await waitForPage(page, '/mira/sql-katas/wiki/Home/_edit');
  expect(await gapAfter('.pull-right > .btn:has(+ #delete)')).toBe(8);
  expect(await gapAfter('#markdown-link')).toBe(8);
  expect(await gapAfter('#markdown-bold')).toBe(-1);
  await waitForPage(page, '/mira/sql-katas/edit/main/README.md');
  expect(await gapAfter('.btn:has(+ #commitButton)')).toBe(8);
  await waitForPage(page, '/mira/sql-katas/blob/main/README.md');
  expect(await gapAfter('.box-header .btn:has(+ .btn > .octicon-pencil)')).toBe(8);
  expect(await gapAfter('.box-header .btn:has(> .octicon-pencil)')).toBe(8);
});

test('keeps a single edge around Markdown tables and below editor toolbars', async ({ page }) => {
  await prepareViewerPage(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await waitForPage(page, '/datenwerkstatt/civic-data');
    const edit = page.locator('#readme .btn:has(.octicon-pencil)');
    await expect(edit).toHaveCSS('width', '32px');
    await expect(edit).toHaveCSS('padding-inline', '7px');
    await expect(edit.locator('.octicon-pencil')).toHaveCSS('translate', '1px');
    await expect(page.locator('div.head .btn > .octicon-plus')).toHaveCSS('translate', '2px');
    await expect(page.locator('#repository-url-copy > .octicon-clippy')).toHaveCSS('translate', '2px');
    const files = page.locator('table.table-hover:has(td.file-icon)');
    await expect(files).toHaveCSS('border', '1px solid rgb(217, 223, 229)');
    await expect(files).toHaveCSS('border-radius', '4px');
    await expect(files.locator('th.latest-commit')).toHaveCSS('background-color', 'rgb(243, 245, 247)');
    await expect(files.locator('.author-info')).toHaveCSS('font-size', '13px');
    await expect(page.locator('#readme')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.locator('#readme')).toHaveCSS('border-bottom', '1px solid rgb(217, 223, 229)');
    await expect(page.locator('#readme + .box-content-bottom')).toHaveCSS('border-top-width', '0px');
    await expect(page.locator('#readme > .strong')).toHaveCSS('font-size', '13px');
    for (const selector of ['#repository-url', '#repository-url-copy']) {
      await expect(page.locator(selector)).toHaveCSS('border-right-color', 'rgb(124, 135, 147)');
    }
    const grid = page.locator('#readme + .markdown-body table').first();
    const rows = grid.locator('tbody tr');
    await expect(rows.nth(0)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(rows.nth(1)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    const inlineCode = grid.locator('td code').first();
    await expect(inlineCode).toHaveCSS('border-width', '0px');
    await expect(inlineCode).toHaveCSS('font-family', /OpenMono/);
    await expect(inlineCode).toHaveCSS('background-color', 'rgb(243, 245, 247)');
    await expect(page.locator('#readme')).toHaveCSS('border-radius', '4px 4px 0px 0px');
    await expect(page.locator('#readme + .markdown-body')).toHaveCSS('border-radius', '0px 0px 4px 4px');
    await expect(grid).toHaveCSS('border-radius', '4px');
    await expect(grid).toHaveCSS('border-width', '1px');
    await expect(grid).toHaveCSS('border-spacing', '0px');
    await expect(grid.locator('th').first()).toHaveCSS('border-width', '0px');
    await expect(grid.locator('td').first()).toHaveCSS('border-width', '1px 0px 0px');
    await expect(grid.locator('td').nth(1)).toHaveCSS('border-width', '1px 0px 0px 1px');
    if (width === 390) {
      expect(await grid.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    }
    await waitForPage(page, '/mira/sql-katas/edit/main/README.md');
    const toolbar = page.locator('nav:has(#btn-code)');
    await expect(toolbar).toHaveCSS('border-bottom-width', '0px');
    await expect(page.locator('table:has(#editor)')).toHaveCSS('border-top-width', '1px');
    if (width === 390) {
      await expect(toolbar).toHaveCSS('height', '0px');
    } else {
      const centres = await toolbar.locator('#btn-code, select.navbar-form').evaluateAll(items =>
        items.map(item => {
          const rect = item.getBoundingClientRect();
          return rect.y + rect.height / 2;
        }),
      );
      expect(centres).toHaveLength(4);
      expect(new Set(centres).size).toBe(1);
    }
  }
});

async function checkDropdownRows(menu: import('@playwright/test').Locator, minimum: number) {
  const metrics = await menu.evaluate(element => ({
    overflow: element.scrollWidth - element.clientWidth,
    heights: Array.from(element.querySelectorAll(':scope > li > a'), a => a.getBoundingClientRect().height)
      .filter(height => height > 0),
  }));
  expect(metrics.overflow).toBe(0);
  expect(metrics.heights.length).toBeGreaterThan(0);
  expect(Math.min(...metrics.heights)).toBeGreaterThanOrEqual(minimum);
}

test('fits pull request filters inside their menus and keeps rows readable', async ({ page }) => {
  await waitForPage(page, '/mira/sql-katas/pulls');
  const groups = page.locator('#table-issues-control .btn-group');
  await expect(groups).toHaveCount(6);
  for (const group of await groups.all()) {
    await group.locator('button.dropdown-toggle').click();
    const menu = group.locator('.dropdown-menu').first();
    await expect(menu).toBeVisible();
    await checkDropdownRows(menu, 36);
    await page.keyboard.press('Escape');
  }
});

test('keeps control type consistent while enlarging mobile text entry', async ({ page }) => {
  await prepareViewerPage(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const size = width === 390 ? '16px' : '14px';
    await waitForPage(page, '/new');
    await expect(page.locator('#name')).toHaveCSS('font-size', size);
    const submit = page.locator('input.btn-success');
    await expect(submit).toHaveCSS('font-size', '14px');
    await expect(submit).toHaveCSS('font-weight', '500');
    await expect(submit).toHaveCSS('height', '36px');
    await waitForPage(page, '/datenwerkstatt/civic-data/issues');
    const author = page.locator('#table-issues-control button.dropdown-toggle').first();
    await expect(author).toHaveCSS('font-size', '14px');
    await expect(author).toHaveCSS('font-weight', '400');
    await author.click();
    const filter = page.locator('.dropdown-menu:visible input.dropdown-filter-input').first();
    await expect(filter).toHaveCSS('font-size', size);
    await expect(filter).toHaveCSS('height', '32px');
    expect(await filter.evaluate(el => getComputedStyle(el, '::placeholder').fontSize)).toBe(size);
    await waitForPage(page, '/mira/sql-katas');
    await expect(page.locator('#repository-url')).toHaveCSS('font-size', '13px');
    await waitForPage(page, '/mira/sql-katas/find/main');
    await expect(page.locator('#tree-finder-field')).toHaveCSS('font-size', size);
  }
});

test('uses a single frame for filters, joined controls and drop targets', async ({ page }) => {
  await prepareViewerPage(page);
  await waitForPage(page, '/');
  const control = 'rgb(124, 135, 147)';
  await expect(page.locator('#navbar-search-input')).toHaveCSS('height', '36px');
  await expect(page.locator('#filter-box')).toHaveCSS('height', '32px');
  await expect(page.locator('form.sidebar-form')).toHaveCSS('border-width', '0px');
  await expect(page.locator('#filter-box')).toHaveCSS('border', '1px solid ' + control);
  await waitForPage(page, '/mira/sql-katas/issues/milestones/new');
  await expect(page.locator('#dueDate')).toHaveCSS('border-color', control);
  const addon = page.locator('#dueDate + .input-group-addon');
  for (const field of [page.locator('#dueDate'), addon, page.locator('input.btn-success')]) {
    await expect(field).toHaveCSS('height', '36px');
  }
  await expect(addon).toHaveCSS('border-right-color', control);
  await expect(addon).toHaveCSS('border-left-width', '0px');
  await waitForPage(page, '/mira/sql-katas/upload/main');
  await expect(page.locator('#upload-form > table')).toHaveCSS('border', '1px dashed ' + control);
  await expect(page.locator('#upload-td')).toHaveCSS('border-width', '0px');
});

test('rounds free edges of framed lists and controls without rounding joins', async ({ page }) => {
  await prepareViewerPage(page);
  await waitForPage(page, '/mira/sql-katas/issues/labels');
  const list = page.locator('table:has(#label-row-header)');
  await expect(list).toHaveCSS('border-collapse', 'separate');
  await expect(list).toHaveCSS('border-radius', '4px');
  await expect(list.locator('th')).toHaveCSS('border-width', '0px');
  await expect(list.locator('td').first()).toHaveCSS('border-radius', '0px');
  await expect(list.locator('td').first()).toHaveCSS('border-width', '1px 0px 0px');
  await waitForPage(page, '/mira/sql-katas/issues/milestones/new');
  await expect(page.locator('#dueDate')).toHaveCSS('border-radius', '4px 0px 0px 4px');
  await expect(page.locator('#dueDate + .input-group-addon')).toHaveCSS('border-radius', '0px 4px 4px 0px');
  await waitForPage(page, '/mira/sql-katas/settings/options');
  await expect(page.locator('#defaultMergeOption')).toHaveCSS('height', '36px');
  await expect(page.locator('#defaultMergeOption')).toHaveCSS('border-radius', '4px');
  await waitForPage(page, '/datenwerkstatt/civic-data/issues/new');
  await expect(page.locator('#label-priority a.issue-priority')).toHaveCSS('border-radius', '4px');
  await waitForPage(page, '/mira/sql-katas/wiki/Home');
  await expect(page.locator('.wiki-sidebar-dotted').first()).toHaveCSS('border-radius', '4px');
});

test('centres commit actions and uses OpenMono in both diff modes', async ({ page }) => {
  await page.setViewportSize({ width: 1309, height: 810 });
  await waitForPage(page, '/mira/sql-katas/commit/53c66a2252be4f86ccf24cb3c173e6682624b921');
  await expect(page.locator('.commit-log')).toHaveCSS('font-size', '15px');
  const header = page.locator('th.box-header:has(> .commit-log)');
  await expect(header).toHaveCSS('display', 'table-cell');
  await expect(header).toHaveCSS('border-radius', '4px 4px 0px 0px');
  await expect(page.locator('table:has(.commit-log)')).toHaveCSS('border-radius', '4px');
  await expect(header).toHaveCSS('border-width', '0px');
  await expect(page.locator('table:has(.commit-log)')).toHaveCSS('border-width', '1px');
  await expect(page.locator('.commit-id').first()).toHaveCSS('font-size', '13px');
  for (const mode of ['unified', 'split']) {
    if (mode === 'split') await page.locator('#btn-split').click();
    await expect(page.locator('#btn-' + mode)).toHaveClass(/active/);
    const gap = await page.locator('#btn-unified').evaluate(button => {
      const patch = button.parentElement!.previousElementSibling!;
      return button.getBoundingClientRect().left - patch.getBoundingClientRect().right;
    });
    expect(gap).toBe(8);
    const file = page.locator('table.diff-outside').first();
    await expect(file).toHaveCSS('border-width', '1px');
    await expect(file.locator('th.box-header label').first()).toHaveCSS('color', 'rgb(37, 49, 60)');
    await expect(file.locator('th.box-header')).toHaveCSS('border-width', '0px');
    await expect(file.locator(':scope > tbody > tr > td').first()).toHaveCSS('border-width', '1px 0px 0px');
    await expect(file.locator('table.diff')).toHaveCSS('border-width', '0px');
    for (const selector of ['th.line-num', 'td.body .pln']) {
      const element = file.locator(selector).first();
      await expect(element).toHaveCSS('font-family', /OpenMono/);
      await expect(element).toHaveCSS('font-size', '13px');
      await expect(element).toHaveCSS('line-height', '20px');
    }
    await page.evaluate(() => document.fonts.ready);
    for (const selector of ['.box-header .btn', '[href*="/patch/"]', '#btn-unified', '#btn-split']) {
      const button = page.locator(selector).first();
      await expect(button).toHaveCSS('height', '32px');
      await expect(button).toHaveCSS('font-size', '14px');
    }
    if (mode === 'split') {
      const columns = file.locator('table.diff tr').first().locator('td.body');
      await expect(columns).toHaveCount(2);
      await expect(columns.first()).toBeInViewport();
      await expect(columns.last()).toBeInViewport();
      expect(await file.locator('.diffText').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    }
    const centres = await file.locator('th.box-header .btn, .file-hash, label, input[type=checkbox]').evaluateAll(
      elements => elements.map(element => {
        const rect = element.getBoundingClientRect();
        return rect.y + rect.height / 2;
      }),
    );
    expect(Math.max(...centres) - Math.min(...centres)).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator('.commit-log')).toHaveCSS('white-space', 'normal');
  await expect(page.locator('table.diff').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

async function expectSyntax(code: import('@playwright/test').Locator) {
  const keyword = code.locator('.kwd').first();
  await expect(keyword).toHaveCSS('color', 'rgb(0, 92, 184)');
  await expect(keyword).toHaveCSS('font-weight', '700');
  await expect(code.locator('.typ').first()).toHaveCSS('color', 'rgb(0, 115, 66)');
  await expect(code.locator('.str').first()).toHaveCSS('color', 'rgb(163, 66, 0)');
  await expect(code.locator('.pun').first()).toHaveCSS('color', 'rgb(91, 102, 115)');
}

test('highlights Java in the Markdown preview', async ({ page }) => {
  await prepareViewerPage(page);
  await waitForPage(page, '/datenwerkstatt/civic-data/issues/new');
  await page.locator('textarea[name="content"]').fill('```java\nString name = "Test"; int n = 42;\n```');
  await page.getByText('Preview', { exact: true }).click();
  const code = page.locator('pre.prettyprint.lang-java');
  await expectSyntax(code);
  await expect(code.locator('.lit')).toHaveCSS('color', 'rgb(163, 66, 0)');
});

test('renders and navigates the core repository, issue and pull-request views', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  try {
    await prepareViewerPage(page);

    await waitForPage(page, '/');
    await page.locator('.nav-tabs a', { hasText: 'Repositories' }).click();
    await expect(page).toHaveURL(/\/dashboard\/repos$/);
    const repoLink = page.locator('a[href="/datenwerkstatt/civic-data"]').first();
    await expect(repoLink).toBeVisible();
    await repoLink.click();
    await expect(page).toHaveURL(/\/datenwerkstatt\/civic-data$/);
    const fileRow = page.locator('tr:has(> td.file-icon)').first();
    await expect(fileRow.locator('td:last-child')).toHaveCSS('font-size', '14px');
    const geometry = await fileRow.evaluate((row) => {
      const bounds = row.getBoundingClientRect();
      const centres = Array.from(row.querySelectorAll('.file-icon i, .ellipsis-cell > *, td:last-child span'),
        (element) => {
          const rect = element.getBoundingClientRect();
          return rect.top + rect.height / 2;
        });
      return { height: bounds.height, centres };
    });
    expect(geometry.height).toBeGreaterThanOrEqual(38);
    expect(geometry.height).toBeLessThanOrEqual(40);
    expect(geometry.centres).toHaveLength(4);
    expect(Math.max(...geometry.centres) - Math.min(...geometry.centres)).toBeLessThanOrEqual(1);
    await expect(page.locator('#readme')).toBeVisible();
    await expect(page.locator('#readme + .box-content-bottom')).toContainText('Civic Data Workspace');

    await waitForPage(
      page,
      '/datenwerkstatt/civic-data/blob/main/src/main/java/ch/datenwerkstatt/civic/ParcelSummary.java',
    );
    await expect(page.locator('div.box-header:has(+ .box-content-bottom)')).toHaveCSS('border-bottom-width', '1px');
    await expect(page.locator('div.box-header + .box-content-bottom')).toHaveCSS('border-top-width', '0px');
    await expect(page.locator('pre.prettyprint ol.linenums > li')).toHaveCount(20);
    const marker = await page.locator('pre.prettyprint.blob ol.linenums > li').first().evaluate(el => {
      const style = getComputedStyle(el, '::marker');
      return [style.color, style.content.trim()];
    });
    expect(marker[0]).toBe('rgb(91, 102, 115)');
    expect(marker[1]).toContain('counter(list-item)');
    expect(marker[1]).not.toContain('.');
    await expectSyntax(page.locator('pre.prettyprint'));
    await expect(page.locator('pre.prettyprint .lit').first()).toHaveCSS('color', 'rgb(163, 66, 0)');
    await expect(page.locator('body')).toContainText('ParcelSummary.java');

    await waitForPage(page, '/datenwerkstatt/civic-data/commits/main');
    await expect(page.locator('table.table-bordered tbody tr')).toHaveCount(4);
    await expect(page.locator('table.table-bordered tbody tr th').first()).toHaveCSS('white-space', 'nowrap');

    await waitForPage(page, '/datenwerkstatt/civic-data/issues');
    await expect(page.locator('a.issue-title')).toContainText('Add a municipality totals view for parcel reporting');
    await page.locator('#search-filter-form input[name="q"]').fill('municipality');
    await Promise.all([
      page.waitForURL(/[?&]q=municipality/),
      page.locator('#search-btn').click(),
    ]);
    await page.waitForLoadState('networkidle');
    await expect(page.getByText("We've found 1 issue")).toBeVisible();
    await page
      .getByRole('link', { name: /Add a municipality totals view for parcel reporting/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/datenwerkstatt\/civic-data\/issues\/1$/);
    await expect(page.locator('#show-title')).toHaveText('Add a municipality totals view for parcel reporting');
    await expect(page.locator('.issue-label').filter({ hasText: 'enhancement' })).toHaveCount(1);
    await expect(page.locator('.issue-label').filter({ hasText: 'good first issue' })).toHaveCount(1);
    await expect(page.locator('#issueContent')).toContainText('Acceptance criteria');
    await expect(page.locator('#commentContent-1')).toContainText('I can keep the municipality total aligned');

    await waitForPage(page, '/datenwerkstatt/civic-data/pulls');
    await expect(page.locator('a.issue-title')).toContainText('Add municipality totals to the parcel fixture');
    await page.locator('a.issue-title').click();
    await expect(page).toHaveURL(/\/datenwerkstatt\/civic-data\/pull\/3$/);
    await expect(page.locator('#pullreq-tab')).toBeVisible();
    await page.locator('#pullreq-tab a', { hasText: 'Files Changed' }).click();
    await expect(page).toHaveURL(/\/datenwerkstatt\/civic-data\/pull\/3\/files$/);
    await expect(page.locator('table.diff-outside')).toHaveCount(3);
    await expect(page.locator('table.diff td.body.insert').first()).toBeVisible();
    await expect(page.locator('table.diff td.body.insert').first()).toHaveCSS('background-color', 'rgb(235, 245, 239)');
    await expectSyntax(page.locator('table.diff'));
    await expect(page.getByText('Showing 3 changed files')).toBeVisible();
  } finally {
    await context.close();
  }
});

test('keeps dropdowns, the fork dialog, the clone control and copy interaction working', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await grantClipboard(context);
  const page = await context.newPage();
  try {
    await prepareViewerPage(page);
    await waitForPage(page, '/datenwerkstatt/civic-data');

    const actions = page.locator('div.head .btn-group:has(.octicon-cloud-download) > .btn');
    const edges = await actions.evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect()));
    expect(edges).toHaveLength(3);
    expect(edges[0].right - edges[1].left).toBe(1);
    expect(edges[1].right - edges[2].left).toBe(1);

    const expectedCloneUrl = `${BASE_URL}/git/datenwerkstatt/civic-data.git`;
    const cloneField = page.locator('#repository-url');
    await expect(cloneField).toHaveValue(expectedCloneUrl);
    await cloneField.click();
    await expect(cloneField).toHaveCSS('outline', '3px solid rgb(43, 92, 138)');
    await expect(cloneField).toHaveCSS('outline-offset', '-1px');
    await page.locator('#repository-url-copy').click();
    await expect
      .poll(async () => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(expectedCloneUrl);

    const watchMenu = page.locator('.headbar .head .dropdown-menu').first();
    await page.locator('.headbar .head .btn-group > button.dropdown-toggle').first().click();
    await expect(watchMenu).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('body').click({ position: { x: 600, y: 800 } });
    await expect(watchMenu).toBeHidden();

    const branchButton = page.getByRole('button', { name: /branch:/ }).first();
    await branchButton.click();
    await expect(page.locator('.branch-control-item-branch').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('body').click({ position: { x: 600, y: 800 } });
    await expect(page.locator('.branch-control-item-branch').first()).toBeHidden();

    await page.locator('a[rel="facebox"]').first().click();
    const dialog = page.locator('#facebox .content');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Where should we fork this repository?');
    await page.locator('#facebox .close').click();
    await expect(dialog).toBeHidden();
  } finally {
    await context.close();
  }
});

test('keeps mobile dialogs and wrapping repository dropdowns inside the viewport', async ({ page }) => {
  await prepareViewerPage(page);
  for (const width of [320, 390, 414, 800]) {
    await page.setViewportSize({ width, height: 844 });
    await waitForPage(page, '/mira/sql-katas/compare/main...main');
    const buttons = page.locator('#compare-edit > .btn-group > button.dropdown-toggle');
    await expect(buttons).toHaveCount(4);
    for (const button of await buttons.all()) {
      await button.click();
      const menu = page.locator('#compare-edit .open > .dropdown-menu');
      await expect(menu).toBeVisible();
      const trigger = (await button.boundingBox())!;
      const bounds = (await menu.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      expect(bounds.y).toBeCloseTo(trigger.y + trigger.height + 2, 0);
      await page.keyboard.press('Escape');
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await waitForPage(page, '/datenwerkstatt/civic-data');
  await page.locator('.headbar .head .btn-group > button.dropdown-toggle').first().click();
  const watch = page.locator('.open > .dropdown-menu:has(.watch)');
  await expect(watch).toBeVisible();
  const bounds = (await watch.boundingBox())!;
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
  await page.keyboard.press('Escape');
  await page.locator('a[rel="facebox"]').first().click();
  await expect(page.locator('#facebox .facebox-header')).toHaveCSS('font-size', '16px');
  await expect(page.locator('#facebox #fork .block').first()).toHaveCSS('gap', '8px');
  await expect(page.locator('#facebox .content')).toHaveCSS('min-height', '0px');
  await page.locator('#facebox .close').click();
  await expect(page.locator('#facebox')).toBeHidden();
  await waitForPage(page, '/mira/sql-katas/issues/milestones/new');
  await page.locator('#dueDate').click();
  await expect(page.locator('.datepicker-days td.day.active')).toHaveCSS('background-color', 'rgb(43, 92, 138)');
});

test('keeps repository settings and administration pages styled and operable', async ({ browser }) => {
  const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const viewerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const adminPage = await adminContext.newPage();
  const viewerPage = await viewerContext.newPage();
  try {
    await prepareAdminPage(adminPage);
    await expect(adminPage.locator('#userDefinedCss')).toHaveValue(THEME_IMPORT);
    const warning = adminPage.locator('td.danger p').first();
    await expect(warning).toHaveCSS('font-size', '14px');
    await expect(warning).toHaveCSS('font-weight', '400');
    await expect(warning).toHaveCSS('line-height', '20px');
    await expect(adminPage.locator('td.danger').first()).toHaveCSS('background-color', 'rgb(254, 243, 242)');
    await waitForPage(adminPage, '/admin/plugins');
    await expect(adminPage).toHaveURL(/\/admin\/plugins$/);
    await expect(adminPage.locator('.main-sidebar')).toBeVisible();
    await expect(adminPage.locator('.panel-heading').first()).toBeVisible();
    await expect(adminPage.locator('.panel-heading').filter({ hasText: 'Gist Plugin' })).toHaveCount(1);

    await prepareViewerPage(viewerPage);
    await waitForPage(viewerPage, '/datenwerkstatt/civic-data/settings');
    await expect(viewerPage.locator('.nav-tabs a', { hasText: 'Options' })).toBeVisible();
    await expect(viewerPage.locator('input[name="description"]')).toHaveValue(
      'Synthetic civic data fixture with Java, SQL, Markdown and INTERLIS examples.',
    );
    expect(
      await viewerPage.locator('input[name="description"]').evaluate((element) => element.getBoundingClientRect().height),
    ).toBe(36);
    await expect(viewerPage.getByRole('button', { name: 'Apply changes' })).toBeVisible();
  } finally {
    await adminContext.close();
    await viewerContext.close();
  }
});

test('keeps repository glyphs centred and priority states distinct', async ({ page }) => {
  await prepareViewerPage(page);
  const repo = '/datenwerkstatt/civic-data';
  await waitForPage(page, repo + '/issues/priorities');
  const heading = page.locator('.headbar .head > .octicon-repo');
  await expect(heading).toHaveCSS('color', 'rgb(91, 102, 115)');
  const branch = page.locator('.sidebar-menu .octicon-git-branch');
  const shift = () => branch.evaluate(icon =>
    new DOMMatrix(getComputedStyle(icon, '::before').transform).m41);
  expect(await shift()).toBe(3);
  const star = page.locator('.priority-default:not(.priority-default-selected) .octicon-star').first();
  await expect(star).toHaveCSS('font-size', '18px');
  await expect(star).toHaveCSS('color', 'rgb(124, 135, 147)');
  await expect(page.locator('.priority-default-selected .octicon-star')).toHaveCSS('color', 'rgb(43, 92, 138)');
  await page.locator('.sidebar-toggle').click();
  await expect(page.locator('.main-sidebar')).toHaveCSS('width', '50px');
  expect(await shift()).toBe(3);
  await waitForPage(page, repo + '/commits/main');
  const diff = page.locator('.commit-message > .octicon-diff').first();
  await expect(diff).toHaveCSS('margin-right', '4px');
  await expect(diff).toHaveCSS('color', 'rgb(91, 102, 115)');
});

test('centres the collapsed logo and repository icons even when hovering a count', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await prepareViewerPage(page);
  await waitForPage(page, '/datenwerkstatt/civic-data/issues/priorities');
  const toggle = page.locator('.sidebar-toggle');
  const rail = page.locator('.main-sidebar');
  await toggle.click();
  await expect(rail).toHaveCSS('width', '50px');
  const logo = page.locator('.logo-mini img');
  await expect(logo).toBeVisible();
  const icons = rail.locator('.sidebar-menu > li > a > .menu-icon');
  const centres = () => icons.evaluateAll(items => items.map(item => {
    const rect = item.getBoundingClientRect();
    return rect.x + rect.width / 2;
  }));
  const bounds = (await rail.boundingBox())!;
  const axis = bounds.x + bounds.width / 2;
  await expect.poll(async () => {
    const img = (await logo.boundingBox())!;
    return img.x + img.width / 2;
  }).toBe(axis);
  expect(await centres()).toEqual(Array(await icons.count()).fill(axis));
  const issue = rail.locator('a:has(.octicon-issue-opened)');
  const before = await icons.evaluateAll(items => items.map(item => item.getBoundingClientRect().y));
  const label = issue.locator('.label');
  const icon = issue.locator('.menu-icon');
  const box = (await icon.boundingBox())!;
  const glyphSize = await icon.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
  const glyphTop = box.y + (box.height - glyphSize) / 2;
  const link = (await issue.boundingBox())!;
  const original = await label.innerText();
  let previousLeft = link.x + link.width;
  for (const value of ['1', '42', '888']) {
    await label.evaluate((node, text) => { node.textContent = text; }, value);
    const count = (await label.boundingBox())!;
    expect(count.x).toBeLessThan(previousLeft);
    expect(link.x + link.width - (count.x + count.width)).toBeCloseTo(2, 1);
    expect(count.y - link.y).toBe(2);
    expect(count.y + count.height).toBeLessThanOrEqual(glyphTop);
    previousLeft = count.x;
    await issue.hover();
    await expect(label).toBeVisible();
    expect(await label.boundingBox()).toEqual(count);
    await toggle.hover();
  }
  await label.evaluate((node, text) => { node.textContent = text; }, original);
  await issue.hover();
  expect(await icons.evaluateAll(items => items.map(item => item.getBoundingClientRect().y))).toEqual(before);
  expect(await centres()).toEqual(Array(before.length).fill(axis));
  await toggle.click();
  await expect(page.locator('.logo-lg')).toBeVisible();
});

test('separates save confirmations from hints and branch warnings', async ({ page }) => {
  await prepareViewerPage(page);
  await waitForPage(page, '/mira/sql-katas/find/main');
  const info = page.locator('.alert-info').first();
  await expect(info).toHaveCSS('font-size', '14px');
  await expect(info).toHaveCSS('line-height', '20px');
  await expect(info).toHaveCSS('padding', '12px 16px');
  await expect(info).toHaveCSS('color', 'rgb(36, 92, 131)');
  await waitForPage(page, '/mira/sql-katas/settings/branches/main');
  const saved = page.locator('#saved-info');
  await expect(saved).toBeHidden();
  await expect(saved).toHaveCSS('background-color', 'rgb(235, 245, 239)');
  await expect(saved).toHaveCSS('color', 'rgb(39, 103, 73)');
  const warning = page.locator('.alert-warning').first();
  await expect(warning).toHaveCSS('margin-top', '8px');
  await expect(warning).toHaveCSS('color', 'rgb(138, 87, 0)');
  await waitForPage(page, '/datenwerkstatt/civic-data/pull/3');
  const indicator = page.locator('#merge-pull-request .merge-indicator-success');
  await expect(indicator).toHaveCSS('background-color', 'rgb(39, 103, 73)');
  await expect(indicator).toHaveCSS('margin-right', '12px');
  await expect(indicator.locator('..')).toHaveCSS('padding', '12px 16px');
});

test('distinguishes captions, choices, help and validation messages', async ({ page }) => {
  await prepareViewerPage(page);
  const typography = async (selector: string, size: number, weight: number, height: number) => {
    const element = page.locator(selector).first();
    await expect(element).toHaveCSS('font-size', size + 'px');
    await expect(element).toHaveCSS('font-weight', String(weight));
    await expect(element).toHaveCSS('line-height', height + 'px');
  };
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await waitForPage(page, '/new');
    await typography('dl:has(#name) dt', 14, 500, 20);
    const placeholder = (selector: string) =>
      page.locator(selector).evaluate(el => getComputedStyle(el, '::placeholder').color);
    expect(await placeholder('#sourceUrl')).toBe('rgb(91, 102, 115)');
    await waitForPage(page, '/mira/sql-katas/settings/hooks/new');
    const option = 'label:has(input[name="events.create"])';
    await typography(option, 14, 400, 20);
    await typography(option + ' .help-block', 13, 400, 19);
    await waitForPage(page, '/mira/sql-katas/issues/milestones/new');
    await page.locator('#error-title').evaluate(el => { el.textContent = 'This field is required.'; });
    await typography('#error-title', 13, 500, 19);
    expect(await placeholder('#title')).toBe('rgb(104, 116, 129)');
  }
});

test('keeps form captions with their fields and separates related groups', async ({ page }) => {
  await prepareViewerPage(page);
  const gap = async (above: string, below: string) => {
    const first = (await page.locator(above).first().boundingBox())!;
    const second = (await page.locator(below).first().boundingBox())!;
    return second.y - first.y - first.height;
  };
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await waitForPage(page, '/new');
    expect(await gap('dl:has(#name) dt', '#name')).toBe(8);
    expect(await gap('dl:has(#owner-dropdown) dt', '#owner-dropdown button')).toBe(8);
    if (width === 390) {
      expect(await gap('#owner-dropdown button', 'dl:has(#name) dt')).toBe(16);
    } else {
      const owner = (await page.locator('#owner-dropdown button').boundingBox())!;
      expect((await page.locator('#name').boundingBox())!.y).toBe(owner.y);
    }
    expect(await gap('fieldset:has(#description)', 'fieldset:has(input[name=isPrivate])')).toBe(24);
    await waitForPage(page, '/mira/sql-katas/settings/hooks/new');
    const first = 'label:has(input[name="events.create"])';
    expect(await gap(first, 'label:has(input[name="events.gollum"])')).toBe(12);
    await expect(page.locator(first + ' .help-block')).toHaveCSS('margin-top', '4px');
    expect(await gap('label:has(input[name="events.push"])', 'form .text-right input.btn-success')).toBe(16);
  }
});

test('aligns native choices with the first label line and preserves label clicks', async ({ browser }) => {
  for (const hasTouch of [false, true]) {
    const context = await browser.newContext({ hasTouch, viewport: { width: hasTouch ? 390 : 1440, height: 900 } });
    try {
      const page = await context.newPage();
      await prepareViewerPage(page);
      await waitForPage(page, '/mira/sql-katas/settings/options');
      const size = hasTouch ? 20 : 16;
      for (const selector of ['input[name="issuesOption"]', '#mergeOptions_MergeCommit', '#allowFork']) {
        const input = page.locator(selector).first();
        await expect(input).toHaveCSS('width', size + 'px');
        await expect(input).toHaveCSS('height', size + 'px');
        const offset = await input.evaluate(el => {
          const range = document.createRange();
          const walker = document.createTreeWalker(el.parentElement!, NodeFilter.SHOW_TEXT);
          let text = walker.nextNode();
          while (text && !text.textContent?.trim()) text = walker.nextNode();
          if (!text) throw new Error('Expected a visible choice label');
          range.setStart(text, text.textContent!.search(/\S/));
          range.setEnd(text, text.textContent!.trimEnd().length);
          const line = range.getClientRects()[0];
          const box = el.getBoundingClientRect();
          return { gap: line.left - box.right, dy: box.y + box.height / 2 - line.y - line.height / 2 };
        });
        expect(offset.gap).toBe(8);
        expect(Math.abs(offset.dy)).toBeLessThanOrEqual(1);
      }
      const fork = page.locator('#allowFork');
      const checked = await fork.isChecked();
      await fork.locator('..').click({ position: { x: size + 12, y: 10 } });
      await expect(fork).toBeChecked({ checked: !checked });
      await fork.press('Space');
      await expect(fork).toBeChecked({ checked });
    } finally {
      await context.close();
    }
  }
});

test('keeps touch toolbars, filter menus and account controls in view', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true });
  await grantClipboard(context);
  const page = await context.newPage();
  try {
    await prepareViewerPage(page);
    for (const width of [320, 390, 820]) {
      await page.setViewportSize({ width, height: 844 });
      await waitForPage(page, '/datenwerkstatt/civic-data');
      const title = page.locator('.headbar .head > a.strong');
      const actions = page.locator('.headbar .head > .pull-right');
      if (width < 768) {
        expect((await actions.boundingBox())!.y).toBeGreaterThan((await title.boundingBox())!.y);
      } else {
        const account = await page.locator('.navbar-custom-menu').boundingBox();
        const header = await page.locator('.main-header').boundingBox();
        expect(account!.y + account!.height).toBeLessThanOrEqual(header!.y + header!.height);
      }
      const field = await page.locator('#repository-url').boundingBox();
      const copy = await page.locator('#repository-url-copy').boundingBox();
      expect(field!.height).toEqual(copy!.height);
      if (width < 768) {
        const toolbar = page.locator('div.head:has(#repository-url)');
        const branch = toolbar.getByRole('button', { name: /branch:/ });
        const upload = toolbar.locator('.octicon-cloud-upload');
        await expect(upload).toBeVisible();
        const createGap = await upload.evaluate(icon => {
          const button = icon.closest('.btn')!;
          return button.getBoundingClientRect().left - button.previousElementSibling!.getBoundingClientRect().right;
        });
        expect(createGap).toBe(8);
        await expect(toolbar.locator('.octicon-cloud-download')).toBeVisible();
        await expect(toolbar.locator('.octicon-plus')).toBeVisible();
        if (width === 390) {
          expect((await branch.boundingBox())!.y).toBe(field!.y);
          expect((await toolbar.boundingBox())!.height).toBeLessThanOrEqual(92);
        }
        await page.locator('#repository-url-copy').tap();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toBe(`${BASE_URL}/git/datenwerkstatt/civic-data.git`);
        await branch.tap();
        const menu = toolbar.locator('.dropdown-menu:has(#branch-control-input)');
        await expect(menu).toBeVisible();
        const rect = (await menu.boundingBox())!;
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.x + rect.width).toBeLessThanOrEqual(width);
        await page.keyboard.press('Escape');
      }

      await waitForPage(page, '/datenwerkstatt/civic-data/issues');
      if (width < 768) {
        const header = page.locator('.main-header');
        await expect(header).toHaveCSS('height', '56px');
        const account = header.locator('.navbar-custom-menu .dropdown-toggle').last();
        await account.tap();
        await expect(header.locator('.navbar-custom-menu .open .dropdown-menu')).toBeVisible();
        await account.tap();

        const search = page.locator('#search-filter-form input[name="q"]');
        const create = page.locator('#search-filter-form > .btn');
        await expect(create).toHaveCSS('height', '44px');
        expect((await create.boundingBox())!.y).toBe((await search.boundingBox())!.y);
      }
      const filters = page.locator('#table-issues-control .btn-group');
      await expect(filters).toHaveCount(6);
      for (const filter of await filters.all()) {
        await filter.locator('button.dropdown-toggle').tap();
        const menu = filter.locator('.dropdown-menu').first();
        await expect(menu).toBeVisible();
        await checkDropdownRows(menu, 44);
        const bounds = (await menu.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
        await page.keyboard.press('Escape');
      }
    }
  } finally {
    await context.close();
  }
});

test('keeps responsive pages usable with internal scrolling and an opening mobile menu', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  const page = await context.newPage();
  try {
    await prepareViewerPage(page);
    const views = [
      ['/', 'dashboard'],
      ['/datenwerkstatt/civic-data', 'repo-code'],
      ['/datenwerkstatt/civic-data/issues/1', 'issue-detail'],
      ['/datenwerkstatt/civic-data/pull/3/files', 'pr-diff'],
      ['/datenwerkstatt/civic-data/pull/3', 'pr-conversation'],
    ] as const;

    for (const [width, height] of [
      [1024, 768],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      for (const [pathName] of views) {
        await waitForPage(page, pathName);
        const widths = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect.soft(widths.scroll, `${pathName} at ${width}px must not overflow the page`).toBeLessThanOrEqual(
          widths.client + 1,
        );
      }

      await waitForPage(page, '/datenwerkstatt/civic-data');
      const fileTable = page.locator('table.table-hover:has(td.file-icon)');
      if (width === 390) {
        await expect(fileTable).toBeVisible();
        expect(await fileTable.evaluate((element) => getComputedStyle(element).overflowX)).toBe('auto');
        expect(await fileTable.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
        const edgeOpacity = () => fileTable.evaluate(el => getComputedStyle(el, '::after').opacity);
        await expect.poll(edgeOpacity).toBe('1');
        await fileTable.evaluate((element) => {
          element.scrollLeft = element.scrollWidth;
        });
        await expect.poll(() => fileTable.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
        await expect.poll(edgeOpacity).toBe('0');
      }

      await waitForPage(page, '/datenwerkstatt/civic-data/pull/3/files');
      const diff = page.locator('.diffText').first();
      await expect(diff).toBeVisible();
      expect(await diff.evaluate((element) => getComputedStyle(element).overflowX)).toBe('auto');
      expect(await diff.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
      await diff.evaluate((element) => {
        element.scrollLeft = 160;
      });
      await expect.poll(() => diff.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);

      await waitForPage(
        page,
        '/datenwerkstatt/civic-data/blob/main/src/main/java/ch/datenwerkstatt/civic/ParcelSummary.java',
      );
      const source = page.locator('pre.prettyprint');
      expect(await source.evaluate((element) => getComputedStyle(element).overflowX)).toBe('auto');
      expect(await source.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await waitForPage(page, '/datenwerkstatt/civic-data');
    await page.locator('.sidebar-toggle').click();
    await expect(page.locator('body')).toHaveClass(/sidebar-open/);
    await expect
      .poll(async () =>
        page.evaluate(() =>
          Math.round(document.querySelector('.main-sidebar')!.getBoundingClientRect().left),
        ),
      )
      .toBe(0);
  } finally {
    await context.close();
  }
});

test('renders the displayed theme surface in the real admin page', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  try {
    await prepareAdminPage(page);
    expect(await page.locator('#userDefinedCss').inputValue()).toBe(THEME_IMPORT);
    await expect(page.locator('input[type="submit"][value="Apply changes"]')).toHaveCSS(
      'background-color',
      'rgb(43, 92, 138)',
    );
    await expect(page.locator('label[for="userDefinedCss"]')).toContainText('User-defined CSS');
    expect(
      await page.evaluate(() => getComputedStyle(document.body).fontFamily),
    ).toContain('Inter Variable');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      'rgb(243, 245, 247)',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  } finally {
    await context.close();
  }
});

test('keeps annotations aligned, fields inside panels and actions clear of titles', async ({ page }) => {
  await prepareViewerPage(page);
  const repo = '/datenwerkstatt/civic-data';
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await waitForPage(page, repo + '/blame/main/README.md');
    await expect(page.locator('.blame-info').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const offsets = await page.evaluate(() => {
      const lines = document.querySelectorAll('.blame-sep');
      return [...document.querySelectorAll('.blame-info')].map((info, i) =>
        Math.abs(info.getBoundingClientRect().top - lines[i].getBoundingClientRect().top));
    });
    expect(Math.max(...offsets)).toBeLessThanOrEqual(1);
    if (width < 768) {
      expect(await page.locator('pre.blob').evaluate(el => {
        el.scrollLeft = 80;
        return el.scrollLeft;
      })).toBeGreaterThan(0);
    }
    for (const [path, fields] of [
      [repo + '/issues/milestones/new', '#title, #description'],
      ['/mira/sql-katas/settings/hooks/new', '#url, #ctype, #token'],
    ]) {
      await waitForPage(page, path);
      await expect(page.locator(fields)).toHaveCount(fields.split(',').length);
      for (const field of await page.locator(fields).all()) {
        expect(await field.evaluate(el => el.getBoundingClientRect().right <=
          Math.min(innerWidth, el.closest('fieldset')!.getBoundingClientRect().right))).toBe(true);
      }
    }
    if (width < 992) {
      expect(await page.locator('#test-hook').evaluate(el =>
        el.getBoundingClientRect().top - document.querySelector('#url')!.getBoundingClientRect().bottom)).toBe(8);
    }
    await waitForPage(page, repo + '/issues/1');
    if (width < 992) {
      expect(await page.locator('#show-title').evaluate(el =>
        el.getBoundingClientRect().top >= document.querySelector('#edit')!.getBoundingClientRect().bottom)).toBe(true);
    } else if (width >= 992) {
      await expect(page.locator('.col-md-3 hr').first()).toHaveCSS('margin-top', '16px');
    }
  }
});

test('aligns file metadata and keeps file actions inside the header', async ({ page }) => {
  await prepareViewerPage(page);
  await waitForPage(page, '/mira/sql-katas/blob/main/README.md');
  const header = page.locator('div.box-header:has(> a.commit-message)');
  await expect(header.locator('.username')).toHaveCSS('font-size', '13px');
  await expect(header.locator('.muted')).toHaveCSS('font-size', '13px');
  await expect(header.locator('.label')).toHaveCSS('font-size', '12px');
  await expect(header.locator('.commit-message')).toHaveCSS('font-size', '14px');
  await expect(header.locator('.btn').first()).toHaveCSS('height', '32px');

  for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    // Measure the header and avatar in the same layout frame. AdminLTE
    // animates the content margin when crossing the sidebar breakpoint.
    const inset = await header.evaluate(el => el.querySelector('.avatar-mini')!.getBoundingClientRect().x
      - el.getBoundingClientRect().x - el.clientLeft);
    expect(inset).toBe(12);
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => {}))));
    const bounds = await header.boundingBox();
    for (const item of await header.locator('.avatar-mini, .username, .muted, .label, .commit-message, .btn:visible').all()) {
      const box = (await item.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(bounds!.x);
      expect(box.x + box.width).toBeLessThanOrEqual(bounds!.x + bounds!.width);
      if (width === 1440) {
        expect(Math.abs(box.y + box.height / 2 - bounds!.y - bounds!.height / 2)).toBeLessThan(1);
      }
    }
  }
});
