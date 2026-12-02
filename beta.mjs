import {DatabaseSync} from 'node:sqlite';
export function createBeta({path=':memory:',admins=[],now=Date.now}={}){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,seen INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS offers(id INTEGER PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),amount INTEGER NOT NULL,created INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,user_id TEXT NOT NULL,action TEXT NOT NULL,created INTEGER NOT NULL);');
 const remember=db.prepare('INSERT INTO users VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,seen=excluded.seen');
 const highest=db.prepare('SELECT MAX(amount) AS amount FROM offers');
 const count=db.prepare('SELECT COUNT(*) AS count FROM offers');
 const history=db.prepare('SELECT amount,created FROM offers WHERE user_id=? ORDER BY id DESC LIMIT 30');
 const last=db.prepare('SELECT created FROM offers WHERE user_id=? ORDER BY id DESC LIMIT 1');
 const insert=db.prepare('INSERT INTO offers(user_id,amount,created) VALUES(?,?,?)');
 const audit=db.prepare('INSERT INTO audit(user_id,action,created) VALUES(?,?,?)');
 const allow=new Set(admins.filter(id=>/^\d{17}$/.test(id)));
 const authenticated=s=>s&&/^\d{17}$/.test(s.id);
 function state(s){
  const user=authenticated(s)?s:null;
  if(user)remember.run(user.id,String(user.name||'Steam').slice(0,100),now());
  return {mode:'demo',realPayments:false,persistent:path!==':memory:',user:user?{name:String(user.name||'Steam').slice(0,100),admin:allow.has(user.id)}:null,highest:highest.get().amount||0,offers:count.get().count,history:user?history.all(user.id):[]};
 }
 function offer(s,amount){
  if(!authenticated(s))return {status:401,error:'Войдите через Steam.'};
  if(!Number.isSafeInteger(amount)||amount<1||amount>100000)return {status:400,error:'Нужно целое число от 1 до 100000.'};
  db.exec('BEGIN IMMEDIATE');
  try{
   const at=now();remember.run(s.id,String(s.name||'Steam').slice(0,100),at);
   if(at-(last.get(s.id)?.created??-Infinity)<1500){db.exec('ROLLBACK');return {status:429,error:'Повторите через несколько секунд.'}}
   if(amount<=(highest.get().amount||0)){db.exec('ROLLBACK');return {status:409,error:'Предложение должно быть выше текущего.'}}
   insert.run(s.id,amount,at);audit.run(s.id,'demo_offer',at);db.exec('COMMIT');return {status:200,data:state(s)};
  }catch(e){try{db.exec('ROLLBACK')}catch{}throw e}
 }
 function admin(s){
  if(!authenticated(s)||!allow.has(s.id))return null;
  return {users:db.prepare('SELECT COUNT(*) AS count FROM users').get().count,offers:count.get().count,events:db.prepare('SELECT action,created FROM audit ORDER BY id DESC LIMIT 30').all()};
 }
 return {state,offer,admin,close:()=>db.close()};
}
export async function readSmallJson(req){
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>4096)throw Object.assign(Error('Слишком большой запрос'),{status:413});chunks.push(chunk)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Неверный JSON'),{status:400})}
}
