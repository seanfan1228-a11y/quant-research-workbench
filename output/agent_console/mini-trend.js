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
  let readout = host.querySelector('.trend-readout');
  if (!readout) {
    readout = document.createElement('div');
    readout.className = 'trend-readout';
    readout.setAttribute('aria-atomic','true');
    readout.id=host.id+'-value';
    svg.setAttribute('aria-describedby',readout.id);
    readout.innerHTML = '<span></span><strong></strong>';
    host.prepend(readout);
  }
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
    svg.onpointermove = svg.onpointerdown = svg.onkeydown = null;
    if (!values.length) {
      readout.hidden=true;
      svg.removeAttribute('tabindex');
      add('text',{x:'5%',y:88}).textContent='当前区间暂无有效记录';
      return;
    }
    readout.hidden=false;
    const label = isRate ? '单日收益率' : '单日损益';
    svg.setAttribute('aria-label',label+'（'+unit+'），'+data[0].date+' 至 '+data.at(-1).date+'。左右方向键查看各日数值。');
    svg.setAttribute('tabindex','0');
    // Use round tick intervals and reserve space for the widest axis label.
    const low=Math.min(0,...values), high=Math.max(0,...values);
    const rough=(high-low || (isRate ? 0.02 : 2))/4;
    const power=10**Math.floor(Math.log10(rough));
    const step=([1,2,2.5,5,10].find(v=>v >= rough/power) || 10)*power;
    const first=low===0 && high===0 ? -1 : Math.floor(low/step);
    const last=low===0 && high===0 ? 1 : Math.ceil(high/step);
    const ticks=Array.from({length:last-first+1},(_,i)=>(first+i)*step);
    const axisLabel=v=>v.toLocaleString('zh-CN',{maximumSignificantDigits:4})+(isRate?'%':'');
    const width=svg.clientWidth || 640;
    const left=Math.max(36,...ticks.map(v=>axisLabel(v).length*7+12)),right=width-12;
    const y=v=>15+(last-v/step)/(last-first)*130;
    const x=i=>data.length===1?(left+right)/2:left+(right-left)*i/(data.length-1);
    const zero=y(0);
    for(const v of ticks) {
      add('line',{x1:left,x2:right,y1:y(v),y2:y(v),class:v===0?'baseline':'gridline'});
      add('text',{x:left-8,y:y(v)+4,'text-anchor':'end'}).textContent=axisLabel(v);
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
      const dot=add('circle',{cx:x(i),cy:y(r.value),r:data.length>25?1.9:3.2,'data-sign':Math.sign(r.value)});
      add('title',{},dot).textContent=r.date+' · '+label+' '+format(r.value);
    });
    const tickIds=new Set([0,Math.floor((data.length-1)/2),data.length-1]);
    for(const i of tickIds){
      add('text',{x:x(i),y:169,'text-anchor':data.length===1?'middle':i===0?'start':i===data.length-1?'end':'middle'}).textContent=width<500 && data[i].date.slice(0,4)===data[0].date.slice(0,4)?data[i].date.slice(5):data[i].date;
    }
    const guide=add('line',{y1:12,y2:149,class:'date-guide'});
    const ring=add('rect',{width:12,height:12,rx:6,fill:'none',stroke:'currentColor','stroke-width':1.5});
    let selected=-1;
    function show(index) {
      if(index===selected)return;
      selected=index;
      const r=data[index],valid=Number.isFinite(r.value);
      readout.dataset.date=r.date;
      readout.firstChild.textContent=r.date+' · '+label;
      const number=readout.lastChild;
      number.textContent=valid?format(r.value):'缺少记录';
      number.dataset.sign=valid?Math.sign(r.value):'';
      guide.setAttribute('x1',x(index));guide.setAttribute('x2',x(index));
      ring.setAttribute('visibility',valid?'visible':'hidden');
      if(valid){
        ring.setAttribute('x',x(index)-6);ring.setAttribute('y',y(r.value)-6);
        ring.setAttribute('data-sign',Math.sign(r.value));
      }
    }
    function inspect(event) {
      readout.setAttribute('aria-live','off');
      const rel=event.clientX-svg.getBoundingClientRect().left;
      const index=Math.round((rel-left)/Math.max(1,right-left)*(data.length-1));
      show(Math.max(0,Math.min(data.length-1,index)));
    }
    svg.onpointermove=inspect;
    svg.onpointerdown=inspect;
    svg.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      readout.setAttribute('aria-live','polite');
      const next=event.key==='Home'?0:event.key==='End'?data.length-1:selected+(event.key==='ArrowRight'?1:-1);
      show(Math.max(0,Math.min(data.length-1,next)));
    };
    const prior=data.findIndex(r=>r.date===readout.dataset.date);
    show(prior<0?data.length-1:prior);
  }
  select.onchange=draw;
  draw();
  if(!host.trendObserver && typeof ResizeObserver==='function'){
    let lastWidth=svg.clientWidth;
    host.trendObserver=new ResizeObserver(()=>{
      if(svg.clientWidth && svg.clientWidth!==lastWidth){
        lastWidth=svg.clientWidth;
        select.onchange();
      }
    });
    host.trendObserver.observe(svg);
  }
};
