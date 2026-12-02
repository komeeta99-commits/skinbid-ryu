const el=id=>document.getElementById(id);
let current=null,offset=0,request=null,sending=false,connected=false,connectionError=false;
const timeout=()=>AbortSignal.timeout(10000);
function list(id,rows,format){el(id).replaceChildren(...rows.map(row=>{const li=document.createElement('li');li.textContent=format(row);return li}))}
function tick(){if(!current)return;const r=current.round,seconds=r?.active?Math.max(0,Math.ceil((r.deadline-Date.now()-offset)/1000)):0;el('timer').textContent=r?.active?String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'):'—';const button=el('form').querySelector('button');button.disabled=!connected||sending||Boolean(r?.active&&!seconds)||Boolean(r?.active&&current.highest>=100000);button.textContent=r?.active?'Предложить':'Начать демо-раунд'}
function apply(s){current=s;offset=s.serverNow-Date.now();el('highest').textContent=s.highest+' очков';el('meta').textContent=(s.round?.active?'Раунд '+s.round.id+' · идёт':s.round?'Раунд завершён':'Раунд ещё не начался')+' · '+s.offers+' предложений всего · '+(s.persistent?'файловая база':'временная база')+(s.user?' · '+s.user.name:'');el('login').hidden=!!s.user;el('form').hidden=!s.user;el('amount').min=String(s.round?.active?Math.min(s.highest+1,100000):1);list('history',s.history,x=>x.amount+' очков · '+new Date(x.created).toLocaleString('ru'));el('historyEmpty').hidden=s.history.length>0;el('admin').hidden=!s.user?.admin;if(!s.user?.admin){el('stats').textContent='';el('events').replaceChildren()}tick()}
function disconnected(){connected=false;connectionError=true;el('status').textContent='Нет связи с сервером. Данные могут устареть.';tick()}
async function refresh(){if(request)return request;request=(async()=>{
 const r=await fetch('/api/beta/state',{cache:'no-store',signal:timeout()});
 if(!r.ok)throw Error('Не удалось загрузить тестовые данные');
 const data=await r.json();connected=true;
 if(connectionError){connectionError=false;el('status').textContent='Связь восстановлена.'}
 apply(data);
 if(current.user?.admin){
  // Recheck the role on every refresh; never retain an old panel after denial.
  el('admin').hidden=true;el('stats').textContent='';el('events').replaceChildren();
  try{const a=await fetch('/api/beta/admin',{cache:'no-store',signal:timeout()});if(a.ok){const v=await a.json();el('stats').textContent='Пользователей: '+v.users+' · Предложений: '+v.offers+' · Раундов: '+v.rounds;list('events',v.events,x=>'Тестовое предложение · '+new Date(x.created).toLocaleString('ru'));el('admin').hidden=false}}catch{/* Demo state is usable even if admin stats are unavailable. */}
 }
 })().catch(error=>{disconnected();throw error}).finally(()=>{request=null});return request}
el('form').addEventListener('submit',async e=>{e.preventDefault();if(sending||!connected||!current?.user)return;sending=true;tick();try{const r=await fetch('/api/beta/offer',{method:'POST',signal:timeout(),headers:{'Content-Type':'application/json','X-SkinBid-Request':'beta-offer'},body:JSON.stringify({amount:Number(el('amount').value),roundId:current.round?.active?current.round.id:null})});const v=await r.json();el('status').textContent=r.ok?'Предложение сохранено':v.error||'Ошибка';if(r.ok)apply(v);await refresh()}catch{disconnected()}finally{sending=false;tick()}});
function poll(){if(!document.hidden&&!sending)refresh().catch(()=>{})}
refresh().catch(()=>{});setInterval(tick,250);setInterval(poll,2500);document.addEventListener('visibilitychange',poll);
