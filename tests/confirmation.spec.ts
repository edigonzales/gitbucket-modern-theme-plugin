import { test, expect } from '@playwright/test';
import { BASE_URL } from './support';
import { login } from './primer/support';

const host = new URL(BASE_URL);
test.skip(process.env.DISPOSABLE_CONFIRMATION !== '1' || host.hostname !== '127.0.0.1'
  || !host.port || ['8080','8081'].includes(host.port), 'Needs disposable GitBucket with root/example');
test.use({actionTimeout:5000,trace:"off"});
for (const colorScheme of ['light','dark'] as const) {
  test('Primer confirmations in '+colorScheme,async ({page},info)=>{
    await page.emulateMedia({colorScheme});
    const errors:string[] = [];
    page.on('pageerror',e=>errors.push(page.url()+' '+e.message+' '+e.stack));
    page.on('dialog',async d=>{
      if (d.type()==='beforeunload') return d.accept();
      errors.push(d.type());
      await d.dismiss();
    });

    const name = 'disposable'+Date.now();
    await page.goto('/register');
    await page.fill('#userName',name);
    await page.fill('#fullName','Test account');
    await page.fill('#mailAddress',name+'@example.org');
    await page.fill('#password','Disposable-test-42');
    await page.click('form[action="/register"] [type=submit]');
    await expect(page).toHaveURL('/signin');
    await login(page,true);
    const headers = {Authorization:'Basic '+Buffer.from('root:root').toString('base64')};
    const create = await page.request.post('/api/v3/user/repos',{headers,data:{name,auto_init:true}});
    expect(create.ok()).toBeTruthy();
    const path = '/root/'+name;
    const dialog = page.locator('dialog.gbp-confirm');
    const cancel = dialog.locator('.btn-default');
    const danger = dialog.locator('.btn-danger');
    const field = dialog.locator('input');
    const inspect = async (stage:string)=>{
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth && d.getBoundingClientRect().right<=innerWidth)).toBe(true);
      await page.screenshot({path:info.outputPath(stage+'-'+colorScheme+'.png')});
    };
    await page.setViewportSize({width:1280,height:800});
    await page.goto(path+'/issues/labels');
    const labels = page.locator('.gbp-label-delete');
    const count = await labels.count();
    let requests = 0;
    await page.route('**/issues/labels/*/delete',r=>++requests===1?r.fulfill({status:500}):r.continue());
    await labels.first().click();
    await inspect('label');
    await cancel.click();
    expect(requests).toBe(0);
    await labels.first().click();
    await danger.click();
    await expect(dialog).toContainText('Could not complete');
    await expect(labels).toHaveCount(count);
    await danger.click();
    await expect(labels).toHaveCount(count-1);
    await page.reload();
    await expect(labels).toHaveCount(count-1);
    expect(requests).toBe(2);

    await page.goto(path+'/issues/priorities');
    const priority = page.locator('a[onclick^=deletePriority]').first();
    await priority.click();
    await expect(dialog).toContainText('Delete priority');
    await cancel.click();

    await page.request.post('/groups/new',{form:{groupName:'g'+name,members:'root:true'}});
    await page.goto('/g'+name+'/_editgroup');
    await page.locator('button#delete').click();
    await field.fill(name);
    await expect(danger).toBeDisabled();
    await field.fill('g'+name);
    await expect(danger).toBeEnabled();
    await cancel.click();

    await page.goto('/root/_danger_zone');
    await page.click('#delete-form [type=submit]');
    await field.fill('root');
    await expect(danger).toBeEnabled();
    await cancel.click();

    await page.goto('/admin/users/'+name+'/_edituser');
    await page.locator('details:has(#password) summary').click();
    await page.fill('#password','Dummy-only');
    await page.click('#update');
    await expect(dialog).toContainText(name);
    await cancel.click();
    await page.fill('#password','');
    await page.goto('/root/_edit');
    await page.locator('details:has(#password) summary').click();
    await page.fill('#password','Dummy-only');
    await page.click('#save');
    await expect(dialog).toContainText('Change password');
    await cancel.click();
    await page.fill('#password','');
    await page.request.post('/root/_personalToken',{form:{note:name}});
    await page.goto('/root/_application');
    await page.locator('.gbp-rs-key-row').filter({hasText:name}).locator('button.btn-danger').click();
    await expect(dialog).toContainText('Revoke personal access token');
    await expect(dialog).toContainText(name);
    await Promise.all([page.waitForEvent('load'),danger.click()]);
    await expect(page.locator('.gbp-rs-key-row').filter({hasText:name})).toHaveCount(0);

    await page.goto(path+'/settings/danger');
    await page.click('#gc-form [type=submit]');
    await expect(dialog.locator('.btn-primary')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#gc-form [type=submit]')).toBeFocused();
    await page.fill('#repositoryName',name+'new');
    await page.click('#rename-form [type=submit]');
    await expect(dialog).toContainText('root/'+name+'new',{timeout:3000});
    await cancel.click();
    await page.fill('#repositoryName',name);
    await page.fill('#newOwner',name);
    await page.click('#transfer-form [type=submit]');
    await expect(dialog).toContainText(name+'/'+name,{timeout:3000});
    await field.fill(name+'/'+name);
    await expect(danger).toBeDisabled();
    await field.fill('root/'+name);
    await expect(danger).toBeEnabled();
    await inspect('transfer');
    await cancel.click();
    await page.fill('#newOwner','');
    const del = page.locator('#delete-form [type=submit]');
    await del.click();
    await expect(cancel).toBeFocused();
    await field.fill('Root/'+name);
    await expect(danger).toBeDisabled();
    await inspect('delete');
    await cancel.click();
    await page.setViewportSize({width:320,height:580});
    await del.click();
    await field.fill('root/'+name);
    await field.press('Enter');
    await expect(danger).toBeEnabled();
    await inspect('mobile');
    await danger.click();
    await page.waitForURL('/root');
    await expect.poll(async ()=>(await page.request.get('/api/v3/repos'+path,{headers})).status()).toBe(404);

    await page.goto('/admin/data');
    await page.route('**/upload/import',r=>r.abort());
    await page.setInputFiles('#file',{name:'test.sql',mimeType:'text/plain',buffer:Buffer.from('')});
    await page.click('#import');
    await field.fill('import');
    await expect(danger).toBeDisabled();
    await field.fill('IMPORT');
    await expect(danger).toBeEnabled();
    await cancel.click();

    expect(errors).toEqual([]);
  });
}

