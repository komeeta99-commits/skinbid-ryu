import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../public/skins/catalog.json',import.meta.url)));
test('catalogue snapshot contains a balanced, unique half with real Steam sources',()=>{
 assert.equal(data.total,2246);assert.equal(data.items.length,Math.floor(data.total/2));assert.equal(data.count,data.items.length);
 assert.equal(new Set(data.items.map(x=>x.id)).size,data.items.length);
 const totals={'Ножи':696,'Винтовки':489,'Пистолеты':440,'ПП':304,'Тяжёлое':216,'Перчатки':94,'Снаряжение':7};
 for(const [category,total] of Object.entries(totals)){const count=data.items.filter(x=>x.category===category).length;assert(count>=Math.floor(total/2)&&count<=Math.ceil(total/2),category)}
 for(const x of data.items){assert.match(x.id,/^skin-[a-z0-9_-]{1,90}$/);assert(x.name&&x.weapon);assert(Number.isInteger(x.definitionIndex)&&x.definitionIndex>0&&x.definitionIndex<10000);assert.match(x.image,/^(?:\/assets\/skins\/[a-z0-9-]+\.png|https:\/\/community\.akamai\.steamstatic\.com\/economy\/image\/[A-Za-z0-9_-]+)$/);assert(!('price' in x)&&!('owned' in x));assert((x.minFloat==null&&x.maxFloat==null)||(Number.isFinite(x.minFloat)&&Number.isFinite(x.maxFloat)&&x.minFloat<=x.maxFloat))}
 for(const name of ['M4A1-S','USP-S','AWP','Desert Eagle'])assert(data.items.some(x=>x.name===name+' | Printstream'));
 assert.match(data.sourceSha256,/^[a-f0-9]{64}$/);
});
