import { test, expect } from '@playwright/test';
import { BASE_URL } from './support';
import { login } from './primer/support';

const host = new URL(BASE_URL);
test.skip(process.env.DISPOSABLE_FEEDBACK !== '1' || host.hostname !== '127.0.0.1'
  || !host.port || ['8080','8081'].includes(host.port), 'Needs disposable GitBucket with root/example');
test.use({actionTimeout:5000});
for (const colorScheme of ['light','dark'] as const) {
  test('Primer feedback in ' + colorScheme,async ({page,browserName}) => {
    const errors:string[] = [];
    const dialogs:string[] = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('dialog',async dialog=>{
      if (dialog.type() === 'beforeunload') await dialog.accept();
      else {
        dialogs.push(dialog.type());
        await dialog.dismiss();
      }
    });
    await page.emulateMedia({colorScheme});
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{writeText:async () => {}}}));
    await login(page,true);
    const base = '/root/example/settings/';
    const local = page.locator('.gbp-inline-feedback:visible');
    async function inspect(selector:string,name:string) {
      const node = page.locator(selector).first();
      await expect(node).toBeVisible();
      for (const width of [1440,390,320]) {
        await page.setViewportSize({width,height:800});
        await node.scrollIntoViewIfNeeded();
        const bounds = await node.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(0);
        expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(width+1);
        if (process.env.PREVIEWS && width !== 390 && browserName === 'chromium')
          await page.screenshot({path:process.env.PREVIEWS+'/'+name+'-'+colorScheme+'-'+width+'.png'});
      }
    }

    await page.goto('/root/example');
    await page.click('.gbp-tree-code-menu > button');
    await page.click('#repository-url-copy');
    const copied = page.locator('#gbp-code-panel [role=status]');
    await expect(copied).toHaveText('Copied!');
    await expect(copied).toBeEmpty({timeout:3500});

    await page.goto(base+'options');
    const save = page.locator('#form [type=submit]');
    await page.route('**/settings/options/validate',r=>r.fulfill({status:503}),{times:1});
    await save.click();
    await inspect('.gbp-banner.alert-danger','network');
    await expect(save).toBeEnabled();
    await save.click();
    await inspect('.gbp-banner.alert-success','saved');
    await expect(page.locator('.gbp-banner')).toHaveCount(1);
    await page.getByRole('button',{name:'Dismiss'}).click();
    await expect(page.locator('.gbp-banner')).toHaveCount(0);

    await page.goto(base+'branches/main');
    await page.check('input[name=enabled]');
    await inspect('.gbp-banner.alert-warning','warning');
    const submit = page.locator('.js-submit-btn');
    await page.route('**/api/v3/repos/root/example/branches/main',r=>r.fulfill({status:503}),{times:1});
    await submit.click();
    await expect(local).toContainText('Could not save');
    await page.uncheck('input[name=enabled]');
    await submit.click();
    await expect(local).toContainText('saved');
    await expect(local).toHaveCount(0,{timeout:4500});

    await page.goto(base+'hooks/new');
    await page.fill('#url','invalid');
    await page.click('#test-hook');
    await expect(page.locator('#url')).toHaveAttribute('aria-invalid','true');
    await inspect('#error-url','url');
    await page.fill('#url','https://example.invalid/');
    await page.route('**/hooks/test?*',r=>r.fulfill({status:500}));
    await page.click('#test-hook');
    await expect(local).toContainText('Webhook test failed');
    await expect(page.locator('#test-report-modal')).toBeHidden();
    await inspect('.gbp-inline-feedback:visible','hook');

    await page.goto('/root/example/issues/priorities');
    await page.route('**/priorities/reorder',r=>r.fulfill({status:500}));
    await page.locator('.priority-sort-handle').first().press('ArrowDown');
    await expect(local).toContainText('Could not save the order');

    await page.goto('/admin/system');
    await page.click('a[href="#integrations"]');
    await page.check('#useSMTP');
    const send = page.locator('#sendTestMail');
    await send.click();
    await expect(page.locator('#smtpHost')).toBeFocused();
    await page.fill('#smtpHost','example.invalid');
    await send.click();
    await expect(page.locator('#testAddress')).toBeFocused();
    await page.fill('#testAddress','test@example.invalid');
    await page.route('**/admin/system/sendmail',r=>r.fulfill({body:'[Error] synthetic'}),{times:1});
    await send.click();
    await expect(local).toContainText('Test email failed');
    await page.route('**/admin/system/sendmail',r=>r.fulfill({body:'Test mail has been sent to: test@example.invalid'}));
    await send.click();
    await expect(local).toContainText('Test mail has been sent');
    expect(await local.evaluate(el=>{
      const css = getComputedStyle(el);
      const expected = css.getPropertyValue('--fgColor-success').trim();
      const probe = document.createElement('i');
      probe.style.color = expected;
      el.append(probe);
      const matches = getComputedStyle(probe).color === css.color;
      probe.remove();
      return matches;
    })).toBe(true);
    await inspect('.gbp-inline-feedback:visible','mail');

    await page.route('**/admin/system/validate',r=>r.fulfill({json:{'smtp.host':'Invalid host','smtp.port':'Invalid port'}}));
    await page.click('form[action$="/admin/system"] [type=submit]');
    await expect(page.locator('.gbp-field-summary')).toHaveCount(1);
    await expect(page.locator('#smtpHost')).toBeFocused();
    await expect(page.locator('#smtpHost')).toHaveValue('example.invalid');

    await page.goto('/admin/data');
    await page.route('**/upload/import',route=>route.abort());
    await expect(page.locator('.gbp-banner.alert-warning .gbp-feedback-alert')).toBeVisible();
    await page.click('#import');
    await expect(page.locator('#file')).toBeFocused();
    await inspect('#error-file','import');
    for (const name of ['invalid.txt','test.sql']) {
      await page.setInputFiles('#file',{name,mimeType:'text/plain',buffer:Buffer.from('')});
      await page.click('#import');
      if (name.endsWith('txt')) await expect(page.locator('#error-file')).toContainText('.sql');
      else {
        await expect(page.locator('.gbp-confirm .btn-danger')).toBeDisabled();
        await page.locator('.gbp-confirm .btn-default').click();
      }
    }
    // Simulate an administrator's optional sign-in announcement.
    await page.context().clearCookies();
    await page.route('**/signin',async route=>{
      const response = await route.fetch();
      const body = (await response.text()).replace('<div class="signin-form">','<div class="signin-form"><div class="alert alert-info">Scheduled maintenance</div>');
      await route.fulfill({response,body});
    });
    await page.goto('/signin');
    await inspect('.gbp-banner.alert-info','info');
    expect(dialogs).toEqual([]);
    expect(errors).toEqual([]);
  });
}
