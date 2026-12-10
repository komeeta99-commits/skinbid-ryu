import http from 'node:http';
import crypto from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {createBeta,readSmallJson} from './beta.mjs';
const port=Number(process.env.PORT||3000);
const base=new URL(process.env.PUBLIC_URL||(process.env.RAILWAY_PUBLIC_DOMAIN?'https://'+process.env.RAILWAY_PUBLIC_DOMAIN:'http://localhost:'+port)),origin=base.origin;
if(base.pathname!=='/'||(!['localhost','127.0.0.1'].includes(base.hostname)&&base.protocol!=='https:')) throw Error('PUBLIC_URL must be an HTTPS origin');
const secure=base.protocol==='https:', steam='https://steamcommunity.com/openid/login', pending=new Map(), inventoryCache=new Map(), inflight=new Map();
const beta=createBeta({path:process.env.RYU_BETA_DB_PATH||':memory:',admins:(process.env.RYU_BETA_ADMINS||'').split(',').map(x=>x.trim())});
const sessions=beta.sessions;
const chartClient=readFileSync(new URL('./collection-chart.js',import.meta.url));
const betaPage=readFileSync(new URL('./beta.html',import.meta.url)),betaClient=readFileSync(new URL('./beta-client.js',import.meta.url));
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const publicFiles=new Map();
function indexPublic(folder,relative=''){for(const entry of readdirSync(folder,{withFileTypes:true})){const name=relative+entry.name,url=new URL(entry.name+(entry.isDirectory()?'/':''),folder);if(entry.isDirectory())indexPublic(url,name+'/');else if(entry.isFile())publicFiles.set('/assets/'+name,url)}}
indexPublic(new URL('./public/',import.meta.url));
const publicTypes={'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const random=()=>crypto.randomBytes(32).toString('hex');
const authSecret=process.env.RYU_AUTH_SECRET||random();
const signState=value=>crypto.createHmac('sha256',authSecret).update(value).digest('hex');
function makeAuthState(){const value=Date.now().toString(36)+'.'+random();return value+'.'+signState(value)}
function validAuthState(state){if(typeof state!=='string'||!/^([a-z0-9]+)\.([a-f0-9]{64})\.([a-f0-9]{64})$/.test(state))return false;const [time,token,sig]=state.split('.');const age=Date.now()-parseInt(time,36);return age>=0&&age<20*60000&&crypto.timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(signState(time+'.'+token),'hex'))}
const cookie=(r,k)=>r.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith(k+'='))?.slice(k.length+1);
const setCookie=(k,v,age)=>k+'='+v+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(secure?'; Secure':'');
const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value))};
const redirect=(res,url,cookies)=>{res.writeHead(303,{'Location':url,'Cache-Control':'no-store, private, max-age=0',...(cookies?{'Set-Cookie':cookies}:{})});res.end()};
const authFail=(res,code)=>redirect(res,'/?steam='+code,[setCookie('ryu_pending','',0),setCookie('ryu_beta_return','',0)]);
const getSession=req=>{const s=sessions.get(cookie(req,'ryu_session'));return s&&s.exp>Date.now()?s:null};
setInterval(()=>{beta.cleanup();for(const map of [pending,inventoryCache])for(const [k,v] of map)if(v.exp<Date.now())map.delete(k)},60000).unref();
async function verifyOpenId(q,returnTo){
 const namespace='http://specs.openid.net/auth/2.0';
 if(q.get('openid.ns')!==namespace||q.get('openid.mode')!=='id_res'||q.get('openid.op_endpoint')!==steam||q.get('openid.return_to')!==returnTo)return null;
 const signed=new Set((q.get('openid.signed')||'').split(','));
 if(!['op_endpoint','claimed_id','identity','return_to','response_nonce','assoc_handle'].every(k=>signed.has(k)))return null;
 const claimed=q.get('openid.claimed_id')||'', id=claimed.match(/^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/)?.[1];
 const nonce=q.get('openid.response_nonce')||'', t=Date.parse(nonce.slice(0,20));
 if(!id||claimed!==q.get('openid.identity')||!Number.isFinite(t)||Math.abs(Date.now()-t)>600000||sessions.hasNonce(nonce))return null;
 const verify=new URLSearchParams();for(const [k,v] of q)if(k.startsWith('openid.'))verify.set(k,v);verify.set('openid.mode','check_authentication');
 const r=await fetch(steam,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:verify,signal:AbortSignal.timeout(15000),redirect:'error'});
 if(!r.ok||!/^is_valid:true\s*$/m.test(await r.text())||sessions.hasNonce(nonce))return null;
 if(!sessions.useNonce(nonce,Date.now()+1200000))return null;return id;
}

