'use strict';
(()=>{
 const api=window.QUANT_MARKETS, prior=api.view;
 let current=window.US_AGENT_RESEARCH||{status:'not_run'},timer=null,activeTab='overview';
 const live=false;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const names={not_run:'尚未运行',queued:'排队中',running:'运行中',completed:'流程完成 · 待人工核查',completed_with_gaps:'流程完成 · 存在数据缺口',failed:'运行失败',blocked:'配置待补齐'};
 function rich(text){
  return esc(text).split('\n').map(line=>{
   if(/^#{1,4} /.test(line))return '<h3>'+line.replace(/^#{1,4} /,'')+'</h3>';
   if(/^[-*] /.test(line))return '<p class="report-bullet">• '+line.slice(2)+'</p>';
   return line.trim()?'<p>'+line+'</p>':'';
  }).join('').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
 }
 function getReport(symbol){
  if(current.symbol===symbol||(!current.symbol&&current.reports))return current;
  return (window.US_AGENT_CATALOG||{})[symbol]||null;
 }
 window.US_AGENT_VIEW={getReport};
 function panel(tab='overview'){
  const symbol=window.RESEARCH_SELECTION?.us||current.symbol||'AAPL';
  const shown=getReport(symbol)||{symbol,status:'not_run',reports:{},evidence:[],warnings:[]};
  const running=['queued','running'].includes(current.status), reports=shown.reports||{};
  const ordered=['final_trade_decision','investment_plan','fundamentals_report','market_report','news_report','sentiment_report','trader_investment_plan'];
  const entries=[...ordered.filter(k=>reports[k]),...Object.keys(reports).filter(k=>!ordered.includes(k))];
  const date=shown.started_at?new Date(shown.started_at).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'尚无研报';
  const reportLink=/^\.\.\/us_agent_research\/[\w-]+\/report\.json$/.test(shown.report_path||'')?`<a href="${esc(shown.report_path)}">导出研报 ↗</a>`:'';
  const evidence=`<details class="research-fold"><summary>数据来源与缺口 · ${(shown.evidence||[]).length} 条记录</summary>${(shown.warnings||[]).map(x=>'<p class="muted">'+esc(x)+'</p>').join('')}${(shown.evidence||[]).map(e=>`<details class="research-fold"><summary>${esc(e.tool)} · ${e.status==='needs_review'?'需核查':'已返回'}</summary><pre class="research-source">${esc(e.excerpt)}</pre><small class="muted">${esc(e.retrieved_at)} · SHA-256 ${esc(e.sha256)}</small></details>`).join('')}</details>`;
  if(tab==='data')return `<section class="panel" id="us-agent-panel"><h2>投研数据</h2>${evidence}</section>`;
  return `<section class="panel" id="us-agent-panel"><div class="bar"><h2>美股智能投研</h2><span class="tag">${esc(names[shown.status]||shown.status)}</span></div><p class="muted">${esc(symbol)} · ${esc(date)} · TradingAgents</p><p class="notice">已生成研报的只读展示；公开版不开放模型调用或新分析任务。</p><p class="muted research-caption">调用模型可能产生 API 费用 · 仅供研究，不自动交易</p>${!live?'<p class="muted">离线查看 · 打开本地运行版后可开始分析。</p>':''}<p role="status" id="agent-progress">${running||['failed','blocked'].includes(shown.status)?esc(shown.stage||'正在分析…'):''}</p><div class="research-reports">${entries.map(k=>`<details class="research-fold"><summary>${esc(reports[k].label)}</summary><div class="research-prose">${rich(reports[k].text)}</div></details>`).join('')||'<p class="muted">完成分析后，研究结论和分项报告将显示在这里。</p>'}</div><details class="research-fold"><summary>来源与运行说明</summary>${evidence}<p class="muted">当前时点研究，不回填历史回测。情绪数据尝试新闻、StockTwits 与 Reddit；缺失项请查看来源记录。</p><p class="muted">多空和风险各讨论 1 轮，最多 15 分钟。模型：${esc(shown.model||'待配置')}。研究结论待人工核查。</p>${reportLink}</details></section>`;
 }
 api.view=(market,tab)=>{
  if(market!=='us')return prior(market,tab);
  activeTab=tab;
  if(tab==='reports')return panel(tab);
  if(tab==='overview')return panel(tab)+prior(market,tab);
  if(tab==='data')return panel(tab)+prior(market,tab);
  return prior(market,tab);
 };

})();
