import { test, expect } from '@playwright/test';
import { BASE_URL } from './support';

// Creates synthetic users. Opt in only on a dedicated throwaway instance.
test.skip(process.env.DISPOSABLE_REGISTRATION !== '1' || new URL(BASE_URL).hostname !== '127.0.0.1'
  || ['8080','8081'].includes(new URL(BASE_URL).port), 'Requires isolated registration instance');

for (const colorScheme of ['light','dark'] as const) {
  test('Primer registration and subsequent sign-in in ' + colorScheme, async ({page}) => {
    await page.emulateMedia({colorScheme});
    await page.goto('/signin');
    await page.getByRole('link',{name:'Create account'}).click();
    await expect(page.locator('.main-header')).toBeHidden();
    const fold = page.locator('details');
    const summary = fold.locator('summary');
    const submit = page.getByRole('button',{name:'Create account'});
    const user = page.locator('#userName');
    const pass = page.locator('#password');
    for (const width of [1440,390,320]) {
      await page.setViewportSize({width,height:680});
      await expect(user).toHaveCSS('width',Math.min(420,width-32)+'px');
      await expect(pass).toHaveCSS('height','40px');
      await expect(page.locator('form[action="/register"] input.form-control:visible')).toHaveCount(4);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    for (const [id,hint] of Object.entries({userName:'username',password:'new-password',fullName:'name',mailAddress:'email',url:'url'}))
      await expect(page.locator('#'+id)).toHaveAttribute('autocomplete',hint);
    await page.getByRole('button',{name:'Show password'}).click();
    await expect(pass).toHaveAttribute('type','text');
    await page.getByRole('button',{name:'Hide password'}).click();
    await expect(pass).toHaveAttribute('type','password');
    await page.route('**/register/validate',route=>route.fulfill({status:503}),{times:1});
    await submit.click();
    await expect(page.getByRole('alert')).toContainText('Please try again');
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(user).toBeFocused();
    await expect(user).toHaveAccessibleDescription(/required/);
    const id = 'preview' + Date.now();
    const password = 'Synthetic-' + Date.now();
    await user.fill(id);
    await pass.fill(password);
    await page.locator('#fullName').fill('Registration Preview');
    await page.locator('#mailAddress').fill(id+'@example.org');
    if (colorScheme === 'dark') {
      await summary.press('Enter');
      const add = page.getByRole('button',{name:'Add email address'});
      await add.click();
      await add.click();
      await page.getByRole('button',{name:'Remove additional email 1'}).click();
      const email = page.getByLabel('Additional email 1',{exact:true});
      await email.fill('a'.repeat(100)+'@example.org');
      await summary.click();
      await submit.click();
      await expect(email).toBeFocused();
      await expect(email).toHaveAccessibleDescription(/100/);
      await email.fill(id+'@example.net');
      await page.locator('#url').fill('https://example.org');
      await page.locator('#description').fill('Synthetic profile');
      const image = await page.locator('.gbp-standalone-home').screenshot();
      await page.locator('input[type=file]').setInputFiles({name:'avatar.png',mimeType:'image/png',buffer:image});
      await expect(page.locator('#avatar img')).toBeVisible();
      await expect(page.getByRole('status')).toContainText('Picture ready');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
      await summary.click();
    }
    await submit.click();
    await expect(page).toHaveURL('/signin');
    await user.fill(id);
    await pass.fill(password);
    await pass.press('Enter');
    await expect(page.locator('.gbp-user-trigger')).toBeVisible();
    await page.goto('/'+id+'/_edit');
    await expect(page.locator('#fullName')).toHaveValue('Registration Preview');
    if (colorScheme === 'dark') {
      await expect(page.locator('#description')).toHaveValue('Synthetic profile');
      await expect(page.locator('.extraMailAddress').first()).toHaveValue(id+'@example.net');
    }
  });
}
