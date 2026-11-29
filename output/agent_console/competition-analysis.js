(()=>{'use strict';
const d=window.COMPETITION_REPORT,el=id=>document.getElementById(id);
if(!['public_full','local_full'].includes(d?.mode)||!d.records?.length)return;
const rows=d.records,r=rows.at(-1),currency=r.currency,escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number.isFinite(v)?(v>0?'+':'')+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const fields=['mtm','fx_translation','interest_accrual_change'],labels=['账户盯市变动','汇率折算','应计利息余额变化'];
function bridge(rs){if(!rs.length||rs.some(x=>!['pnl',...fields].every(k=>Number.isFinite(x[k]))))return null;const amounts=fields.map(k=>rs.reduce((s,x)=>s+x[k],0)),total=rs.reduce((s,x)=>s+x.pnl,0);return {total,amounts:[...amounts,total-amounts.reduce((a,b)=>a+b,0)]};}
const day=bridge([r]),period=bridge(rows.slice(1)),cash=Number.isFinite(r.cash)&&r.nav>0?r.cash/r.nav*100:null;
const positions=[...(r.positions||[])].sort((a,b)=>Number(b.percentOfNAV)-Number(a.percentOfNAV)),core=positions[0];
const descriptors={'USMV':'美国股票低波动因子 ETF','1321.T':'日经 225 指数 ETF'};
const pct=v=>Number.isFinite(v)?v.toFixed(2)+'%':'待核验';
const allocation=positions.map(p=>`${escape(p.symbol)} ${pct(Number(p.percentOfNAV))}`).join('；');
const first=core?rows.find(x=>x.positions?.some(p=>p.symbol===core.symbol)):null;
const strategy=el('current-strategy');
strategy.innerHTML=`<div class="section-head"><h2>当前持仓对应的策略特征</h2><span class="badge">截至 ${escape(r.date)} · 持仓推断</span></div><p><strong>${core?.symbol==='USMV'?'以美国低波动股票 ETF 为核心，配合现金缓冲':core?'以 '+escape(core.symbol)+' 为主要持仓':'当前未取得持仓明细'}</strong></p><p>${allocation||'暂无持仓记录'}；现金 ${pct(cash)}（基础币种折算）。现金与持仓之外的应计项目可能使权重合计不等于 100%。</p><div class="scroll"><table><thead><tr><th>持仓</th><th>工具特征</th><th>账户中的作用与风险</th></tr></thead><tbody>${positions.map((p,i)=>`<tr><td>${escape(p.symbol)}</td><td>${descriptors[p.symbol]||'工具类别待核验'}</td><td>${i===0?'当前主要风险资产敞口；权重集中于该工具。':'当前配置较小，对组合整体的影响需结合实际收益核算。'} ${escape(p.currency)} 计价，不同于 ${escape(currency)} 基础币种时存在汇率折算影响。</td></tr>`).join('')}</tbody></table></div><p>现金占比约 ${pct(cash)}，会降低股票风险暴露，也可能拖累上涨阶段的参与度。USMV 的低波动目标不保证不亏损；ETF 内部股票分散不等于账户已分散到多个策略。</p><p class="muted">${first?'当前主要持仓 '+escape(core.symbol)+' 首次出现在已保存记录的 '+escape(first.date)+'；这是首次观察日，不等同于成交日。':''} 持仓只能支持上述组合特征，不能证明实际择时、调仓或止损规则，也没有证据说明账户正在执行下方四因子选股草案。</p><p class="muted">工具资料：<a href="https://www.ishares.com/us/products/239695/ishares-msci-usa-min-vol-etf" target="_blank" rel="noopener">iShares USMV</a> · <a href="https://nextfunds.jp/en/lineup/1321/" target="_blank" rel="noopener">NEXT FUNDS 1321</a>。产品类别核对于 2026-11-14；权重随报表自动更新。</p>`;
function explain(b){if(!b)return '分项数据不完整，暂不判断主要来源。';const indexed=b.amounts.map((v,i)=>({v,label:[...labels,'其他 / 未分类差额'][i]}));const main=indexed.reduce((a,x)=>Math.abs(x.v)>Math.abs(a.v)?x:a);return `净损益 ${money(b.total)} ${currency}；绝对贡献最大的是${main.label} ${money(main.v)} ${currency}。`;}
el('verdict').textContent='最新日与完整区间：收益来源分别看';
el('verdict-detail').textContent=`${r.date}：${explain(day)}观察区间 ${rows[0].date} 至 ${r.date}：${explain(period)}这里是账户金额变动分解，不是策略超额收益或精确 TWR 归因。`;
function pnlBar(amount,extent){
 const width=50*Math.abs(amount)/extent;
 return `<span aria-hidden="true" style="display:block;position:relative;height:7px;min-width:60px;background:linear-gradient(90deg,transparent 49.5%,#758498 50%,transparent 50.5%)"><i style="position:absolute;top:2px;height:4px;border-radius:2px;left:${amount<0?50-width:50}%;width:${width}%;background:${amount<0?'var(--loss)':'var(--gain)'}"></i></span>`;
}
const body=(b,title)=>!b?`<h3>${title}</h3><p>缺少完整分项，未计算。</p>`:`<h3>${title}</h3><div class="scroll"><table><thead><tr><th>来源</th><th>金额 / ${escape(currency)}</th><th>占净损益比例</th></tr></thead><tbody>${b.amounts.map((v,i)=>`<tr><td>${[...labels,'其他 / 未分类差额'][i]}</td><td data-sign="${Math.sign(Math.abs(v)<0.005?0:v)}">${money(Math.abs(v)<0.005?0:v)}${pnlBar(v,Math.max(1,...b.amounts.map(Math.abs)))}</td><td>${Math.abs(b.total)>0.005?pct(v/b.total*100):'不适用'}</td></tr>`).join('')}<tr class="total"><td>扣除外部出入金后的净损益</td><td data-sign="${Math.sign(b.total)}">${money(b.total)}</td><td>${Math.abs(b.total)>0.005?'100.00%':'不适用'}</td></tr></tbody></table></div>`;
el('source-breakdown').innerHTML=`<h2>收益主要从哪里来</h2>${body(day,'最新报表日 · '+escape(r.date))}${body(period,'完整观察区间 · '+escape(rows[0].date)+' 至 '+escape(r.date))}<p class="muted">区间累计排除首条基线记录，仅汇总已有报表日；不补零。比例＝分项金额÷净损益，抵消时可为负或超过 100%，不代表投资权重。</p><p>应计利息是余额变化，不是全部已赚利息：结转入现金时可为负。未分类差额可能包括已结算项目、费用等，尚未逐笔核对，不自动命名为利息或手续费。汇率折算是 ${escape(currency)} 口径的会计贡献，不等于已实现换汇利润，也不能全部归因于 USMV。</p><p class="muted">现有数据只有账户级盯市分项，缺少逐标的每日已实现损益、分红与费用。USMV 虽是最大持仓，也不能将全部盯市利润直接归给它。持仓表中的未实现盈亏按原币种展示，不能直接相加，亦不能与上述区间损益混同。</p>`;
el('analysis').innerHTML=[['最新日收益',explain(day)],['区间收益',explain(period)+' 应计利息结转和未分类差额仍需核对。'],['当前风险',`主要持仓 ${core?escape(core.symbol):'待核验'}；现金约 ${pct(cash)}。需分别观察股票价格、外币折算和仓位集中度。`]].map(([title,text],i)=>`<article><span class="number">0${i+1} / REVIEW</span><h3>${title}</h3><p>${escape(text)}</p></article>`).join('');
})();
