'use strict';
// The offline review evaluates the active snapshot only. No trading or inference calls.
(() => {
  const escape = v => String(v).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const fmt = n => Number(n).toFixed(2);
  const names = ['动量','低波动','价值','质量'];


  function review(data, stock, change) {
    const candidates = data.candidates;
    const rank = candidates.indexOf(stock)+1;
    const scores = names.map((name,i)=>({name,score:stock.factors[i]})).sort((a,b)=>b.score-a.score);
    const best = scores[0], weak = scores.at(-1);
    const industry = candidates.filter(c=>c.industry===stock.industry);
    const cap = data.strategy_config.industry_max_names;
    const edge = stock.score - Math.min(...candidates.map(row=>row.score));
    const quality = stock.factors[3], value = stock.factors[2];
    const factor = {
      name:'量化因子',title:'综合分 '+fmt(stock.score)+' · 第 '+rank+' 名',
      text:(change?.explanation || '缺少可比评分记录。')+' 当前最高分项为'+best.name+'，四项各占 25%。',
      best, edge
    };
    const financial = {
      name:'基本面',title:'价值 '+fmt(value)+' · 质量 '+fmt(quality),
      text:'价值按市盈率倒数排名，质量按净资产收益率排名。'+
        (value>quality?'价值排名领先，仍需核对盈利的持续性。':value<quality?'质量排名领先，仍需核对估值是否匹配。':'两项排名持平，需结合财报核查。'),
      weak
    };
    const news = {name:'新闻舆情',title:'缺少带日期的新闻来源',text:'本次无法判断市场情绪。需核对'+stock.name+'在行情日前披露的公告和业绩预告。',missing:true};
    const sector = {
      name:'宏观行业',title:stock.industry+' · '+industry.length+' / '+cap+' 个候选名额',
      text:'同行候选包括'+industry.map(c=>c.name).join('、')+'。当前快照缺少宏观时间序列，无法判断行业变化的宏观原因。',
      full:industry.length>=cap
    };
    const bull = {
      name:'多头研究员',title:factor.best.name+'排名提供支持',
      text:factor.best.name+'百分位得分为 '+fmt(factor.best.score)+'。综合分'+(edge>0?'高于名单末位 '+fmt(edge)+' 分。':'与名单末位相同。')+'若优势延续，将有利于保留候选资格。',
      margin:factor.edge
    };
    const bear = {
      name:'空头研究员',title:weak.name+'是相对短板',
      text:'仅凭'+factor.best.name+'无法确定下期排名。'+financial.weak.name+'得分 '+fmt(weak.score)+'，'+
        (sector.full?'行业名额已满，即使总分仍高，也可能被同行挤出。':'若其他股票的相对得分上升，当前优势可能收窄。'),
      crowded:sector.full
    };
    const chair = {
      name:'研究经理',title:'复核排名能否延续',
      text:'多头关注'+factor.best.name+'优势，空头关注'+weak.name+'短板。'+
        (bear.crowded?'下次对比同业排序及行业名额变化。':'下次对比与末位的分差和弱项变化。'),
      checkPeer:bear.crowded
    };
    const risk = {
      name:'风险管理',title:chair.checkPeer?'行业名额已满':'关注相对排名变化',
      text:(news.missing?'缺少新闻证据，无法核实事件影响。':'')+'候选名单按分数和行业上限筛选，入选不代表已成交。'+
        (bull.margin===0?'当前与末位同分，需检查同分排序。':'末位分差仅描述当前名单。')
    };
    const committee = {
      name:'组合评审',title:stock.name+' · '+risk.title,
      text:best.name+'最强，'+weak.name+'相对较弱。'+(chair.checkPeer?
        stock.industry+'已占满 '+cap+' 个名额，下一期重点看同业排序。':
        '与候选最低分相差 '+fmt(edge)+' 分，下一期复核分差和名单变化。')
    };
    return {factor,financial,news,sector,bull,bear,chair,risk,committee};
  }

  window.showCNReview = function(data) {
    const host = document.getElementById('cn-review');
    if (!host || !host.querySelector) return;
    const brief=data.agent_research;
    if(brief?.status!=='ready'||brief.market_date!==data.market_date||data.factor_date!==data.market_date||
        data.forward_date!==data.market_date||data.strategy_version!=='four-factor-v2'){
      host.innerHTML='<h2>A 股协作评审</h2><p class="muted">同日评分或研究证据未通过核验，暂缓评审。</p>';
      return;
    }
    const changes=new Map(brief.changes.map(row=>[row.code,row]));
    const focus=data.candidates.find(c=>changes.get(c.code)?.membership==='进入') || data.candidates[0];
    const reviews=window.CN_REVIEWS||[];
    let selected=focus, stage=1;
    const stages=[['证据分析',['factor','financial','news','sector']],['多空讨论',['bull','bear']],['交叉复核',['chair','risk']],['组合评审',['committee']]];
    const option=c=>'<option value="'+escape(c.code)+'" '+(c===focus?'selected':'')+'>'+escape(c.name)+' · '+escape(c.code.split('.')[0])+(changes.get(c.code)?.membership==='进入'?' · 新入选':'')+'</option>';
    host.innerHTML='<div class="bar"><div><h2>A 股协作评审</h2><div class="muted" data-method></div></div>'+
      '<select aria-label="选择评审候选股">'+data.candidates.map(option).join('')+'</select></div>'+
      '<div data-summary></div><details><summary>查看 9 个角色的分析与分歧</summary><div class="cn-stages">'+
      stages.map(([name,keys],i)=>'<button type="button" data-stage="'+i+'">'+name+' · '+keys.length+'</button>').join('')+
      '</div><div class="cn-opinions" aria-live="polite"></div><div class="muted" data-note></div></details>';
    const find=s=>host.querySelector(s);
    const updateModelControl=window.addCNModelControl?.(data,host);
    function draw(){
      const c=selected;
      updateModelControl?.(c);
      const ai=reviews.find(r=>r.facts['行情日']===data.market_date && r.facts['代码']===c.code);
      const match=ai?.facts?.['行情日']===data.market_date && ai.facts['代码']===c.code &&
        ai.facts['综合分']===Number(fmt(c.score)) && stages.every(([,keys])=>keys.every(k=>ai.reports?.[k]?.text));
      const roles=match?ai.reports:review(data,c,changes.get(c.code));
      find('[data-method]').textContent=data.market_date+' · '+(match?'模型评审 · '+ai.model+' · 生成于 '+ai.generated_at.slice(0,10):'规则评审 · 四因子 v2')+' · 缺新闻和宏观数据';
      const scorebars=names.map((name,i)=>'<div><span>'+name+' <b>'+fmt(c.factors[i])+'</b></span><meter min="0" max="100" value="'+Number(c.factors[i])+'"></meter></div>').join('');
      find('[data-summary]').innerHTML='<div class="cn-score">'+scorebars+'</div><p><strong>'+escape(c.name)+' · 第 '+(data.candidates.indexOf(c)+1)+' 名</strong>　'+escape(roles.committee.text)+'</p>';
      host.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===stage)));
      const peers={bull:['factor','financial','news','sector'],bear:['bull'],chair:['bull','bear'],risk:['chair','sector','news'],committee:['chair','risk']};
      find('.cn-opinions').innerHTML=stages[stage][1].map(k=>{
        const r=roles[k],inputs=r.inputs||peers[k]||[];
        return '<article class="cn-'+k+'"><h3>'+escape(r.name)+'</h3>'+(r.title?'<strong>'+escape(r.title)+'</strong>':'')+
          '<p>'+escape(r.text)+'</p><small>'+escape(inputs.length?'参考意见 · '+inputs.map(n=>roles[n].name).join('、'):'依据 · '+({factor:'两期候选评分',financial:'价值与质量百分位',sector:'候选行业分布',news:'待补公告和新闻'}[k]))+'</small></article>';
      }).join('');
      const verdict=match?'第 5 个交易日留榜判断 · '+roles.committee.verdict+'。':'';
      find('[data-note]').textContent=verdict+(match?'同一模型按角色分别调用，结论待人工核查。':'按固定规则分别生成各角色观点，未调用大模型。')+'评审只供复核，模拟组合按原策略运行。';
      if(stage===3)for(const saved of reviews.filter(r=>r.followup).slice(0,10)){
        const follow=saved.followup;
        const notice=document.createElement('p');
        notice.textContent=saved.generated_at.slice(0,10)+' 模型评审跟踪 · '+saved.facts['观察对象']+' · 判断 '+saved.reports.committee.verdict+
          ' · '+(follow.actual?follow.date+' 实际'+follow.actual:follow.count+'/5 个后续记账日，待核验');
        find('[data-note]').append(notice);
      }
    }
    find('select').onchange=event=>{selected=data.candidates.find(c=>c.code===event.target.value);draw();};
    host.querySelectorAll('[data-stage]').forEach(button=>button.onclick=()=>{stage=Number(button.dataset.stage);draw();});
    draw();
  };
})();
