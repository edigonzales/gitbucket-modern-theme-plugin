import { test, expect, type Page } from '@playwright/test';
import { login, model, repo } from './primer/support';

const theme = process.env.EXPECT_THEME ?? 'primer';
if (!['primer', 'modern'].includes(theme)) throw Error('Expected primer or modern');
const primer = theme === 'primer';
const css = '@import url(/assets/theme/theme.css);';
test.use({ locale: 'en-US', reducedMotion: 'reduce', actionTimeout: 15_000 });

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
  test(theme + ' direct links, form and viewer in ' + scheme, async ({ page }, info) => {
    const failures: string[] = [];
    page.on('response', r => {
      if (r.url().includes('/assets/theme/') && !r.ok()) failures.push(r.url());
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
    await expect(page.locator('.ili-detail h3')).toHaveText('Baum');
    expect(await original!.evaluate(el => el.isConnected)).toBe(true);
    expect(await view()).toBe(saved);
  }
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
