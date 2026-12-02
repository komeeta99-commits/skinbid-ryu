import {DatabaseSync} from 'node:sqlite';
export function createBeta({path=':memory:',admins=[],now=Date.now}={}){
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
 function admin(s){
  if(!authenticated(s)||!allow.has(s.id))return null;
  return {users:db.prepare('SELECT COUNT(*) AS count FROM users').get().count,offers:count.get().count,rounds:db.prepare('SELECT COUNT(*) AS count FROM rounds').get().count,events:db.prepare('SELECT action,created FROM audit ORDER BY id DESC LIMIT 30').all()};
 }
 return {state,offer,admin,close:()=>db.close()};
}
export async function readSmallJson(req){
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>4096)throw Object.assign(Error('Слишком большой запрос'),{status:413});chunks.push(chunk)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Неверный JSON'),{status:400})}
}
