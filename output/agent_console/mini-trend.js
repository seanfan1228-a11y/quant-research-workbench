'use strict';
window.miniTrend = function miniTrend(series, title, unit, change) {
  const escape = text => String(text).replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
  const samples = series.map(p => ({time:Date.parse(p.date), value:p.value}));
  const valid = samples.filter(p => Number.isFinite(p.time) && Number.isFinite(p.value));
  if (valid.length < 2) return '<small>记录不足</small>';
  const times = samples.map(p => p.time).filter(Number.isFinite);
  const begin = Math.min(...times), end = Math.max(...times);
  if (end <= begin) return '<small>记录不足</small>';
  const low = Math.min(...valid.map(p => p.value)), high = Math.max(...valid.map(p => p.value));
  let path = '', connected = false, dots = '';
  for (const p of samples) {
    if (!Number.isFinite(p.time) || !Number.isFinite(p.value)) { connected = false; continue; }
    const x = (3 + 88 * (p.time - begin)/(end - begin)).toFixed(1);
    const y = (high === low ? 14 : 25 - 22 * (p.value - low)/(high - low)).toFixed(1);
    if (!connected) dots += '<circle cx="'+x+'" cy="'+y+'" r="1.1" fill="currentColor"/>';
    path += (connected ? ' L' : ' M') + x + ' ' + y;
    connected = true;
  }
  const format = n => n.toLocaleString('zh-CN',{maximumSignificantDigits:5});
  const label = escape(title+' · '+series[0].date+' 至 '+series.at(-1).date+' · '+valid.length+' 个观测 · '+format(low)+'–'+format(high)+' '+unit);
  return '<svg class="mini-trend" data-sign="'+(Number.isFinite(change)?Math.sign(change):'')+'" role="img" aria-label="'+label+'" viewBox="0 0 94 28" ><title>'+label+'</title>'+dots+'<path d="'+path+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
};

window.renderDailyTrend = function renderDailyTrend(host, rows, currency) {
  if (!host || typeof document.createElementNS !== 'function') return;
  const ns = 'http://www.w3.org/2000/svg';
  const select = host.querySelector('select');
  const svg = host.querySelector('svg');
  const amount = select.querySelector('[value="pnl"]');
  amount.hidden = !currency;
  if (!currency) select.value = 'rate';
  amount.textContent = currency ? '单日损益 · '+currency : '单日损益';
  function draw() {
    const isRate = select.value === 'rate';
    const unit = isRate ? '%' : currency;
    const data = rows.map(r => ({date:r.date, value:isRate ? r.rate : r.pnl}));
    const values = data.map(r => r.value).filter(Number.isFinite);
    const format = v => (v > 0 ? '+' : '') + v.toLocaleString('zh-CN', {
      maximumFractionDigits:isRate ? 6 : 2
    }) + (isRate ? '%' : ' '+unit);
    svg.replaceChildren();
    const add = (tag, attrs, parent=svg) => {
      const node = document.createElementNS(ns,tag);
      Object.entries(attrs).forEach(([k,v]) => node.setAttribute(k,v));
      parent.append(node);
      return node;
    };
    if (!values.length) {
      add('text',{x:'5%',y:88}).textContent='当前区间暂无有效记录';
      return;
    }
    const label = isRate ? '单日收益率' : '单日损益';
    svg.setAttribute('aria-label',label+'（'+unit+'），'+data[0].date+' 至 '+data.at(-1).date);
    const low=Math.min(0,...values), high=Math.max(0,...values);
    const pad=(high-low)*0.08 || (isRate ? 0.01 : 1);
    const y=v=>18+(high+pad-v)/(high-low+2*pad)*122;
    const x=i=>data.length===1?'55%':(20+76*i/(data.length-1))+'%';
    const zero=y(0);
    for(const v of new Set([low,0,high])) {
      add('line',{x1:'20%',x2:'96%',y1:y(v),y2:y(v),class:v===0?'baseline':'gridline'});
      if(v===0 || Math.abs(y(v)-zero)>14)
        add('text',{x:'18.5%',y:y(v)+4,'text-anchor':'end'}).textContent=isRate ? format(v) : v.toLocaleString('zh-CN',{maximumFractionDigits:2});
    }
    const gradientId=host.id+'-ink';
    const g=add('linearGradient',{id:gradientId,gradientUnits:'userSpaceOnUse',x1:0,x2:0,y1:0,y2:160},add('defs',{}));
    add('stop',{offset:zero/160,class:'gain-stop'},g);
    add('stop',{offset:zero/160,class:'loss-stop'},g);
    data.forEach((r,i)=>{
      if(!Number.isFinite(r.value)) return;
      if(i && Number.isFinite(data[i-1].value)){
        const prev=data[i-1].value;
        add('line',{x1:x(i-1),y1:y(prev),x2:x(i),y2:y(r.value),
          stroke:prev===0&&r.value===0?'var(--flat)':'url(#'+gradientId+')','stroke-width':2.5});
      }
    });
    data.forEach((r,i)=>{
      if(!Number.isFinite(r.value)) return;
      const dot=add('circle',{cx:x(i),cy:y(r.value),r:3.5,'data-sign':Math.sign(r.value)});
      add('title',{},dot).textContent=r.date+' · '+label+' '+format(r.value);
    });
    const tickIds=new Set([0,Math.floor((data.length-1)/2),data.length-1]);
    for(const i of tickIds){
      add('text',{x:x(i),y:166,'text-anchor':data.length===1?'middle':i===0?'start':i===data.length-1?'end':'middle'}).textContent=data[i].date;
    }
  }
  select.onchange=draw;
  draw();
};
