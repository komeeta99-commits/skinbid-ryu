import {chromium} from 'playwright';
import {writeFile,mkdir} from 'node:fs/promises';
const origin='https://skinbid-ryu-production.up.railway.app';
const browser=await chromium.launch();const results=[];const proxyUrl=process.env.HTTPS_PROXY||process.env.HTTP_PROXY;const proxy=proxyUrl?{server:proxyUrl}:undefined;
try{
 await mkdir('artifacts/live',{recursive:true});
 for(const width of [320,390,1440]){
  const context=await browser.newContext({proxy,viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  // Fetch via Node's trusted environment CA store; browser's isolated store lacks the proxy CA.
  await page.route('**/*',async route=>{const req=route.request();if(new URL(req.url()).origin!==origin||req.method()!=='GET')return route.abort();const upstream=await context.request.get(req.url());return route.fulfill({response:upstream})});
  page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(origin,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('#overview .stage').waitFor();
  const geometry=await page.evaluate(()=>{const a=document.querySelector('.cine-feature')?.getBoundingClientRect(),b=document.querySelector('.cine-hero-copy')?.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth+1,heroOverlap:a&&b?a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top:null}});
  await page.screenshot({path:`artifacts/live/${width}-overview.png`,fullPage:true});
  const nav=width<981?'#mobileNav':'#desktopNav';
  await page.locator(nav+' [data-page="catalog"]').click();
  await page.locator('#searchInput').fill('zz_no_match_zz');
  const empty=await page.locator('#results .empty').isVisible();
  await page.locator(nav+' [data-page="profile"]').click();
  const login=await page.locator('#modal').isVisible();await page.screenshot({path:`artifacts/live/${width}-login.png`});
  results.push({width,status:response.status(),...geometry,emptySearch:empty,loginDialog:login,errors});
  await page.unrouteAll({behavior:'wait'});await context.close();
 }
 const request=await browser.newContext({proxy});
 for(const path of ['/health','/api/session','/api/inventory','/beta']){const r=await request.request.get(origin+path);results.push({path,status:r.status()})}
 const login=await request.request.get(origin+'/auth/steam',{maxRedirects:0});results.push({path:'/auth/steam',status:login.status(),steamRedirect:login.headers().location?.startsWith('https://steamcommunity.com/openid/login?'),secureCookie:login.headers()['set-cookie']?.includes('Secure')});
 await writeFile('artifacts/live/results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
}finally{await browser.close()}
