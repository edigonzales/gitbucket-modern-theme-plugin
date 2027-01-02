import {test,expect,type Locator} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {login,repo} from './primer/support';

test.skip(process.env.DISPOSABLE_HANDBOOK!=='1','Requires the shared handbook');
const handbook='/mira/handbook';
const sample='// Messwerte < 0 ignorieren\nfunction valid(value) {\n\treturn value >= 0 && value < 100;  \n}\n\nconst label = "Äste & Blätter";\n';
const action=(box:Locator,name:string)=>box.getByRole('button',{name,exact:true});
for(const colorScheme of ['light','dark'] as const){
  test('Grammar and literal exports '+colorScheme,async({page,browserName},info)=>{
    await page.emulateMedia({colorScheme});
    await page.goto(handbook);
    const code=page.locator('.gbp-render-code');
    const js=code.filter({has:page.locator('pre.lang-js')});
    await expect(js.locator('.gbp-token-function')).toHaveText('valid');
    await expect(js.locator('.gbp-token-comment')).toHaveText('// Messwerte < 0 ignorieren');
    const fg=await js.locator('pre').evaluate(n=>getComputedStyle(n).color);
    await expect(js.locator('.gbp-token-punctuation').first()).toHaveCSS('color',fg);
    await expect(js.locator('.gbp-token-comment')).not.toHaveCSS('color',fg);
    await expect(page.locator('.lang-ili .kwd').first()).toHaveText('INTERLIS');
    await expect(page.locator('.lang-interlis .gbp-token-comment')).toContainText('optional.');
    await expect(page.locator('.lang-ili .gbp-token-type')).toHaveText('TEXT');
    await expect(page.locator('.lang-unbekannt span')).toHaveCount(0);
    await expect(page.locator('.lang-html a')).toHaveCount(0);
    await expect(page.locator('.lang-diff .gbp-token-inserted-sign').last()).toContainText('Hoehe');
    for(const lang of ['typescript','java','scala','python','sql','json','yaml','xml','html','bash','dockerfile']){
      await expect(page.locator('pre.lang-'+lang).first().locator('span').first()).toBeAttached();
    }
    expect(await js.locator('pre').textContent()).toBe(sample);
    if(browserName==='chromium'){
      await page.context().grantPermissions(['clipboard-read','clipboard-write']);
      await action(js,'Copy code').click();
      await expect(action(js,'Copied!')).toBeVisible();
      expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(sample);
    }
    for(const [lang,file] of [['js','example.js'],['ili','example.ili'],['dockerfile','Dockerfile'],['unbekannt','example.txt']]){
      const box=code.filter({has:page.locator('pre.lang-'+lang)});
      await action(box,'Code actions').click();
      const wait=page.waitForEvent('download');
      await action(box,'Download code').click();
      const download=await wait;
      expect(download.suggestedFilename()).toBe(file);
      const path=info.outputPath(file);
      await download.saveAs(path);
      expect(readFileSync(path,'utf8')).toBe(await box.locator('pre').textContent());
    }
  });
  test('Code keyboard, wrap and dialog '+colorScheme,async({page})=>{
    await page.emulateMedia({colorScheme});
    await page.goto(handbook);
    const box=page.locator('.gbp-render-code:has(pre.lang-sh)');
    const pre=box.locator('pre');
    const menu=action(box,'Code actions');
    for(const width of [390,320,1200]){
      await page.setViewportSize({width,height:820});
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      await expect(box).toHaveClass(/more-right/);
      await menu.press('Enter');
      await expect(action(box,'Wrap lines')).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(action(box,'Download code')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
      await menu.click();
      await action(box,'Wrap lines').click();
      await expect.poll(()=>pre.evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1);
      await menu.click();
      await action(box,'Wrap lines').click();
      await pre.evaluate(n=>n.scrollLeft=120);
      await expect(box).toHaveClass(/more-left/);
      await menu.click();
      await action(box,'Expand code').click();
      const dialog=page.getByRole('dialog',{name:'Bash code'});
      const view=dialog.locator('pre');
      await expect(view).toHaveCSS('font-size','12px');
      await expect(view).toHaveCSS('line-height','20px');
      await action(dialog,'Line numbers').click();
      await action(dialog,'Wrap lines').click();
      await expect(view).toHaveClass(/numbered/);
      await expect.poll(()=>view.evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(menu).toBeFocused();
      expect(await pre.evaluate(n=>n.scrollLeft)).toBeGreaterThan(0);
      await pre.evaluate(n=>n.scrollLeft=0);
    }
    await page.getByText('Umfangreiches Messprotokoll öffnen',{exact:true}).click();
    const long=page.locator('details .gbp-render-code:has(.lang-sql)');
    await action(long,'Code actions').click();
    await action(long,'Expand code').click();
    await expect(page.locator('.gbp-code-line')).toHaveCount(64);
    await page.getByRole('dialog',{name:'SQL code'}).getByRole('button',{name:'Close dialog'}).click();
  });
  test('Live Markdown preview '+colorScheme,async({page})=>{
    await login(page);
    await page.emulateMedia({colorScheme});
    await page.goto(repo+'/issues/1');
    const editor=page.locator('.gbp-md:visible').first();
    await editor.locator('textarea').fill('```js\n'+sample+'```\n\n```ili\nINTERLIS 2.4;\n```');
    await editor.getByText('Preview',{exact:true}).click();
    await expect(editor.locator('pre.lang-ili .kwd')).toHaveText('INTERLIS');
    expect(await editor.locator('pre.lang-js').textContent()).toBe(sample);
  });
}
