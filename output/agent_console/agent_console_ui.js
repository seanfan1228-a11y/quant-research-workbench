'use strict';
(()=>{

const {freshness,validateSnapshot,dailyPerformance,renderReport,reportLink}=window.ASHARE_CONSOLE_LOGIC;
let data=null,startupError=false;
try{if(window.ASHARE_AGENT_SNAPSHOT)data=validateSnapshot(window.ASHARE_AGENT_SNAPSHOT);}catch(error){startupError=true;}
const el=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=2)=>v===null||v===undefined?'不适用':Number(v).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=v=>v===null||v===undefined?'不适用':num(v*100)+'%';
const signed=(v,format=num)=>v===null||v===undefined?'不适用':(v>0?'+':'')+format(v);
let page=0,selected=0,selectedHolding=0;
let activeMarket='cn',activeTab='overview';
const {profiles:markets,titles:tabTitles,view:marketView}=window.QUANT_MARKETS;
function headerState(){
 const m=markets[activeMarket];el('page-title').textContent=m.name+' · '+tabTitles[activeTab];
 el('page-eyebrow').textContent=m.code+' / RESEARCH WORKSPACE';el('page-description').textContent=m.description;
 el('market-status').textContent=m.status;el('market-status').className='tag'+(activeMarket==='cn'?'':' warning');el('footer-market').textContent=m.footer;
 el('latest-report').hidden=activeMarket!=='cn'||!data?.metrics;el('snapshot-picker').hidden=activeMarket!=='cn';
 for(const key of Object.keys(markets))el('market-'+key).setAttribute('aria-pressed',key===activeMarket);
 document.querySelectorAll('nav button').forEach(b=>{b.setAttribute('aria-selected',b.id==='tab-'+activeTab);b.setAttribute('aria-controls',activeMarket==='cn'?b.id.slice(4):'market-panel');});
}
function renderMarket(){
 headerState();const m=markets[activeMarket];el('content').hidden=true;el('template-notice').hidden=true;el('error').hidden=true;el('market-panel').hidden=false;
 el('market-panel').setAttribute('aria-labelledby','tab-'+activeTab);
 el('stamp').textContent=m.stamp||(activeMarket==='us'?'本地研究状态核对：2026-10-22 · 非最新行情':'工作区配置：未接入数据');
 el('dates').innerHTML=m.dates.map(([k,v])=>`<div><span class="muted">${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('');
 el('freshness').className='notice warning';el('freshness').textContent=m.notice||(activeMarket==='us'?'当前美股个股数据未通过准入；历史代理结果不代表本策略的当前收益或信号。':'加密货币数据尚未接入；当前展示研究准备状态，不显示虚构行情与收益。');
 el('market-panel').innerHTML=marketView(activeMarket,activeTab);
 if(['candidates','holdings'].includes(activeTab))el('market-data-action')?.addEventListener('click',()=>selectTab('data'));
}
for(const key of Object.keys(markets))el('market-'+key).addEventListener('click',()=>{activeMarket=key;render();});
const statuses={healthy:'来源检查通过（发布时）',awaiting_schedule:'等待今日计划时间',attention:'需要处理',failed:'检查失败'};
function row(label,value){return `<div class="row"><span>${esc(label)}</span><span>${esc(value)}</span></div>`;}
el('refresh').addEventListener('click',()=>window.location.reload());
function showFreshness(){if(activeMarket!=='cn'||!data)return;el('freshness').className='notice';el('freshness').textContent='已发布研究快照：行情日 '+data.market_date+'，日报日期 '+data.health.report_date+'。本页定期同步通过校验的本地结果，不是实时行情。';}
function reportDetail(){
  const report=(data.reports||[]).find(r=>r.date===el('report-date').value);
  el('report-source').hidden=!report;
  if(!report){el('report-meta').textContent='此快照尚未包含日报正文。请刷新最新工作台数据。';el('report-body').innerHTML='';return;}
  el('report-source').setAttribute('href',reportLink(`日报_${report.date}.md`));
  const verified=report.verification==='completed_file_hash_verified';
  el('report-meta').textContent=`日报 ${report.date} · 行情日 ${report.market_date||'未核验'} · 财务因子日 ${report.factor_date||'未核验'} · ${verified?'来源文件与完成记录一致；此处为公开脱敏展示稿':'文件校验未通过，正文暂不展示'}`+(verified&&report.market_date!==report.factor_date?'。混合日期：财务因子沿用旧快照。':'');
  el('report-body').innerHTML=verified?renderReport(report.markdown):'<p class="notice warning">保留原文件供核对，未把校验异常的历史文件当作正常日报展示。</p>';
}
function reports(){
  const rows=data.reports||[];
  el('report-date').innerHTML=rows.map((r,i)=>`<option value="${esc(r.date)}">${esc(r.date)}${i===0?' · 最新':''}${r.verification==='completed_file_hash_verified'?'':' · 待核验'}</option>`).join('');
  el('report-date').disabled=!rows.length;el('report-date').value=rows[0]?.date||'';
  el('report-count').textContent=`已收录 ${rows.length} 份日报`;
  reportDetail();
}
el('report-date').addEventListener('change',reportDetail);
el('latest-report').addEventListener('click',()=>{el('report-date').value=data?.reports?.[0]?.date||'';reportDetail();selectTab('reports');});
function factors(values){return `<div class="factors">${['动量','低波动','价值','质量'].map((name,i)=>`<div>${name} ${num(values[i],1)}<div class="track"><div class="fill" style="width:${Math.max(0,Math.min(100,Number(values[i])))}%"></div></div><span class="muted">权重 ${pct(data.strategy_config.weights[i])}</span></div>`).join('')}</div>`;}
function operations(){const op=data.operations||{alerts:[],last_attempt:{}},a=op.last_attempt;
  el('alerts').innerHTML=op.alerts.length?op.alerts.map(x=>`<div class="alert-item"><strong>${esc(x.title)}</strong><p>${esc(x.action)}</p><span class="muted">${esc(x.code)}</span></div>`).join(''):'<p>暂无本地运行异常。</p>';
  el('decision').textContent=data.review.label+'。'+data.review.action;
  el('attempt').innerHTML=row('最近尝试',a.started_at||'暂无记录')+row('最近完成',a.finished_at||'暂无记录')+row('运行结果',({complete:'完成',already_complete:'结果已存在',failed:'失败'}[a.status])||a.status||'暂无记录')+row('触发来源',a.trigger==='manual'?'手动运行':a.trigger==='heartbeat'?'自动任务':'未知')+(a.error_code?row('失败阶段 / 代码',(a.stage||'未知')+' / '+a.error_code):'')+row('最近成功任务开始',op.last_successful_report_started_at||'暂无记录');
  if(op.recovery)el('attempt').innerHTML+=row('额外只读重试',op.recovery.retries_used+' / '+op.recovery.retry_budget)+row('恢复核验',op.recovery.verified_after_recovery?'恢复后完整性核验通过':op.recovery.retries_used?'未确认恢复成功':'本次无需重试');
  if(data.agent_research?.status==='ready')el('decision').innerHTML+=`<br><a href="../agent_review/研究决策简报.md">查看候选变化与风险解释 ↗</a>`;
}
function pnlBar(amount,extent){
 const width=50*Math.abs(amount)/extent;
 return `<span aria-hidden="true" style="display:block;position:relative;height:7px;min-width:60px;background:linear-gradient(90deg,transparent 49.5%,#758498 50%,transparent 50.5%)"><i style="position:absolute;top:2px;height:4px;border-radius:2px;left:${amount<0?50-width:50}%;width:${width}%;background:${amount<0?'var(--loss)':'var(--gain)'}"></i></span>`;
}
function holdings(){
  const amounts=data.holdings.map(r=>r.net_pnl).filter(Number.isFinite);
  const extent=Math.max(1,...amounts.map(Math.abs));
  el('holding-rows').innerHTML=data.holdings.map((r,i)=>`<tr><td><button type="button" data-holding="${i}" aria-pressed="${i===selectedHolding}">${esc(r.name)}<small>${esc(r.code)}</small></button></td><td>${r.trace?r.trace.currently_candidate?'仍在名单':'已不在名单':'未知'}</td><td>${num(r.value)}</td><td>${pct(r.weight)}</td><td data-sign="${Math.sign(r.net_pnl)}">${signed(r.net_pnl)}${Number.isFinite(r.net_pnl)?pnlBar(r.net_pnl,extent):''}</td></tr>`).join('');
  document.querySelectorAll('[data-holding]').forEach(b=>b.addEventListener('click',()=>{selectedHolding=Number(b.dataset.holding);holdings();}));
  const r=data.holdings[selectedHolding];if(!r){el('holding-detail').textContent='当前为空仓，尚无持仓可追溯。';return;}const t=r.trace;
  if(!t){el('holding-detail').textContent='该快照不含新增的追溯字段，请刷新最新工作台。';return;}
  el('holding-detail').innerHTML=`<h2>${esc(r.name)} · 持仓解释</h2><p>${esc(t.holding_explanation)}</p><div class="twocol section-gap"><div><h3>信号与交易时间</h3>${row('选股信号日',t.signal_date||'未定位')}${row('实际记录时间',t.signal_recorded_at||'未定位')}${row('信号名单中的顺序',t.signal_list_position||'未定位')}${row('首次买入记录',t.first_recorded_buy||'未定位')}${row('最近模拟交易',t.latest_fill_date||'未定位')}</div><div><h3>该股票的累计交易记录</h3>${row('累计买入金额',num(t.total_buy_notional)+' 元')}${row('累计卖出金额',num(t.total_sell_notional)+' 元')}${row('累计模拟费用',num(t.total_recorded_fees)+' 元')}${row('信号 / 成交匹配',t.journal_evidence==='matched_signal_and_execution'?'已定位':'证据不完整，未推断')}${row('净损益口径','归因累计损益，含费用；非单次持仓成本')}</div></div><h3 class="section-gap">信号日因子缓存</h3>${t.signal_scores?`<p class="muted">${esc(t.signal_date)} 缓存 · 综合分 ${num(t.signal_scores.score,1)}</p>${factors(t.signal_scores.factors)}<p class="muted section-gap">原信号封存了股票名单，未封存因子文件哈希；这里是历史缓存对照，不能证明生成信号时已保存此份评分。</p>`:'<p class="muted">缺少同日期因子快照，未用最新分数替代。</p>'}<h3 class="section-gap">模拟成交明细</h3><p class="muted">复权研究单位，不是真实股数；金额与费用来自原账本。</p><div class="scroll"><table><thead><tr><th>日期</th><th>方向</th><th>复权价格</th><th>研究单位</th><th>金额 / 元</th><th>费用 / 元</th></tr></thead><tbody>${t.fills.map(f=>`<tr><td>${esc(f.date)}</td><td>${f.side==='buy'?'买入':'卖出'}</td><td>${num(f.adjusted_price,4)}</td><td>${num(f.adjusted_units,4)}</td><td>${num(f.notional)}</td><td>${num(f.fee)}</td></tr>`).join('')||'<tr><td colspan="6">无可追溯成交，未补造记录。</td></tr>'}</tbody></table></div>`;
}
function selectTab(name){activeTab=name;headerState();if(activeMarket!=='cn'){renderMarket();return;}document.querySelectorAll('[role=tabpanel]').forEach(s=>s.hidden=s.id!==name);if(name==='overview')chart();}
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>selectTab(b.id.slice(4))));
for(const key of ['score','0','1','2','3','move']){
 el('sort-by-'+key).addEventListener('click',()=>{
   el('candidate-sort').value=key;
   page=0;selected=-1;candidates();
 });
}
function historyFor(code){
 const history=window.CANDIDATE_TRENDS;
 return history?.asof===data.market_date ? history.prices[code] || [] : [];
}
function priceMove(code){
 const values=historyFor(code);
 return values.length>1 && values[0]>0 && values.at(-1)>0 ? values.at(-1)/values[0]-1 : null;
}
function priceLine(code){
 const values=historyFor(code), valid=values.filter(Number.isFinite);
 if(valid.length<2)return '<small>记录不足</small>';
 const lo=Math.min(...valid), hi=Math.max(...valid), dates=window.CANDIDATE_TRENDS.dates;
 const day=i=>Date.parse(dates[i]+'T00:00:00Z');
 const span=day(dates.length-1)-day(0);
 let previous=false, path='';
 values.forEach((price,i)=>{
   if(Number.isFinite(price)){
     const x=3+88*(day(i)-day(0))/span, y=hi===lo?14:25-22*(price-lo)/(hi-lo);
     path+=(previous?' L':' M')+x.toFixed(1)+' '+y.toFixed(1);
   }
   previous=Number.isFinite(price);
 });
 const label=dates[0]+' 至 '+dates.at(-1)+'，'+valid.length+' 个收盘价，区间 '+num(lo,2)+'–'+num(hi,2)+' 元';
 return `<svg role="img" aria-label="${esc(label)}" viewBox="0 0 94 28" class="mini-trend" data-sign="${priceMove(code)==null?'':Math.sign(priceMove(code))}"><title>${esc(label)}</title><path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function candidates(){
 const q=(el('candidate-search').value||'').trim().toLowerCase(),industry=el('candidate-industry').value||'';
 const held=new Set(data.holdings.map(h=>h.code)), scope=el('candidate-scope').value;
 const filtered=data.candidates.map((r,i)=>({...r,index:i})).filter(r=>(!q||(r.name+' '+r.code).toLowerCase().includes(q))&&(!industry||r.industry===industry)&&(scope!=='held'||held.has(r.code)));
 const key=el('candidate-sort').value;
 const rank=r=>key==='move'?priceMove(r.code):/^[0-3]$/.test(key)?r.factors[Number(key)]:r.score;
 filtered.sort(key==='name'?(a,b)=>a.name.localeCompare(b.name,'zh-CN'):(a,b)=>(rank(b)??-Infinity)-(rank(a)??-Infinity)||a.index-b.index);
 const dates=window.CANDIDATE_TRENDS?.asof===data.market_date?window.CANDIDATE_TRENDS.dates:[];
 el('trend-period').textContent=dates.length?`不复权收盘价 · ${dates[0]} 至 ${dates.at(-1)} · ${dates.length} 期快照 · 各行独立纵轴 · 红涨绿跌`:'暂无同期价格快照';
 page=Math.min(page,Math.max(0,Math.ceil(filtered.length/10)-1));const visible=filtered.slice(page*10,page*10+10);
 if(!visible.some(r=>r.index===selected))selected=visible[0]?.index??-1;
 el('candidate-rows').innerHTML=visible.map(r=>{
   const move=priceMove(r.code);
   const scores=r.factors.map(v=>`<td><strong>${num(v,1)}</strong><div class="track" aria-hidden="true"><div class="fill" style="width:${Math.max(0,Math.min(100,v))}%"></div></div></td>`).join('');
   return `<tr><td><button type="button" data-stock="${r.index}" aria-pressed="${r.index===selected}">${esc(r.name)}<small>${esc(r.code.split('.')[0])} · ${esc(r.industry)}</small></button></td><td>${priceLine(r.code)}</td><td data-sign="${move===null?'':Math.sign(move)}">${move===null?'—':signed(move,pct)}</td><td><strong>${num(r.score,1)}</strong></td>${scores}</tr>`;
 }).join('')||'<tr><td colspan="8">当前条件下没有候选股票。</td></tr>';
 el('candidate-page').textContent=filtered.length?`${page*10+1}–${Math.min(page*10+10,filtered.length)} / ${filtered.length} 个匹配 · 全部 ${data.candidates.length} 只`:'0 个匹配';
 el('prev').disabled=page===0;el('next').disabled=(page+1)*10>=filtered.length;
 document.querySelectorAll('[data-stock]').forEach(b=>b.addEventListener('click',()=>{selected=Number(b.dataset.stock);candidates();}));detail();
}
for(const id of ['candidate-search','candidate-industry','candidate-scope','candidate-sort'])el(id).addEventListener(id==='candidate-search'?'input':'change',()=>{page=0;selected=-1;candidates();});
function detail(){const r=data.candidates[selected];el('detail').hidden=!r;if(!r){el('detail').innerHTML='';return;}const holding=data.holdings.find(h=>h.code===r.code);el('detail').innerHTML=`<h2>${esc(r.name)} · 综合分 ${num(r.score,1)}</h2><p class="muted">${esc(r.code)} · ${esc(r.industry)} · 候选目标 ${pct(1/data.strategy_config.topk)} · 模拟实际持仓 ${holding?pct(holding.weight):'0%'}${holding?.trace?.signal_date?' · 信号日 '+esc(holding.trace.signal_date):''}</p><div class="factors">${['动量','低波动','价值','质量'].map((name,i)=>`<div>${name} ${num(r.factors[i],1)}<div class="track"><div class="fill" style="width:${Math.max(0,Math.min(100,Number(r.factors[i])))}%"></div></div><span class="muted">权重 ${pct(data.strategy_config.weights[i])}</span></div>`).join('')}</div>`;}
el('prev').addEventListener('click',()=>{page--;selected=page*10;candidates();});el('next').addEventListener('click',()=>{page++;selected=page*10;candidates();});
function chart(){if(activeMarket!=='cn'||!data?.metrics)return;const svg=el('navchart'),width=svg.getBoundingClientRect().width;if(width<100)return;const rows=data.nav;if(!rows.length){svg.innerHTML='<text x="20" y="35">暂无前瞻记录</text>';return;}const H=270,L=58,R=22,T=20,B=43,values=rows.map(r=>r.nav/1e6),min=Math.min(1,...values),max=Math.max(1,...values),pad=Math.max((max-min)*.2,.001),lo=min-pad,hi=max+pad,x=i=>L+i*(width-L-R)/Math.max(1,rows.length-1),y=v=>T+(hi-v)/(hi-lo)*(H-T-B);svg.setAttribute('viewBox',`0 0 ${width} ${H}`);let html='<title>前瞻模拟净值</title><desc>日期按记录顺序排列；包括空仓日期，不是独立样本外成绩。</desc>';[...new Set([min,1,max])].forEach(v=>html+=`<line class="line" x1="${L}" x2="${width-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-9}" y="${y(v)+4}" text-anchor="end">${v.toFixed(3)}</text>`);html+=`<defs><linearGradient id="nav-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5b95fa" stop-opacity=".2"/><stop offset="100%" stop-color="#5b95fa" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#nav-fill)" points="${x(0)},${H-B} ${values.map((v,i)=>x(i)+','+y(v)).join(' ')} ${x(values.length-1)},${H-B}"/><line x1="${L}" x2="${width-R}" y1="${y(1)}" y2="${y(1)}" stroke="#93a3bc" stroke-dasharray="4 5"/><polyline class="series" points="${values.map((v,i)=>x(i)+','+y(v)).join(' ')}"/>`;[...new Set([0,Math.floor((rows.length-1)/2),rows.length-1])].forEach(i=>html+=`<text x="${x(i)}" y="${H-15}" text-anchor="${i===0?'start':i===rows.length-1?'end':'middle'}">${esc(rows[i].date.slice(5))}</text>`);svg.innerHTML=html;}
function render(){
  headerState();if(activeMarket!=='cn'){renderMarket();return;}el('market-panel').hidden=true;
  el('error').hidden=true;el('template-notice').hidden=Boolean(data);showFreshness();
  if(!data){el('content').hidden=true;el('stamp').textContent='尚未加载有效快照';el('dates').innerHTML='';return;}
  const h=data.health;el('stamp').textContent=`检查生成：${data.generated_at} · ${statuses[h.status]||h.status}`;
  if(!data.metrics){el('content').hidden=true;el('dates').innerHTML='';el('error').hidden=false;el('error').textContent=(h.issues||[]).join('\n');return;}
  el('content').hidden=false;const m=data.metrics,c=data.strategy_config;operations();reports();
  el('dates').innerHTML=[['行情日',data.market_date],['财务因子日',data.factor_date],['前瞻账本日',data.forward_date],['日报日期',h.report_date]].map(([k,v])=>`<div><span class="muted">${k}</span><strong>${esc(v)}</strong></div>`).join('');
  const daily=dailyPerformance(data.nav),latest=daily.at(-1);
  el('metrics').innerHTML=[['最近交易日模拟损益 / 元',signed(latest?.pnl),latest?`${latest.date} · 单日收益率 ${signed(latest.return,pct)}`:'暂无记账记录'],['模拟净值 / 元',num(m.nav),'累计模拟损益 '+signed(m.net_pnl)+' 元'],['Sharpe · RF = 0',num(m.sharpe_rf0),`${m.invested_sessions} 个持仓日 / ${m.recorded_sessions} 条记录`],['最大回撤幅度',pct(Math.abs(m.max_drawdown)),'当前回撤 '+pct(Math.abs(m.current_drawdown))]].map((r,i)=>`<div class="panel"><span class="muted">${esc(r[0])}</span><div class="value num" data-sign="${i===0?Math.sign(latest?.pnl):''}">${esc(r[1])}</div><span class="muted">${esc(r[2])}</span></div>`).join('');
  window.renderDailyTrend?.(el('ashare-daily-plot'),daily.slice(-10).map(r=>({date:r.date,pnl:r.pnl,rate:r.return*100})),'元');
  el('daily-rows').innerHTML=daily.slice(-10).reverse().map(r=>`<tr><td>${esc(r.date)}<small>${r.previous_date?'较 '+esc(r.previous_date):'较初始资金'}</small></td><td data-sign="${Math.sign(r.pnl)}">${signed(r.pnl)}</td><td data-sign="${Math.sign(r.return)}">${signed(r.return,pct)}</td><td>${num(r.nav)}</td></tr>`).join('')||'<tr><td colspan="4">暂无记账记录</td></tr>';
  const validReturn=typeof m.net_return==='number'&&Number.isFinite(m.net_return),validDay=typeof latest?.return==='number'&&Number.isFinite(latest.return);
  const navConclusion=validReturn&&validDay?(latest.return>0?'最近一期净值回升':latest.return<0?'最近一期净值回落':'最近一期净值持平')+(m.net_return<0?'，累计仍低于初始资金。':m.net_return>0?'，累计高于初始资金。':'，累计与初始资金持平。'):'可用记录不足，暂不判断净值趋势。';
  el('sample').innerHTML=`<strong>研究解读</strong><br><span>数据自动解读｜按净值与风险规则生成 · 账本截至 ${esc(data.forward_date||'未知')}</span><br><strong>${esc(navConclusion)}</strong><br>① 最近一期 ${esc(latest?.date||'未知')}：${esc(validDay?signed(latest.return,pct):'未取得')}；累计净收益 ${esc(validReturn?pct(m.net_return):'未取得')}。<br>② 当前回撤 ${esc(pct(Math.abs(m.current_drawdown)))}，历史最大回撤 ${esc(pct(Math.abs(m.max_drawdown)))}；已记录 ${esc(m.invested_sessions)} 个持仓日。<br><strong>后续观察：</strong>${esc(data.review?.action||'继续核对账本与数据完整性，待人工复核。')}<br><span>单期反弹不证明策略已恢复有效；包含空仓日。未在此核验收益归因，不推断涨跌原因，也不自动调整冻结规则。</span>`;
  el('checks').innerHTML=row('本地状态',statuses[h.status]||h.status)+row('计划执行',h.scheduled_at)+row('自动触发样本',h.schedule_monitor.scheduled_days_observed+' 天')+row('冻结 / 核算 / 历史保护',h.frozen_rules_verified&&h.ledger_accounting_verified&&h.history_protection==='checkpoint_verified'?'已校验':'证据不完整')+row('日历证据',h.calendar_freshness==='verified_from_completed_run_not_live'?'取自已完成任务，非实时联网':'离线未核实最新交易日');
  el('exposure').innerHTML=row('持仓 / 现金',data.holdings.length+' 只 / '+num(data.cash)+' 元')+row('金融合计实际权重',pct(data.financial_group_weight))+Object.entries(data.industry_weights).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="exposure-row"><div class="bar"><span>${esc(k)}</span><span class="num">${pct(v)}</span></div><div class="track"><div class="fill" style="width:${Math.max(0,Math.min(100,v*100))}%"></div></div></div>`).join('');
  el('candidate-search').value='';el('candidate-industry').innerHTML='<option value="">全部行业</option>'+[...new Set(data.candidates.map(r=>r.industry))].sort().map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');el('candidate-industry').value='';candidates();holdings();el('holdings-note').textContent=`点击股票查看信号、费用与模拟交易记录。归因${data.attribution_status==='date_and_ledger_verified'?'已与日期及账本对平':'缺失或未对平，损益留空'}。`;
  el('rules').innerHTML=row('版本',data.strategy_version)+row('冻结时间',data.frozen_at)+row('股票池',c.universe)+row('动量 / 跳过日',c.momentum_lookback+' / '+c.momentum_lag)+row('低波动窗口',c.volatility_window+' 日')+row('最低日均成交额',num(c.min_adv/10000,0)+' 万元')+row('个数 / 行业上限',c.topk+' / '+c.industry_max_names+' 只')+row('四因子权重',c.weights.map(pct).join(' / '))+row('成交模型','复权价格，可分割份额')+row('自动调参 / 真实交易','未启用');
  const brief=data.agent_research;
  if(brief?.status==='ready')el('rules').innerHTML+='<h3 class="section-gap">今日研究解释</h3><p class="muted">对比日 '+esc(brief.comparison_date||'缺少可比基线')+'</p>'+brief.changes.filter(r=>r.membership!=='保留').map(r=>`<p class="section-gap">${esc(r.membership)} · ${esc(r.name)}：${esc(r.explanation)}</p>`).join('')+'<p class="muted section-gap">评分贡献不等于收益归因或入选的唯一原因。</p>'+brief.risks.map(r=>`<p class="section-gap">${esc(r.observation)} ${esc(r.action)}</p>`).join('');
  else if(brief)el('rules').innerHTML+='<p class="notice warning">研究解释未通过证据核验，未使用旧结论。</p>';
  const results=data.comparison?.results;el('comparison').innerHTML=results?[['baseline_cost1','原 v2 / 基础成本'],['primary30_cost1','v4 30% / 基础成本'],['baseline_cost2','原 v2 / 双倍成本'],['primary30_cost2','v4 30% / 双倍成本']].map(([k,name])=>{const r=results[k];return `<tr><td>${name}</td><td>${pct(r.return)}</td><td>${num(r.sharpe,3)}</td><td>${pct(Math.abs(r.max_drawdown))}</td></tr>`;}).join(''):'<tr><td colspan="4">暂无可核验的新版本结果</td></tr>';
  el('sources').innerHTML='<ul>'+data.limitations.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p>输入指纹：SHA-256（生成时快照）</p>'+Object.entries(data.input_sha256).map(([k,v])=>`<p><code>${esc(k)}</code><br><code class="muted">${esc(v)}</code></p>`).join('');selectTab(activeTab);
}
el('file').addEventListener('change',async e=>{const prior=data;try{const file=e.target.files[0];if(!file)return;if(file.size>2e6)throw Error('too_large');data=validateSnapshot(JSON.parse(await file.text()),data);page=selected=selectedHolding=0;render();}catch(error){data=prior;render();el('error').hidden=false;el('error').textContent=error.message==='older_snapshot'?'未载入较旧快照，已保留当前结果。':'快照未通过检查，已保留当前结果。请选择本项目 latest.json。';}});
render();if(startupError){el('error').hidden=false;el('error').textContent='本地快照未通过检查，请重新生成运行检查。';}new ResizeObserver(chart).observe(el('navchart'));setInterval(showFreshness,60000);

})();
