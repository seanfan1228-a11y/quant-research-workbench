'use strict';
(()=>{
 const day=86400000;
 const plain=x=>String(x||'').replace(/[*`#]/g,'').replace(/\s+/g,' ').trim();
 const clip=(x,n=220)=>{const p=plain(x);return p.length>n?p.slice(0,n)+'…':p;};
 const age=(stamp,now)=>{const t=Date.parse(stamp);return Number.isFinite(t)?(now-t)/day:null;};
 function health(a,report,stamp,now=Date.now()){
  const rows=[],lag=age(a.asof+'T00:00:00Z',now),dailyLimit=a.market==='us'?5:2;
  rows.push({name:'行情',status:lag===null?'未知':lag<0?'日期异常':lag>dailyLimit?'需更新':'已取得',date:a.asof||'未知',note:`已完成日线；超过 ${dailyLimit} 个自然日提示更新，未接交易所节假日日历。`});
  const fetched=age(stamp,now);
  rows.push({name:'数据抓取',status:fetched===null?'未知':fetched<0?'日期异常':fetched>1.5?'需更新':'已取得',date:stamp||'未知',note:'超过 36 小时提醒刷新；抓取时间不是行情时间。'});
  if(a.market==='us'){
   const vals=Object.values(a.fundamentals||{}),has=vals.some(v=>typeof v==='number'&&Number.isFinite(v));
   rows.push({name:'财务',status:has?'披露日期未核验':'缺失',date:a.fundamentals_asof||'未知',note:'此处为抓取时间。当前财务快照不是历史时点财报，缺失值不补零。'});
   const news=(report?.evidence||[]).filter(e=>e.tool==='get_news');
   const returned=news.filter(e=>e.status!=='needs_review'&&!/no news|no data|unavailable|error|failed/i.test(e.excerpt||''));
   rows.push({name:'公司新闻',status:!report?'未运行':!returned.length?'缺失':'内容待核查',date:returned.at(-1)?.retrieved_at||news.at(-1)?.retrieved_at||report?.started_at||'未知',note:'工具抓取时间不代表新闻发布时间；无新闻返回不等于没有事件。'});
   const rAge=age(report?.started_at,now);
   rows.push({name:'Agent 研报',status:!report?'未运行':rAge===null?'未知':rAge>2?'需更新':report.status==='completed'?'待人工复核':'存在缺口',date:report?.started_at||'未知',note:'超过 48 小时提醒更新；旧报告不随行情自动重算。'});
  }else{
   const funding=Array.isArray(a.derivatives?.funding)?a.derivatives.funding.at(-1):null,oi=a.derivatives?.open_interest;
   for(const [name,t,value] of [['资金费率',funding?.fundingTime,funding?.fundingRate],['未平仓量',oi?.time,oi?.openInterest]]){
    const stamp=Number.isFinite(Number(t))&&t?new Date(Number(t)).toISOString():null;
    const elapsed=age(stamp,now),exists=value!==undefined&&value!==null&&Number.isFinite(Number(value));
    rows.push({name,status:!exists?'缺失':elapsed===null?'时间未知':elapsed<0?'日期异常':elapsed>1?'需更新':'已取得',date:stamp||'未知',note:'独立衍生品快照；超过 24 小时提醒更新，不参与现货回测。'});
   }
   rows.push({name:'新闻 / 链上 / Agent',status:'未接入',date:'—',note:'本页仅提供价格规则观察，不生成虚构新闻或模型判断。'});
  }
  return rows;
 }
 function brief(a,report,stamp,now=Date.now()){
  const m=a.metrics||{},ok=n=>typeof n==='number'&&Number.isFinite(n),pct=n=>ok(n)?(n*100).toFixed(2)+'%':'未取得';
  const trend=ok(m.ma20)&&ok(m.ma60)?(m.ma20>m.ma60?'短期趋势偏强':'短期趋势未转强'):'趋势数据不足';
  const healthRows=health(a,report,stamp,now);
  const final=report?.reports?.final_trade_decision?.text||report?.reports?.investment_plan?.text;
  const risks=[];
  const bad=healthRows.filter(r=>!['已取得','待人工复核'].includes(r.status));
  risks.push(bad.length?'信息限制：'+bad.map(r=>r.name+'（'+r.status+'）').join('、'):'时效限制：本页使用收盘及抓取快照，不是实时行情。');
  risks.push('历史风险：本标的趋势策略最大回撤 '+pct(a.backtest?.max_drawdown)+'；未来损失不受此历史数值限制。');
  return {title:trend,agent_excerpt:final?clip(final,260):null,agent_date:report?.started_at,
   facts:[`均线位置：20 日 ${ok(m.ma20)?m.ma20.toFixed(2):'未取得'} / 60 日 ${ok(m.ma60)?m.ma60.toFixed(2):'未取得'} ${a.currency}。`,
          `价格变化：近 20 日 ${pct(m.return_20)}，近 60 日 ${pct(m.return_60)}。`,
          `风险幅度：近 20 日收益的年化波动率 ${pct(m.vol_20)}。`],risks,health:healthRows,
   invalidation:'规则变化条件：20 日与 60 日均线的高低关系改变时，趋势标签随下一次数据更新重算。该条件不是 Agent 观点的失效条件。'};
 }
 window.RESEARCH_BRIEF={health,brief};
})();
