import {test, expect, type Locator} from '@playwright/test';
import {login,repo} from './primer/support';

const project='/mira/pictures';
async function loaded(image:Locator,file:string,branch='main'){
  await expect.poll(()=>image.evaluate((i:HTMLImageElement)=>
    i.complete && i.naturalWidth ? decodeURIComponent(new URL(i.currentSrc).pathname) : ''
  )).toBe(project+'/raw/'+branch+'/images/'+file);
}

test.describe('Local responsive README',()=>{
  test.skip(process.env.DISPOSABLE_PICTURES!=='1','Requires the pictures fixture');
  for(const scale of [1,2]){
    test.describe('DPR '+scale,()=>{
      test.use({deviceScaleFactor:scale});
      test('Live theme and layout changes',async({page},info)=>{
        await page.goto(project);
        const body=page.locator('.markdown-body').first();
        await expect(body.locator('picture > br')).toHaveCount(0);
        await expect(body.locator('source')).toHaveCount(5);
        const suffix=scale===2?'@2x':'';
        await loaded(body.locator('[alt="Baum"]'),'tree'+suffix+'.webp');
        await body.locator('summary').click();
        await loaded(body.locator('[alt="Fallback"]'),'tree.png');
        await loaded(body.locator('[alt="Bildbreiten"]'),'tree@2x.png');
        for(const width of [1440,1024,390,320]){
          await page.setViewportSize({width,height:900});
          for(const colorScheme of ['light','dark'] as const){
            await page.emulateMedia({colorScheme});
            await loaded(body.locator('[alt="Baumkataster"]'),(width<=600?'mobile':'model')+'-'+colorScheme+suffix+'.png');
            expect(await body.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
            expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
            if(scale===1 && [1440,390].includes(width))
              await body.screenshot({path:info.outputPath('model-'+width+'-'+colorScheme+'.png')});
          }
        }
      });
    });
  }
  test('Editor preview and saved issue comment',async({page,baseURL})=>{
    await login(page);
    await page.goto(repo+'/issues/1');
    const editor=page.locator('.gbp-md:visible').first();
    const field=editor.locator('textarea');
    const marker='Tree-'+Date.now();
    const dir=baseURL+project+'/raw/main/images/';
    await field.fill(['<picture>','<source media="(prefers-color-scheme: dark)" srcset="'+dir+'tree.webp">',
      '<img src="'+dir+'tree.png" alt="'+marker+'">','</picture>','','![Shore-'+marker+']('+dir+'shore.png)'].join('\n'));
    await editor.getByText('Preview',{exact:true}).click();
    for(const saved of [false,true]){
      if(saved){
        await editor.getByText('Write',{exact:true}).click();
        await field.press('Control+Enter');
      }
      const body=saved?page.locator('.issue-comment-box > .markdown-body'):editor.locator('.markdown-body');
      await body.getByRole('button',{name:'Expand image: Shore-'+marker}).click({timeout:10000});
      await loaded(page.locator('.gbp-photo img'),'shore.png');
      await page.keyboard.press('Escape');
      await expect(page.locator('.gbp-photo')).toHaveCount(0);
      for(const colorScheme of ['light','dark'] as const){
        await page.emulateMedia({colorScheme});
        await loaded(body.locator('img[alt="'+marker+'"]'),colorScheme==='dark'?'tree.webp':'tree.png');
      }
    }
  });
  test('Subdirectory and branch with slash',async({page})=>{
    await page.goto(project+'/blob/feature/pictures/docs/guide.markdown');
    await loaded(page.locator('[alt="Repository-Wurzel"]'),'tree.png','feature/pictures');
    for(const colorScheme of ['light','dark'] as const){
      await page.emulateMedia({colorScheme});
      await loaded(page.locator('[alt="Modell"]'),'model-'+colorScheme+'.png','feature/pictures');
    }
  });
});

test('Validate every image candidate in server preview',async({page})=>{
  await login(page);
  const preview=async(content:string)=>{
    const res=await page.request.post(repo+'/_preview',{form:{filename:'guide.md',content,
      enableWikiLink:'false',enableRefsLink:'true',enableLineBreaks:'true',enableTaskList:'true'}});
    expect(res.ok()).toBeTruthy();
    return res.text();
  };
  const bad=['http://example.org/a','file:///a','//example.org/a','javascript:bad','data:image/png;base64,AA',
    'https://user@example.org/a','https://example.org:99999/a','../outside','bad%2fname','bad\\path','java&#x73;cript:bad'];
  const sets=[...bad.map(u=>'ok.png 1x, '+u+' 2x'),'a 1x, b 1.0x','a 20w, b 2x','b 0w','a 2x,','a 2q'];
  const html=await preview([...sets.map(s=>'<picture><source srcset="'+s+'"><img src="ok.png" srcset="'+s+'"></picture>'),
    ...bad.map(u=>'<img src="'+u+'">'),'<source srcset="outside.png">',
    '<picture><source media="invalid" srcset="a"><source type="text/html" srcset="b"><img src="ok.png"></picture>',
    '<img srcset="c 10w" sizes="invalid">'].join('\n\n'));
  expect(html).not.toMatch(/srcset|<source|sizes=|outside|example.org|script:|file:|data:image/i);
  expect(html.match(/ src="/g)).toHaveLength(sets.length+1);
  const good=await preview('<picture><source type="image/avif" srcset="https://example.org/tree.avif 1x, tree.avif 2x" onerror="bad"><img src="tree.png" alt="Tree"></picture>');
  expect(good).toContain('https://example.org/tree.avif 1x, ');
  expect(good).toContain('image/avif');
  expect(good).not.toContain('onerror');
});

test('Wiki path resolution, source order and literal examples',async({request,baseURL})=>{
  const content=[
    '<picture><source srcset="../img/night.png"><img src="../img/day.png"><source srcset="late.png"></picture>',
    '<picture><source srcset="missing-fallback.png"></picture>',
    '<picture><source srcset="bad-fallback.png"><img src="file:///tmp/file"></picture>',
    '```html\n<picture><source srcset="literal.png"></picture>\n```'
  ].join('\n\n');
  const response=await request.post(repo+'/_preview',{form:{filename:'docs/guide.md',content,
    enableWikiLink:'true',enableRefsLink:'true',enableLineBreaks:'true',enableTaskList:'true'}});
  expect(response.ok()).toBeTruthy();
  const html=await response.text();
  expect(html).toContain(baseURL+repo+'/wiki/_blob/img/night.png');
  expect(html).toContain(baseURL+repo+'/wiki/_blob/img/day.png');
  expect(html).not.toMatch(/late\.png|missing-fallback|bad-fallback|file:\/\/\//);
  expect(html).toContain('&lt;source');
  expect(html.match(/<source /g)).toHaveLength(1);
});

test.describe('Markdown image viewer',()=>{
  test.skip(process.env.DISPOSABLE_PICTURES!=='1','Requires the pictures fixture');
  for(const colorScheme of ['light','dark'] as const){
    test('Viewer, current source and fallback '+colorScheme,async({page,browserName,context},info)=>{
      await page.emulateMedia({colorScheme});
      await page.goto(project);
      const body=page.locator('.markdown-body').first();
      await expect(body.locator('.gbp-photo-error')).toHaveText('Historischer Baumbestand');
      await expect(body.locator('.gbp-photo-frame')).toHaveCount(2);
      await expect(body.locator('a img[alt="Verlinktes Modell"]')).toBeVisible();
      const aligned=body.locator('[align=right]');
      await expect(aligned).toHaveCSS('margin-left','20px');
      const button=body.getByRole('button',{name:'Expand image: Baumkataster'});
      await button.press('Enter');
      const dialog=page.locator('dialog.gbp-photo');
      const pane=dialog.locator('.gbp-photo-output');
      const img=pane.locator('img');
      await loaded(img,'model-'+colorScheme+'.png');
      await pane.press('+');
      await expect(dialog.locator('.gbp-mm-percent')).toHaveText('125%');
      await pane.press('0');
      await expect(dialog.locator('.gbp-mm-percent')).toHaveText('100%');
      await pane.press('f');
      for(const width of [1440,1024,390,320]){
        await page.setViewportSize({width,height:800});
        await loaded(img,(width<=600?'mobile':'model')+'-'+colorScheme+'.png');
        await expect.poll(()=>dialog.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
        if(width===390 || width===1440) await dialog.screenshot({path:info.outputPath('viewer-'+width+'-'+colorScheme+'.png')});
      }
      await expect(aligned).toHaveCSS('float','none');
      const other=colorScheme==='light'?'dark':'light';
      await page.emulateMedia({colorScheme:other});
      const filename='mobile-'+other+'.png';
      await loaded(img,filename);
      const ready=page.waitForEvent('download');
      await dialog.locator('.gbp-mm-download').click();
      const file=await ready;
      expect(file.suggestedFilename()).toBe(filename);
      const {readFileSync}=await import('node:fs');
      expect(readFileSync(await file.path())).toEqual(readFileSync('../gitbucket-markdown-plugin/tests/pictures/images/'+filename));
      if(browserName==='chromium'){
        await context.grantPermissions(['clipboard-read','clipboard-write']);
        await dialog.locator('.gbp-mm-copy').click();
        await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe(await img.getAttribute('src'));
      }
      await page.keyboard.press('Escape');
      await expect(button).toBeFocused();
      await page.emulateMedia({colorScheme});
      await body.locator('[alt="Baumreihe am Ufer"]').click();
      await loaded(img,'shore.png');
      await dialog.getByLabel('Image background').selectOption('grid');
      await expect(pane).toHaveCSS('background-image',/repeating-conic-gradient/);
      await dialog.getByLabel('Image background').selectOption(other);
      await expect(pane).toHaveAttribute('data-canvas',other);
      await dialog.locator('.gbp-mm-percent').click();
      await expect.poll(()=>pane.evaluate(e=>e.scrollWidth)).toBe(1800);
      await dialog.locator('.gbp-mm-fit').click();
      await expect.poll(()=>pane.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
      await dialog.locator('.gbp-mm-x').click();
      await expect(dialog).toHaveCount(0);
    });
  }
});

test.describe('Touch images',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  for(const colorScheme of ['light','dark'] as const){
    test('Pinch and pan '+colorScheme,async({page,browserName,context})=>{
      test.skip(browserName!=='chromium'||process.env.DISPOSABLE_PICTURES!=='1','Chromium touch events and isolated fixture');
      await page.emulateMedia({colorScheme});
      await page.goto(project);
      await page.getByRole('button',{name:'Expand image: Baumreihe am Ufer'}).tap();
      const pane=page.locator('.gbp-photo-output');
      await loaded(pane.locator('img'),'shore.png');
      const client=await context.newCDPSession(page);
      for(const d of [40,60,80]){
        await client.send('Input.dispatchTouchEvent',{type:d===40?'touchStart':'touchMove',
          touchPoints:[-d,d].map((offset,id)=>({id,x:195+offset,y:400}))});
      }
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect(page.locator('.gbp-photo .gbp-mm-percent')).toHaveText('43%');
      const start=await pane.evaluate(e=>e.scrollLeft);
      for(const x of [260,210,160,110]){
        await client.send('Input.dispatchTouchEvent',{type:x===260?'touchStart':'touchMove',touchPoints:[{x,y:400}]});
      }
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect.poll(()=>pane.evaluate(e=>e.scrollLeft)).toBeGreaterThan(start);
    });
  }
});
