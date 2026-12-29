import { expect, type BrowserContext, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

export const BASE_URL = (process.env.GITBUCKET_URL ?? 'http://localhost:8080').replace(/\/$/, '');
export const THEME_IMPORT = '@import url(/__theme/modern.css);';
export const DEMO = { username: 'mira', password: 'demo-user-password' };
export const ADMIN = { username: 'root', password: 'root' };

export const VIEWS = [
  { name: 'dashboard', path: '/' },
  { name: 'repo-code', path: '/datenwerkstatt/civic-data' },
  { name: 'issue-detail', path: '/datenwerkstatt/civic-data/issues/1' },
  { name: 'pr-diff', path: '/datenwerkstatt/civic-data/pull/3/files' },
] as const;

export const EXTRA_VIEWS = [
  { name: 'source-java', path: '/datenwerkstatt/civic-data/blob/main/src/main/java/ch/datenwerkstatt/civic/ParcelSummary.java' },
  { name: 'issue-list', path: '/datenwerkstatt/civic-data/issues' },
  { name: 'pr-conversation', path: '/datenwerkstatt/civic-data/pull/3' },
  { name: 'repo-settings', path: '/datenwerkstatt/civic-data/settings' },
] as const;

export const screenshotRoot = path.resolve(process.cwd(), 'docs', 'screenshots');

export function urlFor(pathName: string): string {
  return `${BASE_URL}${pathName.startsWith('/') ? pathName : `/${pathName}`}`;
}

export async function ensureDir(directory: string): Promise<void> {
  await mkdir(directory, { recursive: true });
}

export async function signIn(page: Page, username: string, password: string): Promise<void> {
  await page.goto(urlFor('/signin'), { waitUntil: 'load' });
  await page.locator('#userName').fill(username);
  await page.locator('#password').fill(password);
  await Promise.all([
    page.waitForURL((url) => url.pathname === '/'),
    page.locator('input[type="submit"][value="Sign in"]').click(),
  ]);
  await page.waitForLoadState('networkidle');
}

export async function setThemeCss(adminPage: Page, value: string): Promise<void> {
  const lab = await adminPage.request.get(urlFor('/__theme/lab.html'));
  expect(lab.status(), 'Legacy write tests require a disposable P2 lab. Use test:image for P3.').toBe(200);
  await adminPage.goto(urlFor('/admin/system'), { waitUntil: 'load' });
  await adminPage.locator('#userDefinedCss').fill(value);
  await Promise.all([
    adminPage.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/admin/system' &&
        response.request().method() === 'POST',
    ),
    adminPage.locator('input[type="submit"][value="Apply changes"]').click(),
  ]);
  await adminPage.waitForLoadState('load');
  await adminPage.waitForLoadState('networkidle');
  await expect(adminPage.locator('#userDefinedCss')).toHaveValue(value);
  await adminPage.reload({ waitUntil: 'load' });
  await expect(adminPage.locator('#userDefinedCss')).toHaveValue(value);
}

/**
 * Make the real theme active through GitBucket's native admin setting, then
 * start a clean viewer session. The admin page is the only supported toggle.
 */
export async function prepareViewerPage(page: Page): Promise<void> {
  const context = page.context();
  await signIn(page, ADMIN.username, ADMIN.password);
  await setThemeCss(page, THEME_IMPORT);
  await context.clearCookies();
  await signIn(page, DEMO.username, DEMO.password);
  expect(await themeImportPresent(page)).toBe(true);
}

export async function prepareAdminPage(page: Page): Promise<void> {
  await signIn(page, ADMIN.username, ADMIN.password);
  await setThemeCss(page, THEME_IMPORT);
}

export async function waitForPage(page: Page, pathName: string): Promise<void> {
  await page.goto(urlFor(pathName), { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

export async function captureView(
  page: Page,
  pathName: string,
  filePath: string,
): Promise<void> {
  await waitForPage(page, pathName);
  await page.screenshot({ path: filePath, animations: 'disabled' });
}

export async function bodyBackground(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

export async function themeImportPresent(page: Page): Promise<boolean> {
  return page.evaluate(
    (importText) =>
      Array.from(document.querySelectorAll('style')).some((element) =>
        (element.textContent ?? '').includes(importText),
      ),
    THEME_IMPORT,
  );
}

export async function grantClipboard(context: BrowserContext): Promise<void> {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
}
