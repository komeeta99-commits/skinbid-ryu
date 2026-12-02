import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {openSync,closeSync,chmodSync} from 'node:fs';
export function createBeta({path=':memory:',admins=[],now=Date.now}={}){
 // A file-backed beta contains personal data and session hashes. Fail closed on permission errors.
 if(path!==':memory:'){const fd=openSync(path,'a',0o600);closeSync(fd);chmodSync(path,0o600)}
 const db=new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,seen INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),amount INTEGER NOT NULL,created INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,user_id TEXT NOT NULL,action TEXT NOT NULL,created INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS rounds(id INTEGER PRIMARY KEY,opened INTEGER NOT NULL,deadline INTEGER NOT NULL,hard_end INTEGER NOT NULL,highest INTEGER NOT NULL);');
 if(!db.prepare('PRAGMA table_info(offers)').all().some(c=>c.name==='round_id'))db.exec('ALTER TABLE offers ADD COLUMN round_id INTEGER REFERENCES rounds(id)');
 db.exec('CREATE INDEX IF NOT EXISTS offers_user_id ON offers(user_id,id);');
 const remember=db.prepare('INSERT INTO users VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,seen=excluded.seen');
 const count=db.prepare('SELECT COUNT(*) AS count FROM offers');
 const history=db.prepare('SELECT amount,created,round_id AS roundId FROM offers WHERE user_id=? ORDER BY id DESC LIMIT 30');
 const last=db.prepare('SELECT created FROM offers WHERE user_id=? ORDER BY id DESC LIMIT 1');
 const insert=db.prepare('INSERT INTO offers(user_id,amount,created,round_id) VALUES(?,?,?,?)');
 const audit=db.prepare('INSERT INTO audit(user_id,action,created) VALUES(?,?,?)');
 const current=db.prepare('SELECT * FROM rounds ORDER BY id DESC LIMIT 1');
 const start=db.prepare('INSERT INTO rounds(opened,deadline,hard_end,highest) VALUES(?,?,?,?)');
 const raise=db.prepare('UPDATE rounds SET deadline=?,highest=? WHERE id=?');
 db.exec('CREATE TABLE IF NOT EXISTS login_sessions(token_hash TEXT PRIMARY KEY,id TEXT NOT NULL,name TEXT NOT NULL,exp INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS login_sessions_exp ON login_sessions(exp); CREATE TABLE IF NOT EXISTS login_nonces(nonce TEXT PRIMARY KEY,exp INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS login_nonces_exp ON login_nonces(exp);');
 const hash=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)?createHash('sha256').update(token).digest('hex'):null;
 const sessionRead=db.prepare('SELECT id,name,exp FROM login_sessions WHERE token_hash=? AND exp>?');
 const sessionWrite=db.prepare('INSERT INTO login_sessions(token_hash,id,name,exp) VALUES(?,?,?,?)');
 const sessionDelete=db.prepare('DELETE FROM login_sessions WHERE token_hash=?');
 const nonceRead=db.prepare('SELECT 1 FROM login_nonces WHERE nonce=? AND exp>?');
 const nonceWrite=db.prepare('INSERT OR IGNORE INTO login_nonces(nonce,exp) VALUES(?,?)');
 const sessionClean=db.prepare('DELETE FROM login_sessions WHERE exp<=?');
 const nonceClean=db.prepare('DELETE FROM login_nonces WHERE exp<=?');
 const sessions={
  get(token){const h=hash(token);return h?sessionRead.get(h,now())||null:null},
  set(token,value){const h=hash(token);if(!h||!/^\d{17}$/.test(value.id)||!Number.isSafeInteger(value.exp)||value.exp<=now())throw Error('Invalid session');sessionWrite.run(h,value.id,String(value.name||'Steam').slice(0,100),value.exp)},
  delete(token){const h=hash(token);if(h)sessionDelete.run(h)},
  hasNonce(nonce){return !!nonceRead.get(nonce,now())},
  useNonce(nonce,exp){nonceClean.run(now());return nonceWrite.run(nonce,exp).changes===1},
  cleanup(){sessionClean.run(now());nonceClean.run(now())}
 };
 const allow=new Set(admins.filter(id=>/^\d{17}$/.test(id)));
 const authenticated=s=>s&&/^\d{17}$/.test(s.id);
 const timeWindow=20000,hardLimit=300000;
 function state(s){
  const user=authenticated(s)?s:null,at=now(),round=current.get();
  if(user)remember.run(user.id,String(user.name||'Steam').slice(0,100),at);
  return {mode:'demo',realPayments:false,persistent:path!==':memory:',serverNow:at,user:user?{name:String(user.name||'Steam').slice(0,100),admin:allow.has(user.id)}:null,highest:round?.highest||0,round:round?{id:round.id,deadline:round.deadline,active:at<round.deadline}:null,offers:count.get().count,history:user?history.all(user.id):[]};
 }
 function offer(s,amount,expectedRound=null){
  if(!authenticated(s))return {status:401,error:'Войдите через Steam.'};
  if(!Number.isSafeInteger(amount)||amount<1||amount>100000||!(expectedRound===null||Number.isSafeInteger(expectedRound)&&expectedRound>0))return {status:400,error:'Неверное предложение.'};
  db.exec('BEGIN IMMEDIATE');
  try{
   const at=now(),round=current.get(),active=round&&at<round.deadline;
   const reject=(status,error)=>{db.exec('ROLLBACK');return {status,error}};
   if((active?round.id:null)!==expectedRound)return reject(409,'Раунд изменился. Обновите состояние.');
   if(at-(last.get(s.id)?.created??-Infinity)<1500)return reject(429,'Повторите через несколько секунд.');
   if(active&&amount<=round.highest)return reject(409,'Предложение должно быть выше текущего.');
   remember.run(s.id,String(s.name||'Steam').slice(0,100),at);
   let id;
   if(active){id=round.id;raise.run(Math.min(at+timeWindow,round.hard_end),amount,id)}
   else{id=Number(start.run(at,at+timeWindow,at+hardLimit,amount).lastInsertRowid)}
   insert.run(s.id,amount,at,id);audit.run(s.id,'demo_offer',at);db.exec('COMMIT');return {status:200,data:state(s)};
  }catch(e){try{db.exec('ROLLBACK')}catch{}throw e}
 }
 db.exec('CREATE TABLE IF NOT EXISTS collection_favorites(user_id TEXT NOT NULL,asset_id TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(user_id,asset_id)); CREATE TABLE IF NOT EXISTS market_observations(market_name TEXT NOT NULL,hour INTEGER NOT NULL,cents INTEGER NOT NULL,kind TEXT NOT NULL,PRIMARY KEY(market_name,hour,kind));');
 // Preserve existing observations when upgrading the earlier hourly schema.
 if(db.prepare('PRAGMA table_info(market_observations)').all().find(c=>c.name==='kind').pk===0){db.exec('BEGIN IMMEDIATE; ALTER TABLE market_observations RENAME TO market_observations_old; CREATE TABLE market_observations(market_name TEXT NOT NULL,hour INTEGER NOT NULL,cents INTEGER NOT NULL,kind TEXT NOT NULL,PRIMARY KEY(market_name,hour,kind)); INSERT INTO market_observations SELECT * FROM market_observations_old; DROP TABLE market_observations_old; COMMIT;')}
 db.exec('CREATE INDEX IF NOT EXISTS market_observations_hour ON market_observations(hour)');
 const expireObservations=db.prepare('DELETE FROM market_observations WHERE hour<?');
 function cleanup(){sessions.cleanup();expireObservations.run(Math.floor((now()-7*86400000)/3600000)*3600000)}
 cleanup();
 const favoriteList=db.prepare('SELECT asset_id AS id FROM collection_favorites WHERE user_id=? ORDER BY created DESC LIMIT 500');
 const favoriteAdd=db.prepare('INSERT OR IGNORE INTO collection_favorites(user_id,asset_id,created) VALUES(?,?,?)');
 const favoriteRemove=db.prepare('DELETE FROM collection_favorites WHERE user_id=? AND asset_id=?');
 const favoriteCount=db.prepare('SELECT COUNT(*) AS n FROM collection_favorites WHERE user_id=?');
 const favoriteExists=db.prepare('SELECT 1 FROM collection_favorites WHERE user_id=? AND asset_id=?');
 function favorites(s){return authenticated(s)?favoriteList.all(s.id).map(x=>x.id):null}
 function setFavorite(s,id,selected){
  if(!authenticated(s))return {status:401,error:'Войдите через Steam.'};
  if(typeof id!=='string'||!/^\d{1,25}$/.test(id)||typeof selected!=='boolean')return {status:400,error:'Неверный предмет.'};
  if(selected&&!favoriteExists.get(s.id,id)&&favoriteCount.get(s.id).n>=500)return {status:409,error:'Лимит избранного: 500.'};
  if(selected)favoriteAdd.run(s.id,id,now());else favoriteRemove.run(s.id,id);
  return {status:200,data:{ids:favorites(s)}};
 }
 const saveObservation=db.prepare('INSERT OR IGNORE INTO market_observations(market_name,hour,cents,kind) VALUES(?,?,?,?)');
 const observations=db.prepare('SELECT hour AS at,cents,kind FROM market_observations WHERE market_name=? AND hour>=? ORDER BY hour DESC,kind LIMIT 336');
 function observePrice(name,q){if(typeof name!=='string'||!name||name.length>300||q?.status!=='ok'||q.currency!=='USD')return;const raw=q.median||q.lowest; if(typeof raw!=='string'||!/^\s*(?:US)?\$\s*[\d,]+(?:\.\d{1,2})?\s*$/.test(raw))return;const cents=Math.round(Number(raw.replace(/[^\d.]/g,''))*100);if(!Number.isSafeInteger(cents)||cents<0)return;const at=Date.parse(q.checkedAt);if(!Number.isFinite(at)||Math.abs(at-now())>3600000)return;cleanup();saveObservation.run(name,Math.floor(at/3600000)*3600000,cents,q.median?'median':'lowest')}
 function priceHistory(name){return observations.all(name,now()-7*86400000).reverse()}
 function admin(s){
  if(!authenticated(s)||!allow.has(s.id))return null;
  return {users:db.prepare('SELECT COUNT(*) AS count FROM users').get().count,offers:count.get().count,rounds:db.prepare('SELECT COUNT(*) AS count FROM rounds').get().count,events:db.prepare('SELECT action,created FROM audit ORDER BY id DESC LIMIT 30').all()};
 }
 return {state,offer,admin,sessions,cleanup,favorites,setFavorite,observePrice,priceHistory,close:()=>db.close()};
}
export async function readSmallJson(req){
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>4096)throw Object.assign(Error('Слишком большой запрос'),{status:413});chunks.push(chunk)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Неверный JSON'),{status:400})}
}
