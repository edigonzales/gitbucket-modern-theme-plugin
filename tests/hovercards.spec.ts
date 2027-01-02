import {test,expect,type Page} from '@playwright/test';
import {repo,login} from './primer/support';

const cases = [
  ['user',repo+'/issues','a.username','Mira Beispiel'],
  ['group',repo+'/issues','.headbar a[href="/datenwerkstatt"]','Organization'],
  ['repository',repo+'/issues','.headbar a.strong','Synthetic civic data'],
  ['issue',repo+'/issues','a.issue-title','good first issue'],
  ['pull',repo+'/pulls','a.issue-title','feature/parcel-metrics']
] as const;
async function bounds(page:Page){
  const box = page.locator('.gbp-hc');
  expect(await box.evaluate(n=>{
    const r=n.getBoundingClientRect();
    return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight && n.scrollWidth<=n.clientWidth;
  })).toBe(true);
}

for (const colorScheme of ['light','dark'] as const) {
  test('Preview links and keyboard '+colorScheme,async({page},info)=>{
    await page.emulateMedia({colorScheme});
    page.setDefaultTimeout(5000);
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    const card = page.locator('.gbp-hc');
    for(const [kind,path,selector,expected] of cases){
      await page.goto(path);
      const trigger = page.locator(selector).first();
      await trigger.hover();
      await expect(card).toContainText(expected,{timeout:3500});
      await expect(card).toHaveAttribute('data-kind',kind);
      await expect(page.locator('.gbp-tooltip,.tooltip.in')).toHaveCount(0);
      await bounds(page);
      await card.hover();
      await page.waitForTimeout(220);
      await expect(card).toBeVisible();
      await page.screenshot({path:info.outputPath(kind+'-'+colorScheme+'.png')});
      await page.keyboard.press('Escape');
      await expect(card).toHaveCount(0);
      await trigger.press('Alt+ArrowDown');
      await expect(card).toContainText(expected,{timeout:3000});
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
    }
    expect(errors).toEqual([]);
  });
  test.describe('Small screens '+colorScheme,()=>{
    test.use({viewport:{width:320,height:600},hasTouch:true,colorScheme});
    test('Preview button and direct tap',async({page},info)=>{
      await page.goto(repo+'/pulls');
      const button=page.locator('.gbp-list-main button.gbp-hc-trigger').first();
      await button.tap({timeout:4500});
      await expect(page.locator('.gbp-hc:modal')).toContainText('feature/parcel-metrics',{timeout:4000});
      await bounds(page);
      await page.screenshot({path:info.outputPath('mobile-'+colorScheme+'.png')});
      await page.locator('.gbp-hc-x').tap();
      await expect(page.locator('.gbp-hc')).toHaveCount(0);
      await page.locator('.issue-title').first().tap();
      await expect(page).toHaveURL(repo+'/pull/3');
      await page.goto('/mira');
      await page.locator('.gbp-person-groups button.gbp-hc-trigger').first().tap({timeout:4500});
      await expect(page.locator('.gbp-hc:modal')).toContainText('Organization',{timeout:4000});
      await bounds(page);
    });
  });
}

// Supply a Markdown reference even when the private repo is absent from the list.
async function references(page:Page) {
  await page.goto('/mira');
  await page.evaluate(()=>{
    const box=document.createElement('div');
    box.className='markdown-body';
    box.style.cssText='position:fixed;top:110px;left:300px;z-index:1200;background:white';
    box.innerHTML='<a id="hc-private" href="/mira/field-notes">mira/field-notes</a> <a id="hc-ref" href="/datenwerkstatt/civic-data/issues/1">#1</a>';
    document.body.append(box);
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Private repository permissions and cache '+colorScheme,async({page})=>{
    await page.emulateMedia({colorScheme});
    const card=page.locator('.gbp-hc');
    const privateLink=page.locator('#hc-private');
    await references(page);
    await privateLink.press('Alt+ArrowDown');
    await expect(card).toContainText('Preview unavailable.');
    await page.keyboard.press('Escape');
    const ref=page.locator('#hc-ref');
    let requests=0;
    page.on('request',r=>{if(r.url().endsWith('/api/v3/repos'+repo+'/issues/1')) requests++;});
    await ref.hover();
    await page.mouse.move(1,1);
    await page.waitForTimeout(600);
    expect(requests).toBe(0);
    for (const count of [1,1,2]) {
      if(count===2) await page.evaluate(()=>{const t=Date.now(); Date.now=()=>t+61000;});
      await ref.press('Alt+ArrowDown');
      await expect(card).toContainText('good first issue');
      expect(requests).toBe(count);
      await page.keyboard.press('Escape');
    }
    await login(page);
    await references(page);
    await privateLink.press('Alt+ArrowDown');
    await expect(card).toContainText('Private');
    await page.context().clearCookies();
    await references(page);
    await privateLink.press('Alt+ArrowDown');
    await expect(card).toContainText('Preview unavailable.');
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Preview status variants and text safety '+colorScheme,async({page})=>{
    await page.emulateMedia({colorScheme});
    for (const state of ['Merged','Closed','Draft']) {
      await page.route('**/api/v3/repos'+repo+'/pulls/3',async route=>{
        const response=await route.fetch();
        await route.fulfill({response,json:{...await response.json(),state:state==='Draft'?'open':'closed',
          merged:state==='Merged',draft:state==='Draft',body:'**Example** <img src=x> [docs](https://example.org)'}});
      },{times:1});
      await page.goto(repo+'/pulls');
      await page.locator('.issue-title').first().press('Alt+ArrowDown');
      await expect(page.locator('.gbp-hc-state')).toHaveText(state);
      await expect(page.locator('.gbp-hc-summary')).toHaveText('Example docs');
      await expect(page.locator('.gbp-hc-summary *')).toHaveCount(0);
    }
  });
}
