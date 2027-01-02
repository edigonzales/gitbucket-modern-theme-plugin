import { test, expect, type Locator } from '@playwright/test';
import { login, repo } from './primer/support';

async function checkPreview(editor: Locator) {
  const field = editor.locator('textarea');
  await field.fill('**Parcel** description');
  await field.evaluate((n:HTMLTextAreaElement)=>n.setSelectionRange(2,8));
  const aligned = () => editor.evaluate(box=>{
    const active = box.querySelector('a[aria-pressed=true]')!;
    return active.getBoundingClientRect().bottom === box.querySelector('.nav-tabs')!.getBoundingClientRect().bottom &&
      getComputedStyle(active).backgroundColor === getComputedStyle(box).backgroundColor;
  });
  await expect.poll(aligned).toBe(true);
  const height = (await editor.boundingBox())!.height;
  await field.press('Control+Shift+p');
  await expect(editor.locator('.markdown-body strong')).toHaveText('Parcel');
  await expect.poll(aligned).toBe(true);
  expect((await editor.boundingBox())!.height).toBeCloseTo(height,0);
  await editor.locator('[id^=preview]').first().press('Control+Shift+p');
  await expect(field).toBeFocused();
  expect(await field.evaluate((n:HTMLTextAreaElement)=>n.value.slice(n.selectionStart,n.selectionEnd))).toBe('Parcel');
}

for (const colorScheme of ['light','dark'] as const) {
  test('discussion layout and live previews '+colorScheme,async({page},info)=>{
    await page.emulateMedia({colorScheme});
    await login(page);
    for (const path of ['/issues/new','/compare/main...feature/parcel-metrics','/issues/1','/pull/3','/pull/3/files']) {
      await page.goto(repo+path,{waitUntil:'networkidle'});
      const review = path.endsWith('files');
      if (review) await page.locator('.add-comment').first().evaluate((n:HTMLElement)=>n.click());
      const editor=page.locator('.gbp-md:visible').first();
      await expect(editor).toBeVisible();
      await checkPreview(editor);
      if (path==='/issues/1'||review) await editor.screenshot({path:info.outputPath((review?'review':'issue')+'-'+colorScheme+'.png')});
      for (const width of [390,320]) {
        await page.setViewportSize({width,height:780});
        await expect(editor.locator('.gbp-md-kebab-horizontal')).toBeVisible();
        await expect.poll(()=>editor.evaluate(n=>n.scrollWidth-n.clientWidth)).toBeLessThanOrEqual(1);
        await editor.locator('.gbp-md-kebab-horizontal').click();
        await expect(editor.locator('.gbp-md-extra')).toBeVisible();
        if(width===320 && path==='/issues/1') await editor.screenshot({path:info.outputPath('mobile-'+colorScheme+'.png')});
        await page.keyboard.press('Escape');
        await expect(editor.locator('.gbp-md-extra')).toBeHidden();
      }
      await checkPreview(editor);
      await page.setViewportSize({width:1440,height:900});
    }
  });

  test('formatting, list continuation, preview errors and edit '+colorScheme,async({page})=>{
    await page.emulateMedia({colorScheme});
    await login(page);
    await page.goto(repo+'/issues/1');
    const editor=page.locator('.gbp-md:visible').first();
    const field=editor.locator('textarea');
    for(const [key,value] of [['Control+b','**abc**'],['Meta+i','*abc*'],['Control+k','[abc]()'],['Meta+e','`abc`']]) {
      await field.fill('abc');
      await field.selectText();
      await field.press(key);
      await expect(field).toHaveValue(value);
    }
    await field.fill('a\nb');
    await field.selectText();
    await editor.locator('.fa-code').click();
    await expect(field).toHaveValue('```\na\nb\n```');
    for (const [line,next] of [['- first','- '],['12. item','13. '],['- [x] task','- [ ] ']]) {
      await field.fill(line);
      await field.press('Enter');
      await expect(field).toHaveValue(line+'\n'+next);
      await field.press('Enter');
      await expect(field).toHaveValue(line+'\n');
    }
    await field.fill('GitBucket');
    await field.selectText();
    await field.evaluate(n=>{
      const data=new DataTransfer();
      data.setData('text/plain','https://example.org/');
      // Firefox can discard the supplied DataTransfer on synthetic ClipboardEvents.
      const event=new Event('paste',{cancelable:true,bubbles:true});
      Object.defineProperty(event,'clipboardData',{value:data});
      n.dispatchEvent(event);
    });
    await expect(field).toHaveValue('[GitBucket](https://example.org/)');
    await page.route('**/_preview',route=>route.fulfill({status:503}),{times:1});
    await editor.getByText('Preview',{exact:true}).click();
    await expect(editor.locator('.markdown-body')).toContainText('Could not load');
    await editor.getByText('Write',{exact:true}).click();
    await expect(field).toHaveValue('[GitBucket](https://example.org/)');
    await field.fill('');
    await editor.getByText('Preview',{exact:true}).click();
    await expect(editor.locator('.markdown-body')).toHaveText('Nothing to preview');
    await editor.getByText('Write',{exact:true}).click();
    for(const icon of ['mention','hash','smiley']) {
      await field.fill('');
      await editor.locator('.gbp-md-'+icon).click();
      await expect(page.locator('.gbp-complete')).toBeVisible();
      await field.press('Escape');
    }
    await page.locator('.issue-comment-box .octicon-pencil').first().click();
    await checkPreview(page.locator('#issueContent .gbp-md'));
    await page.locator('#cancel-issue').click();
    await page.locator('.issue-comment-box .octicon-pencil').nth(1).click();
    await checkPreview(page.locator('[id^=commentContent-] .gbp-md').first());
  });
}

