import {test,expect,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';

test.skip(process.env.DISPOSABLE_HANDBOOK!=='1','Requires the Markdown handbook');
async function csv(box:Locator,path:string) {
  const waiting=box.page().waitForEvent('download');
  await box.getByRole('button',{name:'Download CSV'}).click();
  const dl=await waiting;
  expect(dl.suggestedFilename()).toBe('table.csv');
  await dl.saveAs(path);
  return readFileSync(path,'utf8');
}
for(const colorScheme of ['light','dark'] as const) {
  test('Table layout and export '+colorScheme,async({page,browserName},info)=>{
    await page.emulateMedia({colorScheme});
    await page.goto('/mira/handbook');
    const boxes=page.locator('.gbp-md-table');
    await expect(boxes).toHaveCount(5);
    const values=boxes.nth(2);
    const table=values.locator('table');
    await expect(table).toHaveCSS('font-variant-numeric','tabular-nums');
    await expect(table.locator('td').nth(1)).toHaveCSS('text-align','center');
    await expect(table.locator('td').nth(2)).toHaveCSS('text-align','right');
    await expect(table.locator('td').first()).toHaveCSS('padding','6px 13px');
    await page.mouse.move(0,0);
    await expect(values.locator('.gbp-mm-actions')).toHaveCSS('opacity','0');
    await values.locator('.gbp-mm-copy').focus();
    await expect(values.locator('.gbp-mm-actions')).toHaveCSS('opacity','1');
    const data=await csv(values,info.outputPath('values.csv'));
    expect(data.startsWith('\uFEFF"Messpunkt"')).toBe(true);
    expect(data).toContain('"121","-28","12.50"');
    expect(data).toContain('"Brücke","Juni","4","+2","8.05","""Nord"", Abschnitt A"');
    expect(data).toContain('"Kontrolle\r\nausstehend"');
    const mixed=boxes.nth(3);
    await mixed.hover();
    expect(await csv(mixed,info.outputPath('mixed.csv'))).toContain("'=1+2");
    if(browserName==='chromium'){
      await page.context().grantPermissions(['clipboard-read','clipboard-write']);
      async function copy(box:Locator,name:string){
        await box.hover();
        await box.getByRole('button',{name}).click();
        await expect(box.locator('.gbp-mm-actions button').nth(name==='Copy as Markdown'?1:0)).toHaveAttribute('aria-label','Copied');
        return page.evaluate(()=>navigator.clipboard.readText());
      }
      expect(await copy(values,'Copy table as TSV')).toContain('Bahnhof\tMai\t121\t-28\t12.50');
      expect(await copy(mixed,'Copy as Markdown')).toContain('A\\|B');
      expect(await copy(values,'Copy as Markdown')).toContain('| :--- | :---: | ---:');
      expect(await copy(boxes.first(),'Copy as Markdown')).toContain('$\\sqrt[n]');
    }
  });
  test('Scrollable table and sticky dialog '+colorScheme,async({page},info)=>{
    await page.emulateMedia({colorScheme});
    await page.setViewportSize({width:390,height:844});
    await page.goto('/mira/handbook');
    await page.getByText('Kontrollprotokoll mit zwölf Spalten öffnen',{exact:true}).click();
    const box=page.locator('.gbp-md-table').last();
    const scroll=box.locator('.gbp-table-scroll');
    const frame=box.locator('.gbp-table-frame');
    const menu=box.getByRole('button',{name:'Table actions'});
    await expect(scroll).toHaveAttribute('tabindex','0');
    await expect(frame).toHaveClass(/more-right/);
    await scroll.focus();
    await scroll.press('ArrowRight');
    await expect.poll(()=>scroll.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0);
    await expect(frame).toHaveClass(/more-left/);
    await scroll.evaluate(e=>e.scrollLeft=e.scrollWidth);
    await expect(frame).not.toHaveClass(/more-right/);
    await menu.click();
    await menu.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded','false');
    for(const width of [390,320,1024]){
      await page.setViewportSize({width,height:740});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      if(width<768) await menu.click();
      else await box.hover();
      await box.getByRole('button',{name:'Expand table'}).click();
      const dialog=page.getByRole('dialog',{name:'Table',exact:true});
      await expect(dialog).toBeVisible();
      const first=dialog.locator('th').first();
      await expect(first).toHaveCSS('border-top-width','1px');
      await expect(first).toHaveCSS('border-top-left-radius','0px');
      const before=await first.boundingBox();
      const pin=dialog.getByRole('button',{name:'Pin first column'});
      if(await pin.getAttribute('aria-pressed')==='false') await pin.click();
      await scroll.evaluate(e=>e.scrollTo(280,330));
      await expect.poll(()=>scroll.evaluate(e=>e.scrollTop)).toBeGreaterThan(200);
      await expect.poll(async()=>Math.abs((await first.boundingBox())!.x-before!.x)).toBeLessThan(2);
      expect(Math.abs((await first.boundingBox())!.y-before!.y)).toBeLessThan(2);
      await expect(dialog.locator('tbody td').first()).toHaveCSS('position','sticky');
      if(width===390) await dialog.screenshot({path:info.outputPath('dialog.png')});
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      if(width<768) await expect(menu).toBeFocused();
      await expect.poll(()=>scroll.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0);
    }
  });
}
