import { test, expect } from '@playwright/test';
import { BASE_URL, signIn } from './support';
import { login } from './primer/support';

const base = new URL(BASE_URL);
test.skip(process.env.DISPOSABLE_ERRORS !== '1' || base.hostname !== '127.0.0.1'
  || !base.port || ['8080','8081'].includes(base.port), 'Requires disposable error fixture');

for (const colorScheme of ['light','dark'] as const) {
  test('Primer errors and recovery in ' + colorScheme, async ({page,browserName}) => {
    await page.emulateMedia({colorScheme});
    const errors: string[] = [];
    page.on('pageerror',e => errors.push(e.message));
    const root = page.locator('.gbp-error');
    const details = root.locator('details');
    async function layout(name:string) {
      await expect(page.locator('.main-header')).toBeHidden();
      for (const width of [1440,390,320]) {
        await page.setViewportSize({width,height:800});
        await expect(root).toHaveCSS('width',Math.min(width-32,480)+'px');
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
        if (process.env.ERROR_PREVIEW && browserName === 'chromium' && width !== 390)
          await page.screenshot({path:process.env.ERROR_PREVIEW+'/'+name+'-'+colorScheme+'-'+width+'.png'});
      }
    }
    async function failure() {
      const response = await page.goto('/fixture/failure');
      expect(response?.status()).toBe(500);
      expect(await response!.text()).not.toContain('Synthetic rendering test');
      await expect(root.locator('h1')).toHaveText('Something went wrong');
      await expect(details).toHaveCount(0);
    }
    expect((await page.goto('/missing/repository'))?.status()).toBe(404);
    await expect(root.locator('h1')).toHaveText('Page not found');
    await expect(root.getByText('Sign in')).toBeVisible();
    await expect(root.getByText('Go to homepage')).toHaveAttribute('href',base.href);
    await layout('404');
    await page.keyboard.press('/');
    const input = root.getByRole('searchbox');
    await expect(input).toBeFocused();
    await input.fill('missing repo');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search\?query=missing\+repo/);
    await expect(root).toHaveCount(0);
    await failure();
    await layout('500');
    await page.goto('/fixture/start');
    await Promise.all([page.waitForURL('**/fixture/failure'),page.getByText('Submit').click()]);
    const [retry] = await Promise.all([page.waitForRequest(r=>r.isNavigationRequest()),root.getByText('Try again').click()]);
    expect(retry.method()).toBe('GET');
    await page.goto('/reset/form/invalid-link');
    await expect(page.getByText('This link is no longer valid')).toBeVisible();
    for (const [code,heading] of [[400,'Bad Request'],[401,'Unauthorized'],[403,'Forbidden'],[503,'Service Unavailable']] as const) {
      // Exercise matching templates without changing the server's redirect policy.
      await page.route('**/example-status',async route=>{
        const res = await page.request.get('/missing/repository');
        await route.fulfill({status:code,contentType:'text/html',body:(await res.text()).replace('<h1>Not Found</h1>','<h1>'+heading+'</h1>')});
      },{times:1});
      await page.goto('/example-status');
      await expect(root.locator('.gbp-error-code')).toHaveText(String(code));
      await expect(root.locator('form,details')).toHaveCount(0);
    }
    const api = await page.request.get('/api/v3/fixture/failure');
    expect(api.status()).toBe(500);
    expect(api.headers()['content-type']).toContain('json');
    const ajax = await page.request.get('/fixture/ajax',{headers:{'X-Requested-With':'XMLHttpRequest'}});
    expect(ajax.status()).toBe(500);
    expect(await ajax.text()).toBe('');

    const user = 'demo'+Date.now();
    await page.goto('/register');
    await page.locator('#userName').fill(user);
    await page.locator('#password').fill('temporary-password');
    await page.locator('#fullName').fill('Test Account');
    await page.locator('#mailAddress').fill(user+'@example.org');
    await page.getByRole('button',{name:'Create account'}).click();
    await expect(page).toHaveURL('/signin');
    await signIn(page,user,'temporary-password');
    await failure();
    await page.goto('/missing/repository');
    await expect(root.getByText('Sign in')).toHaveCount(0);
    await page.context().clearCookies();
    await login(page,true);
    await page.goto('/fixture/failure');
    const pre = details.locator('pre');
    await expect(details.locator('summary')).toBeVisible();
    await expect(pre).toBeHidden();
    await layout('admin');
    await details.locator('summary').press('Enter');
    await expect(pre).toContainText('IllegalStateException: Synthetic rendering test');
    await expect(pre).toHaveCSS('line-height','20px');
    await layout('details');
    if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-read','clipboard-write']);
    await details.getByRole('button').click();
    await expect(details.getByRole('status')).toHaveText(/Copied|selected/);
    if (browserName === 'chromium') expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await pre.textContent());
    await details.locator('summary').click();
    await expect(pre).toBeHidden();
    await page.goto('/missing/repository');
    await expect(root.locator('form')).toBeVisible();
    await expect(details).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
