import { test, expect } from '@playwright/test';
import { login, lab, select, repo } from './support';

test.use({ actionTimeout: 15_000 });

for (const locale of ['de', 'en', 'fr', 'it']) {
  test.describe(locale, () => {
    test.use({ locale });
    test('localised viewer, compiler errors and admin validation', async ({ page }) => {
      test.setTimeout(150_000);
      const frame = await lab(page, 'baum');
      const host = frame.locator('interlis-viewer');
      await expect(host).toHaveAttribute('lang', locale);
      await expect(host.locator('.interlis-title').first()).toBeVisible();
      for (const variant of ['Light', 'Dark'] as const) {
        await select(page, variant);
        await page.setViewportSize({ width: 390, height: 920 });
        await expect
          .poll(() => host.evaluate((e) => e.querySelector('.ili-head')!.scrollWidth - e.clientWidth))
          .toBeLessThanOrEqual(0);
        await expect
          .poll(() => frame.evaluate(() => document.documentElement.scrollWidth - innerWidth))
          .toBe(0);
        await expect
          .poll(() =>
            host
              .locator('.ili-head a, .ili-tools button')
              .evaluateAll((els) =>
                els
                  .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1)
                  .map((e) => e.textContent),
              ),
          )
          .toEqual([]);
        await page.setViewportSize({ width: 1440, height: 941 });
        const node = host.locator('[data-label=Baum] .interlis-frame').first();
        await expect(node).toBeVisible();
        expect(
          await node.evaluate((e) => {
            const rect = e.getBoundingClientRect();
            return [...e.parentElement!.querySelectorAll('.interlis-member')].every((m) => {
              const b = m.getBoundingClientRect();
              return b.left >= rect.left && b.right <= rect.right && b.bottom <= rect.bottom;
            });
          }),
        ).toBe(true);
        await host.locator('[data-label=Baum] .interlis-title').first().click();
        await expect(host.locator('.ili-detail')).toContainText('Hoehe');
        await page.setViewportSize({ width: 390, height: 920 });
        await expect(host.locator('.ili-detail')).toBeVisible();
        await expect.poll(() => host.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
        await page.setViewportSize({ width: 1440, height: 941 });
        await host.locator('.ili-detail [data-action=jump]').press('Enter');
        await expect(host.locator('.ili-mark').first()).toContainText('CLASS Baum');
        const tokens = host.locator('#L5 :is(.ili-keyword,.ili-type,.ili-number)');
        await expect(tokens).toHaveText(['MANDATORY', 'TEXT', '80']);
        expect(
          new Set(await tokens.evaluateAll((els) => els.map((e) => getComputedStyle(e).color))).size,
        ).toBe(3);
        await expect(tokens.first()).toHaveCSS('font-weight', '400');
        await host.locator('#L12 a').press('Enter');
        await expect(host.locator('#L12')).toHaveClass(/ili-mark/);
        await host.locator('.ili-head [data-action=catalog]').press('Enter');
        await expect(host.locator('.ili-catalog')).toContainText('BaumKontrolle');
        await host.locator('.ili-head [data-action=diagram]').press('Enter');
        await expect(node).toBeVisible();
      }
      await frame.goto(repo + '/blob/main/model/parcels.ili#diagram');
      for (const variant of ['Light', 'Dark'] as const) {
        await select(page, variant);
        await expect(host.locator('.ili-diagnostics button').first()).toBeVisible();
      }
      await host.locator('.ili-diagnostics button').first().click();
      await expect(host.locator('.ili-mark').first()).toBeVisible();
      await frame.goto('/admin/interlis');
      await expect(frame.locator('interlis-admin')).toHaveCount(0);
      await page.context().clearCookies(); // discard the anonymous redirect target
      await login(page, true);
      const admin = await lab(page, 'admin');
      await expect(admin.locator('interlis-admin')).toHaveAttribute('lang', locale);
      const input = admin.locator('[name=parallel]');
      await input.fill('17');
      await admin.locator('interlis-admin .btn-primary').press('Enter');
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      for (const variant of ['Light', 'Dark', 'System', 'Original', 'Neutral'] as const) {
        await select(page, variant);
        await expect(input).toHaveValue('17');
        await expect(input).toHaveAttribute('aria-invalid', 'true');
      }
    });
  });
}