test.describe('isolated discussion writes',()=>{
  test.skip(process.env.DISPOSABLE_MARKDOWN!=='1','Requires disposable seed');
  for(const colorScheme of ['light','dark'] as const) {
    test('files, progress, retry and posting '+colorScheme,async({page})=>{
      await page.emulateMedia({colorScheme});
      await login(page);
      await page.goto(repo+'/issues/1',{waitUntil:'networkidle'});
      const editor=page.locator('.gbp-md:visible').first();
      const field=editor.locator('textarea');
      const status=editor.locator('.gbp-md-status');
      const choose=async()=>{
        const chooser=page.waitForEvent('filechooser');
        await editor.locator('.clickable').press('Enter');
        await (await chooser).setFiles({name:'fixture.txt',mimeType:'text/plain',buffer:Buffer.from('Demo')});
      };
      let release!:()=>void;
      const gate=new Promise<void>(resolve=>{release=resolve});
      await page.route('**/upload/file/**',async r=>{await gate;await r.fulfill({status:503})},{times:1});
      await choose();
      await expect(status).toContainText('Uploading');
      release();
      await expect(status).toContainText('could not be uploaded');
      await choose();
      await expect(field).toHaveValue(/fixture.txt.*_attached/);
      await expect(status).toBeEmpty();
      await field.evaluate(n=>{
        const data=new DataTransfer();
        data.items.add(new File(['text'],'drop.txt',{type:'text/plain'}));
        n.dispatchEvent(new DragEvent('drop',{dataTransfer:data,bubbles:true,cancelable:true}));
      });
      await expect(field).toHaveValue(/drop.txt.*_attached/);
      await field.evaluate(n=>{
        const data=new DataTransfer();
        const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRwoAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
        data.items.add(new File([png],'paste.png',{type:'image/png'}));
        n.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
      });
      await expect(field).toHaveValue(/!\[paste\].*_attached/);
      for (const path of ['/issues/1','/pull/3','/pull/3/files']) {
        await page.goto(repo+path,{waitUntil:'networkidle'});
        if(path.endsWith('files')) await page.locator('.add-comment').first().evaluate((n:HTMLElement)=>n.click());
        const message='Synthetic test '+Date.now();
        await field.fill(message);
        await field.press(colorScheme==='light'?'Control+Enter':'Meta+Enter');
        await expect(page.locator('.markdown-body:visible').filter({hasText:message}).first()).toBeVisible();
      }
    });
  }
});
