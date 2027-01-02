import { test, expect, type Locator } from '@playwright/test';
import { login, repo } from './primer/support';

const handbook='/mira/handbook';
async function rendered(box:Locator,count:number){
  await expect.poll(()=>box.locator('.gbp-graphic img').evaluateAll(nodes=>
    nodes.filter(i=>i instanceof HTMLImageElement && i.complete && i.naturalWidth && !i.hidden).length),
    {timeout:30000}).toBe(count);
}
test.describe('Technical documents',()=>{
  test.skip(process.env.DISPOSABLE_HANDBOOK!=='1','Needs isolated handbook fixture');
  test('README syntax, theme switch and mobile controls',async({page,browserName},info)=>{
    const external:string[]=[];
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.protocol.startsWith('http') && u.origin!==process.env.GITBUCKET_URL) {
        external.push(u.host);return r.abort();
      }
      return r.continue();
    });
    await page.emulateMedia({colorScheme:'light'});
    await page.goto(handbook);
    const doc=page.locator('.markdown-body').first();
    await rendered(doc,21);
    await expect(doc.locator('table').nth(1).locator('th')).toHaveCount(2);
    await expect(doc.locator('td').nth(3)).toHaveText('aktiv | inaktiv');
    await expect(doc.locator('table').nth(1).locator('td code')).toHaveText('A|B');
    await expect(doc.locator('del')).toHaveCount(2);
    await expect(doc.locator('.gbp-footnote a')).toHaveText(['1','1','2']);
    await expect(doc.locator('.gbp-footnotes li')).toHaveCount(2);
    await expect(doc.locator('.gbp-footnotes strong')).toHaveText('Baumkataster');
    await expect(doc.locator('.gbp-foot-back')).toHaveCount(3);
    await expect(doc.locator('a#import')).toHaveCount(1);
    await expect(doc.locator('h2#prüfung--test-1')).toHaveCount(1);
    await expect(doc.locator('pre.lang-text')).toContainText('$kein TeX$ ~kein Durchstreichen~ [^modell] \\|');
    await expect(doc.locator('.gbp-swatch')).toHaveCount(0);
    await expect(doc.getByText('Weitere Bildtests')).toHaveAttribute('href',/handbook\/blob\/main\/pictures\/README.md$/);
    await expect(doc.locator('img[alt="Baum"]')).toHaveAttribute('src',/handbook\/raw\/main\/pictures\/images\/tree.png$/);
    await doc.locator('.gbp-footnote a').nth(1).click();
    await expect(page).toHaveURL(/#fn-1$/);
    await doc.locator('.gbp-foot-back').nth(1).click();
    await expect(page).toHaveURL(/#fnref-1-2$/);
    const diagram=doc.locator('.gbp-mermaid').first();
    const original=await diagram.locator('img').getAttribute('src');
    await diagram.getByRole('button',{name:'Show source',exact:true}).click();
    await expect(diagram.locator('pre')).toContainText('flowchart LR');
    await diagram.getByRole('button',{name:'Show diagram',exact:true}).click();
    if(browserName==='chromium'){
      await page.context().grantPermissions(['clipboard-read','clipboard-write']);
      await diagram.getByRole('button',{name:'Copy Mermaid code',exact:true}).click();
      expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('INTERLIS');
      await diagram.getByRole('button',{name:'Expand diagram'}).click();
      const modal=page.getByRole('dialog',{name:'Mermaid diagram'});
      await modal.getByRole('button',{name:'Full screen',exact:true}).click();
      await expect(modal.getByRole('button',{name:'Exit full screen'})).toBeVisible();
      await modal.getByRole('button',{name:'Exit full screen'}).click();
      await modal.getByRole('button',{name:'Close dialog'}).click();
    }
    for(const colorScheme of ['light','dark'] as const){
      await page.emulateMedia({colorScheme});
      if(colorScheme==='dark') await expect.poll(async()=>await diagram.locator('img').getAttribute('src')!==original).toBe(true);
      await rendered(doc,21);
      for(const width of [1440,390,320]){
        await page.setViewportSize({width,height:900});
        await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
        await expect.poll(()=>doc.evaluate(d=>d.scrollWidth-d.clientWidth)).toBeLessThanOrEqual(1);
        if(width!==320) await doc.screenshot({path:info.outputPath('readme-'+width+'-'+colorScheme+'.png')});
      }
    }
    expect(external).toEqual([]);
  });
  for(const colorScheme of ['light','dark'] as const){
    test('Discussion preview and fallback '+colorScheme, async({page},info)=>{
      await login(page);
      await page.emulateMedia({colorScheme});
      await page.goto(repo+'/issues/1');
      const editor=page.locator('.gbp-md:visible').first();
      const source=['`#0969da` `rgb(26, 127, 55)` `hsl(354, 75%, 47%)` `#xyz`',
        'Distance $x^2$ and ~old~.[^1]','[^1]: Checked','```mermaid\nflowchart LR\nA-->B\n```',
        '```mermaid\ninvalid diagram\n```','```math\n\\frac{\n```'].join('\n\n');
      await editor.locator('textarea').fill(source);
      await editor.getByText('Preview',{exact:true}).click();
      const preview=editor.locator('.markdown-body');
      await rendered(preview,2);
      await expect(preview.locator('.gbp-swatch')).toHaveCount(3);
      await expect(preview.locator('.gbp-swatch').first()).toHaveCSS('background-color','rgb(9, 105, 218)');
      await expect(preview.locator('.gbp-graphic-status').filter({hasText:'Cannot render'})).toHaveCount(2);
      await expect(preview.locator('.gbp-mermaid pre').last()).toBeVisible();
      await expect(preview.locator('.gbp-footnote a')).toHaveText('1');
      await preview.screenshot({path:info.outputPath('discussion-'+colorScheme+'.png')});
      await editor.getByText('Write',{exact:true}).click();
      await expect(editor.locator('textarea')).toHaveValue(source);
    });
  }
});