const marketCache=new Map(), marketInflight=new Map();
let marketActive=0, marketNext=0, marketBlockedUntil=0;
function readSkinProperties(a,p,d,id){
 const props=Array.isArray(p?.asset_properties)?p.asset_properties:[];
 const prop=n=>props.find(x=>Number(x.propertyid)===n);
 const raw=prop(2)?.float_value;
 const wear=raw!==null&&raw!==undefined&&String(raw).trim()!==''?Number(raw):NaN;
 const seed=prop(1)?.int_value;
 const seedNum=seed!==null&&seed!==undefined&&String(seed).trim()!==''?Number(seed):NaN;
 const cert=String(prop(6)?.string_value||'');
 let inspectLink='';
 if(/^[0-9a-f]{16,8192}$/i.test(cert)) inspectLink='steam://run/730//+csgo_econ_action_preview%20'+cert;
 else {
  for(const action of [...(d.actions||[]),...(d.owner_actions||[])]){
   let link=String(action.link||'').replaceAll('%owner_steamid%',id).replaceAll('%assetid%',String(a.assetid)).replaceAll('%propid:6%',cert);
   if(/^steam:\/\/(?:run|rungame)\/730\/[0-9]*\/\+csgo_econ_action_preview(?:%20| )[A-Za-z0-9]+$/i.test(link)){inspectLink=link.replaceAll(' ','%20');break}
  }
 }
 return {float:Number.isFinite(wear)&&wear>=0&&wear<=1?wear:null,pattern:Number.isInteger(seedNum)&&seedNum>=0&&seedNum<=1000?seedNum:null,inspectLink};
}
async function marketPrice(item){
 if(!item.marketable||!item.marketName)return {status:'not_marketable',source:'Steam Community Market',currency:'USD'};
 const name=item.marketName;
 const cached=marketCache.get(name);
 if(cached?.exp>Date.now())return cached.data;
 if(marketInflight.has(name))return marketInflight.get(name);
 if(Date.now()<marketBlockedUntil||marketActive>=2||Date.now()<marketNext)return {status:'busy',source:'Steam Community Market',currency:'USD'};
 marketActive++;marketNext=Date.now()+800;
 const job=(async()=>{
  const url=new URL('https://steamcommunity.com/market/priceoverview/');
  url.search=new URLSearchParams({appid:'730',currency:'1',country:'US',market_hash_name:name}).toString();
  const base={source:'Steam Community Market',currency:'USD',checkedAt:new Date().toISOString()};
  let data;
  try{
   const r=await fetch(url,{headers:{Accept:'application/json','User-Agent':'SKINBID-RYU/1.1'},signal:AbortSignal.timeout(12000),redirect:'error'});
   if(r.status===429){marketBlockedUntil=Date.now()+60000;return {...base,status:'busy'}}
   if(!r.ok)return {...base,status:'unavailable'};
   const v=await r.json();
   const price=x=>typeof x==='string'&&/^\s*(?:US)?\$\s*[\d,]+(?:\.\d{1,2})?\s*$/.test(x)?x.trim():null;
   const lowest=price(v.lowest_price), median=price(v.median_price);
   data={...base,status:v.success&&(lowest||median)?'ok':'no_price',lowest,median,volume:typeof v.volume==='string'?v.volume.slice(0,30):null};
   if(marketCache.size>=5000)marketCache.delete(marketCache.keys().next().value);
   marketCache.set(name,{data,exp:Date.now()+(data.status==='ok'?600000:120000)});
   return data;
  }catch{return {...base,status:'unavailable'}}
 })();
 marketInflight.set(name,job);
 try{return await job}finally{marketActive--;marketInflight.delete(name)}
}

