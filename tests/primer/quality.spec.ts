import { expect, test, type Frame } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { login, lab, select, repo, model, variants } from './support';

test.use({ locale: 'en-US', timezoneId: 'Europe/Zurich', deviceScaleFactor: 1, reducedMotion: 'reduce' });
const core = [
  [repo, '.file-icon'],
  [repo + '/issues', 'a.issue-title'],
  [repo + '/issues/1', '#issueContent'],
  [repo + '/issues/new', '#issue-title'],
  [repo + '/pull/3/files', 'table.diff td.insert'],
];

async function fits(frame: Frame) {
  return frame.evaluate(() => document.documentElement.scrollWidth - innerWidth);
}

test('real core screens across widths, no lost resources or console errors', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  page.on('request', (r) => {
    if (
      /^https?:/.test(r.url()) &&
      new URL(r.url()).origin !== new URL(page.url()).origin &&
      page.url() !== 'about:blank'
    )
      errors.push(r.url());
  });
  await login(page);
  const frame = await lab(page, 'repo');
  for (const [path, sel] of core) {
    await frame.goto(path);
    await expect(frame.locator(sel).first()).toBeVisible();
    for (const variant of ['Light', 'Dark'] as const) {
      await select(page, variant);
      for (const [width, height] of [
        [1440, 900],
        [1280, 800],
        [1024, 768],
        [768, 900],
        [390, 844],
        [320, 800],
        [2048, 1152],
      ]) {
        await page.setViewportSize({ width, height: height + 41 });
        const bar = await page.locator('header').evaluate((e) => e.offsetHeight);
        if (bar !== 41) await page.setViewportSize({ width, height: height + bar });
        expect(await frame.evaluate(() => [innerWidth, innerHeight])).toEqual([width, height]);
        await expect.soft
          .poll(() => fits(frame), { message: path + ' ' + variant + ' ' + width, timeout: 1500 })
          .toBe(0);
        await expect(frame.locator(sel).first()).toBeVisible();
        if (width < 768) await expect(frame.locator('.sidebar-toggle')).toBeVisible();
        if (width === 2048)
          expect(
            await frame
              .locator('.content')
              .first()
              .evaluate((e) => e.clientWidth),
          ).toBeLessThanOrEqual(1344);
        if (width === 390 && path.endsWith('files')) {
          expect(
            await frame
              .locator('.diffText')
              .first()
              .evaluate((e) => e.scrollWidth > e.clientWidth),
          ).toBe(true);
        }
      }
    }
  }
  expect(errors).toEqual([]);
});

test('axe WCAG comparison with Original on the same page', async ({ page }) => {
  test.setTimeout(420_000);
  const report = [];
  await login(page);
  const frame = await lab(page, 'repo');
  for (const [path, sel] of [
    ...core,
    [model + '#diagram', '.interlis-title'],
    [model + '#catalog', '.ili-catalog table'],
    [model + '#source', '.ili-keyword'],
    ['/admin/interlis', 'interlis-admin form'],
  ]) {
    if (path.startsWith('/admin')) {
      await page.context().clearCookies();
      await login(page, true);
      await lab(page, 'admin');
    }
    const f = page.frames()[1];
    if (f === frame) await f.goto(path);
    await expect(f.locator(sel).first()).toBeVisible();
    await f.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    for (const variant of ['Original', 'Light', 'Dark'] as const) {
      await select(page, variant);
      const violations = await f.evaluate(async () => {
        const result = await (window as any).axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
        });
        return result.violations.flatMap((v: any) =>
          v.nodes.map((n: any) => ({
            rule: v.id,
            impact: n.impact,
            target: n.target.join(' '),
            reason: n.failureSummary,
          })),
        );
      });
      report.push({ path, variant, violations });
      mkdirSync('primer-report', { recursive: true });
      writeFileSync('primer-report/axe.json', JSON.stringify(report, null, 2));
      if (variant !== 'Original') {
        const stock = report.find((r) => r.path === path && r.variant === 'Original')!.violations;
        const added = violations.filter(
          (v: any) =>
            ['critical', 'serious'].includes(v.impact) &&
            !stock.some((b: any) => b.rule === v.rule && b.target === v.target),
        );
        expect.soft(added, path + ' ' + variant).toEqual([]);
      }
    }
  }
});
