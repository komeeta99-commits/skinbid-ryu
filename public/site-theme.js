/* Display preference only; never reads or changes account or demo data. */
(()=>{
 const key='ryu-site-theme',valid=value=>value==='spotlight'||value==='printstream';
 const sync=()=>document.querySelectorAll('[data-site-theme-picker]').forEach(el=>{el.value=document.documentElement.dataset.siteTheme});
 const apply=(value,persist)=>{
  const theme=valid(value)?value:'printstream';
  document.documentElement.dataset.siteTheme=theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='printstream'?'#0e1013':'#181713');
  if(persist)try{localStorage.setItem(key,theme)}catch{}
  sync();document.dispatchEvent(new CustomEvent('ryu:theme',{detail:{theme}}));
 };
 let initial='printstream';try{const stored=localStorage.getItem(key);if(valid(stored))initial=stored}catch{}
 apply(initial,false);
 document.addEventListener('DOMContentLoaded',sync);
 document.addEventListener('change',e=>{if(e.target.matches('[data-site-theme-picker]'))apply(e.target.value,true)});
})();
