import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { login, lab, select, variants } from './support';

const github = 'https://github.com/primer/react';
const plugin = 'https://primer.style/product/';
const viewer = 'Baum.ili · GitBucket-Viewer. Primer als Referenz für die Bedienung.';
const views = [
  [
    'repo',
    'Repository Overview',
    'https://github.com/edigonzales/interlis-compiler',
    'civic-data · main',
    '.file-icon',
  ],
  ['issues', 'Issue List', github + '/issues', 'Offene Issues', 'a.issue-title'],
  ['issue', 'Issue Detail', github + '/issues/9422', 'Issue #1 · Diskussion', '#issueContent'],
  [
    'new',
    'New Issue',
    plugin + 'components/text-input/',
    'Leerer Entwurf · Formularreferenz von Primer',
    '#issue-title',
  ],
  [
    'diff',
    'Pull Request Diff',
    github + '/pull/9513/files',
    'Pull Request #3 · Unified',
    'table.diff td.insert',
  ],
  ['baum', 'UML Diagram', plugin, viewer, '.interlis-title'],
  ['catalog', 'Object Catalogue', plugin, viewer, '.ili-catalog table'],
  ['source', 'Source', github, viewer, '#L5 .ili-keyword'],
  [
    'admin',
    'INTERLIS Administration',
    plugin + 'components/text-input/',
    'Lokale Administration · unveränderte Einstellungen',
    'interlis-admin form',
  ],
];
const dir = 'primer-report';
test.use({ locale: 'en-US', timezoneId: 'Europe/Zurich', deviceScaleFactor: 1, reducedMotion: 'reduce' });

test('local comparison of nine live views', async ({ page }) => {
  test.setTimeout(300_000);
  mkdirSync(dir, { recursive: true });
  await login(page);
  let revision;
  const metrics = [];
  for (const [key, , , , selector] of views) {
    if (key === 'admin') {
      await page.context().clearCookies();
      await login(page, true);
    }
    const frame = await lab(page, key);
    const bar = await page.locator('header').evaluate((e) => e.offsetHeight);
    await page.setViewportSize({ width: 1440, height: 900 + bar });
    await expect(frame.locator(selector).first()).toBeVisible();
    if (key === 'admin') await expect(frame.locator('interlis-admin textarea')).toHaveValue('');
    if (['baum', 'catalog', 'source'].includes(key)) {
      const sha = await frame.locator('interlis-viewer').getAttribute('data-rev');
      expect(sha).toMatch(/^[a-f0-9]{40}$/);
      revision ??= sha;
      expect(sha).toBe(revision);
    }
    if (key === 'baum' || key === 'catalog') {
      const tree = frame.locator('.ili-tree');
      if (await tree.isHidden()) await frame.click('[data-action=tree]');
      await tree.getByRole('button', { name: 'Baum', exact: true }).click();
      if (key === 'baum') await expect(frame.locator('.ili-detail h3')).toHaveText('Baum');
    }
    const transform = () => frame.locator('svg.sprotty-graph > g').first().getAttribute('transform');
    const zoom = key === 'baum' ? await transform() : null;
    for (const variant of variants) {
      await select(page, variant);
      await page.mouse.move(1, 1);
      if (key === 'baum') {
        expect(zoom).toBeTruthy();
        await expect.poll(transform).toBe(zoom);
      }
      await frame.evaluate(
        (offset) => {
          window.scrollTo(0, offset);
          const entry = document.querySelector<HTMLElement>('.ili-catalog section[data-name$=".Baum"]');
          if (entry) entry.parentElement!.scrollTop = entry.offsetTop;
        },
        key === 'baum' || key === 'catalog' ? 60 : 0,
      );
      await expect(frame.locator(selector).first()).toBeVisible();
      const rect = await page.locator('iframe').boundingBox();
      expect([rect!.width, rect!.height]).toEqual([1440, 900]);
      const shot = await page
        .locator('iframe')
        .screenshot({
          path: dir + '/' + key + '-' + variant + '.png',
          animations: 'disabled',
          caret: 'hide',
        });
      expect(shot.length).toBeGreaterThan(15000);
      metrics.push([
        key,
        variant,
        await frame.evaluate(
          (q) =>
            [...['body', '.main-header', '.content', '.btn', '#navbar-search-input', q]].map((sel) => {
              const el = document.querySelector<HTMLElement>(sel);
              if (!el) return null;
              const s = getComputedStyle(el);
              return [
                sel,
                s.fontSize,
                s.fontWeight,
                s.lineHeight,
                el.offsetWidth,
                el.offsetHeight,
                s.borderRadius,
                s.color,
                s.backgroundColor,
              ];
            }),
          selector,
        ),
      ]);
    }
  }
  writeFileSync(dir + '/measurements.json', JSON.stringify({ revision, metrics }, null, 2));
  const html = readFileSync('tests/primer/report.html', 'utf8')
    .replace('/*VIEWS*/', JSON.stringify(views))
    .replace(
      '/*VARIANTS*/',
      JSON.stringify(
        variants.map((key) => [
          key,
          key === 'Original' ? key : key === 'Neutral' ? 'Datenwerkstatt Neutral' : 'Primer ' + key,
        ]),
      ),
    );
  writeFileSync(dir + '/index.html', html);
  await page.goto(pathToFileURL(dir + '/index.html').href);
  for (const [key] of views) {
    await page.selectOption('#view', key);
    for (const side of ['Original', 'Light']) {
      await page.locator('section select').first().selectOption(side);
      await page
        .locator('section select')
        .last()
        .selectOption(side === 'Original' ? 'Neutral' : 'Dark');
      await page
        .locator('section img')
        .evaluateAll((imgs) => Promise.all(imgs.map((i) => (i as HTMLImageElement).decode())));
      expect(
        await page
          .locator('section img')
          .evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).naturalWidth === 1440)),
      ).toBe(true);
    }
  }
  await page.click('#swap');
  await page.locator('section a').first().click();
  await expect(page.locator('dialog img')).toHaveAttribute('src', /admin-Dark.png$/);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
});
