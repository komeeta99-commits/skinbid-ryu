/* Frame the original Steam pixels; no edited or recolored image files. */
window.RyuArt=(()=>{
 const boxes={
  '/assets/skins/m4a1-s-printstream.png':[263,294,751,480],
  '/assets/skins/usp-s-printstream.png':[262,265,744,506],
  '/assets/skins/awp-printstream.png':[273,276,756,464],
  '/assets/skins/desert-eagle-printstream.png':[335,242,688,517]
 };
 const tracked=new Set(),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function draw(frame){const box=boxes[frame.dataset.art],w=frame.clientWidth,h=frame.clientHeight;if(!box||!w||!h)return;
  const [x,y,right,bottom]=box,scale=.92*Math.min(w/(right-x),h/(bottom-y)),left=(w-(right-x)*scale)/2-x*scale,top=(h-(bottom-y)*scale)/2-y*scale;
  frame.style.setProperty('--art-fit',`matrix(${scale},0,0,${scale},${left},${top})`);
 }
 const observer=new ResizeObserver(entries=>entries.forEach(e=>draw(e.target)));
 function refresh(){for(const frame of tracked)if(!frame.isConnected){observer.unobserve(frame);tracked.delete(frame)}document.querySelectorAll('.printstream-fit').forEach(frame=>{if(tracked.has(frame))return;tracked.add(frame);observer.observe(frame);draw(frame)})}
 function frame(img){const source=img.getAttribute('src');if(!boxes[source])return img;const wrap=document.createElement('span');wrap.className='printstream-fit';wrap.dataset.art=source;wrap.append(img);return wrap}
 function markup(source,alt='',priority=false){const img=`<img draggable="false" src="${escape(source)}" alt="${escape(alt)}" ${priority?'fetchpriority="high"':'loading="lazy"'}>`;return boxes[source]?`<span class="printstream-fit" data-art="${source}">${img}</span>`:img}
 new MutationObserver(refresh).observe(document.documentElement,{childList:true,subtree:true});refresh();
 return {frame,markup};
})();
