import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
// Measure actual nontransparent Steam pixels, not the padded PNG element box.
async function checkFramedPixels(page,selector){
 for(const img of await page.locator(selector).all()){
  const result=await img.evaluate(async image=>{await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;let left=canvas.width,top=canvas.height,right=0,bottom=0;
   for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(rgba[(y*canvas.width+x)*4+3]){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1)}
   const frame=image.closest('.printstream-fit').getBoundingClientRect(),r=image.getBoundingClientRect(),box={left:r.left+left*r.width/canvas.width,top:r.top+top*r.height/canvas.height,right:r.left+right*r.width/canvas.width,bottom:r.top+bottom*r.height/canvas.height};
   const inside=box.left>=frame.left-1&&box.right<=frame.right+1&&box.top>=frame.top-1&&box.bottom<=frame.bottom+1;
   return {inside,coverage:Math.max((box.right-box.left)/frame.width,(box.bottom-box.top)/frame.height),source:image.getAttribute('src')};
  });
  assert(result.inside,'Skin pixels must stay inside their frame: '+result.source);assert(result.coverage>.88,'Skin pixels must fill the frame: '+result.source);
 }
}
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
  for(const [name,width,height] of [['mobile',390,844],['mobile-375',375,812],['mobile-430',430,932],['desktop',1440,900],['small-mobile',320,740]]){
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(name+': '+e.message));
    await page.goto(origin,{waitUntil:'domcontentloaded'});
    await page.locator('#overview .spot-stage').waitFor({state:'visible'});
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('html').getAttribute('data-site-theme'),'printstream');
    await page.locator('.more-menu summary').click();
    await page.locator('[data-site-theme-picker]').selectOption('spotlight');
    assert.equal(await page.locator('html').getAttribute('data-site-theme'),'spotlight');
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('html').getAttribute('data-site-theme'),'spotlight');
    await page.locator('.more-menu summary').click();
    await page.locator('[data-site-theme-picker]').selectOption('printstream');
    await page.locator('.more-menu summary').click();
    assert.equal(await page.locator('.spot-thumb').count(),4);
    assert.deepEqual(await page.locator('.spot-thumb strong').allTextContents(),['M4A1-S','USP-S','AWP','Desert Eagle']);
    await page.waitForFunction(()=>[...document.querySelectorAll('.spot-visual img,.spot-thumb img')].every(i=>i.complete&&i.naturalWidth===1024));
    assert.equal(await page.locator('.spot-thumb[aria-pressed="true"]').count(),1);
    await checkFramedPixels(page,'.spot-visual img,.spot-thumb img');
    assert(await page.locator('.spot-round').isVisible());
    assert.equal(await page.locator('.spot-round').getAttribute('href'),'/beta');
    if(width>=981)assert.equal(await page.locator('#desktopNav').evaluate(el=>getComputedStyle(el).flexDirection),'row');
    if(width<=600)assert(await page.evaluate(()=>document.querySelector('.spot-caption').getBoundingClientRect().right<=document.querySelector('.spot-round').getBoundingClientRect().left),'Skin caption and demo panel overlap');
    await page.screenshot({path:'artifacts/'+name+'-overview.png',fullPage:true,animations:'disabled'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' overview horizontal overflow');
    await page.locator('.spot-thumb').nth(0).click();
    assert.equal(await page.locator('.spot-caption h2').textContent(),'M4A1-S');
    await page.locator('.spot-next').click();
    assert.equal(await page.locator('.spot-caption h2').textContent(),'USP-S');
    assert(await page.locator('.spot-next').evaluate(el=>el===document.activeElement),'Carousel retains keyboard focus');
    await page.locator('.spot-inspect').click();
    await page.locator('#modal').waitFor({state:'visible'});
    await page.locator('#studioPhoto').click();
    await checkFramedPixels(page,'#skinHero .printstream-fit img');
    await page.locator('#skinPlus').click();assert.equal(await page.locator('#skinZoomValue').textContent(),'1.4×');await page.locator('#skinReset').click();assert.equal(await page.locator('#skinZoomValue').textContent(),'1×');
    assert.match(await page.locator('.studio-heading h3').textContent(),/USP-S/);assert.equal(await page.locator('.studio-heading h3 span').textContent(),'Printstream');
    assert.match(await page.locator('.inspect-details').textContent(),/The Recoil Collection/);
    assert.match(await page.locator('.inspect-details').textContent(),/не заданы/);
    assert.equal(await page.locator('.studio-heading h3').evaluate(el=>getComputedStyle(el).color),'rgb(17, 19, 24)');
    assert.match(await page.locator('.skin-links a').getAttribute('href'),/^https:\/\/steamcommunity\.com\/market\/search\?/);
    await page.screenshot({path:'artifacts/'+name+'-real-skin-inspect.png',fullPage:true,animations:'disabled'});
    await page.locator('#closeModal').click();
    await page.locator('.local-demo-fold > summary').click();
    assert.match(await page.locator('#neoAuction .panel h2').textContent(),/USP-S/);
    await page.locator('#neoAuction [data-act="bid"]').click();
    await page.locator('#modal').waitFor({state:'visible'});
    await page.locator('#closeModal').click();
    const nav=width<981?'#mobileNav':'#desktopNav';
    const profileEntry=width<981?'#mobileNav [data-page="profile"]':'.steam-header';
    await page.locator(nav+' [data-page="catalog"]').click();
    await page.locator('#searchInput').waitFor({state:'visible'});
    await checkFramedPixels(page,'#catalog .printstream-fit img');
    await page.screenshot({path:'artifacts/'+name+'-catalog.png',fullPage:true,animations:'disabled'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' catalog horizontal overflow');
    await page.locator('[data-catalog-filter="Пистолеты"]').click();
    assert.equal(await page.locator('#resultCount').textContent(),'220');
    assert.equal(await page.locator('#results .lot').count(),24);
    await page.locator('[data-catalog-filter="Винтовки"]').click();
    assert.equal(await page.locator('#resultCount').textContent(),'245');
    await page.locator('[data-catalog-filter="Все"]').click();
    await page.locator('#searchInput').fill('Поток информации');
    assert.equal(await page.locator('#results .lot').count(),4);
    await page.locator('#searchInput').fill('zz_no_match_zz');
    await page.locator('#results .empty').waitFor({state:'visible'});
    await page.locator(profileEntry).click();
    await page.locator('#modal').waitFor({state:'visible'});
    await page.screenshot({path:'artifacts/'+name+'-steam-dialog.png',animations:'disabled'});
    await page.locator('#closeModal').click();
    await page.locator('#modal').waitFor({state:'hidden'});
    // Mock authenticated session and inventory locally, without Steam or real credentials.
    await page.route('**/api/session',route=>route.fulfill({json:{providers:{steam:true},user:{provider:'steam',id:'76561198000000000',name:'Preview user'}}}));
    await page.route('**/api/collection/favorites',route=>route.fulfill({json:{ids:[]}}));
    await page.route('**/api/inventory',route=>route.fulfill({json:{items:[],partial:false}}));
    await page.reload({waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!document.body.classList.contains('guest'));
    await page.locator(profileEntry).click();
    await page.locator('#rpRoot').waitFor({state:'visible'});
    await page.screenshot({path:'artifacts/'+name+'-profile.png',fullPage:true,animations:'disabled'});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' profile horizontal overflow');
    await page.locator('[data-rp-tab="inventory"]').click();
    await page.locator('#steamInventory').waitFor({state:'visible'});
    // Authenticated collector journeys with deterministic upstream responses.
    let favoritesFail=true,saveFail=true,ids=[];
    await page.route('**/api/collection/favorites',async route=>{
      if(route.request().method()==='POST'){
        if(saveFail)return route.fulfill({status:503,json:{error:'Не удалось сохранить.'}});
        const body=route.request().postDataJSON();ids=body.selected?[body.id]:[];
      }else if(favoritesFail)return route.fulfill({status:503,json:{error:'Нет связи'}});
      return route.fulfill({json:{ids}});
    });
    const items=[['101','Недорогой скин'],['102','Дорогой скин'],['103','Без цены']].map(([id,name])=>({id,name,marketName:name,tradable:true,marketable:true,wear:'Factory New',rarity:'Covert',float:0.01}));
    await page.route('**/api/inventory',route=>route.fulfill({json:{items,partial:true}}));
    const at=Date.UTC(2026,11,2,12);let quoteRequests=0;
    await page.route('**/api/inventory/price?*',async route=>{
      quoteRequests++;const id=new URL(route.request().url()).searchParams.get('asset');
      await new Promise(r=>setTimeout(r,150));
      return route.fulfill({json:id==='103'?{status:'no_price',history:[]}:{status:'ok',currency:'USD',median:id==='101'?'$2.00':'$20.00',checkedAt:new Date(at).toISOString(),history:[{at:at-10800000,cents:100,kind:'median'},{at:at-7200000,cents:200,kind:'median'},{at,cents:300,kind:'median'},{at,cents:150,kind:'lowest'}]}});
    });
    await page.locator('#collectionReload').click();
    await page.waitForFunction(()=>document.querySelector('#collectionStatus').textContent.includes('Не удалось'));
    favoritesFail=false;
    await page.locator('#collectionReload').click();
    await page.locator('#invReload').click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-skin-asset]').length===3);
    await page.locator('#collectionSort').selectOption('high');
    await page.locator('[data-skin-asset="102"]').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('[data-skin-quote="102"]').textContent==='$20.00');
    await page.locator('[data-skin-asset="101"]').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('[data-skin-quote="101"]').textContent==='$2.00');
    await page.waitForFunction(()=>document.querySelector('[data-skin-asset]').dataset.skinAsset==='102');
    await page.locator('[data-collection-fav="101"]').click();
    await page.waitForFunction(()=>document.querySelector('#collectionStatus').textContent==='Не удалось сохранить.');
    assert.equal(await page.locator('[data-collection-fav="101"]').getAttribute('aria-pressed'),'false');
    saveFail=false;await page.locator('[data-collection-fav="101"]').click();
    await page.waitForFunction(()=>document.querySelector('[data-collection-fav="101"]').getAttribute('aria-pressed')==='true');
    await page.locator('#collectionOnly').check();
    assert.equal(await page.locator('[data-skin-asset]').count(),1);
    await page.locator('#collectionOnly').uncheck();
    await page.locator('#collectionSort').selectOption('low');
    assert.equal(await page.locator('[data-skin-asset]').first().getAttribute('data-skin-asset'),'101');
    assert.equal(await page.locator('[data-skin-asset]').last().getAttribute('data-skin-asset'),'103');
    await page.locator('[data-inv-item="102"]').click();
    await page.locator('.collection-chart').waitFor({state:'visible'});
    assert.equal(await page.locator('.collection-chart circle').count(),4);
    // Only adjacent observations of the same kind connect: never bridge missing hours.
    assert.equal(await page.locator('.collection-chart line[stroke-width="2"]').count(),1);
    const beforeRefresh=quoteRequests;
    await page.locator('#skinRefreshPrice').click();
    await page.waitForFunction(()=>!document.querySelector('#skinRefreshPrice').disabled);
    assert(quoteRequests>beforeRefresh,'Price refresh must request data again');
    await page.locator('#collectionPriceHistory summary').click();
    assert.equal(await page.locator('.collection-history-table tbody tr').count(),4);
    assert(await page.evaluate(()=>document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+1));
    await page.screenshot({path:'artifacts/'+name+'-price-history.png',fullPage:true,animations:'disabled'});
    await page.keyboard.press('Escape');
    await page.locator('#modal').waitFor({state:'hidden'});
    await page.route('**/api/inventory',route=>route.fulfill({status:403,json:{error:'Инвентарь закрыт. Проверь настройки приватности.'}}));
    await page.locator('#invReload').click();
    await page.waitForFunction(()=>document.querySelector('#invStatus').textContent.includes('Инвентарь закрыт'));
    assert.equal(await page.locator('#invReload').isEnabled(),true);
    await page.route('**/api/session',route=>route.fulfill({json:{providers:{steam:true},user:null}}));
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await page.waitForFunction(()=>document.body.classList.contains('guest'));
    assert.equal(await page.locator('#profile').textContent(),'');
    await page.locator(nav+' [data-page="overview"]').click();
    await page.locator('.spot-round').click();
    await page.locator('#meta').waitFor({state:'visible'});
    assert.equal(await page.locator('html').getAttribute('data-site-theme'),'printstream');
    assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(247, 248, 250)');
    await page.locator('[data-site-theme-picker]').selectOption('spotlight');
    await page.reload({waitUntil:'domcontentloaded'});
    assert.equal(await page.locator('html').getAttribute('data-site-theme'),'spotlight');
    await page.locator('[data-site-theme-picker]').selectOption('printstream');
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