test('Pull request preview, code literals and local paths',async({page})=>{
  await login(page);
  await page.goto(repo+'/pull/3/files',{waitUntil:'networkidle'});
  await page.locator('.add-comment').first().evaluate((el:HTMLElement)=>el.click());
  const editor=page.locator('.gbp-md:visible').first();
  await editor.locator('textarea').fill(['`#123abc` `#not-a-color` $x_1$',
    'A[^n] and B[^n]', '[^n]: Note',
    '```text\n$literal$ [^n] ~code~\n```'].join('\n\n'));
  await editor.getByText('Preview',{exact:true}).click();
  const preview=editor.locator('.markdown-body');
  await expect(preview.locator('.gbp-swatch')).toHaveCount(1);
  await expect(preview.locator('.gbp-foot-back')).toHaveCount(2);
  await expect(preview.locator('pre')).toHaveText('$literal$ [^n] ~code~');
  for(const colorScheme of ['light','dark'] as const){
    await page.emulateMedia({colorScheme});
    await rendered(preview,1);
  }
  const response=await page.request.post(repo+'/_preview',{form:{filename:'docs/guide.md',
    content:'[Up](../README.md) [Top](/README.md) [Here](other.md) [Anchor](#part) ![Icon](/assets/icon.png)',
    enableWikiLink:'false',enableRefsLink:'true',enableLineBreaks:'false',enableTaskList:'false'}});
  const html=await response.text();
  expect(html.match(/\/blob\/main\/README.md/g)).toHaveLength(2);
  expect(html).toContain('/blob/main/docs/other.md');
  expect(html).toContain('href="#part"');
  expect(html).toContain('/raw/main/assets/icon.png');
});

test('Repeated footnotes in saved comments stay local',async({page})=>{
  test.skip(process.env.DISPOSABLE_HANDBOOK!=='1','Writes disposable comments');
  await login(page);
  const marker='Document-'+Date.now();
  for (const index of [1,2]){
    await page.goto(repo+'/issues/1');
    const field=page.locator('.gbp-md:visible textarea').first();
    const label=marker+'-'+index;
    await field.fill(label+'[^x] `#0969da` $x^2$\n\n[^x]: First note');
    await field.press('Control+Enter');
    await expect(page.locator('.issue-comment-box > .markdown-body').filter({hasText:label})).toHaveCount(1);
  }
  await page.reload();
  const bodies=page.locator('.issue-comment-box > .markdown-body').filter({hasText:marker});
  await expect(bodies).toHaveCount(2);
  for (const colorScheme of ['light','dark'] as const){
    await page.emulateMedia({colorScheme});
    for (const box of await bodies.all()){
      await rendered(box,1);
      await expect(box.locator('.gbp-swatch')).toHaveCount(1);
      expect(await box.evaluate(el=>Array.from(el.querySelectorAll('.gbp-footnote a,.gbp-foot-back')).every(a=>
        el.contains(document.getElementById(a.getAttribute('href')!.slice(1)))))).toBeTruthy();
    }
  }
});
