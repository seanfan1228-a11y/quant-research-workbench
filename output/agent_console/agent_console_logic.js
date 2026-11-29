'use strict';
(function (root) {
  const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function reportLink(target) {
    // Generated report references are relative to output/. No arbitrary URLs or traversal.
    if(!/^[\w\u3400-\u9fff ./-]+\.(md|json|csv|pdf)$/.test(target)||
       target.startsWith('/')||target.split('/').some(p=>!p||p==='.'||p==='..'))return null;
    if (globalThis.PUBLIC_RESEARCH_EXPORT && !globalThis.PUBLIC_RESEARCH_EXPORT.files.includes('output/'+target)) return null;
    return '../'+target.split('/').map(encodeURIComponent).join('/');
  }
  function inlineReport(text) {
    const pattern=/`([^`\n]+)`|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\n]+)\)/g;
    let html='',at=0;
    for(const match of text.matchAll(pattern)){
      html+=escapeHTML(text.slice(at,match.index));
      if(match[1]!==undefined)html+='<code>'+escapeHTML(match[1])+'</code>';
      else if(match[2]!==undefined)html+='<strong>'+escapeHTML(match[2])+'</strong>';
      else {const href=reportLink(match[4]);html+=href?`<a href="${escapeHTML(href)}">${escapeHTML(match[3])}</a>`:escapeHTML(match[0]);}
      at=match.index+match[0].length;
    }
    return html+escapeHTML(text.slice(at));
  }
  function renderReport(markdown) {
    const lines=markdown.replace(/\r\n?/g,'\n').split('\n'),blocks=[];
    const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(v=>v.trim());
    const separator=line=>line?.includes('|')&&cells(line).every(v=>/^:?-{3,}:?$/.test(v));
    for(let i=0;i<lines.length;){
      const line=lines[i];
      if(!line.trim()){i++;continue;}
      if(line.startsWith('```')){const code=[];i++;while(i<lines.length&&!lines[i].startsWith('```'))code.push(lines[i++]);if(i<lines.length)i++;blocks.push('<pre><code>'+escapeHTML(code.join('\n'))+'</code></pre>');continue;}
      const heading=line.match(/^(#{1,6})\s+(.+)$/);
      if(heading){const level=Math.min(heading[1].length+1,6);blocks.push(`<h${level}>${inlineReport(heading[2])}</h${level}>`);i++;continue;}
      if(line.includes('|')&&separator(lines[i+1])){
        const headers=cells(line),rows=[];i+=2;
        while(i<lines.length&&lines[i].trim().startsWith('|'))rows.push(cells(lines[i++]));
        blocks.push('<div class="scroll"><table><thead><tr>'+headers.map(v=>'<th>'+inlineReport(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+inlineReport(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');continue;
      }
      if(/^\s*[-*]\s+/.test(line)){const items=[];while(i<lines.length&&/^\s*[-*]\s+/.test(lines[i]))items.push('<li>'+inlineReport(lines[i++].replace(/^\s*[-*]\s+/,''))+'</li>');blocks.push('<ul>'+items.join('')+'</ul>');continue;}
      blocks.push('<p>'+inlineReport(line)+'</p>');i++;
    }
    return blocks.join('\n');
  }
  function dailyPerformance(rows, initial=1000000) {
    // Frozen v2 has fixed starting capital and no external deposits/withdrawals.
    // Use adjacent ledger records, not calendar days; never add weekend rows.
    return rows.map((r,i)=>{
      const previous=i?rows[i-1].nav:initial;
      return {date:r.date,previous_date:i?rows[i-1].date:null,nav:r.nav,
        pnl:r.nav-previous,return:r.nav/previous-1};
    });
  }
  function freshness(data, now=new Date()) {
    if (!data) return {level:'warning',title:'尚未载入快照',action:'打开生成后的工作台，或选择 latest.json。'};
    if (!data.metrics) return {level:'danger',title:'最近检查未通过',action:'查看错误代码；不展示未经校验的收益与候选。'};
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(now).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    const today=`${parts.year}-${parts.month}-${parts.day}`,report=data.health.report_date;
    if(!report) return {level:'warning',title:'缺少日报日期',action:'刷新最新快照，检查每日任务是否成功完成。'};
    if(report>today) return {level:'danger',title:'快照日期晚于当前日期',action:'检查本机时钟和快照来源。'};
    if(data.market_date!==data.factor_date||data.market_date!==data.forward_date) return {level:'danger',title:'行情、因子、账本日期不一致',action:'核验数据；这不是当日完整结果。'};
    if(['attention','failed'].includes(data.health.status)) return {level:'danger',title:'最近运行存在异常',action:'先处理下方运行问题，保留旧账本。'};
    const age=(Date.parse(today+'T00:00:00Z')-Date.parse(report+'T00:00:00Z'))/86400000;
    if(age>1||(age===1&&Number(parts.hour)>=9)) return {level:'warning',title:'当前加载的快照尚未覆盖今日任务',action:'先刷新最新快照。若日期仍旧，在主线程检查增量任务；本页不能判断磁盘是否已有更新。'};
    if(age===1) return {level:'warning',title:'等待今日 09:00 任务',action:'展示上一份已完成结果；尚未到今天计划时间。'};
    return {level:'',title:'今日结果已载入',action:'行情日来自最近成功任务的交易日证据；本页不实时查询供应商。'};
  }
  function validateSnapshot(next,current=null) {
    // Older A-share snapshots had no market ID. Explicit foreign-market snapshots
    // must never be interpreted as the RMB frozen-v2 ledger.
    if(next?.market_id!==undefined&&next.market_id!=='cn')throw Error('wrong_market');
    if(next?.agent_research?.status==='ready'&&(!Array.isArray(next.agent_research.changes)||!Array.isArray(next.agent_research.risks)))throw Error('invalid_research_brief');
    if(![1,2].includes(next?.schema_version)||!next.health||!Array.isArray(next.health.issues)||!Number.isFinite(Date.parse(next.generated_at)))throw Error('invalid_schema');
    if(current&&Date.parse(next.generated_at)<Date.parse(current.generated_at))throw Error('older_snapshot');
    if(!['healthy','awaiting_schedule','attention','failed'].includes(next.health.status))throw Error('invalid_health');
    if(!next.metrics){if(next.health.status!=='failed')throw Error('missing_metrics');return next;}
    const finite=x=>typeof x==='number'&&Number.isFinite(x),date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x));
    if(![next.market_date,next.factor_date,next.forward_date,next.health.report_date].every(date)||!next.strategy_config||!next.review||!next.health.schedule_monitor||!next.input_sha256||!Array.isArray(next.limitations)||!next.industry_weights)throw Error('missing_fields');
    if(!finite(next.metrics.nav)||next.metrics.nav<=0||!finite(next.cash)||next.cash<0)throw Error('invalid_nav');
    if(!Array.isArray(next.candidates)||!next.candidates.length||!Array.isArray(next.holdings)||!Array.isArray(next.nav)||!Array.isArray(next.strategy_config.weights)||next.strategy_config.weights.length!==4)throw Error('invalid_arrays');
    if(!next.strategy_config.weights.every(v=>finite(v)&&v>=0&&v<=1)||!Number.isInteger(next.strategy_config.topk)||next.candidates.length!==next.strategy_config.topk||new Set(next.candidates.map(r=>r.code)).size!==next.candidates.length)throw Error('invalid_config');
    for(const r of next.candidates)if(!r.code||!finite(r.score)||!Array.isArray(r.factors)||r.factors.length!==4||!r.factors.every(v=>finite(v)&&v>=0&&v<=100))throw Error('invalid_candidate');
    for(const r of next.holdings)if(!r.code||!finite(r.value)||r.value<0||!finite(r.weight)||r.weight<0)throw Error('invalid_holding');
    if(next.schema_version===2){
      if(!Array.isArray(next.operations?.alerts)||!next.operations.last_attempt)throw Error('invalid_operations');
      for(const r of next.holdings){const t=r.trace;if(!t||!Array.isArray(t.fills))throw Error('invalid_trace');
        for(const f of t.fills)if(!date(f.date)||!['buy','sell'].includes(f.side)||!['notional','fee','adjusted_units','adjusted_price'].every(k=>finite(f[k])&&f[k]>=0))throw Error('invalid_fill');
        if(t.signal_scores&&(!finite(t.signal_scores.score)||!Array.isArray(t.signal_scores.factors)||t.signal_scores.factors.length!==4||!t.signal_scores.factors.every(v=>finite(v)&&v>=0&&v<=100)))throw Error('invalid_signal_scores');
      }
    }
    if(Math.abs(next.cash+next.holdings.reduce((s,r)=>s+r.value,0)-next.metrics.nav)>1e-5)throw Error('invalid_accounting');
    for(let i=0;i<next.nav.length;i++){const r=next.nav[i];if(!date(r.date)||!finite(r.nav)||r.nav<=0||(i&&r.date<=next.nav[i-1].date))throw Error('invalid_history');}
    if(next.nav.length&&(next.nav.at(-1).date!==next.forward_date||Math.abs(next.nav.at(-1).nav-next.metrics.nav)>1e-5))throw Error('invalid_nav_tail');
    if(next.reports!==undefined){
      if(!Array.isArray(next.reports))throw Error('invalid_reports');
      const states=['completed_file_hash_verified','completion_missing','report_hash_mismatch','invalid_report_dates','invalid_completion'];
      for(let i=0;i<next.reports.length;i++){
        const r=next.reports[i];
        if(!date(r.date)||(i&&r.date>=next.reports[i-1].date)||!states.includes(r.verification)||!/^[a-f0-9]{64}$/.test(r.sha256))throw Error('invalid_report');
        if(r.verification==='completed_file_hash_verified'){
          if(!date(r.market_date)||!date(r.factor_date)||r.market_date>r.date||r.factor_date>r.market_date||typeof r.markdown!=='string')throw Error('invalid_report_content');
        }else if(r.markdown!==null)throw Error('unverified_report_content');
      }
      if(next.reports.length&&(next.reports[0].date!==next.health.report_date||next.reports[0].market_date!==next.market_date||next.reports[0].factor_date!==next.factor_date))throw Error('report_snapshot_mismatch');
    }
    return next;
  }
  const api={freshness,validateSnapshot,dailyPerformance,renderReport,reportLink};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ASHARE_CONSOLE_LOGIC=api;
})(globalThis);
