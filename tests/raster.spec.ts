import {test,expect,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {login} from './primer/support';

test.skip(process.env.DISPOSABLE_PICTURES!=='1','Needs the isolated pictures fixtures');
test.use({actionTimeout:8000});
const path='/mira/pictures/blob/main/images/';
async function background(box:Locator,value:string){
  await box.getByLabel('Image background').selectOption(value);
  const pane=box.locator('.gbp-photo-output');
  await expect(pane).toHaveAttribute('data-canvas',value);
  if(value==='grid') await expect(pane).toHaveCSS('background-image',/repeating-conic-gradient/);
  else await expect(pane).toHaveCSS('background-image','none');
}
for(const colorScheme of ['light','dark'] as const){
  test('Raster formats and dimensions '+colorScheme,async({page,browserName},info)=>{
    await page.emulateMedia({colorScheme});
    const box=page.locator('.gbp-image-preview');
    const img=box.locator('img');
    for(const file of ['tree.png','tree.webp','tree.ico','lake.bmp','lake.avif','lake.jpg','portrait.png','large.png','pulse.gif']){
      await page.goto(path+file);
      await expect(img,file).toBeVisible();
      await expect(img).toHaveAttribute('alt',file);
      await expect(box.locator('.gbp-image-tools .gbp-photo-size')).toContainText(/\d+ × \d+ px/);
      const sizes=await img.evaluate((i:HTMLImageElement)=>{
        const p=i.parentElement!,a=p.getBoundingClientRect(),b=i.getBoundingClientRect();
        return {delta:Math.max(Math.abs(a.left+a.right-b.left-b.right),Math.abs(a.top+a.bottom-b.top-b.bottom)),
          height:b.height,ratio:b.width/i.naturalWidth,extra:p.scrollWidth-p.clientWidth};
      });
      expect(sizes.delta,file).toBeLessThan(2);
      expect(sizes.height).toBeLessThanOrEqual(561);
      expect(sizes.extra).toBeLessThanOrEqual(1);
      expect(sizes.ratio).toBeLessThanOrEqual(1);
      if(file.startsWith('tree')) expect(sizes.ratio).toBe(1);
      if(file==='lake.jpg' && browserName==='chromium') await box.screenshot({path:info.outputPath('lake-'+colorScheme+'.png')});
      if(file==='pulse.gif'){
        const first=await img.screenshot();
        await expect.poll(async()=>first.equals(await img.screenshot())).toBe(false);
        await box.getByLabel('Expand image').click();
        const expanded=page.locator('.gbp-photo img');
        const frame=await expanded.screenshot();
        await expect.poll(async()=>frame.equals(await expanded.screenshot())).toBe(false);
      }
    }
    await page.goto(path+'broken.png');
    await expect(box).toContainText('Image preview unavailable');
    await expect(box.locator('.gbp-image-tools')).toBeHidden();
    await expect(page.locator('.box-header a[href*="/raw/"]')).toBeVisible();
  });

  test('Canvas, zoom and original bytes '+colorScheme,async({page,context,browserName,baseURL},info)=>{
    await page.emulateMedia({colorScheme});
    await page.goto(path+'shore.png');
    const box=page.locator('.gbp-image-preview');
    const pane=box.locator('.gbp-photo-output');
    await expect(box.locator('.gbp-image-tools .gbp-photo-size')).toHaveText('1800 × 360 px · PNG');
    await expect(pane).toHaveAttribute('data-canvas','auto');
    for(const value of ['light','dark','auto','grid']) await background(box,value);
    for(const width of [1440,1024,390,320]){
      await page.setViewportSize({width,height:850});
      if(width<=390) await expect.poll(()=>box.evaluate(e=>e.clientWidth)).toBeGreaterThan(width-70);
      await expect.poll(()=>pane.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      if(browserName==='chromium' && [1440,390].includes(width))
        await page.screenshot({path:info.outputPath('shore-'+width+'-'+colorScheme+'.png')});
      await pane.press('0');
      await expect(box.locator('img')).toHaveCSS('width','1800px');
      await pane.press('f');
    }
    const expand=box.getByLabel('Expand image');
    await expand.press('Enter');
    const dialog=page.locator('.gbp-photo');
    await expect(dialog.locator('.gbp-photo-output')).toHaveAttribute('data-canvas','grid');
    await background(dialog,'auto');
    await page.keyboard.press('Escape');
    await expect(expand).toBeFocused();
    const actions=page.locator('.gbp-image-actions');
    const raw=await actions.locator('a[href*="/raw/"]').getAttribute('href');
    expect(raw).toMatch(/\/raw\/[0-9a-f]{40}\//);
    if(browserName==='chromium'){
      await context.grantPermissions(['clipboard-read','clipboard-write']);
      await actions.getByLabel('Copy image address').click();
      await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(baseURL+raw);
    }
    const next=page.waitForEvent('download');
    await actions.getByLabel('Download original').click();
    const download=await next;
    expect(download.suggestedFilename()).toBe('shore.png');
    expect(readFileSync(await download.path())).toEqual(readFileSync('../gitbucket-markdown-plugin/tests/pictures/images/shore.png'));
  });
}

test('Private picture on a branch with a slash',async({page,request})=>{
  const privatePath='/mira/pictures-private/blob/feature/pictures/images/tree.png';
  // GitBucket remembers a sign-in redirect in the anonymous session.
  const denied=await request.get(privatePath,{maxRedirects:0});
  expect([302,401,403,404]).toContain(denied.status());
  if(denied.status()===302) expect(new URL(denied.headers().location).pathname).toMatch(/^\/signin/);
  await login(page);
  await page.goto(privatePath);
  await expect(page.locator('.gbp-image-preview img')).toBeVisible();
});

test.describe('Touch raster files',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  for(const colorScheme of ['light','dark'] as const){
    test('Pinch, drag and expand '+colorScheme,async({page,browserName,context})=>{
      test.skip(browserName!=='chromium','Chromium native touch protocol');
      await page.emulateMedia({colorScheme});
      await page.goto(path+'shore.png');
      const box=page.locator('.gbp-image-preview');
      const pane=box.locator('.gbp-photo-output');
      await expect(box.locator('.gbp-mm-percent')).toHaveText('18%');
      const bounds=await pane.boundingBox();
      const y=bounds!.y+bounds!.height/2;
      const client=await context.newCDPSession(page);
      for(const d of [40,60,80]){
        await client.send('Input.dispatchTouchEvent',{type:d===40?'touchStart':'touchMove',
          touchPoints:[-d,d].map((offset,id)=>({id,x:195+offset,y}))});
      }
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect(box.locator('.gbp-mm-percent')).toHaveText('36%');
      const start=await pane.evaluate(e=>e.scrollLeft);
      for(const x of [260,210,160,110]){
        await client.send('Input.dispatchTouchEvent',{type:x===260?'touchStart':'touchMove',touchPoints:[{x,y}]});
      }
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect.poll(()=>pane.evaluate(e=>e.scrollLeft)).toBeGreaterThan(start);
      await box.getByLabel('Expand image').tap();
      await expect(page.locator('.gbp-photo')).toHaveCSS('width','390px');
      await page.getByLabel('Close dialog').tap();
    });
  }
});