// Exercise the remaining GitBucket 4.48 control shapes without installing
// plugins, provisioning signing keys or sending requests to webhook targets.
for (const colorScheme of ['light','dark'] as const) {
  test('Primer control fixtures in '+colorScheme,async ({page})=>{
    await page.emulateMedia({colorScheme});
    await page.setViewportSize({width:390,height:350});
    const cases = [
      ['Delete branch','<a class="delete-branch" data-name="topic" href="/root/example/delete/topic">Delete</a>'],
      ['Delete branch','<a class="delete-branch" data-name="topic" href="/root/example/pull/1/delete_branch">Delete</a>'],
      ['Create revert pull request','<form method="post" action="/root/example/pull/1/revert"><button type="submit">Revert</button></form>'],
      ['Delete release','<form id="delete-form" method="post" action="/root/example/releases/v1/delete"><input type="submit"></form>'],
      ['Uninstall plugin','<form method="post"><input type="submit" class="uninstall-plugin" data-name="Example" formaction="/admin/plugins/example/_uninstall"></form>'],
      ['Delete milestone','<table><tr><td><span class="milestone-title">v1</span><a class="delete" href="/root/example/issues/milestones/1/delete">Delete</a></td></tr></table>'],
      ['Delete wiki page','<a id="delete" href="/root/example/wiki/Home/_delete">Delete</a>'],
      ['Delete custom field','<table><tr id="field-row-1"><td><a href="#" onclick="deleteField(1)">Delete</a></td></tr></table>'],
      ...['issue','commit'].map(type=>['Delete comment','<div class="'+type+'-comment-box"><a href="#" data-comment-id="1"><i class="octicon-x"></i>Delete</a></div>']),
      ...['root/_hooks','root/example/settings/hooks'].map(path=>['Delete webhook','<a class="btn-danger" href="/'+path+'/delete?url=https%3A%2F%2Fexample.org%2Fprivate-value">Delete</a>']),
      ...[['_ssh','SSH'],['_gpg','GPG'],['example/settings/deploykey','deploy']].map(([path,type])=>
        ['Delete '+type+' key','<strong>Test key</strong> (private-value)<a class="btn-danger" href="/root/'+path+'/delete/1">Delete</a>'])
    ];
    await page.route('**/root/example',async route=>{
      const response = await route.fetch();
      const fixture = cases.map(([,html],i)=>'<div id="fixture-'+i+'">'+html+'</div>').join('');
      await route.fulfill({response,body:(await response.text()).replace('</body>',fixture+'</body>')});
    });
    await page.goto('/root/example');
    await page.route('**/*',route=>route.abort());
    const dialog = page.locator('dialog.gbp-confirm');
    for (const [i,[title]] of cases.entries()) {
      await page.locator('#fixture-'+i+' :is(a,button,input)').click();
      await expect(dialog.locator('h2')).toHaveText(title+'?',{timeout:2000});
      await expect(dialog).not.toContainText('private-value');
      if (title.endsWith(' key')) await expect(dialog).toContainText('Test key');
      if (title.endsWith('webhook')) await expect(dialog).toContainText('example.org');
      await dialog.locator('.gbp-confirm-close').click();
      await expect(dialog).toHaveCount(0);
    }
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Validated repository moves in '+colorScheme,async ({page})=>{
    await page.emulateMedia({colorScheme});
    await login(page,true);
    const name = 'move'+Date.now();
    const group = 'team'+Date.now();
    const headers = {Authorization:'Basic '+Buffer.from('root:root').toString('base64')};
    await page.request.post('/groups/new',{form:{groupName:group,members:'root:true'}});
    expect((await page.request.post('/api/v3/user/repos',{headers,data:{name,auto_init:true}})).ok()).toBeTruthy();
    const posts:string[] = [];
    page.on('request',r=>{
      if (r.method()==='POST' && /\/settings\/(rename|transfer)$/.test(r.url())) posts.push(new URL(r.url()).pathname);
    });
    await page.goto('/root/'+name+'/settings/danger');
    await page.fill('#repositoryName',name+'new');
    await page.click('#rename-form [type=submit]');
    await page.click('dialog.gbp-confirm .btn-danger');
    await page.waitForURL('/root/'+name+'new',{timeout:10000});
    await page.goto('/root/'+name+'new/settings/danger');
    await page.fill('#newOwner',group);
    await page.click('#transfer-form [type=submit]');
    await page.fill('dialog.gbp-confirm input','root/'+name+'new');
    await page.click('dialog.gbp-confirm .btn-danger');
    await page.waitForURL('/'+group+'/'+name+'new',{timeout:10000});
    expect(posts).toEqual(['/root/'+name+'/settings/rename','/root/'+name+'new/settings/transfer']);
    expect((await page.request.get('/api/v3/repos/'+group+'/'+name+'new',{headers})).ok()).toBeTruthy();
  });
}