test('keyboard issue workflow, filters, modal and preview', async ({ page }) => {
  await login(page);
  const frame = await lab(page, 'issues');
  await select(page, 'Dark');
  const search = frame.locator('#search-filter-form input[name=q]');
  await search.fill('municipality');
  await search.press('Enter');
  await expect(frame.locator('body')).toContainText("We've found 1 issue");
  await frame
    .getByRole('link', { name: /Add a municipality totals/ })
    .first()
    .press('Enter');
  await expect(frame.locator('#issueContent')).toContainText('Acceptance criteria');
  await frame.locator('a[href$="/issues/new"]').first().press('Enter');
  const title = frame.locator('#issue-title');
  await title.fill('Unveröffentlichter Entwurf für die Gemeindeübersicht');
  await page.keyboard.press('Tab');
  const write = frame.getByRole('link', { name: 'Write', exact: true });
  await expect(write).toBeFocused();
  await expect(write).toBeInViewport();
  await expect(write).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Shift+Tab');
  await expect(title).toBeFocused();
  await expect(title).toHaveCSS('outline-style', 'solid');
  await frame
    .locator('textarea[name=content]')
    .fill('> Zitat\n\n- **Beispiel**\n\n```java\nint n = 42;\n```');
  await frame.getByText('Preview', { exact: true }).press('Enter');
  await expect(frame.locator('pre.prettyprint .kwd')).toHaveText('int');
  await select(page, 'Light');
  await frame.getByText('Write', { exact: true }).press('Enter');
  await expect(title).toHaveValue(/Gemeindeübersicht/);
  await frame.evaluate(() => history.back());
  await expect(frame.locator('#issueContent')).toBeVisible();
  const watch = frame.locator('.headbar button.dropdown-toggle').first();
  await watch.press('Space');
  await expect(frame.locator('.headbar .dropdown-menu').first()).toBeVisible();
  await watch.press('Escape');
  await expect(watch).toBeFocused();
  await frame.locator('a[rel=facebox]').first().press('Enter');
  await expect(frame.locator('#facebox .content')).toContainText('Where should we fork');
  await page.keyboard.press('Escape');
  await expect(frame.locator('#facebox .content')).toBeHidden();
});

test('two hundred percent type size and narrow reflow', async ({ page }) => {
  const frame = await lab(page, 'repo');
  await select(page, 'Dark');
  await frame.addStyleTag({ content: 'html:root {font-size:200%}' });
  await expect(frame.locator('body')).toHaveCSS('font-size', '28px');
  await expect.poll(() => frame.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.setViewportSize({ width: 320, height: 840 });
  for (const variant of ['Neutral', 'Original'] as const) {
    await select(page, variant);
    await expect(frame.locator('.sidebar-toggle')).toBeVisible();
    await expect(frame.locator('.file-icon').first()).toBeVisible();
  }
});

test('a long German title reflows with existing labels and survives a colour change', async ({ page }) => {
  const frame = await lab(page, 'issues');
  const title = frame.locator('a.issue-title').first();
  await expect(title).toBeVisible();
  await title.evaluate(
    (a) =>
      (a.textContent =
        'Grundstücksinformationssystem und Gemeindegrenzen in der überarbeiteten Liegenschaftsdokumentation '.repeat(
          3,
        )),
  );
  await page.setViewportSize({ width: 320, height: 850 });
  for (const variant of ['Light', 'Dark'] as const) {
    await select(page, variant);
    await expect
      .poll(() => frame.evaluate(() => document.documentElement.scrollWidth - innerWidth))
      .toBe(0);
    await expect(title).toBeVisible();
  }
});

test('header arrows and menus remain visible in Dark', async ({ page }) => {
  await login(page);
  const frame = await lab(page, 'repo');
  await select(page, 'Dark');
  expect(
    await frame
      .locator('#repository-url-copy .octicon-clippy')
      .evaluate((el) => getComputedStyle(el, '::before').maskImage),
  ).toContain('data:image/svg+xml');
  const menus = frame.locator('.main-header .dropdown-toggle:has(.caret)');
  await expect(menus).toHaveCount(2);
  for (const menu of await menus.all()) {
    await expect(menu.locator('.caret')).toHaveCSS('color', 'rgb(240, 246, 252)');
    await menu.press('Enter');
    await expect(frame.locator('.main-header .dropdown-menu:visible')).toBeVisible();
    await menu.press('Escape');
    await expect(menu).toBeFocused();
  }
});
