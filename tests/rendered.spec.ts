import { test, expect, type Locator } from '@playwright/test';
import { login, repo } from './primer/support';

const sample = [
  '## Setup', '> Ordinary quotation', 'Text with **bold** and `code`.',
  ...['NOTE','TIP','IMPORTANT','WARNING','CAUTION'].map(type=>'> [!'+type+']\n> Use **Markdown**.'),
  '- [x] Import\n- [ ] Validate',
  '| Name | Value |\n| --- | --- |\n| Key | Value |',
  '```js\nconst count = 42;\n```',
  '```\n> [!NOTE]\n```'
].join('\n\n');

async function verify(box: Locator) {
  await expect(box.locator('.gbp-render-title')).toHaveText(['Note','Tip','Important','Warning','Caution']);
  await expect(box.locator('.gbp-render-callout strong')).toHaveCount(5);
  await expect(box.locator('blockquote:not(.gbp-render-callout)')).toHaveText('Ordinary quotation');
  await expect(box.locator('.gbp-render-code')).toHaveCount(2);
  await expect(box.locator('pre').last()).toHaveText('> [!NOTE]');
  await expect(box.locator('pre .kwd').first()).toHaveText('const');
  await expect(box.locator('.task-list-item-checkbox')).toHaveCount(2);
  await expect(box.locator('table th').first()).toHaveCSS('padding','6px 13px');
  expect(await box.locator("table").evaluate(t=>getComputedStyle(t).borderTopColor===getComputedStyle(t.querySelector("td")!).borderTopColor)).toBe(true);
  await expect(box).toHaveCSS('font-size','14px');
  await expect(box.locator('h2')).toHaveCSS('font-size','21px');
  const colors = await box.locator('.gbp-render-callout').evaluateAll(nodes=>nodes.map(n=>{
    const title=n.querySelector('.gbp-render-title')!;
    if (getComputedStyle(n,'::before').content!=='none' ||
        getComputedStyle(title,'::before').maskImage==='none' ||
        getComputedStyle(title).color!==getComputedStyle(n).borderLeftColor) throw Error('Unexpected alert icon or colour');
    return getComputedStyle(title).color;
  }));
  expect(new Set(colors).size).toBe(5);
}

for(const colorScheme of ['light','dark'] as const) {
  test('Rendered Markdown '+colorScheme,async({page},info)=>{
    await page.emulateMedia({colorScheme});
    await login(page);
    await page.goto(repo+'/issues/1');
    const editor=page.locator('.gbp-md:visible').first();
    const field=editor.locator('textarea');
    const marker='Render check '+Date.now();
    const source=sample+'\n\n'+marker;
    await field.fill(source);
    const preview=editor.locator('.markdown-body');
    for(const width of [1440,390]) {
      await page.setViewportSize({width,height:900});
      await editor.getByText('Preview',{exact:true}).click();
      await verify(preview);
      await preview.screenshot({path:info.outputPath('preview-'+width+'-'+colorScheme+'.png')});
      await editor.getByText('Write',{exact:true}).click();
      await expect(field).toHaveValue(source);
    }
    const cells=Array(12).fill('Column').join('|');
    await field.fill('|'+cells+'|\n|'+Array(12).fill('---').join('|')+'|\n|'+cells+'|\n\n```\n'+'x'.repeat(200)+'\n```');
    await editor.getByText('Preview',{exact:true}).click();
    for(const tag of ['table','pre']) {
      const block=preview.locator(tag==='table'?'.gbp-table-scroll':tag);
      await expect(block).toHaveCount(1);
      await expect.poll(()=>block.evaluate(n=>n.scrollWidth>n.clientWidth)).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    await editor.getByText('Write',{exact:true}).click();
    await field.fill(source);
    if(process.env.DISPOSABLE_RENDER==='1'){
      await field.press('Control+Enter');
      const posted=page.locator('.issue-comment-box > .markdown-body').filter({hasText:marker}).last();
      await verify(posted);
    }
  });

  test('Rendered document '+colorScheme,async({page,context,browserName},info)=>{
    test.skip(process.env.DISPOSABLE_RENDER!=='1','Requires isolated render-check fixture');
    if(browserName==='chromium') await context.grantPermissions(['clipboard-read','clipboard-write']);
    await page.emulateMedia({colorScheme});
    for(const path of ['/mira/render-check','/mira/render-check/blob/main/README.md']){
      await page.goto(path,{waitUntil:'networkidle'});
      const doc=page.locator('.markdown-body').first();
      await expect(doc.locator('.gbp-render-callout')).toHaveCount(5);
      await expect(doc.locator('h1 a[href]')).toHaveCount(1);
      const anchor=doc.locator('h1 .gbp-render-link');
      await anchor.focus();
      await expect(anchor).toHaveCSS('opacity','1');
      await anchor.press('Enter');
      await expect(page).toHaveURL(/#parcel-inventory$/);
      if(browserName==='chromium'){
        const copy=doc.getByRole('button',{name:'Copy code'}).first();
        await copy.click();
        await expect(doc.getByRole('button',{name:'Copied!'})).toBeVisible();
        expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('const parcels');
      }
      for(const width of [1440,1024,390,320]){
        await page.setViewportSize({width,height:844});
        await expect(doc).toHaveCSS('padding',width<768?'16px':'32px');
        await expect(doc.locator('li').first()).toHaveCSS('line-height','24px');
        expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
        if(width===390 || width===1440) await doc.screenshot({path:info.outputPath('document-'+width+'-'+colorScheme+'.png')});
      }
    }
  });
}

test('Review preview distinguishes the surrounding diff from nested Markdown',async({page})=>{
  await login(page);
  await page.goto(repo+'/pull/3/files',{waitUntil:'networkidle'});
  await page.locator('.add-comment').first().evaluate((n:HTMLElement)=>n.click());
  const editor=page.locator('.gbp-md:visible').first();
  await editor.locator('textarea').fill('> [!IMPORTANT]\n> Sample content.\n\n```js\nconst answer = 42;\n```');
  await editor.getByText('Preview',{exact:true}).click();
  const title=editor.locator('.gbp-render-title');
  await expect(title).toHaveText('Important');
  await expect(editor.getByRole('button',{name:'Copy code'})).toHaveCount(1);
  await page.emulateMedia({colorScheme:'light'});
  const light=await title.evaluate(n=>getComputedStyle(n).color);
  await page.emulateMedia({colorScheme:'dark'});
  await expect(title).not.toHaveCSS('color',light);
  await expect(title).toHaveCSS('font-size','14px');
});
