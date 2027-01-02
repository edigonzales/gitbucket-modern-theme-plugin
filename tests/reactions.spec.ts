import { test, expect, type Page } from '@playwright/test';
import { login, repo } from './primer/support';
import { signIn, DEMO } from './support';

// Writes synthetic comments and reactions. Only run against a disposable seed.
test.skip(process.env.GITBUCKET_REACTIONS_TEST !== '1', 'Requires a disposable P3 instance');
const api = '/_reactions' + repo;
const headers = { 'X-GitBucket-Reactions': '1' };
const write = (p: Page, target: string, emoji: string, enabled = true, n = 1) =>
  p.request.post(api + '/' + n, { headers, form: { target, emoji, enabled: String(enabled) } });
const row = (p: Page, target: string) => p.locator('.gbp-rx[data-target="' + target + '"]:visible').first();
const body = (p: Page) => row(p, 'body');
async function pick(p: Page, target: string, name: string) {
  const bar = row(p, target);
  await bar.locator('.gbp-rx-add').click();
  await p.locator('.gbp-rx-choice[aria-label="' + name + '"]').click();
  await expect(bar).toHaveAttribute('aria-busy','false');
  await expect(bar.locator('[role=alert]')).toHaveCount(0);
}

test('permissions, idempotence, multiple actors and target checks', async ({page, browser}) => {
  await login(page);
  const guest = await browser.newPage();
  expect((await write(guest,'body','heart')).status()).toBe(403);
  expect((await page.request.post(api+'/1',{form:{target:'body',emoji:'heart',enabled:'true'}})).status()).toBe(403);
  expect((await write(page,'body','bad')).status()).toBe(400);
  expect((await write(page,'comment-1','heart',true,3)).status()).toBe(404);
  expect((await write(page,'review-1','heart')).status()).toBe(404);
  const created = await page.request.post('/api/v3/repos/mira/field-notes/issues',{data:{title:'Private test'}});
  expect(created.ok()).toBeTruthy();
  const number = (await created.json()).number;
  const privatePath = '/_reactions/mira/field-notes/' + number;
  expect((await page.request.get(privatePath)).ok()).toBeTruthy();
  expect((await guest.request.get(privatePath)).ok()).toBeFalsy();
  const issues = '/api/v3/repos/mira/field-notes/issues/';
  const comment = await page.request.post(issues + number + '/comments', {data:{body:'Temporary comment'}});
  const id = (await comment.json()).id;
  const reaction = {headers,form:{target:'comment-'+id,emoji:'heart',enabled:'true'}};
  expect((await page.request.post(privatePath,reaction)).ok()).toBeTruthy();
  expect((await page.request.post('/mira/field-notes/issue_comments/delete/'+id)).ok()).toBeTruthy();
  expect((await (await page.request.get(privatePath)).json()).rows).toEqual([]);
  expect((await page.request.post(privatePath,reaction)).status()).toBe(404);
  const alex = await browser.newPage();
  await signIn(alex,'alex',DEMO.password);
  expect((await alex.request.post(privatePath,{headers,form:{target:'body',emoji:'heart',enabled:'true'}})).ok()).toBeFalsy();
  for (const user of [page,alex,page]) expect((await write(user,'body','heart')).ok()).toBeTruthy();
  await guest.goto(repo+'/issues/1');
  await expect(body(guest).locator('[data-code=heart]')).toHaveText('2');
  await expect(guest.locator('.gbp-rx-add')).toHaveCount(0);
  await page.goto(repo+'/issues/1');
  await expect(body(page).locator('[data-code=heart]')).toHaveAccessibleName('You and alex reacted with heart');
  await body(page).locator("[data-code=heart]").hover();
  await expect(page.locator("#gbp-tooltip")).toContainText("You and alex reacted with heart");
  await body(page).locator('[data-code=heart]').click();
  await expect(body(page).locator('[data-code=heart]')).toHaveAttribute('aria-pressed','false');
  await expect(body(page)).toHaveAttribute('aria-busy','false');
  expect(await (await write(alex,'body','heart',false)).json()).toEqual({users:[]});
  await guest.close();
  await alex.close();
});

