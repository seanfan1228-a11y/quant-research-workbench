'use strict';
// Reviewed local research context only. No quotes, synthetic performance or feeds.
(function(root){
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const profiles={
 cn:{name:'A股',code:'A-SHARES',status:'只读公开快照',description:'固定四因子选股与前瞻模拟，展示已归档的研究结果。',footer:'A股研究模拟 · 人民币口径'},
 us:{name:'美股',code:'US EQUITIES',status:'研究阶段 · 数据待补齐',description:'四因子研究框架与历史代理验证；当前个股信号和前瞻模拟尚未启动。',footer:'美股研究档案 · 未启动美元前瞻账本',
  headline:'框架已建立，先补齐可验证的数据',summary:'v3 草案包含四因子选股与市场状态风控。已完成的公开组合验证只覆盖风险层，尚不足以启用完整个股策略。',
  dates:[['个股行情存档','2025-10-03'],['代理验证截至','2026-08-31'],['前瞻账本','未启动']],
  cards:[['选股框架','四因子 / 行业内评分','动量、低波动、价值、质量。参数为研究假设，尚无合格当前数据生成每日候选。','待完整验证'],['历史研究','风险层代理验证','10 个方案与成本情景，每个 106 个历史窗口；不替代完整个股策略回测。','未支持晋级'],['前瞻模拟','尚未启动','没有美股独立账本、当前持仓或经验证的每日收益。','等待数据准入']],
  readiness:[['个股日线 / 复权','需更新与清洗','SimFin 常规日线截至 2025-10-03，存在价格与 OHLC 异常。'],['时点财务 / 估值','未通过准入','发布日期、重述版本及估值时点需要补齐；不可将重述值回填历史。'],['风格组合代理','仅历史研究','既有验证数据截至 2026-08-31，非当前个股行情。'],['独立前瞻账本','未启动','先完成数据准入与完整策略验证，再单独登记冻结版本。']],
  rules:[['动量','252 日窗口，跳过最近 21 日'],['低波动','63 日复权收益波动率，反向评分'],['价值 / 质量','正 PE TTM 的倒数 / ROE TTM'],['权重与约束','行业内四因子各 25%；20 只，每行业最多 4 只'],['市场状态风控','趋势、波动率、回撤共同约束仓位；草案未启用'],['现有验证结论','不晋级、不启动前瞻、不生成当前信号']],
  sources:[['美股框架 v3 · 草案','../../research/US_V3_DESIGN.md'],['2026-10-08 历史代理验证报告','../us_validation/20261007T183857_07bd87/美股策略验证.md'],['该次验证结果 JSON','../us_validation/20261007T183857_07bd87/summary.json']]},
 crypto:{name:'加密货币',code:'DIGITAL ASSETS',status:'数据未接入',description:'独立市场工作区；行情、资产池与策略规则尚未配置。',footer:'加密货币工作区 · 尚无数据与模拟账本',
  headline:'工作区已就绪，行情与策略尚未接入',summary:'这里独立管理加密市场的数据准入与研究准备。当前没有实时价格、候选信号、回测成绩或前瞻收益。',
  dates:[['行情数据','未接入'],['策略规则','未定义'],['前瞻账本','未启动']],
  cards:[['市场数据','待确定数据源','需明确交易场所、交易对、计价币种和 K 线截止时间，保留来源与异常记录。','未接入'],['研究规则','待定义独立策略','不直接套用股票 PE / ROE。需另行定义资产池、信号、再平衡与风控规则。','未定义'],['前瞻模拟','等待独立验证','明确现货或衍生品、手续费、滑点和成交限制，再建立独立研究账本。','未启动']],
  readiness:[['场所 / 交易对 / 币种','未配置','确定资产身份、报价币和上下架历史，不只按同名代码拼接。'],['行情与日线边界','未接入','明确日线截止时区，检查缺口、重复与异常价格。'],['交易与成本模型','未定义','明确最小数量、价格步长、手续费与滑点；衍生品还需资金费率。'],['策略与独立账本','未启动','规则登记、历史验证与冻结完成后再开始前瞻记录。']],
  rules:[['资产范围','待确定交易场所、交易对与现货 / 衍生品'],['信号与参数','未定义；不沿用股票估值与财务因子'],['日线口径','待指定截止时区，避免使用未完成 K 线'],['风险与成本','待定义仓位限制、费用和可成交条件'],['验证与上线','独立登记、验证与冻结；尚未启动']],sources:[]}
};
const titles={overview:'市场总览',reports:'研究日报',candidates:'候选与因子',holdings:'持仓与交易追溯',strategy:'策略研究',data:'数据与运行'};
function sources(m){return m.sources.length?'<div class="link-list">'+m.sources.map(([label,path])=>`<a href="${esc(path)}">${esc(label)} ↗</a>`).join('')+'</div><p class="source-caption">已发布研究存档；状态核对于 2026-10-22。刷新页面不会重新验证或更新这些数据。</p>':'<p class="muted section-gap">尚无本市场数据文件、研究报告或模拟记录。</p>';}
function view(market,tab){
 const m=profiles[market];if(!m||market==='cn'||!titles[tab])return '';
 const readiness='<div class="panel"><h2 class="section-title">数据准入清单</h2><div class="scroll"><table class="readiness-table"><thead><tr><th>数据模块</th><th>状态</th><th>现有证据 / 待补内容</th></tr></thead><tbody>'+m.readiness.map(r=>'<tr>'+r.map((v,i)=>'<td>'+(i===1?'<span class="tag warning">'+esc(v)+'</span>':esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div>';
 const cards='<div class="grid">'+m.cards.map((r,i)=>`<div class="panel feature-card"><div class="feature-number">0${i+1} / ${esc(r[0])}</div><h3>${esc(r[1])}</h3><p>${esc(r[2])}</p><span class="tag">${esc(r[3])}</span></div>`).join('')+'</div>';
 if(tab==='overview')return `<div class="panel market-summary"><span class="eyebrow">${esc(m.code)} / RESEARCH STATUS</span><h2>${esc(m.headline)}</h2><p>${esc(m.summary)}</p></div>`+cards+readiness;
 if(tab==='reports')return '<div class="panel"><h2>'+(market==='us'?'已存档的美股研究':'加密货币研究档案')+'</h2><p class="muted section-gap">'+(market==='us'?'当前没有美股每日选股报告；以下为框架文档与既有历史验证。':'接入数据并完成策略验证后，此处展示独立研究日报。')+'</p>'+sources(m)+'</div>';
 if(tab==='candidates')return '<div class="empty-state"><div class="empty-icon" aria-hidden="true">⌕</div><h2>尚无'+esc(m.name)+'候选信号</h2><p>'+(market==='us'?'当前个股数据与时点财务未通过准入，无法计算可用的每日四因子排名。':'尚未配置资产池与本市场因子规则，不能生成资产排名。')+'</p><button type="button" id="market-data-action">查看数据准入 →</button></div><h2 class="section-title section-gap">研究准备</h2>'+cards;
 if(tab==='holdings')return '<div class="empty-state"><div class="empty-icon" aria-hidden="true">▥</div><h2>尚未启动'+esc(m.name)+'前瞻模拟</h2><p>本市场没有独立持仓、成交或净值记录。未启动不等于收益为零，也不能据此计算 Sharpe 或回撤。</p><button type="button" id="market-data-action">查看启动前的数据要求 →</button></div>';
 if(tab==='strategy')return '<div class="twocol"><div class="panel"><h2>'+(market==='us'?'四因子 v3 · 待验证草案':'独立策略 · 待定义')+'</h2>'+m.rules.map(([k,v])=>`<div class="row"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('')+'</div><div class="panel"><h2>验证与启用边界</h2><ol class="step"><li>数据来源、时点与完整性通过准入。</li><li>明确本市场规则，登记版本并验证。</li><li>通过人工复核后独立冻结，开始前瞻记录。</li><li>保留历史版本与账本；不回填，不自动调参。</li></ol>'+sources(m)+'</div></div>';
 if(tab==='data')return readiness+'<div class="panel"><h2>资料与证据</h2>'+sources(m)+'</div>';
}
const api={profiles,titles,view};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.QUANT_MARKETS=api;
})(globalThis);
