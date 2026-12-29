import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const baseUrl = process.env.GITBUCKET_URL ?? 'http://localhost:8080';
const demoUser = process.env.DEMO_USER ?? 'mira';
const demoPassword = process.env.DEMO_PASSWORD ?? 'demo-user-password';
const adminUser = process.env.ADMIN_USER ?? 'root';
const adminPassword = process.env.ADMIN_PASSWORD ?? 'root';
const themeCss = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/theme/modern.css',
);
const importValue = '@import url(/__theme/modern.css);';

const originalCss = await readFile(themeCss, 'utf8');
const match = originalCss.match(/--gbm-bg:\s*(#[0-9a-fA-F]{6});/);
assert.ok(match, 'modern.css must define the --gbm-bg token for the P0 check');
const originalBg = match[1].toLowerCase();
const probeBg = '#dbeafe';

// The image owns P3 CSS. Never submit the legacy admin form to it.
assert.equal((await fetch(new URL('/__theme/lab.html', baseUrl))).status, 200,
  'Set GITBUCKET_URL to a disposable P2 lab before running this helper.');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const adminPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let cleanedUp = false;

async function cssResponse() {
  const response = await page.request.get(`${baseUrl}/__theme/modern.css`);
  assert.equal(response.status(), 200);
  return response;
}

async function bodyBackground() {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

async function setNativeThemeCss(value) {
  await adminPage.goto(`${baseUrl}/admin/system`, { waitUntil: 'load' });
  await adminPage.locator('#userDefinedCss').fill(value);
  await Promise.all([
    adminPage.waitForResponse(
      (response) =>
        response.url() === `${baseUrl}/admin/system` &&
        response.request().method() === 'POST',
    ),
    adminPage.locator('input[type="submit"][value="Apply changes"]').click(),
  ]);
  await adminPage.waitForLoadState('load');
  assert.equal(await adminPage.locator('#userDefinedCss').inputValue(), value);
  await adminPage.reload({ waitUntil: 'load' });
  assert.equal(await adminPage.locator('#userDefinedCss').inputValue(), value);
}

function hexToRgb(hex) {
  const value = hex.slice(1);
  return `rgb(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)})`;
}

async function signIn(targetPage, login, password) {
  await targetPage.goto(`${baseUrl}/signin`, { waitUntil: 'load' });
  await targetPage.locator('#userName').fill(login);
  await targetPage.locator('#password').fill(password);
  await Promise.all([
    targetPage.waitForURL((url) => url.origin === new URL(baseUrl).origin && url.pathname === '/'),
    targetPage.locator('input[type="submit"][value="Sign in"]').click(),
  ]);
  await targetPage.waitForLoadState('networkidle');
}

try {
  await signIn(page, demoUser, demoPassword);
  await signIn(adminPage, adminUser, adminPassword);
  assert.ok(
    await page.getByText('Recently updated repositories', { exact: true }).isVisible(),
    'login succeeds',
  );

  const styleText = await page.locator('style').allTextContents();
  assert.ok(
    styleText.some((text) => text.includes(importValue)),
    'GitBucket embeds the unquoted CSS import without invalid HTML escaping',
  );

  const response = await cssResponse();
  assert.match(response.headers()['content-type'] ?? '', /^text\/css/);
  assert.match(response.headers()['cache-control'] ?? '', /no-store/);
  assert.equal(await bodyBackground(), hexToRgb(originalBg), 'live theme initial background');

  await writeFile(themeCss, originalCss.replace(match[0], `--gbm-bg: ${probeBg};`), 'utf8');
  await page.reload({ waitUntil: 'load' });
  assert.equal(
    await bodyBackground(),
    hexToRgb(probeBg),
    'CSS edit is visible after a browser refresh without rebuilding or restarting',
  );
  console.log(`PASS live CSS token changed after refresh: ${originalBg} -> ${probeBg}`);

  await writeFile(themeCss, originalCss, 'utf8');
  await page.reload({ waitUntil: 'load' });
  assert.equal(await bodyBackground(), hexToRgb(originalBg), 'original token restored after refresh');
  console.log('PASS original CSS token restored after refresh');

  await setNativeThemeCss('');
  await page.reload({ waitUntil: 'load' });
  const withoutTheme = await bodyBackground();
  assert.notEqual(withoutTheme, hexToRgb(originalBg), 'disabling the native CSS import restores standard theme');
  assert.ok(
    !(await page.locator('style').allTextContents()).some((text) => text.includes(importValue)),
    'native admin toggle removes the rendered import',
  );
  console.log(`PASS native admin toggle removes the theme (standard background ${withoutTheme})`);

  await setNativeThemeCss(importValue);
  await page.reload({ waitUntil: 'load' });
  await page.goto(`${baseUrl}/datenwerkstatt/civic-data`, { waitUntil: 'load' });
  assert.equal(await bodyBackground(), hexToRgb(originalBg), 'native admin toggle restores the theme');
  console.log('PASS native admin toggle re-enables the theme');
  cleanedUp = true;
} finally {
  try {
    await writeFile(themeCss, originalCss, 'utf8');
  } catch {
    // Keep the original error.
  }
  if (!cleanedUp) {
    try {
      if (!adminPage.isClosed()) {
        await setNativeThemeCss(importValue);
      }
    } catch {
      // Keep the original error; docs/README explain how to restore the import.
    }
  }
  await browser.close();
}
