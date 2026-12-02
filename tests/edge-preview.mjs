import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const origin='http://127.0.0.1:3919';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'3919',PUBLIC_URL:origin,RYU_BETA_DB_PATH:':memory:'},stdio:'inherit'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(origin+'/health')).ok)break}catch{}if(i===99)throw Error('Server unavailable');await new Promise(r=>setTimeout(r,50))}
 await mkdir('artifacts',{recursive:true});
 browser=await chromium.launch();
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 await page.route('**/api/session',route=>route.fulfill({json:{providers:{steam:true},user:{provider:'steam',id:'76561198000000001',name:'QA'}}}));
 await page.route('**/api/inventory',route=>route.fulfill({json:{items:[],partial:false}}));
 await page.route('**/api/collection/favorites',route=>route.fulfill({json:{ids:[]}}));
 await page.addInitScript(()=>localStorage.setItem('skinbid-ryu-profile:steam:76561198000000001',JSON.stringify({lots:[null,{},'broken',{}],events:[null,{kind:'finish',i:999,at:1}],favorites:null,active:99,collection:[null]})));
 await page.goto(origin);
 await page.waitForFunction(()=>Boolean(document.querySelector('#rpRoot')),{},{timeout:4000});
 const preserved=await page.evaluate(()=>{const s=restoreLocalDemo({...fresh(),wallet:321.5,profileStyle:{theme:'gold',name:'QA'}});return {wallet:s.wallet,theme:s.profileStyle.theme,name:s.profileStyle.name}});
 assert.deepEqual(preserved,{wallet:321.5,theme:'gold',name:'QA'});
 await page.locator('#mobileNav [data-page="overview"]').click();
 assert.equal(await page.locator('#overview .lot').count(),4);
 await page.locator('#mobileNav [data-page="favorites"]').click();
 await page.locator('#mobileNav [data-page="activity"]').click();
 // Saved history is text, never executable markup.
 await page.evaluate(()=>{state.events=[{kind:'finish',i:0,at:1,label:'<b id="injected-history">test</b>',value:'<b id="injected-value">test</b>'}];go('activity')});
 assert.equal(await page.locator('#injected-history,#injected-value').count(),0);
 await page.screenshot({path:'artifacts/edge-history.png',fullPage:true});
 const beta=await browser.newPage({viewport:{width:390,height:844}});
 let online=true,admin=true;
 const state={serverNow:Date.now(),mode:'demo',realPayments:false,persistent:false,user:{name:'QA',admin:true},highest:1,round:null,offers:0,history:[]};
 await beta.route('**/api/beta/state',route=>online?route.fulfill({json:{...state,serverNow:Date.now()}}):route.abort());
 await beta.route('**/api/beta/admin',route=>admin?route.fulfill({json:{users:1,offers:0,rounds:0,events:[]}}):route.fulfill({status:403,json:{error:'Forbidden'}}));
 await beta.clock.install();
 await beta.goto(origin+'/beta');
 await beta.waitForFunction(()=>document.querySelector('#stats').textContent.includes('Пользователей'));
 online=false;await beta.clock.runFor(2700);
 await beta.waitForFunction(()=>document.querySelector('#status').textContent.includes('Нет связи'));
 assert.equal(await beta.locator('#form button').isDisabled(),true);
 online=true;admin=false;await beta.clock.runFor(2700);
 await beta.waitForFunction(()=>!document.querySelector('#status').textContent.includes('Нет связи'));
 assert.equal(await beta.locator('#admin').isVisible(),false);
 assert.equal(await beta.locator('#form button').isEnabled(),true);
 await beta.screenshot({path:'artifacts/edge-beta-recovery.png',fullPage:true});
 console.log('Edge-case browser checks passed.');
}finally{await browser?.close();server.kill()}
