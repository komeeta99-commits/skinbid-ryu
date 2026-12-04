/* Observations are snapshots, never interpolated sales history. */
function renderCollectionPriceHistory(root, input) {
  const rows = (Array.isArray(input) ? input : []).filter(row =>
    Number.isFinite(row.at) && Number.isSafeInteger(row.cents) && row.cents >= 0 &&
    ['median', 'lowest'].includes(row.kind)).slice(-336).sort((a, b) => a.at - b.at);
  const element = (tag, text) => {const node = document.createElement(tag);node.textContent = text;return node};
  const money = n => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'}).format(n / 100);
  const date = n => new Date(n).toLocaleString('ru-RU');
  root.replaceChildren(element('h4', 'Наблюдения цен · 7 дней'));
  root.append(element('p', rows.length ? 'Steam Community Market · USD. Снимки при запросах RYU, не история сделок. Пропуски не заполняются; медиана и минимум показаны отдельно.' : 'Пока нет сохранённых наблюдений. История появится после запросов цен Steam.'));
  if (!rows.length) return;
  const ns = 'http://www.w3.org/2000/svg';
  const svgNode = (tag, attrs, text) => {const n = document.createElementNS(ns, tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text)n.textContent=text;return n};
  const svg = svgNode('svg', {viewBox:'0 0 360 200',class:'collection-chart',role:'img','aria-label':'Наблюдения Steam в USD. Точные значения в таблице ниже.'});
  svg.append(svgNode('title', {}, 'Наблюдения Steam: сплошная линия — медиана, пунктир — минимум'));
  const start = rows[0].at, end = rows.at(-1).at;
  let min = Math.min(...rows.map(r=>r.cents)), max = Math.max(...rows.map(r=>r.cents));
  if (min === max) {min = Math.max(0,min-100);max += 100}
  const x = r => end === start ? 195 : 60 + (r.at-start)/(end-start)*280;
  const y = r => 150 - (r.cents-min)/(max-min)*125;
  for(const [value, pos] of [[max,25],[min,150]]){
    svg.append(svgNode('line',{x1:60,x2:340,y1:pos,y2:pos,stroke:'currentColor',opacity:'.2'}));
    svg.append(svgNode('text',{x:2,y:pos+4},money(value)));
  }
  for(const [kind,color] of [['median','var(--chart-median)'],['lowest','var(--chart-lowest)']]){
    const group=rows.filter(r=>r.kind===kind);
    group.forEach((row,i)=>{
      const prev=group[i-1];
      if(prev && row.at-prev.at<=3600000)svg.append(svgNode('line',{x1:x(prev),y1:y(prev),x2:x(row),y2:y(row),stroke:color,'stroke-width':2,...(kind==='lowest'?{'stroke-dasharray':'4 3'}:{})}));
      const point=svgNode('circle',{cx:x(row),cy:y(row),r:3,fill:color});
      point.append(svgNode('title',{},date(row.at)+' · '+(kind==='median'?'медиана':'минимум')+' · '+money(row.cents)));svg.append(point);
    });
  }
  svg.append(svgNode('text',{x:60,y:178},new Date(start).toLocaleDateString('ru-RU')));
  svg.append(svgNode('text',{x:340,y:178,'text-anchor':'end'},new Date(end).toLocaleDateString('ru-RU')));
  root.append(svg,element('small','Сплошная линия: медиана · Пунктир: минимум'));
  const details=element('details',''),summary=element('summary','Все наблюдения ('+rows.length+')');
  const table=element('table','');table.className='collection-history-table';
  table.append(element('caption','Время наблюдения — начало часа. Валюта USD.'));
  const header=document.createElement('tr');for(const text of ['Время','Тип','Цена']){const th=element('th',text);th.scope='col';header.append(th)}
  const thead=document.createElement('thead');thead.append(header);table.append(thead);
  const body=document.createElement('tbody');for(const row of rows.slice().reverse()){const tr=document.createElement('tr');tr.append(element('td',date(row.at)),element('td',row.kind==='median'?'Медиана':'Минимум'),element('td',money(row.cents)));body.append(tr)}
  table.append(body);details.append(summary,table);root.append(details);
}
