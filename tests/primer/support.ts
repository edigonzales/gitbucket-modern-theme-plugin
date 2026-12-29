import { expect, type Page } from '@playwright/test';
import { BASE_URL, DEMO, ADMIN, signIn } from '../support';

export const repo = '/datenwerkstatt/civic-data';
export const model = '/mira/interlis-viewer-demo/blob/main/Baum.ili';
export const variants = ['Original', 'Neutral', 'Light', 'Dark'] as const;
export type Variant = (typeof variants)[number] | 'System';

export async function login(page: Page, admin = false) {
  const { username, password } = admin ? ADMIN : DEMO;
  expect(['localhost', '127.0.0.1']).toContain(new URL(BASE_URL).hostname);
  await signIn(page, username, password);
}

export async function lab(page: Page, view: string) {
  if (page.url().includes('/__theme/lab.html')) await page.goto('about:blank');
  await page.goto('/__theme/lab.html#' + view);
  await expect(page.locator('output')).toBeEmpty();
  const frame = page.frames()[1];
  await expect(frame.locator('.main-header')).toBeVisible();
  return frame;
}

export async function select(page: Page, variant: Variant, systemDark = false) {
  const primer = !['Original', 'Neutral'].includes(variant);
  await page.selectOption('#theme', primer ? 'Primer' : variant);
  if (primer) await page.selectOption('#mode', variant === 'System' ? 'auto' : variant.toLowerCase());
  const frame = page.frames()[1];
  const dark = variant === 'Dark' || (variant === 'System' && systemDark);
  await expect
    .poll(() =>
      frame.evaluate(() => {
        const s = getComputedStyle(document.documentElement);
        return [
          s.getPropertyValue('--bgColor-default').trim(),
          s.getPropertyValue('--gbm-text').trim(),
          document.querySelectorAll('link[href="/__theme/primer/theme.css"]').length,
        ];
      }),
    )
    .toEqual([
      primer ? (dark ? '#0d1117' : '#ffffff') : '',
      variant === 'Neutral' ? '#25313c' : '',
      primer ? 1 : 0,
    ]);
  await expect(page.locator('output')).toBeEmpty();
  await frame.evaluate(() => document.fonts.ready);
  return frame;
}
