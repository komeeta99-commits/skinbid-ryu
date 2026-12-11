/* Browse real finish metadata independently of the four browser-local demo lots. */
window.RyuCatalogue=(()=>{
 'use strict';
 const size=24,mounts=new WeakMap(),preferences=new Map(),views=new Map();let pending;
 const words=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/\p{Diacritic}/gu,'').replace(/ё/g,'е');
 const element=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 const button=(label,cls,act)=>{const b=element('button',cls,label);b.type='button';b.onclick=act;return b};
 const isImage=s=>typeof s==='string'&&(/^\/assets\/skins\/[a-z0-9-]+\.png$/.test(s)||/^https:\/\/community\.akamai\.steamstatic\.com\/economy\/image\/[A-Za-z0-9_-]+$/.test(s));
 async function load(){
  if(!pending)pending=(async()=>{const r=await fetch('/assets/skins/catalog.json');if(!r.ok)throw Error('catalog');const data=await r.json();
   if(data.version!==1||!Number.isInteger(data.total)||!Array.isArray(data.items)||data.count!==data.items.length||data.count!==Math.floor(data.total/2)||data.count<1)throw Error('schema');
   const ids=new Set();for(const x of data.items){if(!/^skin-[a-z0-9_-]{1,90}$/.test(x.id)||ids.has(x.id)||!['name','weapon','finish','category','rarity','collection','paintIndex','aliases'].every(k=>typeof x[k]==='string'&&x[k].length<1000)||!Number.isInteger(x.definitionIndex)||x.definitionIndex<1||x.definitionIndex>=10000||!isImage(x.image)||!/^#[a-f0-9]{6}$/i.test(x.rarityColor))throw Error('item');ids.add(x.id);x.search=words([x.name,x.weapon,x.finish,x.category,x.collection,x.aliases].join(' '))}return data;
  })().catch(e=>{pending=null;throw e});return pending;
 }
 function favoritesFor(key,items,legacyNames,legacyUniverse){
  if(preferences.has(key)){const set=preferences.get(key);items.filter(x=>legacyUniverse.includes(x.name)).forEach(x=>{if(legacyNames.includes(x.name))set.add(x.id);else set.delete(x.id)});try{localStorage.setItem('ryu-catalog-favorites:'+key,JSON.stringify([...set]))}catch{}return set}
  let saved;try{saved=JSON.parse(localStorage.getItem('ryu-catalog-favorites:'+key)||'[]')}catch{}
  const valid=new Set(items.map(x=>x.id));const set=new Set(Array.isArray(saved)?saved.filter(id=>valid.has(id)):[]);
  items.forEach(x=>{if(legacyNames.includes(x.name))set.add(x.id)});preferences.set(key,set);return set;
 }
 async function mount(root,options={}){
  const token={};mounts.set(root,token);root.setAttribute('aria-busy','true');root.replaceChildren(element('p','catalog-loading','Загружаем каталог скинов…'));
  let data;try{data=await load()}catch{if(mounts.get(root)!==token||options.isCurrent?.()===false)return;root.removeAttribute('aria-busy');const error=element('div','catalog-message');error.append(element('h1','', 'Каталог временно недоступен'),element('p','muted','Не удалось загрузить список. Попробуйте ещё раз.'),button('Повторить загрузку','primary',()=>mount(root,options)));root.replaceChildren(error);return}
  if(mounts.get(root)!==token||options.isCurrent?.()===false)return;root.removeAttribute('aria-busy');
  const key=options.key||'guest',only=Boolean(options.favoritesOnly),viewKey=key+(only?':favorites':':catalog');
  const state=views.get(viewKey)||{query:'',category:'Все',weapon:'Все',rarity:'Все',sort:'featured',page:0};views.set(viewKey,state);
  const favorites=favoritesFor(key,data.items,options.legacyNames||[],options.legacyUniverse||[]),fieldId=id=>only?'saved'+id[0].toUpperCase()+id.slice(1):id,nf=n=>new Intl.NumberFormat('ru-RU').format(n);
  const heading=element('div','neo-intro neo-catalog-intro'),title=element('div');title.append(element('div','neo-kicker','RYŪ / '+(only?'SAVED':'LIBRARY')),element('h1','',only?'Избранные скины.':'Каталог скинов.'),element('p','',only?'Подборка сохраняется в этом браузере.':`${nf(data.count)} из ${nf(data.total)} покрытий CS2. Изображения из Steam.`));
  const count=element('div','neo-catalog-count'),countNumber=element('b');count.append(countNumber,element('span','','СКИНОВ'));heading.append(title,count);
  const controls=element('div','catalog-controls'),searchBox=element('label','search');const searchIcon=element('img','icon');searchIcon.src='/assets/icons/magnifying-glass.svg';searchIcon.alt='';const search=element('input');search.id=fieldId('searchInput');search.type='search';search.placeholder='Название или оружие';search.setAttribute('aria-label','Поиск по названию');search.value=state.query;searchBox.append(searchIcon,search);
  const chips=element('div','chips catalog-categories');chips.setAttribute('aria-label','Категория скина');
  const categories=['Все','Винтовки','Пистолеты','Ножи','Перчатки','ПП','Тяжёлое','Снаряжение'];const chipButtons=[];
  categories.forEach(cat=>{const b=button(cat,'chip',()=>{state.category=cat;state.weapon='Все';state.page=0;updateWeapons();paint()});b.dataset.catalogFilter=cat;chipButtons.push(b);chips.append(b)});
  const selects=element('div','catalog-selects');
  function select(label,id,values,value){const wrap=element('label','catalog-select-label',label),n=element('select');n.id=fieldId(id);n.setAttribute('aria-label',label);values.forEach(([v,t])=>{const o=element('option','',t);o.value=v;n.append(o)});n.value=value;wrap.append(n);selects.append(wrap);return n}
  const weapon=select('Оружие','catalogWeapon',[],state.weapon),rarity=select('Редкость','catalogRarity',[['Все','Любая редкость'],...[...new Set(data.items.map(x=>x.rarity))].sort().map(v=>[v,v])],state.rarity),sort=select('Порядок','sortSelect',[['featured','По умолчанию'],['name','Название А → Я'],['name-desc','Название Я → А']],state.sort);
  function updateWeapons(){weapon.replaceChildren();const values=['Все',...[...new Set(data.items.filter(x=>state.category==='Все'||x.category===state.category).map(x=>x.weapon))].sort()];values.forEach(v=>{const o=element('option','',v==='Все'?'Любое оружие':v);o.value=v;weapon.append(o)});if(!values.includes(state.weapon))state.weapon='Все';weapon.value=state.weapon}
  updateWeapons();const filterFold=element('details','catalog-filter-fold'),filterSummary=element('summary','','Фильтры и сортировка');filterFold.open=matchMedia('(min-width:601px)').matches;filterFold.append(filterSummary,selects);controls.append(searchBox,chips,filterFold);
  const summary=element('div','section-title catalog-summary'),h2=element('h2','', 'Результаты '),resultCount=element('span','count');resultCount.id=fieldId('resultCount');h2.append(resultCount);h2.tabIndex=-1;const reset=button('Сбросить фильтры','catalog-reset',()=>{Object.assign(state,{query:'',category:'Все',weapon:'Все',rarity:'Все',sort:'featured',page:0});search.value='';rarity.value='Все';sort.value='featured';updateWeapons();paint();search.focus()});summary.append(h2,reset);
  const status=element('p','catalog-status muted');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const grid=element('div','grid catalog-grid');grid.id=fieldId('results');const pager=element('nav','catalog-pager');pager.setAttribute('aria-label','Страницы каталога');const prev=button('← Назад','',()=>changePage(-1)),pageLabel=element('span','muted'),next=button('Далее →','',()=>changePage(1));prev.setAttribute('aria-label','Предыдущая страница');next.setAttribute('aria-label','Следующая страница');pager.append(prev,pageLabel,next);
  const note=element('p','catalog-footnote muted','Каталог покрытий, без отдельных вариантов износа, StatTrak™ и сувенирных версий. Наличие предметов, Float и цены не заявлены.');
  root.replaceChildren(heading,controls,summary,status,grid,pager,note);
  let rows=[];options.onFavoritesChange?.(data.items.filter(x=>favorites.has(x.id)).map(x=>x.name));
  function changePage(delta){state.page+=delta;paint();h2.focus({preventScroll:true});h2.scrollIntoView({block:'start',behavior:'instant'})}
  function persistFavorites(){if(options.isCurrent?.()===false)return;try{localStorage.setItem('ryu-catalog-favorites:'+key,JSON.stringify([...favorites]))}catch{}options.onFavoritesChange?.(data.items.filter(x=>favorites.has(x.id)).map(x=>x.name))}
  function card(x){const article=element('article','lot catalog-card');article.dataset.catalogId=x.id;
   const bar=element('div','neo-lot-top'),badge=element('span','catalog-rarity',x.rarity),dot=element('span','catalog-rarity-dot');dot.style.backgroundColor=x.rarityColor;badge.prepend(dot);const favorite=button('','favorite',()=>{if(favorites.has(x.id))favorites.delete(x.id);else favorites.add(x.id);persistFavorites();if(only)paint();else paintFavorite()});const heart=element('img','icon');heart.src='/assets/icons/heart.svg';heart.alt='';favorite.append(heart);
   function paintFavorite(){const on=favorites.has(x.id);favorite.classList.toggle('on',on);favorite.setAttribute('aria-pressed',String(on));favorite.setAttribute('aria-label',(on?'Убрать из избранного: ':'В избранное: ')+x.name)}paintFavorite();bar.append(badge,favorite);
   const open=button('','catalog-open',()=>options.inspect?.(x));open.setAttribute('aria-label','Осмотреть '+x.name);const art=element('span','catalog-art'),img=element('img');img.src=x.image.startsWith('/')?x.image:x.image+'/384fx288f';img.alt=x.name+' — Steam';img.width=384;img.height=288;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';const fallback=element('span','catalog-image-error','Превью недоступно');fallback.hidden=true;img.onerror=()=>{img.hidden=true;fallback.hidden=false};art.append(RyuArt.frame(img),fallback);open.append(art,element('strong','catalog-weapon',x.weapon),element('span','catalog-finish',x.finish||x.name));article.append(bar,open);return article;
  }
  function paint(){const terms=words(state.query).trim().split(/\s+/).filter(Boolean);rows=data.items.filter(x=>(!only||favorites.has(x.id))&&(state.category==='Все'||x.category===state.category)&&(state.weapon==='Все'||x.weapon===state.weapon)&&(state.rarity==='Все'||x.rarity===state.rarity)&&terms.every(t=>x.search.includes(t)));
   if(state.sort!=='featured')rows.sort((a,b)=>a.name.localeCompare(b.name,'en')*(state.sort==='name-desc'?-1:1));const pages=Math.max(1,Math.ceil(rows.length/size));state.page=Math.max(0,Math.min(state.page,pages-1));const start=state.page*size;
   countNumber.textContent=nf(only?favorites.size:data.count);resultCount.textContent=nf(rows.length);status.textContent=rows.length?`${start+1}–${Math.min(start+size,rows.length)} из ${nf(rows.length)}`:'Ничего не найдено.';
   const extraFilters=Number(state.weapon!=='Все')+Number(state.rarity!=='Все')+Number(state.sort!=='featured');filterSummary.textContent='Фильтры и сортировка'+(extraFilters?' · '+extraFilters:'');reset.hidden=!state.query&&state.category==='Все'&&state.weapon==='Все'&&state.rarity==='Все'&&state.sort==='featured';chipButtons.forEach(b=>{const on=b.dataset.catalogFilter===state.category;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
   grid.replaceChildren(...rows.slice(start,start+size).map(card));if(!rows.length)grid.append(element('div','empty',only&&!favorites.size?'Пока нет избранных скинов. Добавляйте их сердечком в каталоге.':'Ничего не найдено. Измените запрос или сбросьте фильтры.'));
   pager.hidden=pages===1;prev.disabled=state.page===0;next.disabled=state.page===pages-1;pageLabel.textContent=`${state.page+1} / ${pages}`;
  }
  search.oninput=()=>{state.query=search.value;state.page=0;paint()};weapon.onchange=()=>{state.weapon=weapon.value;state.page=0;paint()};rarity.onchange=()=>{state.rarity=rarity.value;state.page=0;paint()};sort.onchange=()=>{state.sort=sort.value;state.page=0;paint()};paint();
 }
 return {mount};
})();
