import { test, expect } from '@playwright/test';
import { login, lab, select, repo } from './support';

const cycle = ['Neutral', 'Light', 'Original', 'Dark', 'Neutral'] as const;
test('switches twice without losing a draft or affecting a second session', async ({ page, browser }) => {
  await login(page);
  const frame = await lab(page, 'new');
  const other = await browser.newPage();
  try {
    await other.goto('/__theme/lab.html#repo');
    const title = frame.locator('#issue-title');
    await title.fill('Ungespeicherter Entwurf');
    await frame.locator('textarea:visible').fill('**Review**');
    const url = frame.url();
    const baseline = await frame.evaluate(() => [
      document.styleSheets.length,
      getComputedStyle(document.body).font,
    ]);
    const posts: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST') posts.push(r.url());
    });
    for (const variant of [...cycle, ...cycle]) {
      await select(page, variant);
      await expect(title).toHaveValue('Ungespeicherter Entwurf');
      await expect(frame.locator('textarea:visible')).toHaveValue('**Review**');
      expect(frame.url()).toBe(url);
    }
    expect(posts).toEqual([]);
    expect(
      await frame.evaluate(() => [document.styleSheets.length, getComputedStyle(document.body).font]),
    ).toEqual(baseline);
    expect(await frame.locator('html').getAttribute('data-color-mode')).toBeNull();
    await select(page, 'Dark');
    await frame.goto(repo + '/issues?state=open#top');
    await expect(frame.locator('html')).toHaveAttribute('data-color-mode', 'dark');
    await expect(frame.locator('body')).toHaveCSS('background-color', 'rgb(13, 17, 23)');
    await other.reload();
    await expect(other.locator('#theme')).toHaveValue('Neutral');
    await page.click('#reset');
    await expect(frame.locator('body')).toHaveCSS('font-family', /Inter Variable/);
  } finally {
    await other.close();
  }
});

test('preserves the active model, viewport, search and tab without new analysis', async ({ page }) => {
  await login(page);
  const frame = await lab(page, 'baum');
  await frame.waitForSelector('.interlis-title');
  await frame.click('[data-action=tree]');
  const search = frame.locator('.ili-tree input');
  await search.fill('Baum');
  await frame.locator('.ili-tree').getByRole('button', { name: 'Baum', exact: true }).click();
  await expect(frame.locator('.ili-detail h3')).toHaveText('Baum');
  const graph = frame.locator('svg.sprotty-graph');
  const view = () => graph.evaluate((e) => e.querySelector('g')!.getAttribute('transform'));
  const initial = await view();
  await frame.click('[data-action=in]');
  await expect.poll(view).not.toBe(initial);
  const zoomed = await view();
  const box = (await graph.boundingBox())!;
  await page.mouse.move(box.x + 25, box.y + 65);
  await page.mouse.down();
  await page.mouse.move(box.x + 63, box.y + 75, { steps: 6 });
  await page.mouse.up();
  await expect.poll(view).not.toBe(zoomed);
  const before = await view();
  expect(before).toBeTruthy();
  await frame.evaluate(() => scrollTo(0, 60));
  expect(await frame.evaluate(() => scrollY)).toBe(60);
  const api: string[] = [];
  page.on('worker', (worker) => api.push(worker.url()));
  page.on('request', (r) => {
    if (r.url().includes('/interlis/diagram')) api.push(r.url());
  });
  for (const variant of cycle) {
    await select(page, variant);
    await expect(search).toHaveValue('Baum');
    await expect(frame.locator('.ili-detail h3')).toHaveText('Baum');
    await frame.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a instanceof CSSTransition)
          .map((a) => a.finished.catch(() => {})),
      ),
    );
    await expect.poll(view).toBe(before);
    expect(await frame.evaluate(() => scrollY)).toBe(60);
  }
  expect(api).toEqual([]);
  for (const tab of ['catalog', 'source']) {
    await frame.click('.ili-head [data-action=' + tab + ']');
    const pane = frame.locator(tab === 'catalog' ? '.ili-catalog' : '.ili-source pre');
    await expect(pane).toBeVisible();
    const treeItem = frame.locator('.ili-tree').getByRole('button', { name: 'Baum', exact: true });
    if (tab === 'catalog') await treeItem.click();
    else await frame.locator('#L12 a').click();
    for (const variant of cycle) {
      await select(page, variant);
      await expect(pane).toBeVisible();
      await expect(frame.locator('.ili-head li.active a')).toHaveAttribute('data-action', tab);
      if (tab === 'catalog') {
        await expect(search).toHaveValue('Baum');
        await expect(treeItem).toHaveAttribute('aria-pressed', 'true');
        await expect(pane.locator('section[data-name$=".Baum"] h2')).toBeInViewport();
      } else {
        await expect(pane.locator('#L12')).toHaveClass(/ili-mark/);
        await expect(pane.locator('#L12')).toBeInViewport();
      }
    }
  }
});

