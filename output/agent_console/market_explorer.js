'use strict';
(()=>{
 const api=window.QUANT_MARKETS, prior=api.view;
 let data=window.MARKET_EXPLORER, market='us',tab='overview',selected={us:'AAPL',crypto:'BTC-USD'}, sector='全部', query='', detailOpen=false;
 window.RESEARCH_SELECTION=selected;
 const live=false;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const num=(x,d=2)=>typeof x==='number'&&Number.isFinite(x)?x.toLocaleString('zh-CN',{maximumFractionDigits:d}):'未取得';
 const pct=x=>typeof x==='number'&&Number.isFinite(x)?num(x*100)+'%':'未取得';
 const assets=m=>(data?.assets||[]).filter(a=>a.market===m&&!['SPY','QQQ'].includes(a.symbol));
 const label=a=>a.market==='crypto'?a.symbol.slice(0,3)+' / '+a.currency:({SPY:'SPY｜标普500基准',QQQ:'QQQ｜纳斯达克100基准'}[a.symbol]||a.symbol);
 const benchmarkNote='<p class="muted"><strong>市场基准是什么？</strong>SPY 和 QQQ 都是 ETF（可像股票一样买卖的一篮子资产基金）。SPY 跟踪标普500指数，用来观察美国大型公司整体表现；QQQ 跟踪纳斯达克100指数，科技和成长股占比较高，并非纯科技基金。这里用它们比较市场与策略表现，不代表实际持仓或买入建议。</p>';
 const cards=rows=>`<div class="grid">${rows.map(([k,v])=>`<section class="panel"><p class="muted">${esc(k)}</p><div class="value">${esc(v)}</div></section>`).join('')}</div>`;
 function trendSummary(rows){
  const ok=x=>typeof x==='number'&&Number.isFinite(x),valid=rows.filter(a=>ok(a.metrics?.return_20)),sameDate=rows.length>0&&rows.every(a=>a.asof===rows[0].asof);
  const ranked=[...valid].sort((a,b)=>b.metrics.return_20-a.metrics.return_20),full=valid.length===rows.length&&sameDate;
  let conclusion='数据不足或日期不一致，暂不判断相对强弱。';
  if(full&&ranked.length){const n=ranked.filter(a=>a.metrics.return_20>0).length;conclusion=n===ranked.length?'近 20 个交易日整体上涨。':n===0&&ranked.every(a=>a.metrics.return_20<0)?'近 20 个交易日整体回落。':'近 20 个交易日表现分化或持平。';if(ranked.length>1)conclusion+=ranked[0].metrics.return_20===ranked.at(-1).metrics.return_20?'两者区间涨跌相同。':label(ranked[0])+' 相对更强；相对强不等于上涨。';}
  const stamp=rows.map(a=>a.asof||'未知').filter((v,i,a)=>a.indexOf(v)===i).join(' / ')||'未知';
  const stale=rows.some(a=>!a.asof||!Number.isFinite(Date.parse(a.asof))||(Date.now()-Date.parse(a.asof+'T00:00:00Z'))/86400000>(market==='us'?5:2));
  const facts=[rows.map(a=>label(a)+'：近 20 日 '+pct(a.metrics?.return_20)+'，近 60 日 '+pct(a.metrics?.return_60)).join('；')||'暂无价格数据',rows.map(a=>{const m=a.metrics||{};return label(a)+'：'+(ok(m.ma20)&&ok(m.ma60)?'20 日均线'+(m.ma20>m.ma60?'高于':m.ma20<m.ma60?'低于':'等于')+'60 日均线':'均线缺失')+'，20 日年化波动 '+pct(m.vol_20);}).join('；')||'暂无趋势数据'];
  const action=stale||!full?'先补齐并更新同一截止日期的数据，再判断趋势。':'继续观察下一次收盘更新：若 20 / 60 日均线关系改变，重新复核趋势；不要仅凭短期涨跌调整策略。';
  const risk=market==='us'?'价格表现不能证明涨跌由财报或新闻引起；SPY、QQQ 也不能代表观察池的选股能力。':'现货趋势不代表永续合约收益；单次资金费率与未平仓量快照不能证明资金持续流入。';
  return `<section class="research-brief"><h3>研究解读</h3><p class="muted">数据自动解读｜按价格与风险规则生成 · 行情截至 ${esc(stamp)}${stale?' · 数据需更新':''}</p><p><strong>${esc(conclusion)}</strong></p><ul>${facts.map(f=>'<li>'+esc(f)+'</li>').join('')}</ul><p><strong>后续观察：</strong>${esc(action)}</p><details class="research-fold"><summary>风险与解读口径</summary><p>${esc(risk)}</p><p>20 / 60 日指日线条数；美股按交易日、加密按日历日。描述历史表现，不预测下一期涨跌，不触发交易。</p></details></section>`;
 }
 function chart(lines,title){
  const good=lines.filter(l=>l.rows?.length>1); if(!good.length)return '<p>暂无可比数据</p>';
  const all=good.flatMap(l=>l.rows.map(r=>r.value)).filter(Number.isFinite);const lo=Math.min(...all),hi=Math.max(...all),span=hi-lo||1;
  const colors=['#81afff','#e3b770','#7bd9b3'];
  return `<div class="explorer-legend">${good.map((l,i)=>`<span><i style="background:${colors[i%3]}"></i>${esc(l.name)}</span>`).join('')}</div><svg viewBox="0 0 900 240" role="img" aria-label="${esc(title)}"><text x="4" y="20">${num(hi,span<.1?4:2)}</text><text x="4" y="190">${num(lo,span<.1?4:2)}</text>${good.map((l,i)=>`<polyline fill="none" stroke="${colors[i%3]}" stroke-width="2" points="${l.rows.map((p,j)=>`${55+j/(l.rows.length-1)*800},${190-(p.value-lo)/span*160}`).join(' ')}"/>`).join('')}<text x="55" y="225">${esc(good[0].rows[0].date)}</text><text x="855" y="225" text-anchor="end">${esc(good[0].rows.at(-1).date)}</text></svg>`;
 }
 function select(){return `<label>研究标的 <select id="explorer-symbol">${assets(market).map(a=>`<option value="${esc(a.symbol)}" ${selected[market]===a.symbol?'selected':''}>${esc(label(a))}</option>`).join('')}</select></label>`;}
 function source(a){return `<details class="research-fold"><summary>数据口径与质量</summary><p>${esc(a.source)} · ${esc(a.start)} — ${esc(a.asof)} · ${a.rows} 条日线</p><p>美股价格为复权价格；加密按页面标示的 USD / USDT 计价。历史数据可能被供应商修订。</p>${a.warnings.map(w=>`<p>${esc(w)}</p>`).join('')}<p class="muted">SHA-256 ${esc(a.sha256)}</p></details>`;}
 function briefPanel(a){
  const report=window.US_AGENT_VIEW?.getReport(a.symbol)||null;
  const b=window.RESEARCH_BRIEF.brief(a,report,data.retrieved_at);
  const issues=b.health.filter(x=>!['已取得','待人工复核'].includes(x.status));
  const failure=window.MARKET_REFRESH_STATUS?.status==='failed';
  return `<section class="research-brief"><div class="bar"><h3>最新研究判断</h3><span class="tag">${report?'已有 Agent 报告 · 待核查':'规则观察 · 尚无 Agent 报告'}</span></div><p class="brief-headline">${esc(b.title)}</p><p class="muted">行情截至 ${esc(a.asof)} · 规则按 20 / 60 日均线判断</p>${b.agent_excerpt?`<details class="research-fold"><summary>Agent 研究观点｜生成于 ${esc(b.agent_date?.slice(0,10)||'日期未知')}</summary><blockquote>${esc(b.agent_excerpt)}</blockquote><p class="muted">自动截取原报告开头，未重新运行模型；不代表最新行情判断。</p></details>`:''}${failure?'<p class="notice warning">最近刷新失败，当前仍展示上次成功数据。请在“数据与运行”重试。</p>':''}<div class="brief-columns"><div><h3>三条数据依据</h3><ol>${b.facts.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><p class="muted">以上由价格数据计算，不是对 Agent 推理的改写。</p></div><div><h3>两项风险</h3><ol>${b.risks.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div></div><details class="research-fold"><summary>数据健康 · ${issues.length?'有 '+issues.length+' 项需留意':'时效检查通过'}</summary><div class="scroll"><table><thead><tr><th>数据</th><th>状态</th><th>日期与口径</th></tr></thead><tbody>${b.health.map(h=>`<tr><td>${esc(h.name)}</td><td>${esc(h.status)}</td><td>${esc(h.date)}<small>${esc(h.note)}</small></td></tr>`).join('')}</tbody></table></div><p class="muted">仅检查日期与可用性，不代表数据真实性已获独立确认。</p></details><details class="research-fold"><summary>判断何时改变</summary><p>${esc(b.invalidation)}</p></details><div class="actions section-gap"><button data-explorer-nav="strategy">本标的回测 →</button><button data-explorer-nav="reports">${a.market==='us'?'本标的 Agent 研报 →':'衍生品观察 →'}</button></div></section>`;
 }
 function detail(a){
  if(!a)return '<section class="panel">该市场暂无有效历史数据，请查看数据与运行中的错误记录。</section>';
  const m=a.metrics,f=a.fundamentals;
  return `<section class="panel"><div class="bar"><h2>${esc(label(a))} · 标的详情</h2><span class="tag">${esc(a.asof)} 收盘</span></div>${briefPanel(a)}<details class="research-fold"><summary>行情与技术指标</summary>${chart([{name:'近 120 根日线收盘价 · '+a.currency,rows:a.prices.slice(-120)}],'收盘价格')}${cards([['20 日涨跌',pct(m.return_20)],['20 日年化波动',pct(m.vol_20)],['20 日平均成交额',num(m.dollar_volume_20/1e6)+' 百万 '+a.currency]])}<p>趋势状态：${m.ma20>m.ma60?'20 日均线高于 60 日均线':'20 日均线不高于 60 日均线'}。这是价格规则观察，不是 Agent 推荐。</p></details>${a.market==='us'?`<details class="research-fold"><summary>估值与盈利快照</summary><div class="explorer-facts">${[['滚动市盈率',num(f.trailingPE)],['预期市盈率',num(f.forwardPE)],['ROE',pct(f.returnOnEquity)],['利润率',pct(f.profitMargins)],['营收增长',pct(f.revenueGrowth)]].map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div><p class="muted">当前供应商快照 · ${esc(a.fundamentals_asof.slice(0,10))}；非历史时点财务数据，不参与回测。</p></details>`:derivatives(a)}${source(a)}</section>`;
 }
 function derivatives(a){
  const rates=Array.isArray(a.derivatives.funding)?a.derivatives.funding:[],r=rates.at(-1),oi=a.derivatives.open_interest;
  return `<details class="research-fold" open><summary>衍生品观察 · Binance USDT 永续</summary><div class="explorer-facts"><div>最近结算资金费率<strong>${r?num(Number(r.fundingRate)*100,4)+'%':'未取得'}</strong><small>${r?esc(new Date(r.fundingTime).toISOString()):''}</small></div><div>未平仓量<strong>${oi?.openInterest?num(Number(oi.openInterest))+' '+a.symbol.slice(0,3):'未取得'}</strong><small>${oi?.time?esc(new Date(oi.time).toISOString()):''}</small></div></div>${rates.length?chart([{name:'最近 '+rates.length+' 次结算资金费率（%）',rows:rates.map(x=>({date:new Date(x.fundingTime).toISOString().slice(0,16),value:Number(x.fundingRate)*100}))}],'资金费率'):''}<p class="muted">正资金费率通常由多头支付；单次结算率不是年化收益。未平仓量为观察快照，不输入现货回测。</p></details>`;
 }
 function overview(){
  const aa=assets(market),up=aa.filter(a=>a.metrics.ma20>a.metrics.ma60).length;
  const benchmarks=market==='us'?(data.assets||[]).filter(a=>['SPY','QQQ'].includes(a.symbol)):aa;
  const baseDates=benchmarks[0]?.prices.slice(-60).map(p=>p.date).join();
  const lines=benchmarks.filter(a=>a.prices.slice(-60).map(p=>p.date).join()===baseDates).map(a=>{const p=a.prices.slice(-60);return {name:label(a),rows:p.map(x=>({date:x.date,value:x.value/p[0].value*100}))};});
  return cards([...benchmarks.slice(0,2).map(a=>[label(a)+' · 20 日涨跌',pct(a.metrics.return_20)]),['20 日均线高于 60 日均线',up+' / '+aa.length]])+`<section class="panel"><div class="bar"><h2>${market==='us'?'市场基准':'BTC / ETH'} · 近 60 根日线</h2><button data-explorer-nav="candidates">查看标的 →</button></div>${chart(lines,'价格归一化至 100')}${trendSummary(benchmarks)}${market==='us'?benchmarkNote:''}<p class="muted">首日 = 100；相同日期窗口。${market==='us'?'观察池是 12 只预选存续股票，趋势占比不代表全市场宽度。':'现货历史价格，不是合成盘口。'}</p></section><section class="panel"><h2>研究入口</h2><div class="actions section-gap"><button data-explorer-nav="candidates">筛选与标的详情</button><button data-explorer-nav="strategy">策略与基准对比</button><button data-explorer-nav="reports">${market==='us'?'Agent 研报与记录':'衍生品与风险观察'}</button></div></section>`;
 }
 const sortChoices = {return_20:'20 日涨跌',return_60:'60 日涨跌',vol_20:'20 日年化波动'};
 const sortByMarket = {us:'return_20',crypto:'return_20'};
 document.addEventListener('change', e => {
  if (e.target.id === 'explorer-sort' && Object.hasOwn(sortChoices,e.target.value)) {
   sortByMarket[market] = e.target.value;
   redraw();
  }
 });
 function candidates(){
  if(detailOpen){const a=assets(market).find(a=>a.symbol===selected[market]);return `<div class="bar report-tools"><button data-explorer-back>← 返回观察池</button>${select()}</div>`+detail(a);}
  const aa=assets(market), key=sortByMarket[market];
  const rows=aa.filter(a=>(sector==='全部'||a.sector===sector)&&a.symbol.toLowerCase().includes(query.toLowerCase()));
  const rank=a=>Number.isFinite(a.metrics?.[key])?a.metrics[key]:-Infinity;
  rows.sort((a,b)=>rank(b)-rank(a)||a.symbol.localeCompare(b.symbol));
  const options=Object.entries(sortChoices).map(([k,v])=>`<option value="${k}" ${key===k?'selected':''}>${v}从高到低</option>`).join('');
  const prices=market==='us'?'复权收盘价':'现货收盘价';
  const body=rows.map(a=>{
   const series=(a.prices||[]).slice(-21);
   const line=window.miniTrend(series, label(a)+' '+prices,a.currency,a.metrics.return_20);
   const moveCell=value=>`<td data-sign="${Number.isFinite(value)?Math.sign(value):''}">${value>0?'+':''}${pct(value)}</td>`;
   return `<tr><td><button data-explorer-detail="${esc(a.symbol)}">${esc(label(a))}</button><small>${esc(a.sector)}</small></td><td>${line}</td>${moveCell(a.metrics.return_20)}<td>${num(a.metrics.close)} ${esc(a.currency)}<small>${esc(a.asof)}</small></td>${moveCell(a.metrics.return_60)}<td>${pct(a.metrics.vol_20)}</td></tr>`;
  }).join('');
  return `<section class="panel"><div class="bar"><h2>${market==='us'?'股票观察池':'币种观察池'}</h2><span class="muted">${rows.length} / ${aa.length} 个标的</span></div>
  <p class="muted">近 20 ${market==='us'?'个交易日':'个日历日'} · ${prices} · 各行独立纵轴 · 红涨绿跌</p>
  <div class="filterbar"><label>代码 <input id="explorer-search" value="${esc(query)}" placeholder="输入代码"></label><label>行业 <select id="explorer-sector">${['全部',...new Set(aa.map(a=>a.sector))].map(s=>`<option ${s===sector?'selected':''}>${esc(s)}</option>`).join('')}</select></label>
  <label>排序 <select id="explorer-sort">${options}</select></label><button data-explorer-reset>重置筛选</button></div>
  <div class="scroll"><table class="watchlist-trends"><thead><tr><th>标的 / 行业</th><th>20 日走势</th><th>20 日涨跌</th><th>收盘 / 日期</th><th>60 日涨跌</th><th>20 日年化波动</th></tr></thead><tbody>${body||'<tr><td colspan="6">没有符合条件的标的</td></tr>'}</tbody></table></div></section>`;
 }
 function strategy(){
  const a=assets(market).find(a=>a.symbol===selected[market])||assets(market)[0];if(!a)return '<p>暂无有效数据</p>';
  const r=a.backtest,b=a.buy_hold,lines=[{name:'20/60 日趋势 · 扣费',rows:r.series},{name:'本标的买入持有 · 扣费',rows:b.series}];
  if(a.benchmark)lines.push({name:'SPY 买入持有 · 标普500基准 · 扣费',rows:a.benchmark.series});
  return `<section class="panel"><div class="bar"><h2>真实日线策略对比</h2>${select()}</div><p class="muted">${esc(label(a))} · ${r.series[0].date} — ${r.series.at(-1).date} · 起始权益 = 1</p>${chart(lines,'策略与基准净值')}${a.benchmark?'<p class="muted">SPY（标普500 ETF）是市场比较基准：在同一回测区间买入并持有，用于判断策略是否跑赢大盘；比较收益时也要结合回撤与风险。</p>':''}${cards([['趋势策略累计收益',pct(r.total_return)],['本标的买入持有',pct(b.total_return)],['策略最大回撤',pct(r.max_drawdown)]])}<p>${esc(market==='crypto'?data.method.replace('预选存续股票观察池；非全市场选股。','').replace('当前财务数据不参与历史回测。',''):data.method)}</p>${market==='crypto'?`<p class="muted">${esc(data.crypto_method)}</p>`:''}<details class="research-fold"><summary>年度表现与交易成本</summary><div class="scroll"><table><thead><tr><th>年份（首尾年为部分区间）</th><th>趋势策略</th><th>买入持有</th></tr></thead><tbody>${Object.entries(r.annual).map(([y,v])=>`<tr><td>${y}</td><td>${pct(v)}</td><td>${pct(b.annual[y])}</td></tr>`).join('')}</tbody></table></div><h3>单边总成本敏感性</h3><div class="explorer-facts">${a.sensitivity.map(s=>`<div>${s.cost_bps} bp<strong>${pct(s.total_return)}</strong></div>`).join('')}</div><p class="muted">策略参数固定，未按历史成绩挑选最优参数。不同成本情景不是不同的预测。</p></details><details class="research-fold"><summary>模拟交易记录 · ${r.trades.length} 次成交</summary><div class="scroll"><table><thead><tr><th>日期</th><th>动作</th><th>参考开盘价</th><th>成本 / 初始权益</th></tr></thead><tbody>${r.trades.map(t=>`<tr><td>${t.date}</td><td>${t.side}</td><td>${num(t.price)}</td><td>${num(t.cost_nav,6)}</td></tr>`).join('')}</tbody></table></div></details>${source(a)}</section><details class="panel"><summary>原竞赛演示 · ${market==='crypto'?'合成盘口 B0–B3':'三只股票 SimFin 历史'}</summary>${prior(market,'strategy')}</details>`;
 }
 function history(){
  const h=(data.agent_history||[]).filter(x=>x.symbol===selected.us);
  return `<section class="panel"><h2>已保存的 Agent 研究记录</h2><p class="muted">记录研究时点与原文；后续价格从研究日之后首个交易日开盘计算，不是策略收益或预测准确率。</p>${h.map(x=>`<div class="row"><span>${esc(x.symbol)} · ${esc(x.started_at?.slice(0,16))} UTC · ${esc(x.status)}${x.followup?`<small> · 后续价格 ${pct(x.followup.price_return)}（${x.followup.start} 开盘至 ${x.followup.end} 收盘，${x.followup.days} 根日线）</small>`:' · 尚无后续日线'}</span><a href="${esc(x.report)}">查看原报告</a></div>`).join('')||'<p>暂无已保存记录</p>'}</section>`;
 }
 function render(){
  if(!data)return '<section class="panel">扩展数据尚未生成。</section>';
  if(tab==='overview')return overview();if(tab==='candidates')return candidates();if(tab==='strategy')return strategy();
  if(tab==='reports')return market==='us'?`<section class="panel"><div class="bar"><h2>当前研究标的</h2>${select()}</div></section>`+prior(market,tab)+history():`<section class="panel"><h2>衍生品与风险观察</h2><p>资金费率、未平仓量与现货趋势分别展示；链上数据和加密 LLM 研究尚未接入。</p>${select()}</section>`+detail(assets(market).find(a=>a.symbol===selected[market])||assets(market)[0]);
  if(tab==='holdings')return `<section class="panel"><h2>研究记录与模拟交易</h2><p>未接入账户；模拟成交请在策略研究中选择标的查看。</p><button data-explorer-nav="strategy">查看模拟交易 →</button></section>`+(market==='us'?history():'');
  if(tab==='data')return `<section class="panel"><div class="bar"><h2>数据更新与覆盖</h2><span class="tag">已发布研究快照</span></div><p id="explorer-progress" role="status">${window.MARKET_REFRESH_STATUS?.status==='failed'?'最近刷新失败，上次成功快照保留。':''}</p><p>本次抓取：${esc(data.retrieved_at)} · ${data.assets.length} 个有效数据集</p><p>日线、财务与衍生品独立记录日期；刷新失败保留上一份快照。</p><p>${esc(data.method)}</p><p>${esc(data.crypto_method)}</p><p>未接通：全市场历史成分股、历史时点财务、真实盘口做市、链上数据。</p>${data.failures.map(x=>`<p>${esc(x.symbol)}：${esc(x.error)}</p>`).join('')}<a href="${esc(data.report)}">导出本次研究快照 ↗</a></section>${assets(market).map(a=>`<section class="panel"><h2>${esc(label(a))}</h2>${source(a)}</section>`).join('')}`;
  return prior(market,tab);
 }
 function profiles(){if(!data)return;for(const m of ['us','crypto']){const aa=assets(m);Object.assign(api.profiles[m],{description:m==='us'?'股票观察、Agent 投研与真实历史验证。':'真实现货日线、衍生品观察与策略验证。',status:'真实日线研究已接入',notice:m==='us'?'预选 12 只股票观察池；历史回测不是账户收益，也不代表全市场选股效果。':'现货趋势回测使用真实日线；原 B0–B3 仍为独立的合成盘口演示。',stamp:'抓取日期 '+new Date(data.retrieved_at).toLocaleDateString('zh-CN',{timeZone:'Asia/Singapore'})+'（新加坡）',dates:[['有效标的',String(aa.length)],['收盘截止',aa.map(a=>a.asof).sort().at(-1)||'未取得'],['数据口径',m==='us'?'复权日线':'现货日线']],footer:m==='us'?'美股研究 · 历史模拟':'加密研究 · 现货历史模拟'});}}
 profiles();
 api.view=(m,t)=>{if(m==='cn')return prior(m,t);if(market!==m){sector='全部';query='';}market=m;tab=t;return `<div id="market-explorer">${render()}</div>`;};
 window.onUSAgentUpdate=()=>{if(['candidates','reports'].includes(tab))redraw();};
 function redraw(){const el=document.getElementById('market-explorer');if(el)el.innerHTML=render();}
 document.addEventListener('change',e=>{if(e.target.id==='explorer-symbol'){selected[market]=e.target.value;redraw();}if(e.target.id==='explorer-sector'){sector=e.target.value;redraw();}if(e.target.id==='explorer-search'){query=e.target.value;redraw();}});
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-explorer-nav],[data-explorer-detail],[data-explorer-reset],[data-explorer-refresh],[data-explorer-back]');if(!b)return;
  if(b.dataset.explorerNav){document.getElementById('tab-'+b.dataset.explorerNav)?.click();return;}
  if(b.dataset.explorerDetail){selected[market]=b.dataset.explorerDetail;detailOpen=true;redraw();document.getElementById('market-explorer')?.scrollIntoView({block:'start'});return;}
  if(b.hasAttribute('data-explorer-back')){detailOpen=false;redraw();return;}
  if(b.hasAttribute('data-explorer-reset')){sector='全部';query='';redraw();return;}
  return;
 });
})();
