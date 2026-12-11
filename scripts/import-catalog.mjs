// Reproducible, offline import: node scripts/import-catalog.mjs input-skins.json [upstream-commit]
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const raw=readFileSync(process.argv[2]||'/tmp/ryu-real-skins-en.json');
const source=JSON.parse(raw),cats={Knives:'Ножи',Rifles:'Винтовки',Pistols:'Пистолеты',SMGs:'ПП',Heavy:'Тяжёлое',Gloves:'Перчатки',Equipment:'Снаряжение'};
const required=new Map(JSON.parse(readFileSync('public/skins/sources.json')).items.map(x=>[x.id,x]));
const hash=s=>createHash('sha256').update(s).digest('hex');
const text=s=>String(s||'').replace(/<[^>]*>/g,'').trim();
const pool=source.filter(x=>x.id&&x.name&&x.weapon?.name&&cats[x.category?.name]&&/^https:\/\/community\.akamai\.steamstatic\.com\/economy\/image\/[A-Za-z0-9_-]+$/.test(x.image));
if(pool.length!==source.length||new Set(pool.map(x=>x.id)).size!==pool.length)throw Error('Incomplete or duplicate upstream catalogue');
const groups=Object.keys(cats).map(k=>({key:k,items:pool.filter(x=>x.category.name===k)}));
const target=Math.floor(pool.length/2);let remaining=target-groups.reduce((n,g)=>n+Math.floor(g.items.length/2),0);
const selected=groups.flatMap(g=>{const extra=g.items.length%2&&remaining>0;if(extra)remaining--;const quota=Math.floor(g.items.length/2)+(extra?1:0);return g.items.sort((a,b)=>Number(required.has(b.id))-Number(required.has(a.id))||hash(a.id).localeCompare(hash(b.id))).slice(0,quota)});
// Use upstream rarity names where no verified Russian mapping is provided.
const rarityByName={'Covert':'Тайное','Classified':'Засекреченное','Restricted':'Запрещённое','Mil-Spec Grade':'Армейское качество','Industrial Grade':'Промышленное качество','Consumer Grade':'Ширпотреб','Extraordinary':'Экстраординарное','Contraband':'Контрабанда'};
const aliases={Printstream:'Поток информации',Asiimov:'Азимов',Fade:'Градиент',Redline:'Красная линия',Doppler:'Волны','Marble Fade':'Мраморный градиент','Case Hardened':'Поверхностная закалка'};
const items=selected.map(x=>({id:x.id,name:text(x.name),weapon:text(x.weapon.name),definitionIndex:x.weapon.weapon_id,finish:text(x.pattern?.name),category:cats[x.category.name],rarity:rarityByName[x.rarity.name]||text(x.rarity.name),rarityColor:/^#[0-9a-f]{6}$/i.test(x.rarity.color)?x.rarity.color:'#7c8490',collection:(x.collections||[]).map(c=>text(c.name)).join(', '),paintIndex:String(x.paint_index||''),minFloat:x.min_float,maxFloat:x.max_float,image:required.get(x.id)?.asset||x.image,aliases:aliases[x.pattern?.name]||''}));
items.sort((a,b)=>Number(required.has(b.id))-Number(required.has(a.id))||a.name.localeCompare(b.name,'en'));
const ordered=items.filter(x=>required.has(x.id)),buckets=['Винтовки','Пистолеты','Ножи','Перчатки','ПП','Тяжёлое','Снаряжение'].map(cat=>items.filter(x=>!required.has(x.id)&&x.category===cat));
while(buckets.some(b=>b.length))for(const bucket of buckets)if(bucket.length)ordered.push(bucket.shift());
if(items.length!==target||[...required.keys()].some(id=>!items.some(x=>x.id===id)))throw Error('Selection coverage mismatch');
const snapshot={version:1,total:pool.length,count:items.length,selection:'Deterministic half of each category; four existing Printstream finishes retained. One entry per weapon/finish, not per wear/StatTrak/souvenir variant.',source:'https://github.com/ByMykel/CSGO-API/blob/main/public/api/en/skins.json',upstreamCommit:process.argv[3]||null,sourceSha256:hash(raw),importedAt:'2026-12-10',items:ordered};
writeFileSync('public/skins/catalog.json',JSON.stringify(snapshot)+'\n');
console.log(JSON.stringify({total:snapshot.total,selected:items.length,bytes:Buffer.byteLength(JSON.stringify(snapshot)),categories:Object.fromEntries(groups.map(g=>[cats[g.key],items.filter(x=>x.category===cats[g.key]).length]))}));
