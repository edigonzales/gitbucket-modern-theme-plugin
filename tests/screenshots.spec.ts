import { expect, test } from '@playwright/test';
import path from 'node:path';
import {
  ADMIN,
  DEMO,
  EXTRA_VIEWS,
  THEME_IMPORT,
  VIEWS,
  bodyBackground,
  captureView,
  ensureDir,
  screenshotRoot,
  setThemeCss,
  signIn,
  themeImportPresent,
  waitForPage,
} from './support';

const beforeDir = path.join(screenshotRoot, 'before');
const afterDir = path.join(screenshotRoot, 'after');

test('captures standard-theme baseline and themed screenshots at 1440, 1024 and 390 px', async ({
  browser,
}) => {
  await ensureDir(beforeDir);
  await ensureDir(afterDir);

  const adminContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const viewerContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const adminPage = await adminContext.newPage();
  const viewerPage = await viewerContext.newPage();

  try {
    await signIn(adminPage, ADMIN.username, ADMIN.password);
    await setThemeCss(adminPage, '');
    await signIn(viewerPage, DEMO.username, DEMO.password);

    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
    ] as const) {
      await viewerPage.setViewportSize({ width, height });
      for (const view of VIEWS) {
        const file = path.join(beforeDir, `${view.name}-${width}x${height}.png`);
        await captureView(viewerPage, view.path, file);
        expect(await bodyBackground(viewerPage)).toBe('rgb(255, 255, 255)');
        expect(await themeImportPresent(viewerPage)).toBe(false);
      }
    }

    await setThemeCss(adminPage, THEME_IMPORT);

    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
    ] as const) {
      await viewerPage.setViewportSize({ width, height });
      for (const view of VIEWS) {
        const file = path.join(afterDir, `${view.name}-${width}x${height}.png`);
        await captureView(viewerPage, view.path, file);
        expect(await bodyBackground(viewerPage)).toBe('rgb(243, 245, 247)');
        expect(await themeImportPresent(viewerPage)).toBe(true);
        await expect(viewerPage.locator('body')).toBeVisible();
      }
    }
  } finally {
    try {
      await setThemeCss(adminPage, THEME_IMPORT);
    } catch {
      // Keep the primary assertion error; the next run or manual admin toggle restores the theme.
    }
    await adminContext.close();
    await viewerContext.close();
  }
});

test('captures additional real views, login, admin, dropdown, dialog and mobile menu', async ({
  browser,
}) => {
  await ensureDir(afterDir);

  const adminContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const viewerContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const anonymousContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const adminPage = await adminContext.newPage();
  const viewerPage = await viewerContext.newPage();
  const anonymousPage = await anonymousContext.newPage();

  try {
    await signIn(adminPage, ADMIN.username, ADMIN.password);
    await setThemeCss(adminPage, THEME_IMPORT);

    await waitForPage(anonymousPage, '/signin');
    await anonymousPage.screenshot({
      path: path.join(afterDir, 'login-1440x900.png'),
      animations: 'disabled',
    });

    await signIn(viewerPage, DEMO.username, DEMO.password);

    for (const view of EXTRA_VIEWS) {
      await captureView(
        viewerPage,
        view.path,
        path.join(afterDir, `${view.name}-1440x900.png`),
      );
    }

    await waitForPage(adminPage, '/admin/system');
    await adminPage.screenshot({
      path: path.join(afterDir, 'admin-system-1440x900.png'),
      animations: 'disabled',
    });

    await waitForPage(viewerPage, '/datenwerkstatt/civic-data');
    const watchButton = viewerPage
      .locator('.headbar .head .btn-group > button.dropdown-toggle')
      .first();
    await watchButton.click();
    await expect(viewerPage.locator('.headbar .head .dropdown-menu').first()).toBeVisible();
    await viewerPage.screenshot({
      path: path.join(afterDir, 'dropdown-watch-1440x900.png'),
      animations: 'disabled',
    });
    await viewerPage.keyboard.press('Escape');
    await viewerPage.locator('body').click({ position: { x: 600, y: 800 } });
    await expect(viewerPage.locator('.headbar .head .dropdown-menu').first()).toBeHidden();

    await viewerPage.locator('a[rel="facebox"]').first().click();
    await expect(viewerPage.locator('#facebox .content')).toBeVisible();
    await expect(viewerPage.locator('#facebox .content')).toContainText(
      'Where should we fork this repository?',
    );
    await viewerPage.screenshot({
      path: path.join(afterDir, 'dialog-fork-1440x900.png'),
      animations: 'disabled',
    });
    await viewerPage.locator('#facebox .close').click();
    await expect(viewerPage.locator('#facebox .content')).toBeHidden();
  } finally {
    try {
      await setThemeCss(adminPage, THEME_IMPORT);
    } catch {
      // Keep the primary assertion error.
    }
    await adminContext.close();
    await viewerContext.close();
    await anonymousContext.close();
  }

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const mobilePage = await mobileContext.newPage();
  try {
    await signIn(mobilePage, DEMO.username, DEMO.password);
    await waitForPage(mobilePage, '/datenwerkstatt/civic-data');
    await mobilePage.locator('.sidebar-toggle').click();
    await expect(mobilePage.locator('body')).toHaveClass(/sidebar-open/);
    await expect
      .poll(async () =>
        mobilePage.evaluate(() => {
          return Math.round(
            document.querySelector('.main-sidebar')!.getBoundingClientRect().left,
          );
        }),
      )
      .toBe(0);
    await mobilePage.screenshot({
      path: path.join(afterDir, 'mobile-menu-390x844.png'),
      animations: 'disabled',
    });
  } finally {
    await mobileContext.close();
  }
});

test('captures themed responsive screenshots at 1024 and 390 px', async ({ browser }) => {
  await ensureDir(afterDir);
  const adminContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const viewerContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const adminPage = await adminContext.newPage();
  const viewerPage = await viewerContext.newPage();

  try {
    await signIn(adminPage, ADMIN.username, ADMIN.password);
    await setThemeCss(adminPage, THEME_IMPORT);
    await signIn(viewerPage, DEMO.username, DEMO.password);

    for (const [width, height] of [
      [1024, 768],
      [390, 844],
    ] as const) {
      await viewerPage.setViewportSize({ width, height });
      for (const view of VIEWS) {
        await captureView(
          viewerPage,
          view.path,
          path.join(afterDir, `${view.name}-${width}x${height}.png`),
        );
      }
    }
  } finally {
    try {
      await setThemeCss(adminPage, THEME_IMPORT);
    } catch {
      // Keep the primary assertion error.
    }
    await adminContext.close();
    await viewerContext.close();
  }
});
