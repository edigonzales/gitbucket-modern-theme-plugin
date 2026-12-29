import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const baseUrl = process.env.GITBUCKET_URL ?? 'http://localhost:8080';
const adminUser = process.env.ADMIN_USER ?? 'root';
const adminPassword = process.env.ADMIN_PASSWORD ?? 'root';
const importValue = '@import url(/__theme/modern.css);';
const mode = process.argv[2];
if (mode !== 'on' && mode !== 'off') {
  console.error('Usage: node tests/toggle-theme.mjs on|off');
  process.exit(2);
}

// The image owns P3 CSS. Never submit the legacy admin form to it.
assert.equal((await fetch(new URL('/__theme/lab.html', baseUrl))).status, 200,
  'Set GITBUCKET_URL to a disposable P2 lab before running this helper.');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.goto(`${baseUrl}/signin`, { waitUntil: 'load' });
  await page.locator('#userName').fill(adminUser);
  await page.locator('#password').fill(adminPassword);
  await Promise.all([
    page.waitForURL((url) => url.origin === new URL(baseUrl).origin && url.pathname === '/'),
    page.locator('input[type="submit"][value="Sign in"]').click(),
  ]);
  await page.goto(`${baseUrl}/admin/system`, { waitUntil: 'load' });
  const value = mode === 'on' ? importValue : '';
  await page.locator('#userDefinedCss').fill(value);
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url() === `${baseUrl}/admin/system` &&
        response.request().method() === 'POST',
    ),
    page.locator('input[type="submit"][value="Apply changes"]').click(),
  ]);
  await page.waitForLoadState('load');
  assert.equal(await page.locator('#userDefinedCss').inputValue(), value);
  console.log(`Native GitBucket user-defined CSS ${mode === 'on' ? 'enabled' : 'cleared'} for the local preview.`);
} finally {
  await browser.close();
}
