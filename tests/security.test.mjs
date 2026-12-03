import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {randomBytes} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

let child, origin;
const request = (path, options={}) => fetch(origin+path, {redirect:'manual', signal:AbortSignal.timeout(3000), ...options});

before(async () => {
  const listener=createServer();
  listener.listen(0,'127.0.0.1');
  await once(listener,'listening');
  const port=listener.address().port;
  await new Promise((resolve,reject)=>listener.close(e=>e?reject(e):resolve()));
  origin='http://127.0.0.1:'+port;
  child=spawn(process.execPath,['server.mjs'],{
    env:{PATH:process.env.PATH,PORT:String(port),PUBLIC_URL:origin,RYU_AUTH_SECRET:randomBytes(32).toString('hex')},
    stdio:['ignore','ignore','inherit']
  });
  for(let i=0;i<60;i++){
    if(child.exitCode!==null) throw Error('Server exited');
    try{const r=await request('/health');if(r.ok){await r.text();return;}}catch{}
    await delay(100);
  }
  throw Error('Local server failed to start');
});
after(async()=>{if(child&&child.exitCode===null){child.kill();await once(child,'exit');}});

test('health endpoint and browser security headers',async()=>{
  const r=await request('/health');
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{ok:true});
  assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  assert.equal(r.headers.get('x-frame-options'),'DENY');
  assert.equal(r.headers.get('cache-control'),'no-store');
});
test('anonymous session contains no identity',async()=>{
  const r=await request('/api/session');
  assert.equal(r.status,200);
  assert.equal((await r.json()).user,null);
});
test('inventory and price endpoints require a session',async()=>{
  for(const path of ['/api/inventory','/api/inventory/price?asset=1']){
    const r=await request(path,{headers:{cookie:'ryu_session=invalid'}});
    assert.equal(r.status,401);
    await r.text();
  }
});
test('invalid OpenID callback is rejected locally',async()=>{
  const r=await request('/auth/steam/return?state=invalid');
  assert.equal(r.status,303);
  assert.equal(r.headers.get('location'),'/?steam=expired');
  await r.text();
});
test('logout rejects missing request header and foreign origin',async()=>{
  for(const headers of [{},{'x-skinbid-request':'logout',origin:'https://example.invalid'}]){
    const r=await request('/auth/logout',{method:'POST',headers});
    assert.equal(r.status,403);
    await r.text();
  }
});
test('viewer configuration does not expose a key to anonymous users',async()=>{
  const r=await request('/api/viewer-config');
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{key:null});
});
test('Steam login initiation sets protected browser state',async()=>{
  const r=await request('/auth/steam');
  assert.equal(r.status,303);
  const target=new URL(r.headers.get('location'));
  assert.equal(target.origin,'https://steamcommunity.com');
  assert.equal(target.pathname,'/openid/login');
  const cookie=r.headers.get('set-cookie');
  assert.match(cookie,/ryu_pending=/);
  assert.match(cookie,/HttpOnly/i);
  assert.match(cookie,/SameSite=Lax/i);
  await r.text();
});
