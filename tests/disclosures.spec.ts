import { test, expect, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { login, repo } from './primer/support';

const guide = readFileSync(join(__dirname, '../../gitbucket-markdown-plugin/tests/guide.md'), 'utf8');
async function checkGuide(body: Locator) {
  await expect(body.locator('details')).toHaveCount(3);
  const main = body.locator('details').first();
  await expect(main).toHaveJSProperty('open', true);
  await expect(main.locator('summary strong')).toHaveText('Import instructions');
  await expect(main.locator('var')).toHaveText('region');
  await expect(main.locator('ins')).toHaveText('current municipality');
  await expect(main.locator('samp')).toHaveText('42 parcels');
  await expect(main.locator('table tbody tr')).toHaveCount(2);
  await expect(main.locator(':scope > ul li')).toHaveCount(2);
  await expect(main.locator('pre')).toContainText('const parcels');
  await expect(main.getByRole('button',{name:'Copy code'})).toBeVisible();
  await expect(main.locator('.gbp-render-title')).toHaveText('Note');
  await expect(body.locator('kbd')).toHaveText(['Ctrl','K','Esc']);
  await expect(body.locator('code').last()).toHaveText('<kbd>');
  const inner=main.locator('details');
  await expect(inner).toHaveJSProperty('open',false);
  await inner.locator('summary').press('Enter');
  await expect(inner.locator('li')).toHaveCount(2);
  await expect(inner.locator('li').first()).toBeVisible();
  await inner.locator('summary').press('Space');
  await expect(inner).toHaveJSProperty('open',false);
}

for(const colorScheme of ['light','dark'] as const) {
  test('Keyboard and disclosure sections '+colorScheme,async({page},info)=>{
    await page.emulateMedia({colorScheme});
    await login(page);
    await page.goto(repo+'/issues/1');
    const editor=page.locator('.gbp-md:visible').first();
    const field=editor.locator('textarea');
    const marker='Guide '+Date.now();
    await field.fill(guide+'\n\n'+marker);
    await editor.getByText('Preview',{exact:true}).click();
    const preview=editor.locator('.markdown-body');
    await checkGuide(preview);
    await editor.getByText('Write',{exact:true}).click();
    await expect(field).toHaveValue(guide+'\n\n'+marker);
    if(process.env.DISPOSABLE_DETAILS==='1'){
      await field.press('Control+Enter');
      await checkGuide(page.locator('.issue-comment-box > .markdown-body').filter({hasText:marker}).last());
      for(const path of ['/mira/disclosures','/mira/disclosures/blob/main/guide.markdown']){
        await page.goto(path);
        const doc=page.locator('.markdown-body').first();
        await checkGuide(doc);
        for (const width of [1440,1024,390,320]) {
          await page.setViewportSize({width,height:900});
          const summary=doc.locator('summary').last();
          await summary.click();
          await expect(doc.locator('kbd').last()).toBeVisible();
          if(width<768) expect((await summary.boundingBox())!.height).toBeGreaterThanOrEqual(44);
          expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
          await summary.click();
          await summary.blur();
          if(width===1440||width===390) await doc.screenshot({path:info.outputPath('guide-'+width+'-'+colorScheme+'.png')});
        }
      }
    }
  });
}

test('Literal examples and selected attributes',async({page})=>{
  await login(page);
  await page.goto(repo+'/issues/new');
  const editor=page.locator('.gbp-md:visible').first();
  const source=['<details open title="unused"><summary>Example</summary>', '<kbd style="color:blue" title="unused">Enter</kbd>',
    '```html\n<details><summary>Example</summary></details>\n```', '</details>', 'Outside'].join('\n\n');
  await editor.locator('textarea').fill(source);
  await editor.getByText('Preview',{exact:true}).click();
  const output=editor.locator('.markdown-body');
  await expect(output.locator('details')).toHaveCount(1);
  await expect(output.locator('pre')).toContainText('<details><summary>Example</summary></details>');
  await expect(output.locator('details[title],kbd[title],kbd[style]')).toHaveCount(0);
  await expect(output.locator('details')).not.toContainText('Outside');
});

test('GitBucket references work inside and outside details',async({page})=>{
  await login(page);
  await page.goto(repo+'/issues/1');
  const editor=page.locator('.gbp-md:visible').first();
  await editor.locator('textarea').fill('@alex #1\n\n<details open>\n<summary>References</summary>\n\n@alex #1\n\n</details>');
  await editor.getByText('Preview',{exact:true}).click();
  const output=editor.locator('.markdown-body');
  await expect(output.locator('details')).toBeVisible();
  for(const selector of [':scope > p','details > p']){
    const line=output.locator(selector);
    await expect(line.locator('a').first()).toHaveJSProperty('href',new URL('/alex',page.url()).href);
    await expect(line.locator('a').last()).toHaveJSProperty('href',new URL(repo+'/issues/1',page.url()).href);
  }
});
