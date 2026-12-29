import { test, expect } from '@playwright/test';
import { login, lab, select, repo } from './support';

const cycle = ['Neutral','Light','Original','Dark','Neutral'] as const;
test('switches twice without losing a draft or affecting a second session', async ({page, browser}) => {
  await login(page);
  const frame = await lab(page, 'new');
  const other = await browser.newPage();
  try {
    await other.goto('/__theme/lab.html#repo');
    const title = frame.locator('#issue-title');
    await title.fill('Ungespeicherter Entwurf');
    await frame.locator('textarea:visible').fill('**Review**');
    const url = frame.url();
    const baseline = await frame.evaluate(() => [document.styleSheets.length,getComputedStyle(document.body).font]);
    const posts: string[] = [];
    page.on('request', r => { if (r.method() === 'POST') posts.push(r.url()); });
    for (const variant of [...cycle, ...cycle]) {
      await select(page, variant);
      await expect(title).toHaveValue('Ungespeicherter Entwurf');
      await expect(frame.locator('textarea:visible')).toHaveValue('**Review**');
      expect(frame.url()).toBe(url);
    }
    expect(posts).toEqual([]);
    expect(await frame.evaluate(() => [document.styleSheets.length,getComputedStyle(document.body).font])).toEqual(baseline);
    expect(await frame.locator('html').getAttribute('data-color-mode')).toBeNull();
    await select(page,'Dark');
    await frame.goto(repo + '/issues?state=open#top');
    await expect(frame.locator('html')).toHaveAttribute('data-color-mode','dark');
    await expect(frame.locator('body')).toHaveCSS('background-color','rgb(13, 17, 23)');
    await other.reload();
    await expect(other.locator('#theme')).toHaveValue('Neutral');
    await page.click('#reset');
    await expect(frame.locator('body')).toHaveCSS('font-family',/Inter Variable/);
  } finally { await other.close(); }
});

test('preserves the active model, viewport, search and tab without new analysis', async ({page}) => {
  await login(page);
  const frame = await lab(page, 'baum');
  await frame.waitForSelector('.interlis-title');
  await frame.click('[data-action=tree]');
  const search = frame.locator('.ili-tree input');
  await search.fill('Baum');
  await frame.locator('.ili-tree').getByRole('button',{name:'Baum',exact:true}).click();
  await expect(frame.locator('.ili-detail h3')).toHaveText('Baum');
  await frame.click('[data-action=in]');
  const graph = frame.locator('svg.sprotty-graph');
  const box = (await graph.boundingBox())!;
  await page.mouse.move(box.x+25, box.y+65);
  await page.mouse.down();
  await page.mouse.move(box.x+63,box.y+75,{steps:6});
  await page.mouse.up();
  const view = () => graph.evaluate(e => e.querySelector('g')!.getAttribute('transform'));
  const before = await view();
  expect(before).toBeTruthy();
  const api: string[] = [];
  page.on('request', r => { if (r.url().includes('/interlis/diagram')) api.push(r.url()); });
  for (const variant of cycle) {
    await select(page,variant);
    await expect(search).toHaveValue('Baum');
    await expect(frame.locator('.ili-detail h3')).toHaveText('Baum');
    await expect.poll(view).toBe(before);
  }
  expect(api).toEqual([]);
  for (const tab of ['catalog','source']) {
    await frame.click('.ili-head [data-action='+tab+']');
    const pane = frame.locator(tab==='catalog'?'.ili-catalog':'.ili-source pre');
    await expect(pane).toBeVisible();
    for (const variant of cycle) {
      await select(page,variant);
      await expect(pane).toBeVisible();
      await expect(frame.locator('.ili-head li.active a')).toHaveAttribute('data-action',tab);
    }
  }
});
