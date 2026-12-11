import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createBeta} from '../beta.mjs';
const origin='http://127.0.0.1:3918',a='76561198000000001',b='76561198000000002';
test('HTTP auth, ownership, CSRF, malformed input, restart and backup restore',async()=>{
 const folder=mkdtempSync(join(tmpdir(),'ryu-http-')),path=join(folder,'beta.sqlite'),copy=join(folder,'backup.sqlite');
 const tokenA='a'.repeat(64),tokenB='b'.repeat(64);let child;
 const db=createBeta({path});db.sessions.set(tokenA,{id:a,name:'A',exp:Date.now()+60000});db.sessions.set(tokenB,{id:b,name:'B',exp:Date.now()+60000});db.close();
 const start=async()=>{child=spawn(process.execPath,['--import','./tests/steam-fixture.mjs','server.mjs'],{env:{...process.env,PORT:'3918',PUBLIC_URL:origin,RYU_BETA_DB_PATH:path,RYU_BETA_ADMINS:a},stdio:'pipe'});let log='';child.stderr.on('data',d=>log+=d);for(let n=0;n<100;n++){if(child.exitCode!==null)throw Error(log);try{if((await fetch(origin+'/health')).ok)return}catch{}await new Promise(r=>setTimeout(r,50))}throw Error('Server not ready: '+log)};
 const stop=async()=>{if(child?.exitCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited}};
 const request=(route,token,body,extra={})=>fetch(origin+route,{...(body!==undefined?{method:'POST',body:typeof body==='string'?body:JSON.stringify(body)}:{}),headers:{...(token?{Cookie:'ryu_session='+token}:{}),...(body!==undefined?{Origin:origin,'Content-Type':'application/json','X-SkinBid-Request':route.includes('favorites')?'collection-favorite':'beta-offer'}:{}),...extra}});
 try{
  await start();
  for(const route of ['/','/health','/beta','/beta/app.js','/collection-chart.js','/assets/spotlight.css','/assets/theme-tokens.css','/assets/site-theme.js','/assets/catalog.js','/assets/skin-art.js','/assets/inspect-studio.js','/assets/inspect-studio.css','/assets/skins/catalog.json','/assets/skins/m4a1-s-printstream.png','/assets/skins/usp-s-printstream.png','/assets/skins/awp-printstream.png','/assets/skins/desert-eagle-printstream.png','/assets/fonts/manrope.ttf']){const r=await fetch(origin+route,{method:'HEAD'});assert.equal(r.status,200);assert.equal(await r.text(),'')}
  const catalog=await fetch(origin+'/assets/skins/catalog.json');assert.match(catalog.headers.get('content-type'),/^application\/json/);assert.equal((await catalog.json()).count,1123);
  const css=await fetch(origin+'/assets/spotlight.css');assert.match(css.headers.get('content-type'),/^text\/css/);assert.match(await css.text(),/spot-stage/);
  const themeScript=await fetch(origin+'/assets/site-theme.js');assert.match(themeScript.headers.get('content-type'),/^text\/javascript/);
  for(const route of ['/assets/server.mjs','/assets/%2e%2e/server.mjs','/assets/spotlight/missing.png'])assert.equal((await fetch(origin+route)).status,404);
  for(const route of ['/api/inventory','/api/inventory/price?asset=101','/api/collection/favorites'])assert.equal((await request(route)).status,401);
  assert.equal((await request('/api/beta/admin',tokenB)).status,403);
  assert.equal((await request('/api/beta/admin',tokenA)).status,200);
  assert.equal((await request('/api/collection/favorites',tokenA,{id:'202',selected:true})).status,404);
  assert.equal((await request('/api/collection/favorites',tokenA,{id:'101',selected:true},{Origin:'https://other.invalid'})).status,403);
  assert.equal((await request('/api/collection/favorites',tokenA,{id:'101',selected:true},{'X-SkinBid-Request':''})).status,403);
  assert.equal((await request('/api/collection/favorites',tokenA,'{')).status,400);
  assert.equal((await request('/api/collection/favorites',tokenA,' '.repeat(4100))).status,413);
  assert.equal((await request('/api/collection/favorites',tokenA,{id:'101',selected:true})).status,200);
  assert.deepEqual((await (await request('/api/collection/favorites',tokenB)).json()).ids,[]);
  assert.equal((await request('/api/inventory/price?asset=101',tokenB)).status,404);
  const price=await (await request('/api/inventory/price?asset=101',tokenA)).json();assert.equal(price.history[0].cents,1234);
  assert.equal((await request('/api/beta/offer',tokenA,{amount:4,roundId:null})).status,200);
  await stop();await start();
  assert.deepEqual((await (await request('/api/collection/favorites',tokenA)).json()).ids,['101']);
  assert.equal((await (await request('/api/beta/state',tokenA)).json()).highest,4);
  const backup=spawn(process.execPath,['scripts/backup.mjs',path,copy],{stdio:'pipe'});assert.equal(await new Promise(r=>backup.on('exit',r)),0);
  const restored=createBeta({path:copy});try{assert.equal(restored.sessions.get(tokenA).id,a);assert.deepEqual(restored.favorites({id:a}),['101']);assert.equal(restored.priceHistory('Test skin')[0].cents,1234)}finally{restored.close()}
  assert.equal(statSync(copy).mode&0o777,0o600);assert.equal(statSync(path).mode&0o777,0o600);
  assert.equal((await request('/auth/logout',tokenA,{}, {'X-SkinBid-Request':'logout'})).status,200);
  assert.equal((await request('/api/inventory',tokenA)).status,401);
 }finally{await stop();rmSync(folder,{recursive:true,force:true})}
});
