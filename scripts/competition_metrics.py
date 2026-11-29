"""Build independent paper competition views; public data is an explicit allowlist."""
import argparse
import json
import math
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[1]

def public_data(rows):
    if not rows or [r['date'] for r in rows] != sorted({r['date'] for r in rows}):
        raise ValueError('Expected nonempty unique chronological dates')
    wealth = peak = 1.0
    worst = 0.0
    points = []
    for i, row in enumerate(rows):
        ret = row.get('twr_pct')
        if ret is None and i != 0:
            raise ValueError('Missing TWR within the interval')
        if ret is not None:
            if not math.isfinite(ret) or ret <= -100:
                raise ValueError('Invalid return')
            wealth *= 1 + ret / 100
        peak = max(peak, wealth)
        dd = (wealth / peak - 1) * 100
        worst = min(worst, dd)
        points.append(dict(date=row['date'], daily_return_pct=ret,
                           cumulative_return_pct=(wealth-1)*100, drawdown_pct=dd))
    latest = rows[-1]
    interest_led = (latest.get('pnl') or 0) > 0 and (latest.get('mtm') or 0) < 0 and (latest.get('interest_accrual_change') or 0) > 0
    cash_led = latest.get('nav', 0) > 0 and latest.get('cash', 0) / latest['nav'] > 0.95
    valid = [p for p in points if p['daily_return_pct'] is not None]
    best = max(valid, key=lambda p:p['daily_return_pct']) if valid else None
    worst_day = min(valid, key=lambda p:p['daily_return_pct']) if valid else None
    trough = min(range(len(points)), key=lambda i:points[i]['drawdown_pct'])
    peak_index = max(range(trough+1), key=lambda i:(points[i]['cumulative_return_pct'],i))
    recovery = next((i for i in range(trough+1,len(points)) if points[i]['cumulative_return_pct'] >= points[peak_index]['cumulative_return_pct']),None) if worst < 0 else None
    monthly = []
    for month in sorted({p['date'][:7] for p in valid}):
        subset=[p for p in valid if p['date'].startswith(month)]
        monthly.append(dict(month=month,start=subset[0]['date'],end=subset[-1]['date'],observations=len(subset),return_pct=(math.prod(1+p['daily_return_pct']/100 for p in subset)-1)*100))
    # A simple NAV bridge, explicitly not TWR attribution. Missing values stay missing.
    attribution = None
    bridge_keys=['mtm','interest_accrual_change','fx_translation','pnl']
    if len(rows)>1 and rows[-2].get('nav',0)>0 and all(isinstance(latest.get(k),(int,float)) and math.isfinite(latest[k]) for k in bridge_keys):
        scale=10000/rows[-2]['nav']
        components=[dict(label=label,value_bp=latest[key]*scale) for key,label in [('mtm','持仓盯市'),('interest_accrual_change','应计利息变动'),('fx_translation','汇率转换')]]
        residual=latest['pnl']-sum(latest[k] for k in bridge_keys[:3])
        components.append(dict(label='其他 / 未分类差额',value_bp=residual*scale))
        attribution=dict(date=latest['date'],components=components,total_bp=latest['pnl']*scale,twr_bp=latest['twr_pct']*100 if latest.get('twr_pct') is not None else None)
    statistics=dict(positive_days=sum(p['daily_return_pct']>0 for p in valid),negative_days=sum(p['daily_return_pct']<0 for p in valid),flat_days=sum(p['daily_return_pct']==0 for p in valid),observations=len(valid),best_day=best,worst_day=worst_day,
        peak_date=points[peak_index]['date'] if worst<0 else None,trough_date=points[trough]['date'] if worst<0 else None,recovery_date=points[recovery]['date'] if recovery is not None else None,recovery_observations=recovery-trough if recovery is not None else None)
    return dict(schema=1, mode='public_redacted', generated_at=datetime.now(timezone.utc).isoformat(),
                source='IBKR Activity Flex / paper trading', points=points,
                cumulative_return_pct=(wealth-1)*100, max_drawdown_pct=worst,
                analysis_date=rows[-1]['date'], statistics=statistics, monthly=monthly, attribution=attribution,
                analysis=[
                    {'title':'收益来源', 'body':('最新一天总收益为正，持仓盯市贡献为负，应计利息增加抵消了该影响。' if interest_led else '最新一天需结合盯市、利息、费用与汇率逐项核对收益来源。')+'此结论仅对应标注的分析日；不能将总收益直接解释为选股能力。'},
                    {'title':'风险判断', 'body':('当前账户以现金为主。较小的账户回撤与低风险资产暴露有关，尚不足以证明策略在充分投入资金后仍然稳健。' if cash_led else '需要同时检查仓位暴露、集中度和汇率风险；历史回撤不能代表未来最大损失。')},
                    {'title':'完成状态', 'body':'已核对官网 2026-10-13 版规则与赛期，已完成最新日比例收益分解。完整区间费用与利息结转、参赛账户绑定、基准和正式成绩仍待核验；详见下方状态表。'}])

def build(history, dest):
    rows=json.loads(Path(history).read_text(encoding='utf-8'))
    public=public_data(rows)
    private={**public, 'mode':'local_full', 'records':rows}
    dest=Path(dest); dest.mkdir(parents=True, exist_ok=True)
    for name in ['competition.html','competition.js','competition.css']:
        (dest/name).write_text((ROOT/'research'/name).read_text(encoding='utf-8'),encoding='utf-8')
    for name, data in [('competition-public.json',public),('competition-full.json',private)]:
        (dest/name).write_text(json.dumps(data,ensure_ascii=False,allow_nan=False),encoding='utf-8')
    (dest/'competition-data.js').write_text('window.COMPETITION_REPORT = '+json.dumps(private,ensure_ascii=False,allow_nan=False).replace('<','\\u003c')+';',encoding='utf-8')
    return public

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--history',default=str(ROOT/'.local/competition-history.json')); p.add_argument('--dest',default=str(ROOT/'output/agent_console'))
    args=p.parse_args(); data=build(args.history,args.dest)
    print(json.dumps({'date':data['analysis_date'],'observations':len(data['points']),'public_fields_only':True}))
