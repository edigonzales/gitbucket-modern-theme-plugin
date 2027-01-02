import {test,expect,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';

test.skip(process.env.DISPOSABLE_HANDBOOK!=='1','Needs the isolated handbook repository');
const action=(box:Locator,name:string)=>box.getByRole('button',{name,exact:true});
for (const colorScheme of ['light','dark'] as const) {
  test('Mermaid gallery and standalone SVG '+colorScheme,async({page,browserName,context},info)=>{
    await page.emulateMedia({colorScheme});
    await page.goto('/mira/handbook');
    const boxes=page.locator('.markdown-body .gbp-mermaid');
    await expect(boxes).toHaveCount(9);
    const file=await context.newPage();
    for(let i=0;i<9;i++){
      const box=boxes.nth(i);
      await expect(box.locator('img')).toBeVisible({timeout:20000});
      await expect(box).toHaveCSS('border-top-width','0px');
      const dl=page.waitForEvent('download');
      await action(box,'Download SVG').click();
      const download=await dl;
      expect(download.suggestedFilename()).toMatch(/^mermaid-.*\.svg$/);
      const path=info.outputPath('diagram-'+i+'.svg');
      await download.saveAs(path);
      const svg=readFileSync(path,'utf8');
      expect(svg).not.toMatch(/<script|<foreignObject|<image|<a | on\w+=|@import|url\(["']?https?:/i);
      expect(svg).toContain(colorScheme==='light'?'#ffffff':'#0d1117');
      await file.goto('file://'+path);
      await expect(file.locator('parsererror')).toHaveCount(0);
      expect(await file.locator('svg text').count()).toBeGreaterThan(0);
      if(i===1){
        const many=file.locator('.edgeTerminals').filter({hasText:'0..*'});
        await expect(many.locator('text')).toHaveAttribute('text-anchor','start');
      }
      if(browserName==='chromium'){
        await page.mouse.move(1,1);
        await page.keyboard.press('Escape');
        await box.screenshot({path:info.outputPath('diagram-'+i+'-'+colorScheme+'.png')});
        if(i===7)await file.screenshot({path:info.outputPath('export-'+colorScheme+'.png')});
      }
    }
    await file.close();
  });
  test('Mermaid keyboard, pan, zoom and dialog '+colorScheme,async({page},info)=>{
    await page.emulateMedia({colorScheme});
    await page.goto('/mira/handbook');
    const wide=page.locator('.gbp-mermaid').last();
    const pane=wide.locator('.gbp-graphic-output');
    await expect(wide.locator('img')).toBeVisible({timeout:20000});
    await pane.focus();
    await pane.press('+');
    await expect(wide.locator('.gbp-mm-percent')).toHaveText('125%');
    await pane.press('0');
    await expect(wide.locator('.gbp-mm-percent')).toHaveText('100%');
    await pane.evaluate(e=>e.scrollLeft=0);
    await pane.scrollIntoViewIfNeeded();
    const bounds=await pane.boundingBox();
    const x=bounds!.x+200,y=bounds!.y+55;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x-125,y,{steps:4});
    await page.mouse.up();
    await expect.poll(()=>pane.evaluate(e=>e.scrollLeft)).toBeGreaterThan(60);
    await pane.dispatchEvent('wheel',{ctrlKey:true,deltaY:-50,clientX:x,clientY:y});
    await expect(wide.locator('.gbp-mm-percent')).toHaveText('128%');
    await action(wide,'Expand diagram').click();
    const dialog=page.getByRole('dialog',{name:'Mermaid diagram'});
    await expect(dialog).toBeVisible();
    const output=dialog.locator('.gbp-graphic-output');
    await expect.poll(()=>output.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({path:info.outputPath('dialog-'+colorScheme+'.png')});
    for(const width of [390,320]){
      await page.setViewportSize({width,height:800});
      await expect.poll(()=>output.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
      expect(await dialog.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
      await action(dialog,'Reset to 100%').click();
      await expect(dialog.locator('.gbp-mm-percent')).toHaveText('100%');
      await output.focus();
      await page.mouse.move(1,1);
      if(width===390)await page.screenshot({path:info.outputPath('mobile-'+colorScheme+'.png')});
      await action(dialog,'Fit diagram').click();
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(action(wide,'Expand diagram')).toBeFocused();
    await expect(wide.locator('.gbp-mm-percent')).toHaveText('128%');
    for(let i=0;i<13;i++) await pane.press('+');
    await expect(action(wide,'Zoom in')).toBeDisabled();
    for(let i=0;i<15;i++) await pane.press('-');
    await expect(wide.locator('.gbp-mm-percent')).toHaveText('25%');
    await expect(action(wide,'Zoom out')).toBeDisabled();
  });
}

test('Two-finger zoom with a mobile viewport',async({browser,browserName,baseURL})=>{
  test.skip(browserName!=='chromium','Uses native Chromium touch events');
  const context=await browser.newContext({baseURL,hasTouch:true,isMobile:true,viewport:{width:390,height:860}});
  const page=await context.newPage();
  await page.goto('/mira/handbook');
  const pane=page.locator('.gbp-mermaid .gbp-graphic-output').first();
  await expect(pane).toBeVisible();
  await pane.scrollIntoViewIfNeeded();
  const b=await pane.boundingBox();
  const client=await context.newCDPSession(page);
  for(const d of [40,60,80]){
    await client.send('Input.dispatchTouchEvent',{type:d===40?'touchStart':'touchMove',
      touchPoints:[-d,d].map((offset,id)=>({id,x:b!.x+b!.width/2+offset,y:b!.y+b!.height/2}))});
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(page.locator('.gbp-mm-percent').first()).toHaveText('200%');
  await context.close();
});
