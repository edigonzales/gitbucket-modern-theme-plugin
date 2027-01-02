import {test,expect} from '@playwright/test';
import {DEMO,signIn} from './support';
import {login} from './primer/support';
import {readFileSync} from 'node:fs';

test.skip(process.env.DISPOSABLE_SVG!=='1','Needs isolated public and private SVG fixtures');
test.use({actionTimeout:8000});
const raw=(repo:string,ref='main')=>'/_svg/mira/'+repo+'/raw/'+ref+'/images/';
const wiki=(repo:string)=>'/_svg/mira/'+repo+'/wiki/model.svg';

test('Anonymous and unrelated accounts cannot read private SVGs',async({page})=>{
  for(const user of ['anonymous','alex']){
    if(user==='alex') await signIn(page,user,DEMO.password);
    for(const path of [raw('svg-private')+'flow.svg',wiki('svg-private')]){
      const result=await page.request.get(path,{maxRedirects:0});
      if(result.status()===302){
        const target=new URL(result.headers().location);
        expect(target.origin).toBe(process.env.GITBUCKET_URL);
        expect(target.pathname.split(';')[0]).toBe(user==='anonymous'?'/signin':'/');
        if(user==='anonymous') expect(target.searchParams.get('redirect')).toBe(path);
      } else expect([401,403,404]).toContain(result.status());
      expect(result.headers()['content-type']).not.toContain('image/svg+xml');
    }
  }
});

test('Static responses, revisions and invalid drawings',async({request})=>{
  for(const ref of ['main','v1','feature/pictures']){
    const res=await request.get(raw('svg-demo',ref)+'flow.svg');
    expect(res.status()).toBe(200);
    const h=res.headers();
    expect(h['content-type']).toContain('image/svg+xml');
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['content-security-policy']).toContain("default-src 'none'");
    expect(h['content-security-policy']).toContain("sandbox");
    expect(h['cross-origin-resource-policy']).toBe('same-origin');
    expect(h['cache-control']).toContain('no-store');
    const svg=await res.text();
    expect(svg).toContain('url(#forest)');
    expect(svg).toContain('.name{font-size:21px');
  }
  for(const file of ['broken.svg','unsupported.svg','fallback.png','missing.svg']){
    expect((await request.get(raw('svg-demo')+file)).status()).toBe(404);
  }
  const rawFile=await request.get('/mira/svg-demo/raw/main/images/flow.svg');
  expect(rawFile.headers()['content-type']).toContain('text/plain');
});

for(const repo of ['svg-demo','svg-private']){
  for(const colorScheme of ['light','dark'] as const){
    test(repo+' '+colorScheme,async({page,browserName},info)=>{
      await page.emulateMedia({colorScheme});
      if(repo==='svg-private') await login(page);
      const root='/mira/'+repo;
      await page.goto(root);
      const body=page.locator('.markdown-body').first();
      const diagram=body.locator('[alt="Datenfluss"]');
      await expect.poll(()=>diagram.evaluate((i:HTMLImageElement)=>new URL(i.currentSrc).pathname)).toBe(
        raw(repo)+(colorScheme==='dark'?'flow-dark.svg':'flow.svg'));
      await expect(body.locator('.gbp-photo-error')).toHaveCount(2);
      await expect(body.locator('img[alt=Klassenmodell]')).toBeVisible();
      await expect(body.locator('.gbp-photo-frame')).toHaveCount(2);
      await diagram.click();
      await expect(page.locator('dialog.gbp-photo img')).toBeVisible();
      await page.keyboard.press('Escape');
      await page.goto(root+'/wiki');
      await expect(page.locator('[alt="Wiki model"]')).toBeVisible();
      const path=root+'/blob/main/images/flow.svg';
      await page.goto(path);
      const preview=page.locator('.gbp-svg-preview');
      const src=page.locator('pre.blob');
      const image=preview.locator('img');
      await expect(image).toBeVisible();
      await expect(src).toBeHidden();
      await expect(image).toHaveAttribute('src',/\/raw\/[0-9a-f]{40}\/images\/flow.svg$/);
      if(repo==='svg-private'){
        const result=await page.request.get((await image.getAttribute('src'))!);
        expect(result.headers()['cache-control']).toContain('private');
      }
      for(const width of [1440,1024,390,320]){
        await page.setViewportSize({width,height:800});
        if(width<=390) await expect.poll(()=>preview.evaluate(e=>e.clientWidth)).toBeGreaterThan(width-70);
        await expect.poll(()=>preview.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
        await expect.poll(()=>preview.evaluate(e=>e.querySelector('.gbp-photo-output')!.scrollWidth-e.querySelector('.gbp-photo-output')!.clientWidth)).toBeLessThanOrEqual(1);
        if(browserName==='chromium' && repo==='svg-demo' && [1440,390].includes(width))
          await page.screenshot({path:info.outputPath('svg-'+width+'-'+colorScheme+'.png')});
      }
      await preview.locator('.gbp-mm-percent').click();
      await expect(image).toHaveCSS('width','800px');
      await preview.locator('.gbp-mm-fit').click();
      await preview.getByLabel('Image background').selectOption('grid');
      await preview.locator('.gbp-mm-screen-full').click();
      await expect(page.locator('.gbp-photo .gbp-photo-output')).toHaveCSS('background-image',/repeating-conic-gradient/);
      await expect(page.locator('.gbp-photo img')).toBeVisible();
      await page.keyboard.press('Escape');
      const download=page.waitForEvent('download');
      await preview.locator('.gbp-mm-download').click();
      const file=await download;
      expect(file.suggestedFilename()).toBe('flow.svg');
      expect(readFileSync(await file.path(),'utf8')).toContain('linearGradient');
      await page.getByRole('tab',{name:'Preview',exact:true}).press('ArrowRight');
      await expect(src).toBeVisible();
      await expect(src.locator('.tag').first()).toBeVisible();
      await expect(src.locator('a.gbp-line').first()).toBeVisible();
      await page.goto(path+'#L2');
      await page.reload();
      await expect(src.locator('#L2')).toBeVisible();
      await page.goto(root+'/blob/main/images/broken.svg');
      await expect(preview).toContainText('Preview unavailable');
      await page.getByRole('tab',{name:'Source',exact:true}).click();
      await expect(src).toBeVisible();
    });
  }
}

test('SVG in issue comments and review previews',async({page,baseURL})=>{
  await login(page);
  for(const path of ['issues/1','pull/3/files']){
    await page.goto('/datenwerkstatt/civic-data/'+path,{waitUntil:'networkidle'});
    const review=path.startsWith('pull');
    if(review) await page.locator('.add-comment').first().evaluate((el:HTMLElement)=>el.click());
    const editor=page.locator('.gbp-md:visible').first();
    const alt='SVG-'+Date.now();
    await editor.locator('textarea').fill('!['+alt+']('+baseURL+'/mira/svg-demo/raw/main/images/flow.svg)');
    await editor.getByText('Preview',{exact:true}).click();
    const selector='img[alt="'+alt+'"]';
    const image=editor.locator(selector);
    await expect(image).toHaveAttribute('src',baseURL+raw('svg-demo')+'flow.svg');
    for(const colorScheme of ['light','dark'] as const){
      await page.emulateMedia({colorScheme});
      await expect(image).toBeVisible();
    }
    if(!review){
      await editor.getByText('Write',{exact:true}).click();
      await editor.locator('textarea').press('Control+Enter');
      await expect(page.locator('.issue-comment-box > .markdown-body '+selector)).toBeVisible();
    }
  }
});
