import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

test.skip(process.env.DISPOSABLE_HANDBOOK!=='1','Requires the shared Markdown fixture');
for (const colorScheme of ['light','dark'] as const) {
  test('MathML, source, SVG and errors '+colorScheme,async({page,browserName},info)=>{
    await page.emulateMedia({colorScheme});
    await page.goto('/mira/handbook');
    const formulas=page.locator('.gbp-math');
    await expect(formulas).toHaveCount(8);
    await expect(page.locator('.gbp-inline math')).toHaveCount(5);
    await expect(page.locator('.gbp-inline button')).toHaveCount(0);
    await expect(page.locator('.gbp-inline .gbp-graphic-status').last()).toHaveText('Invalid TeX');
    await expect(formulas.last().locator('.gbp-graphic-status')).toContainText('Cannot render');
    await expect(formulas.last().locator('pre')).toBeVisible();
    await expect(formulas.last().locator('.gbp-mm-download')).toBeDisabled();
    await expect(formulas.locator('math')).toHaveCount(7);
    await expect(formulas.first().locator('math mfrac')).toHaveCount(1);
    const file=await page.context().newPage();
    for(let i=0;i<7;i++){
      const box=formulas.nth(i);
      await expect(box).toHaveCSS('border-top-width','0px');
      await box.hover();
      const code=box.locator('pre,.gbp-math-block');
      await box.locator('.gbp-mm-code').click();
      await expect(code).toBeVisible();
      if(i===0 && browserName==='chromium'){
        await page.context().grantPermissions(['clipboard-read','clipboard-write']);
        await box.locator('.gbp-mm-copy').click();
        expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await code.textContent());
      }
      await box.locator('.gbp-mm-eye').click();
      await expect(box.locator('img')).toBeVisible();
      const waiting=page.waitForEvent('download');
      await box.locator('.gbp-mm-download').click();
      const download=await waiting;
      expect(download.suggestedFilename()).toBe('formula.svg');
      const path=info.outputPath('formula-'+i+'.svg');
      await download.saveAs(path);
      const svg=readFileSync(path,'utf8');
      expect(svg).not.toMatch(/<script|<foreignObject|<image|<a | on\w+=|@import|url\(/i);
      expect(svg).toContain(colorScheme==='light'?'#ffffff':'#0d1117');
      await file.goto('file://'+path);
      await expect(file.locator('parsererror')).toHaveCount(0);
      expect(await file.locator('svg path').count()).toBeGreaterThan(0);
    }
    await file.close();
    const first=formulas.first();
    await page.mouse.move(0,0);
    await first.locator('.gbp-mm-code').focus();
    await expect(first.locator('.gbp-mm-actions')).toHaveCSS('opacity','1');
    const expand=first.locator('.gbp-mm-screen-full');
    await expand.press('Enter');
    const dialog=page.getByRole('dialog',{name:'Formula'});
    await expect(dialog).toBeVisible();
    await page.keyboard.press('+');
    await expect(dialog.locator('.gbp-mm-percent')).toHaveText('125%');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(expand).toBeFocused();
  });
  test('Mobile formulas '+colorScheme,async({page})=>{
    await page.emulateMedia({colorScheme});
    await page.setViewportSize({width:390,height:844});
    await page.goto('/mira/handbook');
    const matrix=page.locator('.gbp-math').nth(3);
    await expect(matrix.locator('img')).toBeVisible();
    await expect.poll(()=>matrix.locator('.gbp-graphic-output').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    const wide=page.locator('.gbp-math').nth(6);
    const output=wide.locator('.gbp-graphic-output');
    await expect(output.locator('img')).toBeVisible();
    for(const width of [390,320]){
      await page.setViewportSize({width,height:844});
      expect(await output.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeGreaterThan(300);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      const menu=wide.locator('.gbp-mm-kebab-horizontal');
      await menu.click();
      await expect(wide.locator('.gbp-mm-actions')).toBeVisible();
      await wide.locator('.gbp-mm-screen-full').click();
      const modal=page.getByRole('dialog',{name:'Formula'});
      await modal.locator('.gbp-mm-percent').click();
      await modal.locator('.gbp-mm-plus').click();
      await expect(modal.locator('.gbp-mm-percent')).toHaveText('125%');
      await modal.locator('.gbp-mm-x').click();
      await expect(menu).toBeFocused();
      await expect(wide.locator('.gbp-mm-actions')).toBeHidden();
    }
  });
}
test('Formula two-finger zoom with a mobile viewport',async({browser,browserName,baseURL})=>{
  test.skip(browserName!=='chromium','Uses native Chromium touch events');
  const context=await browser.newContext({baseURL,hasTouch:true,isMobile:true,viewport:{width:390,height:860}});
  const page=await context.newPage();
  await page.goto('/mira/handbook');
  const box=page.locator('.gbp-math').first();
  await box.locator('img').waitFor();
  await box.locator('.gbp-mm-kebab-horizontal').tap();
  await box.locator('.gbp-mm-screen-full').tap();
  const pane=page.locator('dialog[open] .gbp-graphic-output');
  await expect(pane).toBeVisible();
  await pane.scrollIntoViewIfNeeded();
  const b=await pane.boundingBox();
  const client=await context.newCDPSession(page);
  for(const d of [40,60,80]){
    await client.send('Input.dispatchTouchEvent',{type:d===40?'touchStart':'touchMove',
      touchPoints:[-d,d].map((offset,id)=>({id,x:b!.x+b!.width/2+offset,y:b!.y+b!.height/2}))});
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(page.locator('dialog[open] .gbp-mm-percent').first()).toHaveText('200%');
  await context.close();
});
