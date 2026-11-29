'use strict';
(()=>{
 const api=window.QUANT_MARKETS, oldView=api.view;
 const state=window.QUANT_RESEARCH||{runs:{},quotes:[]};
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('zh-CN',{maximumFractionDigits:4}):'不适用';
 const pct=v=>typeof v==='number'?fmt(v*100)+'%':'不适用';
 const online=false;
 Object.assign(api.profiles.us,{status:'历史数据与回测已接入',description:'个股投研与历史策略表现。',
  headline:'美股历史数据与回测',summary:'已适配本地 SimFin 三只股票日线。AlgoSeek 分钟数据入口已确认，尚未下载转换。',
  notice:'当前显示独立历史回测，非每日前瞻收益；三只预选股票不能代表全市场选股效果。',
  footer:'美股历史研究 · USD · 无前瞻账本',stamp:'',
  dates:[['本地数据','SimFin'],['历史截止',state.runs.us?.data.end||'等待运行'],['研究范围','AAPL · MSFT · AMZN']],
  readiness:[['SimFin 日线','已接入','AAPL / MSFT / AMZN；OHLC、有限值、重复与日历检查通过后运行。'],['AlgoSeek 分钟线','目录已验证 / 未导入','文件名 2025-09-25 至 2026-10-21；需核对字段、时区、复权后聚合。'],['Databento','待权限验证','尚未请求付费历史数据。'],['财务因子 / 前瞻','未启动','本次接入价格策略，与旧四因子 v3 草案分开。']]});
 Object.assign(api.profiles.crypto,{status:'行情观察 + 合成做市回测',description:'价格观察与合成做市实验。',
  headline:'加密行情与做市实验',summary:'观察行情与做市样本分开管理。盘口演示不能代表真实市场策略收益。',
  notice:'做市回测使用明确标注的合成盘口；CoinPaprika 的真实价格快照不参与这条回测。',
  footer:'加密研究 · 合成做市盈亏 · 无账户接入',stamp:'',
  dates:[['观察来源','CoinPaprika'],['盘口样本','合成 / 3 个日期标签'],['回测类型','合成做市']],
  readiness:[['CoinPaprika','行情观察接入','BTC / ETH 公共价格快照，显示供应商时间；刷新失败保留旧值。'],['做市历史盘口','真实数据待补','需要同品种 20 档盘口、逐笔成交、资金费率；现为合成样本。'],['DexPaprika','数据源已登记','DEX 池与 Swap 数据；不可代替 CEX 订单簿。'],['AIVIX / Cryptoracle','数据源已登记','情绪辅助信号；未作为盘口或价格输入。']]});
 function chart(run){
  const points=run.series.filter(p=>Number.isFinite(p.value));if(points.length<2)return '';
  const lo=Math.min(...points.map(p=>p.value)),hi=Math.max(...points.map(p=>p.value)),span=hi-lo||1;
  const line=points.map((p,i)=>`${40+i/(points.length-1)*820},${190-(p.value-lo)/span*150}`).join(' ');
  return `<svg viewBox="0 0 900 240" role="img" aria-label="${run.market==='us'?'历史净值':'合成累计盈亏'}"><text x="40" y="20">${fmt(hi)}</text><polyline class="series" points="${line}"/><text x="40" y="215">${esc(points[0].date.slice(0,10))}</text><text x="740" y="215">${esc(points.at(-1).date.slice(0,10))}</text><text x="40" y="190">${fmt(lo)}</text></svg>`;
 }
 function control(market){return '<div class="panel"><h2>'+ (market==='us'?'美股历史研究快照':'加密货币合成实验快照') +'</h2><p>这里保留原工作台已生成的研究结果与数据边界。公开版不开放策略运行、行情刷新或模型调用；下方图表不代表当前表现。</p></div>';}
 function report(market){
  const r=state.runs[market];if(!r)return '<div class="panel">此次发布未包含已完成结果，不补造历史表现。</div>';
  const cells=market==='us'?[['累计收益',pct(r.metrics.total_return)],['最大回撤',pct(r.metrics.max_drawdown)],['期末权益 / USD',fmt(r.metrics.latest_equity)]]:[['合成总盈亏',fmt(r.metrics.total_pnl)],['回撤 / 报价单位',fmt(r.metrics.max_drawdown)],['模拟成交笔数',fmt(r.metrics.fill_count)]];
  return `<div class="grid">${cells.map(([k,v])=>`<div class="panel"><p class="muted">${k}</p><div class="value">${v}</div><small>${esc(r.strategy)} · ${r.data.synthetic?'合成':'真实历史'}</small></div>`).join('')}</div><div class="panel"><div class="bar"><h2>${market==='us'?'历史净值 · 初始 1':'合成累计盈亏 · 非收益率'}</h2><a href="${esc(r.report)}">导出结果 ↗</a></div>${chart(r)}<p class="muted">${esc(r.data.source)} · ${esc(r.data.start)} — ${esc(r.data.end)}</p><details class="research-fold"><summary>回测口径与限制</summary><ul>${r.limitations.map(v=>'<li>'+esc(v)+'</li>').join('')}</ul></details><details><summary>本次运行与数据校验</summary><p>运行 ID：${esc(r.id)}</p><p>状态：${esc(r.status)}；输入文件哈希保存在结果 JSON。</p></details></div>`;
 }
 function quotes(){return `<div class="panel"><div class="bar"><h2>真实行情观察 / USD</h2><span class="tag">已归档报价，非实时行情</span></div><p class="muted">公共快照，不是实时推流；不参与合成盘口回测。数据日期以供应商时间为准。</p>${(state.quotes||[]).length?state.quotes.map(q=>`<div class="row"><span>${esc(q.symbol)} · $${fmt(q.price)}</span><span>${esc(q.asof)}<small> · CoinPaprika</small></span></div>`).join(''):'<p>此快照没有可公开的报价；不以虚构价格补齐。</p>'}</div>`;}
 api.view=(market,tab)=>{
  if(market==='cn')return oldView(market,tab);
  if(tab==='overview')return (market==='crypto'?quotes():'')+report(market);
  if(['strategy','reports'].includes(tab))return control(market)+(market==='crypto'?quotes():'')+report(market);
  if(tab==='data')return oldView(market,tab)+(market==='crypto'?quotes():'')+'<div class="panel"><h2>数据与回测入口</h2><p>运行数据与报告位于 output/market_runtime，凭据不进入页面。本页不连接券商。</p><a href="markets.json">下载本次公开多市场快照 JSON ↗</a></div>';
  if(tab==='candidates')return '<div class="panel"><h2>历史策略实验，尚无当前候选</h2><p>回测仓位不作为当前信号发布；请在策略研究页查看历史结果。</p><button id="market-data-action">查看数据准入 →</button></div>';
  return oldView(market,tab);
 };

})();