test('manual and system modes survive reloads and live changes on the same SVG', async ({ page }) => {
  await lab(page, 'baum');
  for (const mode of ['Light', 'Dark', 'System'] as const) {
    await page.emulateMedia({ colorScheme: 'light' });
    await select(page, mode);
    await page.reload();
    const frame = page.frames()[1];
    await expect(page.locator('#mode')).toHaveValue(mode === 'System' ? 'auto' : mode.toLowerCase());
    const svg = frame.locator('svg.sprotty-graph');
    await expect(frame.locator('.interlis-title').first()).toBeVisible();
    const original = await svg.elementHandle();
    for (const scheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      const dark = mode === 'Dark' || (mode === 'System' && scheme === 'dark');
      await expect(svg).toHaveCSS('background-color', dark ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)');
      await expect(frame.locator('html')).toHaveCSS('color-scheme', dark ? 'dark' : 'light');
      expect(await original!.evaluate((e) => e.isConnected)).toBe(true);
    }
  }
});

test('fails visibly with native styles intact on missing assets or custom user CSS', async ({ page }) => {
  await page.route('**/primer/theme.css', (route) => route.abort());
  const frame = await lab(page, 'repo');
  await page.selectOption('#theme', 'Primer');
  await expect(page.locator('output')).toContainText('failed');
  await expect(frame.locator('body')).toHaveCSS('font-family', /Inter Variable/);
  await page.unroute('**/primer/theme.css');
  await page.route('**/user.css', (route) =>
    route.fulfill({
      contentType: 'text/css',
      body: '@import url(/__theme/modern.css); body { --keep-me: yes; }',
    }),
  );
  await page.reload();
  await expect(page.locator('output')).toContainText('retained');
  expect(
    await page
      .frames()[1]
      .locator('body')
      .evaluate((e) => getComputedStyle(e).getPropertyValue('--keep-me')),
  ).toBe('yes');
});

test('keyboard, corrupt preferences, blocked storage and untrusted URLs', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gitbucket.preview', '{bad'));
  await page.goto('/__theme/lab.html?url=https://example.invalid/');
  expect(new URL(page.frames()[1].url()).pathname).toBe('/');
  await expect(page.locator('#theme')).toHaveValue('Neutral');
  await page.keyboard.press('Tab');
  await expect(page.locator('#theme')).toBeFocused();
  await page.keyboard.press('p');
  await page.keyboard.press('Tab');
  await expect(page.locator('#mode')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#theme')).toBeFocused();
  await page.locator('#toggle').press('Space');
  await expect(page.locator('#theme')).toBeHidden();
  await page.locator('#toggle').press('Enter');
  await page.evaluate(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked');
      },
    }),
  );
  await select(page, 'Dark');
  await page.click('#reset');
  await expect(page.locator('#theme')).toHaveValue('Neutral');
});

for (const file of ['components/controls.css', 'vendor/primer/icons.css']) {
  test('retains the native page if unavailable ' + file, async ({ page }) => {
    await page.route('**/' + file, (route) => route.abort());
    const frame = await lab(page, 'repo');
    await page.selectOption('#theme', 'Primer');
    await expect(page.locator('output')).toContainText('failed');
    await expect(frame.locator('body')).toHaveCSS('font-family', /Inter Variable/);
    await expect(frame.locator('link[href="/__theme/primer/theme.css"]')).toHaveCount(0);
  });
}

test('offers direct access when the lab script is unavailable', async ({ page }) => {
  await page.route('**/lab.js', (route) => route.abort());
  await page.goto('/__theme/lab.html#repo');
  await expect(page.locator('#theme')).toBeHidden();
  await expect(page.locator('#startup a')).toBeVisible();
  await page.locator('#startup a').click();
  await expect(page.locator('.main-header')).toBeVisible();
});

test('refits the model when opening the GitBucket sidebar', async ({ page }) => {
  const frame = await lab(page, 'baum');
  await select(page, 'Dark');
  const graph = frame.locator('svg.sprotty-graph');
  await expect(frame.locator('.interlis-title').first()).toBeVisible();
  const sidebar = frame.locator('.sidebar-toggle');
  await sidebar.click();
  await expect(frame.locator('body')).toHaveClass(/sidebar-collapse/);
  await frame.click('[data-action=tree]');
  await frame.locator('.ili-tree').getByRole('button', { name: 'Baum', exact: true }).click();
  await frame.click('[data-action=fit]');
  const width = await graph.evaluate((el) => el.clientWidth);
  await sidebar.click();
  await expect.poll(() => graph.evaluate((el) => el.clientWidth)).toBeLessThan(width - 100);
  await expect
    .poll(() =>
      graph.evaluate((el) => {
        const view = el.getBoundingClientRect();
        const drawing = el.querySelector('g')!.getBoundingClientRect();
        return drawing.left >= view.left && drawing.right <= view.right;
      }),
    )
    .toBe(true);
});
