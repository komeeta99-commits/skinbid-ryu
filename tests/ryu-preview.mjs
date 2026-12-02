import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const origin='http://127.0.0.1:3917';
const server=spawn(process.execPath,['server.mjs'],{env:{PATH:process.env.PATH,PORT:'3917',PUBLIC_URL:origin},stdio:'inherit'});
let browser;
try {
  for(let i=0;i<60;i++){
    try {const r=await fetch(origin+'/health');if(r.ok)break;}catch{}
    if(i===59)throw Error('Local server unavailable');
    await new Promise(r=>setTimeout(r,150));
  }
  await mkdir('artifacts',{recursive:true});
  browser=await chromium.launch({headless:true});
  const errors=[];
  for(const [name,width,height] of [['mobile',390,844],['desktop',1440,900],['small-mobile',320,740]]){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(name+': '+e.message));
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.locator('#overview .stage').waitFor({state:'visible'});
    assert.equal(await page.locator('#overview .neo-collection .lot').count(),4);
    assert(await page.locator('#neoAuction').isVisible());
    assert(await page.evaluate(()=>Boolean(document.querySelector('.neo-collection').compareDocumentPosition(document.querySelector('#neoAuction')) & Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.equal(await page.locator('.cine-strip-items button').count(),4);
    if(width>=981)assert.equal(await page.locator('#desktopNav').evaluate(el=>getComputedStyle(el).flexDirection),'row');
    await page.screenshot({path:'artifacts/'+name+'-overview.png',fullPage:true,animations:'disabled'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' overview horizontal overflow');
    await page.locator('#overview .neo-collection .lot-art').nth(1).click();
    assert.match(await page.locator('#neoAuction .panel h2').textContent(),/Golden Wave/);
    await page.locator('#neoAuction [data-act="bid"]').click();
    await page.locator('#modal').waitFor({state:'visible'});
    await page.locator('#closeModal').click();
    const nav=width<981?'#mobileNav':'#desktopNav';
    await page.locator(nav+' [data-page="catalog"]').click();
    await page.locator('#searchInput').waitFor({state:'visible'});
    await page.screenshot({path:'artifacts/'+name+'-catalog.png',fullPage:true,animations:'disabled'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' catalog horizontal overflow');
    await page.locator('#searchInput').fill('zz_no_match_zz');
    await page.locator('#results .empty').waitFor({state:'visible'});
    await page.locator(nav+' [data-page="profile"]').click();
    await page.locator('#modal').waitFor({state:'visible'});
    await page.screenshot({path:'artifacts/'+name+'-steam-dialog.png',animations:'disabled'});
    await page.locator('#closeModal').click();
    await page.locator('#modal').waitFor({state:'hidden'});
    // Mock authenticated session and inventory locally, without Steam or real credentials.
    await page.route('**/api/session',route=>route.fulfill({json:{providers:{steam:true},user:{provider:'steam',id:'76561198000000000',name:'Preview user'}}}));
    await page.route('**/api/inventory',route=>route.fulfill({json:{items:[],partial:false}}));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!document.body.classList.contains('guest'));
    await page.locator(nav+' [data-page="profile"]').click();
    await page.locator('#rpRoot').waitFor({state:'visible'});
    await page.screenshot({path:'artifacts/'+name+'-profile.png',fullPage:true,animations:'disabled'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' profile horizontal overflow');
    await page.locator('[data-rp-tab="inventory"]').click();
    await page.locator('#steamInventory').waitFor({state:'visible'});
    await page.locator('.ryu-beta-entry').click();
    await page.locator('#meta').waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('#meta').textContent.includes('Раунд'));
    assert(await page.locator('#login').isVisible());
    assert.equal(await page.locator('#login').getAttribute('href'),'/auth/steam?next=beta');
    assert.equal(await page.locator('#admin').isVisible(),false);
    assert.equal(await page.locator('#form').isVisible(),false);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' beta horizontal overflow');
    await page.screenshot({path:'artifacts/'+name+'-beta.png',fullPage:true,animations:'disabled'});
    await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log('Browser smoke tests passed.');
} finally {
  if(browser)await browser.close();
  server.kill();
}
