import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

test('Markdown tables and offline guide match the theme', () => {
  execFileSync(process.execPath, ['scripts/design-system.mjs', '--check']);
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test('standalone guide at ' + width, async ({ browser }) => {
    const touch = width < 768;
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: touch, offline: true });
    const url = pathToFileURL('docs/design-system.html').href;
    const failures: string[] = [];
    page.on('request', r => { if (r.url() !== url) failures.push(r.url()); });
    page.on('pageerror', e => failures.push(e.message));
    page.on('console', m => { if (m.type() === 'error') failures.push(m.text()); });
    await page.goto(url);
    expect(await page.evaluate(async () => {
      const fonts = await Promise.all(['400 16px "Inter Variable"', 'italic 400 16px "Inter Variable"',
        '400 13px OpenMono','700 13px OpenMono'].map(f => document.fonts.load(f)));
      return fonts.every(list => list.length && list.every(f => f.status === 'loaded'));
    })).toBe(true);
    const checkWidth = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await checkWidth();
    await expect(page.locator('.layout')).toHaveCSS('padding-left', touch ? '16px' : width === 768 ? '20px' : '28px');
    await expect(page.locator('#filename')).toHaveCSS('font-size', touch ? '16px' : '14px');
    await expect(page.locator('#openDialog')).toHaveCSS('min-height', touch ? '44px' : '36px');
    await expect(page.locator('.spec code')).toHaveCSS('font-size', '13px');
    await expect(page.locator('#tokens tbody tr')).toHaveCount(115);
    await expect(page.locator('#compact')).toHaveCSS('min-height', touch ? '44px' : '32px');
    expect(await page.evaluate(() => [...document.links].every(a => document.getElementById(a.hash.slice(1))))).toBe(true);
    if (touch) await page.tap('#menuToggle');
    await page.click('nav a[href="#aktionen"]');
    await expect(page).toHaveURL(url+'#aktionen');
    await page.focus('#openDialog');
    await page.keyboard.press('Tab');
    await expect(page.locator('#pick')).toBeFocused();
    await expect(page.locator('#pick')).toHaveCSS('outline-width','3px');
    await expect(page.locator('#pick')).toHaveCSS('outline-color', 'rgb(11, 95, 255)');
    await page.keyboard.press('Enter');
    await expect(page.locator('#options')).toBeVisible();
    await checkWidth();
    await page.keyboard.press('Escape');
    await expect(page.locator('#options')).toBeHidden();
    await page.click('#pick');
    await page.click('#options button:nth-child(2)');
    await expect(page.locator('#pick')).toContainText('feature/export');
    await page.click('#openDialog');
    await expect(page.locator('#branch')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#openDialog')).toBeFocused();
    await page.click('#delete');
    await expect(page.locator('dialog button[value=cancel]')).toBeFocused();
    await page.click('dialog button[value=cancel]');
    await expect(page.locator('dialog')).toBeHidden();
    await page.click('#example button[type=submit]');
    await expect(page.locator('#fileError')).toBeVisible();
    await expect(page.locator('#filename')).toHaveCSS('outline-offset','-1px');
    await expect(page.locator('#filename')).toHaveCSS('outline-color', 'rgb(43, 92, 138)');
    await page.keyboard.press('Tab');
    await expect(page.locator('#area')).toBeFocused();
    await expect(page.locator('#area')).toHaveCSS('outline-color', 'rgb(43, 92, 138)');
    await page.fill('#filename','report.csv');
    await page.click('#example button[type=submit]');
    await expect(page.locator('#saved')).toBeVisible();
    await page.click('#repo a[href="#changes"]');
    await expect(page.locator('#changes')).toBeVisible();
    await page.fill('#search','blame-width');
    await expect(page.locator('#tokens tbody tr:visible')).toHaveCount(1);
    await page.click('#farben summary');
    await expect(page.locator('#farben tbody tr')).toHaveCount(15);
    await checkWidth();
    expect(failures).toEqual([]);
    await page.close();
  });
}