for (const colorScheme of ['light','dark'] as const) {
  test('reaction controls '+colorScheme, async ({page:p}, info) => {
    await p.emulateMedia({colorScheme});
    await login(p);
    const shot = async (view:string) => {
      await expect(p.locator('#gbp-tooltip')).toBeHidden();
      await p.screenshot({path:info.outputPath(view+'-'+colorScheme+'.png')});
    };
    for (const [target,emoji,n] of [['body','+1',1],['comment-1','rocket',1],['body','eyes',3],['comment-5','laugh',3]] as const)
      await write(p,target,emoji,false,n);
    let loads = 0;
    p.on('request',r => { if (r.url().includes(api+'/1') && r.method()==='GET') loads++; });
    await p.goto(repo+'/issues/1');
    const add = body(p).locator('.gbp-rx-add');
    await add.press('Enter');
    const options = p.locator('.gbp-rx-choice');
    await expect(options).toHaveCount(8);
    await p.keyboard.press('ArrowLeft');
    await expect(options.last()).toBeFocused();
    await p.keyboard.press('Escape');
    await expect(add).toBeFocused();
    await add.press('Space');
    await p.keyboard.press('Enter');
    await expect(body(p)).toHaveAttribute('aria-busy','false');
    await expect(body(p).locator('.gbp-rx-pill')).toHaveText('1');
    await pick(p,'comment-1','rocket');
    expect(loads).toBe(1);
    await p.reload();
    await expect(row(p,'comment-1').locator('[data-code=rocket]')).toBeVisible();
    await add.click();
    await expect.poll(()=>options.locator('img').evaluateAll(images=>images.every(img=>(img as HTMLImageElement).naturalWidth>0))).toBeTruthy();
    await shot('issue');
    await p.keyboard.press('Escape');
    await p.route('**/_reactions/**', r=>r.fulfill({status:503}), {times:1});
    await body(p).locator('.gbp-rx-pill').click();
    await expect(body(p).locator('[role=alert]')).toBeVisible();
    await expect(body(p).locator('.gbp-rx-pill')).toHaveAttribute('aria-pressed','true');
    await p.goto(repo+'/pull/3/files',{waitUntil:'networkidle'});
    if (!await p.locator('.commit-comment-box').count()) {
      await p.locator('.add-comment').first().evaluate((n:HTMLElement)=>n.click());
      await p.locator('textarea:visible').first().fill('Review sample');
      await p.locator('form:has(textarea:visible) input[value=Comment]').first().click();
    }
    const review = p.locator('.gbp-rx[data-target^=review-]:visible').first();
    await expect(review).toBeVisible();
    const id = (await review.getAttribute('data-target'))!;
    if (await review.locator('[data-code=heart]').count()) {
      await review.locator('[data-code=heart]').click();
      await expect(review).toHaveAttribute('aria-busy','false');
    }
    await pick(p,id,'heart');
    await review.evaluate(el=>el.scrollIntoView({block:'center'}));
    await shot('review');
    await p.goto(repo+'/pull/3');
    await expect(row(p,id).locator('[data-code=heart]')).toHaveAttribute('aria-pressed','true');
    await pick(p,'body','eyes');
    await pick(p,'comment-5','laugh');
    await p.setViewportSize({width:320,height:640});
    await add.click();
    await p.keyboard.press('ArrowDown');
    await expect(options.nth(4)).toBeFocused();
    const bounds = await p.locator('.gbp-rx-picker').boundingBox();
    expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(320);
    expect((await options.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await shot('mobile');
    await options.nth(4).click();
    await expect(body(p)).toHaveAttribute('aria-busy','false');
    await expect(body(p).locator('[data-code=confused]')).toBeVisible();
    await write(p,'body','confused',false,3);
  });
}

test('touch picker, all eight reactions, wrapping and removal', async ({ browser, browserName }) => {
  test.skip(browserName === 'firefox', 'Use Chromium and WebKit touch emulation');
  const p = await browser.newPage({hasTouch:true,viewport:{width:320,height:650}});
  await login(p);
  await p.goto(repo+'/issues/2');
  for (let i=0; i<8; i++) {
    await body(p).locator('.gbp-rx-add').tap();
    await p.locator('.gbp-rx-choice').nth(i).tap();
    await expect(body(p)).toHaveAttribute('aria-busy','false');
    await expect(body(p).locator('.gbp-rx-pill')).toHaveCount(i+1);
  }
  await p.reload();
  await expect(body(p).locator('[aria-pressed=true]')).toHaveCount(8);
  expect(await body(p).evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  for (let i=8; i>0; i--) {
    await body(p).locator('.gbp-rx-pill').first().tap();
    await expect(body(p)).toHaveAttribute('aria-busy','false');
    await expect(body(p).locator('.gbp-rx-pill')).toHaveCount(i-1);
  }
  await p.close();
});
