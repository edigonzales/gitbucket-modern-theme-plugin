import { test, expect, type Page } from '@playwright/test';
import { model } from './primer/support';

const history = '/mira/sql-katas/commits/main';
async function checkBounds(page:Page, selector:string) {
  const box = await page.locator(selector).boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
}

for (const colorScheme of ['light','dark'] as const) {
  test('Primer hints and INTERLIS '+colorScheme,async ({page},info)=>{
    test.setTimeout(65000);
    page.setDefaultTimeout(6000);
    await page.emulateMedia({colorScheme});
    const errors:string[] = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{}}}));
    await page.goto(history);
    const tip = page.locator('.gbp-tooltip');
    const time = page.locator('.gbp-time-info').first();
    await time.hover();
    await expect(tip).toHaveText(/^\d{4}-\d\d-\d\d /,{timeout:2500});
    await expect(tip).toHaveCSS('background-color',colorScheme==='light'?'rgb(37, 41, 46)':'rgb(61, 68, 77)');
    await expect(tip).toHaveCSS('color','rgb(255, 255, 255)');
    await expect(page.locator('.tooltip.in')).toHaveCount(0);
    await time.click();
    const infoBox = page.locator('dialog.gbp-info');
    await expect(infoBox).toBeVisible();
    await checkBounds(page,'dialog.gbp-info');
    await page.screenshot({path:info.outputPath('time-'+colorScheme+'.png')});
    await page.keyboard.press('Escape');
    await expect(infoBox).toHaveCount(0);
    await expect(time).toBeFocused();
    await expect(tip).toHaveCount(0);
    await time.press('Enter');
    await expect(infoBox).toBeVisible();
    await page.mouse.click(520,650);
    await expect(infoBox).toHaveCount(0);
    const copy = page.locator('.gbp-copy-sha').first();
    await copy.hover();
    await expect(tip).toHaveText('Copy full SHA',{timeout:2500});
    await copy.click();
    await expect(tip).toHaveText('SHA copied',{timeout:2000});
    await page.keyboard.press('Escape');
    await expect(tip).toHaveCount(0);
    await page.locator('.gbp-sha').first().focus();
    await expect(tip).toHaveText(/^[0-9a-f]{40}$/,{timeout:2000});
    await checkBounds(page,'.gbp-tooltip');
    await page.locator('.gbp-find-trigger').first().hover();
    await expect(tip.locator('kbd')).toHaveText('T',{timeout:2000});
    await page.goto('/mira/sql-katas/tree/main/queries');
    const file = page.locator('td.file-icon+td a').filter({hasText:'running_totals.sql'}).first();
    await file.hover();
    await page.waitForTimeout(500);
    await expect(tip).toHaveCount(0);
    await file.evaluate(node=>node.style.maxWidth='42px');
    await page.mouse.move(10,600);
    await file.hover();
    await expect(tip).toHaveText('queries/running_totals.sql',{timeout:2500});
    await page.goto(model+'#diagram');
    await expect(page.locator('.interlis-title').first()).toBeVisible({timeout:30000});
    await page.locator('interlis-viewer [data-action=out]').hover();
    await expect(tip).toHaveText('Zoom out',{timeout:2000});
    await page.screenshot({path:info.outputPath('uml-'+colorScheme+'.png')});
    await page.locator('interlis-viewer [data-action=export]').hover();
    await expect(tip).toHaveText('Choose export format',{timeout:2000});
    await page.goto('/datenwerkstatt/civic-data/issues');
    await page.locator('img[data-toggle=tooltip]').first().hover();
    await expect(page.locator('.gbp-hc')).toContainText('@mira',{timeout:4000});
    await expect(tip).toHaveCount(0);
    await expect(page.locator('.tooltip.in')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
  test.describe('Touch '+colorScheme,()=>{
    test.use({hasTouch:true,viewport:{width:320,height:568},colorScheme});
    test('Date details and single tap',async({page},info)=>{
      await page.goto('/mira/sql-katas');
      const time = page.locator('.gbp-time-info:visible').first();
      await time.tap({timeout:5000});
      await expect(page.locator('dialog.gbp-info:modal')).toBeVisible({timeout:2000});
      await checkBounds(page,'dialog.gbp-info');
      await page.screenshot({path:info.outputPath('mobile-'+colorScheme+'.png')});
      await page.locator('.gbp-info-close').tap();
      await expect(page.locator('.gbp-info,.gbp-tooltip,.tooltip.in')).toHaveCount(0);
      await page.locator('.gbp-find-trigger:visible').first().tap({timeout:4000});
      await expect(page.locator('#gbp-find-list')).toBeVisible({timeout:3000});
      await expect(page.locator('.gbp-tooltip')).toHaveCount(0);
    });
  });
}

for (const colorScheme of ['light','dark'] as const) {
  test('Dynamic information and Markdown boundaries '+colorScheme,async({page})=>{
    await page.emulateMedia({colorScheme,reducedMotion:'reduce'});
    await page.goto('/mira/sql-katas');
    await page.evaluate(()=>{
      document.body.insertAdjacentHTML('beforeend',`
        <div style="position:fixed;z-index:1040;bottom:4px;right:4px">
          <span class="markdown-body"><a href="#" title="Author text" id="author-text">Note</a></span>
          <button data-toggle="popover" title="Help" data-content="Text &lt;b&gt;only&lt;/b&gt;" id="help-button">?</button>
        </div>`);
    });
    await page.locator('#author-text').focus();
    await expect(page.locator('#author-text')).toHaveAttribute('title','Author text');
    await expect(page.locator('.gbp-tooltip')).toHaveCount(0);
    await page.locator('#help-button').press('Enter');
    await expect(page.locator('.gbp-info h2')).toHaveText('Help');
    await expect(page.locator('.gbp-info')).toContainText('Text <b>only</b>');
    await checkBounds(page,'.gbp-info');
    await page.keyboard.press('Escape');
    await expect(page.locator('#help-button')).toBeFocused();
  });
}
