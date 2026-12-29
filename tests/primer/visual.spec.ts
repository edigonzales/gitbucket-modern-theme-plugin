import { expect, test } from '@playwright/test';
import { lab, select, variants, login, repo, model } from './support';

test.use({ locale: 'en-US', timezoneId: 'Europe/Zurich', deviceScaleFactor: 1, reducedMotion: 'reduce' });

test('pixel-identical file list and navigation after repeated live switching', async ({ page }) => {
  await login(page);
  const f = await lab(page, 'repo');
  const shots = new Map<string, Buffer>();
  for (const variant of [...variants, ...variants]) {
    await select(page, variant);
    await page.mouse.move(1, 1);
    const table = f.locator('table:has(td.file-icon)');
    const shot = await table.screenshot({ animations: 'disabled' });
    if (shots.has(variant)) expect(shot.equals(shots.get(variant)!)).toBe(true);
    else shots.set(variant, shot);
    await expect(f.locator('.sidebar-menu a').first()).toBeVisible();
  }
  expect(shots.get('Light')!.equals(shots.get('Dark')!)).toBe(false);
});

test('stock profile matches lab Original and roles stay local', async ({ browser, page }) => {
  const target = new URL(process.env.GITBUCKET_ORIGINAL_URL ?? 'http://localhost:8081');
  expect(['localhost', '127.0.0.1']).toContain(target.hostname);
  const reference = await browser.newPage();
  try {
    await reference.goto(new URL(repo, target).href);
    const f = await lab(page, 'repo');
    await select(page, 'Original');
    const sample = () =>
      ['body', '.main-header', '.sidebar-menu a', '.file-icon'].map((q) => {
        const e = document.querySelector<HTMLElement>(q)!;
        const s = getComputedStyle(e);
        return [s.color, s.backgroundColor, s.font, e.offsetHeight];
      });
    expect(await f.evaluate(sample)).toEqual(await reference.evaluate(sample));
    expect(await reference.locator('link[href*="__theme"]').count()).toBe(0);
  } finally {
    await reference.close();
  }
});

test('central screens and switching with real navigation', async ({ page }) => {
  await login(page);
  test.setTimeout(180_000);
  const frame = await lab(page, 'repo');
  for (const variant of ['Light', 'Dark'] as const) {
    await select(page, variant);
    for (const [path, sel] of [
      [repo, '.file-icon'],
      [repo + '/issues', '.issue-title'],
      [repo + '/issues/1', '#issueContent'],
      [repo + '/issues/new', '#issue-title'],
      [repo + '/pull/3/files', 'table.diff'],
      [model + '#diagram', '.interlis-title'],
    ]) {
      await frame.goto(path);
      await expect(frame.locator(sel).first()).toBeVisible({ timeout: 30_000 });
      await expect(frame.locator('.content-wrapper')).toHaveCSS(
        'background-color',
        variant === 'Dark' ? 'rgb(13, 17, 23)' : 'rgb(255, 255, 255)',
      );
      await expect(frame.locator('html')).toHaveAttribute('data-color-mode', variant.toLowerCase());
      await expect
        .poll(() =>
          frame.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--gbm-text')),
        )
        .toBe('');
    }
  }
});

test('switching during the first UML font measurement still completes layout', async ({ page }) => {
  // Let the frame finish loading before the first diagram arrives.
  // Otherwise a held font can itself delay the frame's load event.
  let analyse!: () => void;
  const ready = new Promise<void>((resolve) => {
    analyse = resolve;
  });
  await page.route('**/interlis/diagram?*', async (route) => {
    await ready;
    await route.continue();
  });
  let release!: () => void;
  const resume = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/fonts/OpenMono-Regular.ttf', async (route) => {
    await resume;
    await route.continue();
  });
  const loading = page.waitForRequest('**/fonts/OpenMono-Regular.ttf', { timeout: 15_000 });
  try {
    const frame = await lab(page, 'baum');
    analyse();
    await loading;
    await expect(frame.locator('.ili-status')).toContainText('Compiled');
    await page.selectOption('#theme', 'Primer');
    await expect(frame.locator('html')).toHaveCSS('--bgColor-default', '#ffffff');
  } finally {
    analyse();
    release();
  }
  const frame = await select(page, 'Dark');
  await expect(frame.locator('.interlis-title').first()).toBeVisible();
});
