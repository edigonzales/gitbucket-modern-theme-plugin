import { test,expect,type Page } from '@playwright/test';
import { login,repo } from './primer/support';

async function editor(page:Page,path='/issues/1') {
  await login(page);
  await page.goto(repo+path,{waitUntil:'networkidle'});
  const field=page.locator('textarea:visible').first();
  await field.evaluate(el=>el.scrollIntoView({block:'center'}));
  return field;
}
async function bounds(page:Page) {
  const list=page.locator('.gbp-complete');
  await expect(list).toBeVisible();
  expect(await list.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
      el.scrollWidth<=el.clientWidth && document.documentElement.scrollWidth<=innerWidth;
  })).toBe(true);
}

for (const colorScheme of ['light','dark'] as const) {
  test.describe('References '+colorScheme,()=>{
    test.use({colorScheme});
    test('Names, titles, keyboard and cache',async({page},info)=>{
      const errors:string[]=[];
      page.on('pageerror',e=>errors.push(e.message));
      const field=await editor(page);
      const list=page.locator('.gbp-complete');
      const selected=list.locator('[aria-selected=true]');
      const requests:string[]=[];
      page.on('request',r=>{if(r.url().includes('/api/v3/repos'+repo+'/')) requests.push(r.url());});
      await field.pressSequentially('Hi @');
      await expect(list.getByRole('option')).toHaveCount(3);
      await expect(selected).toContainText('Alex Beispiel');
      await bounds(page);
      await page.screenshot({path:info.outputPath('people-'+colorScheme+'.png')});
      await field.press('ArrowDown');
      await expect(selected).toContainText('Mira Beispiel');
      await expect(field).toHaveAttribute('aria-activedescendant',await selected.getAttribute('id') as string);
      await field.press('ArrowUp');
      await field.press('Tab');
      await expect(field).toHaveValue('Hi @alex ');
      await expect(field).toBeFocused();
      await field.pressSequentially('@BEIS');
      await expect(list.getByRole('option')).toHaveCount(2);
      await field.press('Escape');
      await expect(list).toHaveCount(0);
      await expect(field).toHaveValue('Hi @alex @BEIS');
      expect(requests.length).toBe(0);
      await field.fill('See #');
      await expect(list).toContainText('INTERLIS model');
      await expect(list.locator('[data-state=Closed]')).toHaveCount(1);
      await expect(list.getByRole('option').last()).toContainText('#2');
      await bounds(page);
      await page.screenshot({path:info.outputPath('references-'+colorScheme+'.png')});
      await field.pressSequentially('MoDEL');
      await expect(selected).toContainText('#2');
      await field.press('Control+j');
      await expect(field).toHaveValue('See #2 ');
      await field.pressSequentially('#municipality tot');
      await expect(list.getByRole('option')).toHaveCount(2);
      await field.press('Escape');
      await field.fill('See #2 ');
      await field.pressSequentially('#3');
      await field.press('Enter');
      await expect(field).toHaveValue('See #2 #3 ');
      expect(requests).toHaveLength(2);
      await page.evaluate(()=>{const t=Date.now();Date.now=()=>t+61000;});
      await field.fill('#model');
      await expect(list).toContainText('#2');
      expect(requests).toHaveLength(4);
      await field.press('Escape');
      await field.fill('alex@exam');
      await expect(list).toHaveCount(0);
      await field.fill('');
      await field.pressSequentially(':smil');
      await expect(selected).toHaveText(':smile:');
      await expect(page.locator('.textcomplete-dropdown:visible')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
    test('Status variants, ranking and live colour switch',async({page})=>{
      await page.setViewportSize({width:1024,height:768});
      const field=await editor(page);
      await page.route('**/api/v3/repos/**/pulls?*',route=>route.fulfill({json:[
        {number:12,state:'closed',merged:true,title:'Übernahme <em>test</em>'},
        {number:13,state:'closed',merged:false,title:'Abandoned'},
        {number:123,state:'open',draft:true,title:'Draft PR'}
      ]}));
      await field.fill('#');
      const list=page.locator('.gbp-complete');
      for (const state of ['Merged','Draft','Closed']) await expect(list.locator('[data-state='+state+']').first()).toBeVisible();
      await expect(list.locator('em')).toHaveCount(0);
      await bounds(page);
      const background=await list.evaluate(el=>getComputedStyle(el).backgroundColor);
      await page.emulateMedia({colorScheme:colorScheme==='dark'?'light':'dark'});
      await expect(list).not.toHaveCSS('background-color',background);
      await field.pressSequentially('12');
      await expect(list.locator('[aria-selected=true]')).toContainText('Übernahme');
      await field.fill('#über');
      await expect(list.getByRole('option')).toHaveCount(1);
      await field.press('Enter');
      await expect(field).toHaveValue('#12 ');
    });
    test('Original provider on API failure',async({page})=>{
      const field=await editor(page,'/issues/new');
      await page.route('**/api/v3/repos/**',route=>route.abort());
      await field.fill('Fix #1');
      await page.getByRole('option',{name:/#1 Add a municipality/}).click();
      await expect(field).toHaveValue('Fix #1 ');
    });
    test.describe('Touch',()=>{
      test.use({hasTouch:true,viewport:{width:390,height:844}});
      test('Tap suggestions in PR',async({page},info)=>{
        const field=await editor(page,'/pull/3');
        const list=page.locator('.gbp-complete');
        await field.tap();
        await field.fill('@mi');
        await list.getByRole('option').first().tap();
        await expect(field).toHaveValue('@mira ');
        await expect(field).toBeFocused();
        await field.fill('@mira #');
        await expect(list).toContainText('#2');
        await bounds(page);
        await page.screenshot({path:info.outputPath('mobile-'+colorScheme+'.png')});
        await page.setViewportSize({width:320,height:470});
        await field.evaluate(el=>el.scrollIntoView({block:'center'}));
        await expect.poll(()=>list.evaluate(el=>el.offsetWidth)).toBeLessThanOrEqual(304);
        await bounds(page);
        await list.getByRole('option').last().tap();
        await expect(field).toHaveValue('@mira #2 ');
        await expect(field).toBeFocused();
      });
    });
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test.describe('Emoji '+colorScheme,()=>{
    test.use({colorScheme});
    test('Ranking, keyboard, local cache and literal colons',async({page},info)=>{
      const field=await editor(page);
      const list=page.getByRole('listbox',{name:'Insert emoji'});
      const selected=list.locator('[aria-selected=true]');
      const errors:string[]=[];
      page.on('pageerror',e=>errors.push(e.message));
      await field.evaluate(el=>{
        const e=(window as any).$(el).data('textComplete');
        const provider=e.strategies.find((s:any)=>s.match.test(':smile'));
        const search=provider.search;
        el.dataset.lookups='0';
        provider.search=function(...args:unknown[]) {
          el.dataset.lookups=String(Number(el.dataset.lookups)+1);
          return search.apply(this,args);
        };
      });
      await field.pressSequentially('Hello :');
      await expect(list.getByRole('option')).toHaveText([':+1:',':-1:',':smile:',':tada:',':heart:',':rocket:',':eyes:',':white_check_mark:']);
      await expect.poll(()=>list.locator('img').evaluateAll(nodes=>nodes.every(n=>
        (n as HTMLImageElement).naturalWidth>0 && (n as HTMLImageElement).src.startsWith(location.origin+'/plugin-assets/emoji/')))).toBe(true);
      await expect(list).toHaveCSS('width','280px');
      await expect(list.locator('img').first()).toHaveCSS('border-radius','0px');
      await bounds(page);
      await page.screenshot({path:info.outputPath('popular-'+colorScheme+'.png')});
      await field.pressSequentially('SMIL');
      await expect(selected).toHaveText(':smile:');
      await expect(list).toContainText(':sweat_smile:');
      await field.press('ArrowDown');
      await expect(selected).toHaveText(':smiley:');
      await field.press('ArrowUp');
      await field.press('Tab');
      await expect(field).toHaveValue('Hello :smile: ');
      await field.pressSequentially(':');
      await expect(selected).toHaveText(':smile:');
      await field.press('Escape');
      await expect(list).toHaveCount(0);
      await expect(field).toHaveValue('Hello :smile: :');
      for (const [query,key,code] of [[':+1','Enter','+1'],[':-1','Control+j','-1'],[':thumbsup','Enter','thumbsup']]) {
        await field.fill(query);
        await expect(selected).toHaveText(':'+code+':');
        await field.press(key);
        await expect(field).toHaveValue(':'+code+': ');
      }
      await field.fill(':');
      await expect(selected).toHaveText(':thumbsup:');
      await expect(field).toHaveAttribute('data-lookups','1');
      for (const literal of ['12:30','https://example.org/:smil','ok:smile',':smile:',':+1:','::','no :zzzzzz']) {
        await field.fill('');
        await field.pressSequentially(literal);
        await expect(page.locator('.gbp-complete,.textcomplete-dropdown:visible')).toHaveCount(0);
      }
      await field.fill(':hea');
      await expect(selected).toHaveText(':heart:');
      await field.pressSequentially('rt');
      await expect(list).toContainText(':broken_heart:');
      await list.getByText(':heart:',{exact:true}).click();
      await expect(field).toHaveValue(':heart: ');
      expect(errors).toEqual([]);
    });
    test.describe('Mobile',()=>{
      test.use({viewport:{width:390,height:844},hasTouch:true});
      test('Touch and Markdown preview',async({page},info)=>{
        const field=await editor(page,'/pull/3');
        const list=page.getByRole('listbox',{name:'Insert emoji'});
        await field.tap();
        await field.fill('Ready :roc');
        await list.getByText(':rocket:',{exact:true}).tap();
        await expect(field).toHaveValue('Ready :rocket: ');
        await expect(field).toBeFocused();
        await field.fill('Ready :rocket: :smil');
        await expect(list.getByRole('option').first()).toHaveCSS('min-height','44px');
        await bounds(page);
        await page.screenshot({path:info.outputPath('emoji-mobile-'+colorScheme+'.png')});
        await page.setViewportSize({width:320,height:470});
        await field.evaluate(el=>el.scrollIntoView({block:'center'}));
        await expect(list).toBeVisible();
        await bounds(page);
        await list.getByText(':smile:',{exact:true}).tap();
        await expect(field).toHaveValue('Ready :rocket: :smile: ');
        const form=page.locator('.col-md-9 > form .tabbable');
        await form.getByText('Preview',{exact:true}).tap();
        const pictures=form.locator('.markdown-body img[src*="/plugin-assets/emoji/"]');
        await expect(pictures).toHaveCount(2);
        await expect.poll(()=>pictures.evaluateAll(nodes=>nodes.every(n=>(n as HTMLImageElement).naturalWidth>0))).toBe(true);
      });
    });
  });
}