async function getInventory(id){
 const cached=inventoryCache.get(id);if(cached?.exp>Date.now())return cached.data;
 if(inflight.has(id))return inflight.get(id);
 const job=(async()=>{let cursor='',items=[],partial=false;const seen=new Set();for(let i=0;i<5;i++){
  const url=new URL('https://steamcommunity.com/inventory/'+id+'/730/2');url.searchParams.set('l','english');url.searchParams.set('count','1000');if(cursor)url.searchParams.set('start_assetid',cursor);
  const r=await fetch(url,{headers:{'Accept':'application/json','User-Agent':'SKINBID-RYU/1.0'},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(r.status===403||r.status===401)throw Object.assign(Error('Steam отказал в доступе к инвентарю. Проверь, что профиль и инвентарь открыты. Если они открыты, Steam мог ограничить запросы сервера.'),{status:403});
  if(r.status===429)throw Object.assign(Error('Steam временно ограничил запросы. Попробуй позже.'),{status:429});
  if(!r.ok)throw Object.assign(Error('Steam временно недоступен.'),{status:502});
  const v=await r.json();if(v.success!==1&&v.success!==true&&v.success!=='1')throw Object.assign(Error('Steam не предоставил данные инвентаря.'),{status:502});
  const descriptions=new Map((v.descriptions||[]).map(d=>[d.classid+':'+d.instanceid,d]));
  const properties=new Map((v.asset_properties||[]).map(p=>[String(p.assetid),p]));
  for(const a of v.assets||[]){const d=descriptions.get(a.classid+':'+a.instanceid);if(!d||!/^\d+$/.test(a.assetid)||seen.has(a.assetid))continue;seen.add(a.assetid);const tag=k=>(d.tags||[]).find(t=>t.category===k)?.localized_tag_name||'';const icon=String(d.icon_url||'');const large=String(d.icon_url_large||icon);const skin=readSkinProperties(a,properties.get(String(a.assetid)),d,id);items.push({id:String(a.assetid),name:String(d.market_hash_name||d.name||'CS2 item'),marketName:String(d.market_hash_name||''),rarity:tag('Rarity'),wear:tag('Exterior'),type:tag('Type'),collection:tag('ItemSet'),quality:tag('Quality'),tradable:Number(d.tradable)===1,marketable:Number(d.marketable)===1,image:/^[A-Za-z0-9_\-/]+$/.test(icon)?'https://community.akamai.steamstatic.com/economy/image/'+icon:'',imageLarge:/^[A-Za-z0-9_\-/]+$/.test(large)?'https://community.akamai.steamstatic.com/economy/image/'+large:'',...skin});}
  if(!v.more_items){partial=false;break}partial=true;const next=String(v.last_assetid||'');if(!/^\d+$/.test(next)||next===cursor)break;cursor=next;
 }const data={items,partial};if(inventoryCache.size>=500)inventoryCache.delete(inventoryCache.keys().next().value);inventoryCache.set(id,{data,exp:Date.now()+60000});return data;})();inflight.set(id,job);try{return await job}finally{inflight.delete(id)}
}
http.createServer(async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');let u;try{u=new URL(req.url,origin);if(u.origin!==origin)return json(res,400,{error:'Invalid URL'});const path=u.pathname,s=getSession(req),method=req.method==='HEAD'&&['/','/health','/beta','/beta/app.js','/collection-chart.js'].includes(path)?'GET':req.method;
 if(['GET','HEAD'].includes(req.method)&&publicFiles.has(path)){const extension=path.slice(path.lastIndexOf('.'));res.writeHead(200,{'Content-Type':publicTypes[extension]||'application/octet-stream','Cache-Control':'no-cache'});return res.end(readFileSync(publicFiles.get(path)))}
 if(method==='GET'&&path==='/collection-chart.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'});return res.end(chartClient)}
 if(method==='GET'&&(path==='/beta'||path==='/beta/app.js')){res.writeHead(200,{'Content-Type':path==='/beta'?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});return res.end(path==='/beta'?betaPage:betaClient)}
 if(method==='GET'&&path==='/api/beta/state')return json(res,200,beta.state(s));
 if(method==='GET'&&path==='/api/beta/admin'){const data=beta.admin(s);return data?json(res,200,data):json(res,403,{error:'Forbidden'})}
 if(req.method==='POST'&&path==='/api/beta/offer'){if(!s)return json(res,401,{error:'Войдите через Steam.'});if(req.headers.origin!==origin||req.headers['x-skinbid-request']!=='beta-offer'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(res,403,{error:'Forbidden'});const body=await readSmallJson(req);const result=beta.offer(s,body?.amount,body?.roundId??null);return json(res,result.status,result.data||{error:result.error})}
 if(method==='GET'&&path==='/health')return json(res,200,{ok:true});
 if(method==='GET'&&path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(html)}
 if(method==='GET'&&path==='/api/session')return json(res,200,{providers:{steam:true},user:s?{provider:'steam',id:s.id,name:s.name}:null});
 if(method==='GET'&&path==='/api/viewer-config'){const key=String(process.env.INSPEKT_PUBLIC_KEY||'');return json(res,200,{key:s&&/^cs2pk_[A-Za-z0-9_-]{8,200}$/.test(key)?key:null})}
 if(method==='GET'&&path==='/auth/steam'){if(pending.size>=10000)return json(res,429,{error:'Слишком много запросов. Попробуй позже.'});const state=makeAuthState(),returnTo=origin+'/auth/steam/return?state='+state;pending.set(state,{exp:Date.now()+1200000});const q=new URLSearchParams({'openid.ns':'http://specs.openid.net/auth/2.0','openid.mode':'checkid_setup','openid.return_to':returnTo,'openid.realm':origin+'/','openid.identity':'http://specs.openid.net/auth/2.0/identifier_select','openid.claimed_id':'http://specs.openid.net/auth/2.0/identifier_select'});return redirect(res,steam+'?'+q,[setCookie('ryu_pending',state,1200),setCookie('ryu_beta_return',u.searchParams.get('next')==='beta'?'1':'',1200)])}
 if(method==='GET'&&path==='/auth/steam/return'){const state=u.searchParams.get('state');if(!validAuthState(state)||cookie(req,'ryu_pending')!==state){console.warn('Steam callback: invalid state or missing browser cookie');return authFail(res,'expired')}pending.delete(state);const p={returnTo:origin+'/auth/steam/return?state='+state};if(u.searchParams.get('openid.mode')==='cancel')return authFail(res,'cancelled');let id;try{id=await verifyOpenId(u.searchParams,p.returnTo)}catch(e){console.warn('Steam verification request failed',e.name,e.cause?.code||'');return authFail(res,'unavailable')}if(!id){console.warn('Steam callback verification rejected');return authFail(res,'rejected')}let name='Steam '+id.slice(-6);if(process.env.STEAM_WEB_API_KEY)try{const url=new URL('https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/');url.searchParams.set('key',process.env.STEAM_WEB_API_KEY);url.searchParams.set('steamids',id);const r=await fetch(url,{signal:AbortSignal.timeout(5000)});const v=await r.json();name=String(v.response?.players?.[0]?.personaname||name)}catch{}const session=random();sessions.delete(cookie(req,'ryu_session'));sessions.set(session,{id,name,exp:Date.now()+86400000});console.info('Steam callback verified; session issued');return redirect(res,cookie(req,'ryu_beta_return')==='1'?'/beta':'/?steam=connected',[setCookie('ryu_session',session,86400),setCookie('ryu_pending','',0),setCookie('ryu_beta_return','',0)])}
 if(req.method==='POST'&&path==='/auth/logout'){if(req.headers['x-skinbid-request']!=='logout'||(req.headers.origin&&req.headers.origin!==origin))return json(res,403,{error:'Forbidden'});sessions.delete(cookie(req,'ryu_session'));res.setHeader('Set-Cookie',setCookie('ryu_session','',0));return json(res,200,{ok:true})}
 if(method==='GET'&&path==='/api/collection/favorites'){if(!s)return json(res,401,{error:'Войдите через Steam.'});return json(res,200,{ids:beta.favorites(s)})}
 if(req.method==='POST'&&path==='/api/collection/favorites'){if(!s)return json(res,401,{error:'Войдите через Steam.'});if(req.headers.origin!==origin||req.headers['x-skinbid-request']!=='collection-favorite'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(res,403,{error:'Forbidden'});const body=await readSmallJson(req);const id=body?.id,selected=body?.selected;if(typeof id!=='string'||!/^\d{1,25}$/.test(id)||typeof selected!=='boolean')return json(res,400,{error:'Неверный предмет.'});if(selected){const inv=await getInventory(s.id);if(!inv.items.some(x=>x.id===id))return json(res,404,{error:'Предмет отсутствует в инвентаре.'})}const result=beta.setFavorite(s,id,selected);return json(res,result.status,result.data||{error:result.error})}
 if(method==='GET'&&path==='/api/inventory'){if(!s)return json(res,401,{error:'Войди через Steam.'});return json(res,200,await getInventory(s.id))}
 if(method==='GET'&&path==='/api/inventory/price'){if(!s)return json(res,401,{error:'Войди через Steam.'});const id=u.searchParams.get('asset');if(!/^\d{1,25}$/.test(id||''))return json(res,400,{error:'Неверный предмет'});const inv=await getInventory(s.id);const item=inv.items.find(x=>x.id===id);if(!item)return json(res,404,{error:'Предмет отсутствует в инвентаре'});const q=await marketPrice(item);beta.observePrice(item.marketName,q);return json(res,200,{...q,history:beta.priceHistory(item.marketName)})}
 return json(res,404,{error:'Not found'});
 }catch(e){console.warn('Request failed:',u?.pathname||'unknown',e.status||e.name||'error',e.cause?.code||'');if(!res.headersSent)json(res,e.status||502,{error:e.status?e.message:'Не удалось получить ответ от Steam. Попробуй позже.'});else res.end()}}).listen(port,'0.0.0.0',()=>console.log('SKINBID RYU: '+origin));
